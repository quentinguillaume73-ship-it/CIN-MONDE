import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Vous devez être connecté." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || body.confirmation !== "SUPPRIMER") {
    return NextResponse.json({ error: "Confirmation invalide." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    return NextResponse.json(
      { error: "La suppression de compte n'est pas encore configurée. Contactez contact@quentinstream.fr." },
      { status: 503 }
    );
  }

  const admin = createSupabaseClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  // Les avatars téléversés sont rangés directement dans le dossier UUID du membre.
  // On les supprime avant le compte Auth pour éviter de laisser des fichiers orphelins.
  const avatarBucket = admin.storage.from("profile-avatars");
  const { data: avatarFiles, error: listError } = await avatarBucket.list(user.id, { limit: 1000 });
  if (listError) {
    return NextResponse.json(
      { error: "Impossible de préparer la suppression des photos de profil. Réessayez ou contactez contact@quentinstream.fr." },
      { status: 500 }
    );
  }

  const fileNames = (avatarFiles ?? [])
    .filter((file) => file.name && file.id)
    .map((file) => `${user.id}/${file.name}`);

  if (fileNames.length > 0) {
    const { error: removeError } = await avatarBucket.remove(fileNames);
    if (removeError) {
      return NextResponse.json(
        { error: "Impossible de supprimer les photos de profil. Votre compte n'a pas été supprimé ; réessayez." },
        { status: 500 }
      );
    }
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return NextResponse.json(
      { error: "La suppression du compte a échoué. Contactez contact@quentinstream.fr." },
      { status: 500 }
    );
  }

  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.json({ success: true });
}
