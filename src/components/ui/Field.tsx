import type { ReactNode } from "react";

export function Field({
  label, htmlFor, hint, optional, children, className = "",
}: {
  label: string; htmlFor?: string; hint?: ReactNode; optional?: boolean; children: ReactNode; className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {optional && <span className="ml-1 font-normal text-muted">(optional)</span>}
      </label>
      {children}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-blood/30 bg-blood-wash px-3.5 py-2.5 text-sm text-blood-deep">
      {message}
    </p>
  );
}
