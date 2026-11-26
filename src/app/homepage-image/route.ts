import { defaultHero } from "@/lib/homepage";
import { isConfigured } from "@/lib/supabase/env";
import { publicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export async function GET() {
  const fallback = () => new Response(null, { status: 307, headers: {
    Location: defaultHero.src,
    "Cache-Control": "no-store",
  } });
  if (!isConfigured) return fallback();

  const { data, error } = await publicClient().from("homepage_hero").select("image_base64").maybeSingle();
  if (error || !data) return fallback();

  const image = Buffer.from(data.image_base64, "base64");
  if (image.toString("ascii", 0, 4) !== "RIFF" || image.toString("ascii", 8, 12) !== "WEBP") {
    return fallback();
  }
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
