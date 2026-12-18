import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LibraryItemActions from "@/components/LibraryItemActions";

const statuses = [
  { title: "À voir", key: "watchlist", description: "Les films et séries que vous souhaitez découvrir." },
  { title: "En cours", key: "watching", description: "Vos visionnages actuellement en cours." },
  { title: "Terminés", key: "completed", description: "Votre historique de films et séries terminés." },
  { title: "En pause", key: "paused", description: "Les titres que vous avez mis de côté." },
  { title: "Abandonnés", key: "dropped", description: "Les titres que vous ne souhaitez pas poursuivre." },
] as const;

type LibraryItem = { id: string; title: string; media_type: "movie" | "tv"; status: string; rating: number | null; release_date: string | null };

export default async function LibraryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const { data, error } = await supabase.from("library_items")
    .select("id,title,media_type,status,rating,release_date")
    .eq("user_id", user.id).order("updated_at", { ascending: false });
  const items = (data ?? []) as LibraryItem[];
  const displayName = user.user_metadata?.display_name || user.email || "Cinéphile";

  return (
    <main className="shell">
      <header className="topbar">
        <Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link>
        <div className="library-account">
          <span>{displayName}</span>
          <form action="/auth/deconnexion" method="post"><button className="text-button" type="submit">Déconnexion</button></form>
        </div>
      </header>
      <section className="page-shell">
        <p className="eyebrow">VOTRE ESPACE PERSONNEL</p>
        <h1 className="page-title">Ma bibliothèque</h1>
        <p className="library-intro">Votre collection personnelle, synchronisée avec votre compte.</p>
        {error && <p className="auth-message">Impossible de charger la bibliothèque pour le moment. Réessaie dans quelques instants.</p>}
        <div className="status-grid">
          {statuses.map((status) => {
            const group = items.filter((item) => item.status === status.key);
            return (
              <section className="status-card" key={status.key}>
                <div className="status-heading"><h2>{status.title}</h2><span>{group.length}</span></div>
                <p>{status.description}</p>
                {group.length > 0 ? (
                  <ul className="library-items">
                    {group.map((item) => (
                      <li key={item.id}>
                        <span className="library-item-title">{item.title}</span>
                        <small>{item.media_type === "movie" ? "Film" : "Série"}{item.release_date ? ` · ${item.release_date.slice(0, 4)}` : ""}{item.rating !== null ? ` · ★ ${item.rating}/10` : ""}</small>
                        <LibraryItemActions id={item.id} status={item.status} />
                      </li>
                    ))}
                  </ul>
                ) : <p className="empty-status">Aucun titre pour le moment.</p>}
              </section>
            );
          })}
        </div>
        <div className="library-note"><strong>Votre compte est connecté.</strong><br />Gérez vos titres directement depuis votre bibliothèque.</div>
      </section>
      <footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer>
    </main>
  );
}
