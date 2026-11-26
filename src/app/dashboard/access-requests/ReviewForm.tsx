"use client";

import { useActionState } from "react";
import { reviewAccess } from "./actions";

export function ReviewForm({ accountId, email, status }: { accountId: string; email: string; status: string }) {
  const [message, action, pending] = useActionState(reviewAccess, "");
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="accountId" value={accountId} />
      <input type="hidden" name="email" value={email} />
      {status === "approved" ? (
        <button disabled={pending} className="btn btn-outline btn-sm" name="decision" value="revoked">Revoke access</button>
      ) : (
        <button disabled={pending} className="btn btn-primary btn-sm" name="decision" value="approved">Approve as Coordinator</button>
      )}
      {status === "pending" && (
        <button disabled={pending} className="btn btn-outline btn-sm" name="decision" value="declined">Decline</button>
      )}
      {message && <p role="status" className="w-full text-sm text-muted">{message}</p>}
    </form>
  );
}
