"use client";

import { useState } from "react";
import type { DialogProps } from "./RecordDialog";

type Base = Omit<DialogProps, "open" | "onClose" | "record">;

/** Small helper so list pages can open the add/edit dialog with one call. */
export function useRecordDialog(base: Base) {
  const [state, setState] = useState<{ open: boolean; record: Record<string, unknown> | null; extra?: Partial<Base> }>({
    open: false, record: null,
  });
  return {
    open: (record?: Record<string, unknown> | null, extra?: Partial<Base>) => setState({ open: true, record: record ?? null, extra }),
    props: {
      ...base,
      ...state.extra,
      record: state.record,
      open: state.open,
      onClose: () => setState((s) => ({ ...s, open: false })),
    } satisfies DialogProps,
  };
}
