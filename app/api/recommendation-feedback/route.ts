import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  const value = body as Record<string, unknown>;
  const providerId = Number(value.providerId);
  const mediaType = value.mediaType;
  if (!Number.isSafeInteger(providerId) || providerId < 1 || !["movie", "tv"].includes(String(mediaType))) {
    return NextResponse.json({ error: "Titre invalide." }, { status: 400 });
  }

  const { error } = await supabase.from("recommendation_feedback").insert({
    user_id: user.id,
    provider: "tmdb",
    provider_id: providerId,
    media_type: mediaType,
    action: "not_interested"
  });

  // A repeated dismissal is already recorded; no UPDATE permission is required.
  if (error && error.code !== "23505") {
    console.error("[CINEMONDE_RECOMMENDATION_FEEDBACK]", error);
    return NextResponse.json({ error: "Impossible d'enregistrer ce choix." }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  const value = body as Record<string, unknown>;
  const providerId = Number(value.providerId);
  const mediaType = value.mediaType;
  if (!Number.isSafeInteger(providerId) || providerId < 1 || !["movie", "tv"].includes(String(mediaType))) {
    return NextResponse.json({ error: "Titre invalide." }, { status: 400 });
  }

  const { error } = await supabase.from("recommendation_feedback")
    .delete().eq("user_id", user.id).eq("provider", "tmdb")
    .eq("provider_id", providerId).eq("media_type", mediaType);
  if (error) return NextResponse.json({ error: "Impossible de rétablir ce titre." }, { status: 500 });
  return NextResponse.json({ success: true });
}
