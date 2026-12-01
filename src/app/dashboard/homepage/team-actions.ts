"use server";

import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BLOOD_GROUPS } from "@/lib/constants";

export type FormState = { ok: boolean; message: string; at?: number };
type Result = { ok: boolean; message?: string };

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function adminClient() {
  const supabase = await createClient();
  const { data: admin } = await supabase.rpc("is_admin");
  return admin === true ? supabase : null;
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/dashboard/homepage");
}

/** Resize to a 480×480 square WebP, centred on the subject. */
async function processPhoto(file: FormDataEntryValue | null): Promise<string | null | { error: string }> {
  if (!(file instanceof File) || !file.size) return null;
  if (file.size > 6 * 1024 * 1024) return { error: "Choose a photo up to 6 MB." };
  try {
    const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 30_000_000 });
    const { format } = await input.metadata();
    if (!["jpeg", "png", "webp", "heif"].includes(format ?? "")) return { error: "Use a JPEG, PNG or WebP photo." };
    const out = await input.rotate().resize(480, 480, { fit: "cover", position: "attention" }).webp({ quality: 80 }).toBuffer();
    return out.toString("base64");
  } catch {
    return { error: "That photo couldn't be processed. Try a different JPEG or PNG." };
  }
}

export async function saveHomepageText(_prev: FormState, form: FormData): Promise<FormState> {
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "Only portal admins can change the homepage." };
  const title = text(form, "hero_title");
  const highlight = text(form, "hero_highlight");
  if (title.length < 5 || title.length > 90) return { ok: false, message: "The headline needs 5 to 90 characters." };
  if (highlight && !title.includes(highlight)) {
    return { ok: false, message: "The highlighted words must appear exactly as written in the headline." };
  }
  const { data: saved, error } = await supabase.from("homepage_text").update({
    hero_title: title,
    hero_highlight: highlight || null,
    hero_subtitle: text(form, "hero_subtitle").slice(0, 260),
    team_heading: text(form, "team_heading") || "Meet the team",
    team_intro: text(form, "team_intro").slice(0, 220) || null,
  }).eq("singleton", true).select("singleton");
  if (error || !saved?.length) return { ok: false, message: "Couldn't save. Make sure 0004_homepage_team.sql has been run in Supabase." };
  refresh();
  return { ok: true, message: "Homepage text saved.", at: Date.now() };
}

export async function saveTeamCard(cardId: number | null, _prev: FormState, form: FormData): Promise<FormState> {
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "Only portal admins can edit the team section." };

  const fullName = text(form, "full_name");
  const post = text(form, "post");
  const group = text(form, "blood_group");
  if (fullName.length < 2) return { ok: false, message: "Enter the member's name." };
  if (post.length < 2) return { ok: false, message: "Enter their post, for example General Secretary." };
  if (group && !(BLOOD_GROUPS as readonly string[]).includes(group)) return { ok: false, message: "Choose a valid blood group." };

  const photo = await processPhoto(form.get("photo"));
  if (photo && typeof photo === "object") return { ok: false, message: photo.error };

  const row: Record<string, unknown> = {
    full_name: fullName,
    post,
    department: text(form, "department") || null,
    blood_group: group || null,
  };
  if (typeof photo === "string") {
    row.photo_base64 = photo;
    row.photo_revision = crypto.randomUUID();
  }

  if (cardId) {
    const { error } = await supabase.from("team_cards").update(row).eq("card_id", cardId);
    if (error) return { ok: false, message: "Couldn't save the changes. Try again." };
  } else {
    const { data: last } = await supabase.from("team_cards").select("sort_order")
      .order("sort_order", { ascending: false }).limit(1);
    row.sort_order = (last?.[0]?.sort_order ?? 0) + 1;
    const { error } = await supabase.from("team_cards").insert(row);
    if (error) return { ok: false, message: "Couldn't add the member. Make sure 0004_homepage_team.sql has been run in Supabase." };
  }
  refresh();
  return { ok: true, message: cardId ? "Member updated." : "Member added.", at: Date.now() };
}

export async function setTeamCardVisible(cardId: number, visible: boolean): Promise<Result> {
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "Only portal admins can edit the team section." };
  const { error } = await supabase.from("team_cards").update({ is_visible: visible }).eq("card_id", cardId);
  if (error) return { ok: false, message: "Couldn't update. Try again." };
  refresh();
  return { ok: true };
}

export async function removeTeamPhoto(cardId: number): Promise<Result> {
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "Only portal admins can edit the team section." };
  const { error } = await supabase.from("team_cards").update({ photo_base64: null, photo_revision: null }).eq("card_id", cardId);
  if (error) return { ok: false, message: "Couldn't remove the photo. Try again." };
  refresh();
  return { ok: true };
}

export async function moveTeamCard(cardId: number, direction: -1 | 1): Promise<Result> {
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "Only portal admins can edit the team section." };
  const { data, error } = await supabase.from("team_cards").select("card_id").order("sort_order").order("card_id");
  if (error || !data) return { ok: false, message: "Couldn't reorder. Try again." };
  const ids = data.map((r) => r.card_id as number);
  const i = ids.indexOf(cardId), j = i + direction;
  if (i === -1 || j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (const [n, id] of ids.entries()) {
    const { error: e } = await supabase.from("team_cards").update({ sort_order: n + 1 }).eq("card_id", id);
    if (e) return { ok: false, message: "Couldn't reorder. Try again." };
  }
  refresh();
  return { ok: true };
}

export async function deleteTeamCard(cardId: number): Promise<Result> {
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "Only portal admins can edit the team section." };
  const { error, count } = await supabase.from("team_cards").delete({ count: "exact" }).eq("card_id", cardId);
  if (error || !count) return { ok: false, message: "Couldn't delete. Try again." };
  refresh();
  return { ok: true };
}
