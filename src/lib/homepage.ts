import "server-only";
import { isConfigured } from "@/lib/supabase/env";
import { publicClient } from "@/lib/supabase/public";

export const defaultHero = {
  src: "/gift-campus.webp",
  alt: "GIFT University main campus and gardens in Gujranwala",
};

export async function getHomepageHero() {
  if (!isConfigured) return { ...defaultHero, custom: false };

  const { data } = await publicClient().from("homepage_hero").select("alt_text, revision").maybeSingle();
  return data
    ? { src: `/homepage-image?v=${data.revision}`, alt: data.alt_text as string, custom: true }
    : { ...defaultHero, custom: false };
}

import { TEAM_CARD_COLUMNS, type HomepageText, type TeamCard } from "./team";
export { TEAM_CARD_COLUMNS, teamPhotoSrc, type HomepageText, type TeamCard } from "./team";


export const defaultText: HomepageText = {
  hero_title: "When someone needs blood, GIFT gives.",
  hero_highlight: "GIFT gives.",
  hero_subtitle: "Request blood for a patient, register as a donor, or track a request with the GIFT Blood Donors Society.",
  team_heading: "Meet the team",
  team_intro: "The students and faculty who verify every request and organise every camp.",
};

/** Headline and team section text that admins edit on the Homepage page. */
export async function getHomepageText(): Promise<HomepageText> {
  if (!isConfigured) return defaultText;
  const { data } = await publicClient().from("homepage_text")
    .select("hero_title, hero_highlight, hero_subtitle, team_heading, team_intro").maybeSingle();
  return data ? (data as HomepageText) : defaultText;
}



/** Visible team cards in display order. Photos are loaded separately from /team-photo. */
export async function getTeamCards(): Promise<TeamCard[]> {
  if (!isConfigured) return [];
  const { data } = await publicClient().from("team_cards").select(TEAM_CARD_COLUMNS)
    .order("sort_order").order("card_id").limit(60);
  return (data ?? []) as TeamCard[];
}

