import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Vous devez être connecté." }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || body.confirmation !== "SUPPRIMER") {
    return NextResponse.json({ error: "Confirmation invalide." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    return NextResponse.json({ error: "La suppression de compte n'est pas encore configurée. Contactez contact@quentinstream.fr." }, { status: 503 });
  }

  const admin = createSupabaseClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return NextResponse.json({ error: "La suppression du compte a échoué. Contactez contact@quentinstream.fr." }, { status: 500 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set("sb-access-token", "", { maxAge: 0, path: "/" });
  response.cookies.set("sb-refresh-token", "", { maxAge: 0, path: "/" });
  return response;
}
