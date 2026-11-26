import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { ReviewForm } from "./ReviewForm";

type AccessRequest = {
  auth_user_id: string;
  email: string;
  status: string;
  access_level: string;
  requested_at: string;
};

export default async function AccessRequestsPage() {
  const supabase = await createClient();
  const { data: admin } = await supabase.rpc("is_admin");
  if (admin !== true) notFound();

  const { data, error } = await supabase.rpc("portal_access_requests");
  const requests = (data ?? []) as AccessRequest[];
  const pending = requests.filter((request) => request.status === "pending").length;
  return (
    <section className="max-w-4xl">
      <h1 className="type-display text-4xl">Access requests</h1>
      <p className="mb-6 mt-2 text-muted">{pending} pending · Approved team members get Coordinator access.</p>
      {error && <p role="alert" className="panel p-5">The request list could not be loaded.</p>}
      {!error && requests.length === 0 && <p className="panel p-5">Requests will appear here after team members verify their email and sign in.</p>}
      {requests.length > 0 && (
        <ul className="panel divide-y divide-line">
          {requests.map((request) => (
            <li key={`${request.auth_user_id}:${request.email}`} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="break-all font-semibold">{request.email}</p>
                <p className="mt-1 text-sm text-muted">
                  <span className="capitalize">{request.status}</span>
                  {request.status === "approved" && ` · ${request.access_level}`}
                  {" · "}{formatDate(request.requested_at.slice(0, 10))}
                </p>
              </div>
              <ReviewForm accountId={request.auth_user_id} email={request.email} status={request.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
