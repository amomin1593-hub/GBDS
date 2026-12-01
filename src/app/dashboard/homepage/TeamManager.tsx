"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  deleteTeamCard, moveTeamCard, removeTeamPhoto, saveTeamCard, setTeamCardVisible, type FormState,
} from "./team-actions";
import { TeamAvatar } from "@/components/site/TeamAvatar";
import { keepValues } from "@/components/ui/keepValues";
import { BLOOD_GROUPS, bg } from "@/lib/constants";
import { teamPhotoSrc, type TeamCard } from "@/lib/team";

export function TeamManager({ cards }: { cards: TeamCard[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<TeamCard | "new" | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.message ?? "That didn't work. Try again.");
      else router.refresh();
    });
  }

  const shown = cards.filter((c) => c.is_visible).length;

  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="font-semibold">Team members</h2>
          <p className="mt-0.5 text-sm text-muted">
            {cards.length ? `${shown} of ${cards.length} shown on the homepage, in this order.` : "The team section stays hidden until you add someone."}
          </p>
        </div>
        {editing === null && (
          <button className="btn btn-primary" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add member
          </button>
        )}
      </div>

      {editing !== null && (
        <CardForm key={editing === "new" ? "new" : editing.card_id} card={editing === "new" ? null : editing}
          onDone={() => { setEditing(null); router.refresh(); }} onCancel={() => setEditing(null)} />
      )}

      {error && <p role="alert" className="mx-5 mt-4 rounded-md bg-blood-wash px-3.5 py-2.5 text-sm text-blood-deep">{error}</p>}

      <ul className="divide-y divide-line">
        {cards.map((c, i) => (
          <li key={c.card_id} className={`flex flex-wrap items-center gap-4 px-5 py-4 ${c.is_visible ? "" : "opacity-55"}`}>
            <TeamAvatar name={c.full_name} src={teamPhotoSrc(c)} size={56} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {c.full_name}
                {c.blood_group && <span className="ml-2 text-sm font-bold text-blood">{bg(c.blood_group)}</span>}
                {!c.is_visible && <span className="badge ml-2">Hidden</span>}
              </p>
              <p className="text-sm text-muted">{c.post}{c.department ? `, ${c.department}` : ""}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button className="btn btn-ghost btn-sm" aria-label={`Move ${c.full_name} earlier`} disabled={pending || i === 0}
                onClick={() => run(() => moveTeamCard(c.card_id, -1))}><ArrowUp className="h-4 w-4" /></button>
              <button className="btn btn-ghost btn-sm" aria-label={`Move ${c.full_name} later`} disabled={pending || i === cards.length - 1}
                onClick={() => run(() => moveTeamCard(c.card_id, 1))}><ArrowDown className="h-4 w-4" /></button>
              <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(() => setTeamCardVisible(c.card_id, !c.is_visible))}>
                {c.is_visible ? <><EyeOff className="h-4 w-4" aria-hidden="true" /> Hide</> : <><Eye className="h-4 w-4" aria-hidden="true" /> Show</>}
              </button>
              <button className="btn btn-outline btn-sm" disabled={pending} onClick={() => setEditing(c)}>
                <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
              </button>
              <button className="btn btn-ghost btn-sm text-blood" disabled={pending}
                onClick={() => { if (window.confirm(`Remove ${c.full_name} from the team section?`)) run(() => deleteTeamCard(c.card_id)); }}>
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CardForm({ card, onDone, onCancel }: { card: TeamCard | null; onDone: () => void; onCancel: () => void }) {
  const action = useMemo(() => saveTeamCard.bind(null, card?.card_id ?? null), [card]);
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, { ok: false, message: "" });
  const [preview, setPreview] = useState<string | null>(card ? teamPhotoSrc(card) : null);
  const [removing, startRemove] = useTransition();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (state.ok) onDone(); }, [state.ok, state.at]);

  return (
    <form onSubmit={(e) => keepValues(e, formAction)} className="border-b border-line bg-paper px-5 py-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold">{card ? `Edit ${card.full_name}` : "Add a team member"}</h3>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
      <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-2">
          <TeamAvatar name={card?.full_name ?? "New member"} src={preview} size={104} />
          <label className="btn btn-outline btn-sm cursor-pointer">
            {preview ? "Change photo" : "Add photo"}
            <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f)); }} />
          </label>
          {card?.photo_revision && (
            <button type="button" className="text-xs text-muted underline" disabled={removing}
              onClick={() => startRemove(async () => { await removeTeamPhoto(card.card_id); setPreview(null); })}>
              Remove photo
            </button>
          )}
          <p className="max-w-[10rem] text-center text-xs text-muted">Cropped to a circle automatically</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="tc-name">Full name</label>
            <input id="tc-name" name="full_name" required maxLength={80} defaultValue={card?.full_name ?? ""} className="input" />
          </div>
          <div>
            <label className="field-label" htmlFor="tc-post">Post</label>
            <input id="tc-post" name="post" required maxLength={80} defaultValue={card?.post ?? ""} placeholder="e.g. General Secretary" className="input" />
          </div>
          <div>
            <label className="field-label" htmlFor="tc-dept">Department or session <span className="font-normal text-muted">(optional)</span></label>
            <input id="tc-dept" name="department" maxLength={80} defaultValue={card?.department ?? ""} placeholder="e.g. Computer Science" className="input" />
          </div>
          <div>
            <label className="field-label" htmlFor="tc-group">Blood group <span className="font-normal text-muted">(optional)</span></label>
            <select id="tc-group" name="blood_group" defaultValue={card?.blood_group ?? ""} className="input">
              <option value="">Don&apos;t show</option>
              {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{bg(g)}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button disabled={pending} className="btn btn-dark">{pending ? "Saving…" : card ? "Save changes" : "Add member"}</button>
            <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>
            {state.message && !state.ok && <p role="alert" className="text-sm text-blood">{state.message}</p>}
          </div>
        </div>
      </div>
    </form>
  );
}
