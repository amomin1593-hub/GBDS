"use client";

import { useActionState } from "react";
import { saveHomepageText, type FormState } from "./team-actions";
import type { HomepageText } from "@/lib/team";
import { keepValues } from "@/components/ui/keepValues";

export function HomepageTextForm({ text }: { text: HomepageText }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveHomepageText, { ok: false, message: "" });
  return (
    <form onSubmit={(e) => keepValues(e, action)} className="panel">
      <div className="border-b border-line px-5 py-4">
        <h2 className="font-semibold">Headline and team section text</h2>
        <p className="mt-0.5 text-sm text-muted">Shown in white over the background photo, centred.</p>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="hero_title">Headline</label>
          <input id="hero_title" name="hero_title" required maxLength={90} defaultValue={text.hero_title} className="input" />
        </div>
        <div>
          <label className="field-label" htmlFor="hero_highlight">Words to highlight in red <span className="font-normal text-muted">(optional)</span></label>
          <input id="hero_highlight" name="hero_highlight" maxLength={40} defaultValue={text.hero_highlight ?? ""} className="input" />
          <p className="field-hint">Must match part of the headline exactly, for example &ldquo;GIFT gives.&rdquo;</p>
        </div>
        <div>
          <label className="field-label" htmlFor="team_heading">Team section heading</label>
          <input id="team_heading" name="team_heading" maxLength={60} defaultValue={text.team_heading} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="hero_subtitle">Line under the headline</label>
          <textarea id="hero_subtitle" name="hero_subtitle" maxLength={260} rows={2} defaultValue={text.hero_subtitle} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="team_intro">Team section introduction <span className="font-normal text-muted">(optional)</span></label>
          <input id="team_intro" name="team_intro" maxLength={220} defaultValue={text.team_intro ?? ""} className="input" />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-paper px-5 py-4">
        {state.message && (
          <p role={state.ok ? "status" : "alert"} className={`mr-auto text-sm ${state.ok ? "text-ok" : "text-blood"}`}>{state.message}</p>
        )}
        <button disabled={pending} className="btn btn-dark">{pending ? "Saving…" : "Save text"}</button>
      </div>
    </form>
  );
}
