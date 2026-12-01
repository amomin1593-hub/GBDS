import { isConfigured } from "@/lib/supabase/env";
import { publicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/** Serves a team member's photo. The ?v= revision changes whenever the photo does. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cardId = Number(id);
  if (!isConfigured || !Number.isInteger(cardId)) return new Response(null, { status: 404 });

  const { data } = await publicClient().from("team_cards").select("photo_base64")
    .eq("card_id", cardId).maybeSingle();
  if (!data?.photo_base64) return new Response(null, { status: 404 });

  const image = Buffer.from(data.photo_base64, "base64");
  if (image.toString("ascii", 0, 4) !== "RIFF" || image.toString("ascii", 8, 12) !== "WEBP") {
    return new Response(null, { status: 404 });
  }
  const versioned = new URL(request.url).searchParams.has("v");
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": versioned ? "public, max-age=31536000, immutable" : "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
