"use client";

import { keepValues } from "@/components/ui/keepValues";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { saveRecord, type SaveState } from "@/app/actions/records";
import { ENTITIES, type EntityKey, type FieldDef } from "@/lib/entities";
import type { Lookups, Option } from "@/lib/lookups";
import { bg } from "@/lib/constants";
import { FormError } from "@/components/ui/Field";
import { usePortal } from "./PortalContext";

type Values = Record<string, unknown>;

export type DialogProps = {
  entity: EntityKey;
  record?: Values | null;
  defaults?: Values;
  fixed?: Values;
  lookups?: Lookups;
  title?: string;
  open: boolean;
  onClose: () => void;
  onSaved?: (id?: number) => void;
};

export function RecordDialog(props: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (props.open && !d.open) d.showModal();
    if (!props.open && d.open) d.close();
  }, [props.open]);

  return (
    <dialog
      ref={ref}
      onClose={props.onClose}
      onClick={(e) => { if (e.target === ref.current) props.onClose(); }}
      className="m-auto w-[min(44rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-2rem)] rounded-lg p-0 shadow-2xl backdrop:bg-ink/40"
    >
      {props.open && <DialogBody {...props} />}
    </dialog>
  );
}

function DialogBody({ entity, record, defaults, fixed, lookups, title, onClose, onSaved }: DialogProps) {
  const def = ENTITIES[entity];
  const router = useRouter();
  const { isAdmin } = usePortal();
  const id = record ? Number(record[def.pk]) : null;
  const action = useMemo(() => saveRecord.bind(null, entity, id), [entity, id]);
  const [state, formAction, pending] = useActionState<SaveState, FormData>(action, { ok: false });

  useEffect(() => {
    if (state.ok) {
      router.refresh();
      onSaved?.(state.id);
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, state.at]);

  const values: Values = { ...defaults, ...record, ...fixed };
  const fields = (def.fields as FieldDef[]).filter((f) => !(f.adminOnly && !isAdmin));

  return (
    <form onSubmit={(e) => keepValues(e, formAction)} className="flex max-h-[calc(100dvh-2rem)] flex-col">
      <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
        <h2 className="text-lg font-semibold">{title ?? (id ? `Edit ${def.singular}` : `Add ${def.singular}`)}</h2>
        <button type="button" onClick={onClose} className="btn btn-ghost btn-sm" aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="grid gap-x-5 gap-y-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
        {fields.map((f) =>
          f.type === "hidden" || (fixed && f.name in fixed) ? (
            <input key={f.name} type="hidden" name={f.name} value={String(values[f.name] ?? "")} />
          ) : (
            <FieldInput key={f.name} field={f} value={values[f.name]} lookups={lookups} />
          ),
        )}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-paper px-6 py-4">
        <div className="mr-auto min-w-0 flex-1"><FormError message={state.error} /></div>
        <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
        <button type="submit" disabled={pending} className="btn btn-dark">
          {pending ? "Saving…" : id ? "Save changes" : `Add ${def.singular}`}
        </button>
      </div>
    </form>
  );
}

function asString(v: unknown, type: FieldDef["type"]) {
  if (v === null || v === undefined) return "";
  if (type === "time") return String(v).slice(0, 5);
  if (type === "date") return String(v).slice(0, 10);
  return String(v);
}

function FieldInput({ field: f, value, lookups }: { field: FieldDef; value: unknown; lookups?: Lookups }) {
  const id = `f-${f.name}`;
  const wrap = f.wide || f.type === "textarea" ? "sm:col-span-2" : "";
  const v = asString(value, f.type);

  if (f.type === "boolean") {
    return (
      <label className={`flex items-start gap-3 rounded-md border border-line bg-paper px-3.5 py-3 text-sm ${wrap}`}>
        <input type="hidden" name={`${f.name}__present`} value="1" />
        <input type="checkbox" name={f.name} defaultChecked={Boolean(value)} className="mt-0.5 h-4 w-4 accent-[var(--color-blood)]" />
        <span>{f.label}</span>
      </label>
    );
  }

  let control: React.ReactNode;
  const common = { id, name: f.name, required: f.required, className: "input" };

  switch (f.type) {
    case "textarea":
      control = <textarea {...common} defaultValue={v} rows={3} placeholder={f.placeholder} />;
      break;
    case "select":
      control = (
        <select {...common} defaultValue={v}>
          {!f.required && <option value="">—</option>}
          {f.required && !v && <option value="" disabled>Choose…</option>}
          {f.options!.map((o) => <option key={o} value={o}>{f.name === "blood_group" ? bg(o) : o}</option>)}
        </select>
      );
      break;
    case "member":
    case "event":
    case "request": {
      const opts = (f.type === "member" ? lookups?.members : f.type === "event" ? lookups?.events : lookups?.requests) ?? [];
      control = <OptionSelect {...common} options={opts} value={v} />;
      break;
    }
    case "donor":
      control = <DonorPicker name={f.name} id={id} required={f.required} options={lookups?.donors ?? []} value={v} />;
      break;
    default: {
      const type = { phone: "tel", money: "number", number: "number", date: "date", time: "time", email: "email", url: "url" }[
        f.type as string
      ] ?? "text";
      control = (
        <>
          <input {...common} type={type} defaultValue={v} placeholder={f.placeholder} min={f.min} max={f.max}
            step={f.type === "money" ? "1" : undefined} list={f.suggestions ? `${id}-list` : undefined}
            inputMode={f.type === "phone" ? "tel" : undefined}
            className={`input ${f.uppercase ? "uppercase" : ""} ${["phone", "money", "number"].includes(f.type) ? "tabular" : ""}`} />
          {f.suggestions && (
            <datalist id={`${id}-list`}>{f.suggestions.map((s) => <option key={s} value={s} />)}</datalist>
          )}
        </>
      );
    }
  }

  return (
    <div className={wrap}>
      <label htmlFor={id} className="field-label">
        {f.label}
        {!f.required && <span className="ml-1 font-normal text-muted">(optional)</span>}
      </label>
      {control}
      {f.hint && <p className="field-hint">{f.hint}</p>}
    </div>
  );
}

function OptionSelect({ options, value, ...rest }: { options: Option[]; value: string; id: string; name: string; required?: boolean; className: string }) {
  const active = options.filter((o) => !o.inactive || String(o.id) === value);
  const inactive = options.filter((o) => o.inactive && String(o.id) !== value);
  return (
    <select {...rest} defaultValue={value}>
      <option value="">{rest.required ? "Choose…" : "—"}</option>
      {active.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      {inactive.length > 0 && (
        <optgroup label="Closed or inactive">
          {inactive.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </optgroup>
      )}
    </select>
  );
}

/** Type-to-search donor field backed by a datalist; submits the donor's id. */
function DonorPicker({ name, id, required, options, value }: { name: string; id: string; required?: boolean; options: Option[]; value: string }) {
  const initial = options.find((o) => String(o.id) === value)?.label ?? "";
  const [text, setText] = useState(initial);
  const match = options.find((o) => o.label === text);
  return (
    <>
      <input id={id} className="input" list={`${id}-list`} value={text} required={required}
        onChange={(e) => setText(e.target.value)} placeholder="Type a name, group or number"
        aria-invalid={text !== "" && !match ? true : undefined} autoComplete="off" />
      <datalist id={`${id}-list`}>{options.map((o) => <option key={o.id} value={o.label} />)}</datalist>
      <input type="hidden" name={name} value={match ? String(match.id) : ""} />
      {text !== "" && !match && <p className="field-hint text-blood">Pick a donor from the list.</p>}
    </>
  );
}
