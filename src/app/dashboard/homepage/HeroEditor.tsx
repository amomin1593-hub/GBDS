"use client";

import { useActionState } from "react";
import { updateHero } from "./actions";

export function HeroEditor({ hero }: { hero: { src: string; alt: string; custom: boolean } }) {
  const [state, action, pending] = useActionState(updateHero, { message: "" });
  return (
    <section>
      <div className="panel overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-semibold">Background photo</h2>
          <p className="mt-0.5 text-sm text-muted">Fills the top of the homepage behind the headline, darkened so the text stays readable. A wide group photo of your team works best.</p>
        </div>
        <div className="relative">
          <img src={hero.src} alt={hero.alt} className="aspect-[2.2/1] w-full object-cover" />
          <div className="absolute inset-0 bg-black/45" aria-hidden="true" />
        </div>
        <div className="space-y-5 p-6">
          <form action={action} className="space-y-4">
            <div>
              <label className="field-label" htmlFor="image">Replacement photo</label>
              <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" required
                aria-describedby="image-hint" className="block max-w-full rounded border border-line p-2" />
              <p id="image-hint" className="field-hint">JPEG, PNG or WebP, up to 4 MB. Landscape, at least 1600 px wide, with people in the middle third.</p>
            </div>
            <div>
              <label className="field-label" htmlFor="alt">Image description for screen readers</label>
              <input id="alt" name="alt" required maxLength={160} placeholder="Describe what appears in the new photo" className="input" />
            </div>
            <button disabled={pending} className="btn btn-primary">{pending ? "Saving…" : "Publish image"}</button>
          </form>
          {hero.custom && (
            <form action={action}>
              <button name="intent" value="reset" disabled={pending} className="btn btn-outline">
                Restore default campus image
              </button>
            </form>
          )}
          {state.message && <p role={state.error ? "alert" : "status"} className={state.error ? "text-blood" : "text-ok"}>{state.message}</p>}
        </div>
      </div>
    </section>
  );
}
