import { BLOOD_GROUPS, bg } from "@/lib/constants";

/** Eight radio tiles; works without JavaScript. */
export function BloodGroupPicker({ name = "blood_group", defaultValue, legend = "Blood group" }: {
  name?: string; defaultValue?: string; legend?: string;
}) {
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      <div className="grid grid-cols-4 gap-2">
        {BLOOD_GROUPS.map((g) => (
          <label key={g} className="group relative cursor-pointer">
            <input type="radio" name={name} value={g} required defaultChecked={defaultValue === g} className="peer sr-only" />
            <span className="flex h-12 items-center justify-center rounded-md border-[1.5px] border-line bg-white type-label text-[22px] text-ink-soft transition-colors group-hover:border-ink peer-checked:border-blood peer-checked:bg-blood peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blood">
              {bg(g)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
