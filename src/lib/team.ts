// Shared by server pages and client components: no server-only imports here.

export type HomepageText = {
  hero_title: string;
  hero_highlight: string | null;
  hero_subtitle: string;
  team_heading: string;
  team_intro: string | null;
};

export type TeamCard = {
  card_id: number;
  full_name: string;
  post: string;
  department: string | null;
  blood_group: string | null;
  photo_revision: string | null;
  sort_order: number;
  is_visible: boolean;
};

export const TEAM_CARD_COLUMNS = "card_id, full_name, post, department, blood_group, photo_revision, sort_order, is_visible";

export const teamPhotoSrc = (c: Pick<TeamCard, "card_id" | "photo_revision">) =>
  c.photo_revision ? `/team-photo/${c.card_id}?v=${c.photo_revision}` : null;
