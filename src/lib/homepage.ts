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
