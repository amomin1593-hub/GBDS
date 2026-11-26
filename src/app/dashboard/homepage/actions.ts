"use server";

import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type HeroState = { message: string; error?: boolean };

export async function updateHero(_state: HeroState, form: FormData): Promise<HeroState> {
  const fail = (message: string) => ({ error: true, message });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Sign in as an approved administrator.");
  const { data: admin } = await supabase.rpc("is_admin");
  if (admin !== true) return fail("Only approved administrators can change the homepage.");

  if (form.get("intent") === "reset") {
    const { error } = await supabase.from("homepage_hero").delete().eq("singleton", true);
    if (error) return fail("The default image could not be restored. Please try again.");
  } else {
    const file = form.get("image");
    const alt = form.get("alt");
    if (!(file instanceof File) || !file.size || file.size > 4 * 1024 * 1024) {
      return fail("Choose a JPEG, PNG or WebP image up to 4 MB.");
    }
    if (typeof alt !== "string" || !alt.trim() || alt.trim().length > 160) {
      return fail("Enter an image description of up to 160 characters.");
    }

    let image: Buffer;
    try {
      const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 24_000_000 });
      const { format, pages } = await input.metadata();
      if (!["jpeg", "png", "webp"].includes(format ?? "") || (pages ?? 1) > 1) {
        return fail("Choose a still JPEG, PNG or WebP image.");
      }
      image = await input.rotate().resize({ width: 1920, height: 1080, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 }).toBuffer();
    } catch {
      return fail("The image could not be processed. Try a smaller JPEG, PNG or WebP.");
    }

    const base64 = image.toString("base64");
    if (base64.length > 2_000_000) return fail("The processed image is too large. Try a smaller photo.");
    const { error } = await supabase.from("homepage_hero").upsert({
      singleton: true, image_base64: base64, alt_text: alt.trim(), revision: crypto.randomUUID(),
    });
    if (error) return fail("The image could not be published. Confirm the homepage database migration is installed.");
  }

  revalidatePath("/");
  revalidatePath("/dashboard/homepage");
  return { message: form.get("intent") === "reset" ? "Default campus image restored." : "Homepage image published." };
}
