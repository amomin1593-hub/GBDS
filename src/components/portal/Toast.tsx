"use client";

import { X } from "lucide-react";

export function ErrorToast({ message, onClose }: { message: string | null; onClose: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="fixed bottom-5 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-3 rounded-md bg-ink px-4 py-3 text-sm text-white shadow-xl">
      <span>{message}</span>
      <button onClick={onClose} aria-label="Dismiss" className="text-white/70 hover:text-white"><X className="h-4 w-4" /></button>
    </div>
  );
}
