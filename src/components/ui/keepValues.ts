import { startTransition, type FormEvent } from "react";

/**
 * Submit a form to a server action without React's automatic form reset,
 * so people don't lose what they typed when the server returns an error.
 */
export function keepValues(e: FormEvent<HTMLFormElement>, action: (data: FormData) => void) {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  startTransition(() => action(data));
}
