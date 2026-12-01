import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getHomepageHero, getHomepageText, TEAM_CARD_COLUMNS, type TeamCard } from "@/lib/homepage";
import { HeroEditor } from "./HeroEditor";
import { HomepageTextForm } from "./HomepageTextForm";
import { TeamManager } from "./TeamManager";

export const dynamic = "force-dynamic";

export default async function HomepageSettings() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();
  const { data: admin } = await supabase.rpc("is_admin");
  if (admin !== true) notFound();

  const [hero, text, cards] = await Promise.all([
    getHomepageHero(),
    getHomepageText(),
    // Signed in as an admin, so hidden cards are included too.
    supabase.from("team_cards").select(TEAM_CARD_COLUMNS).order("sort_order").order("card_id"),
  ]);
  const needsSetup = Boolean(cards.error);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-display text-4xl">Homepage</h1>
          <p className="mt-2 text-muted">The background photo, headline and team cards visitors see on the public site.</p>
        </div>
        <Link href="/" target="_blank" className="btn btn-outline"><ExternalLink className="h-4 w-4" aria-hidden="true" /> View homepage</Link>
      </div>
      {needsSetup && (
        <p role="alert" className="rounded-md border border-plasma bg-plasma-wash px-4 py-3 text-sm text-[#7a5300]">
          The headline and team sections need one database update. In Supabase, open SQL Editor and run{" "}
          <code className="rounded bg-white px-1.5 py-0.5">supabase/migrations/0004_homepage_team.sql</code>, then reload this page.
        </p>
      )}
      <HeroEditor hero={hero} />
      {!needsSetup && <HomepageTextForm text={text} />}
      {!needsSetup && <TeamManager cards={(cards.data ?? []) as TeamCard[]} />}
    </div>
  );
}
