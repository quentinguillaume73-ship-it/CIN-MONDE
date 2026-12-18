"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogItem } from "@/lib/tmdb/client";

type Recommendation = CatalogItem & { recommendationReason?: string };

export default function RecommendationGrid({ initialItems }: { initialItems: Recommendation[] }) {
  const [items, setItems] = useState(initialItems);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function dismiss(item: Recommendation) {
    const key = item.media_type + ":" + item.id;
    setBusy(key);
    setMessage("");
    try {
      const response = await fetch("/api/recommendation-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId: item.id, mediaType: item.media_type })
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Impossible d'enregistrer ce choix.");
      }
      setItems(current => current.filter(entry => !(entry.id === item.id && entry.media_type === item.media_type)));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Une erreur est survenue.");
    } finally {
      setBusy(null);
    }
  }

  const poster = (path?: string | null) => path ? "https://image.tmdb.org/t/p/w342" + path : null;

  if (!items.length) return <div className="recommend-empty"><h2>Tout est passé en revue !</h2><p>Tu as écarté toutes les suggestions affichées. De nouvelles découvertes arriveront avec tes prochaines notes et tes prochains visionnages.</p><Link className="recommend-cta" href="/bibliotheque">Retour à ma bibliothèque →</Link></div>;

  return <>
    <div className="recommend-grid">
      {items.map(item => {
        const title = item.title || item.name || "Sans titre";
        const type = item.media_type;
        const date = item.release_date || item.first_air_date;
        const img = poster(item.poster_path);
        const key = type + ":" + item.id;
        return <article className="recommend-card" key={key}>
          <Link className="recommend-card-link" href={`/titre/${type}/${item.id}`}>
            {img ? <img src={img} alt={`Affiche de ${title}`} loading="lazy" /> : <div className="poster-placeholder">CINÉMONDE</div>}
            <div><span className="result-type">{type === "movie" ? "FILM" : "SÉRIE"}</span><h2>{title}</h2><p>{date?.slice(0, 4) || "Date inconnue"}</p><p className="recommend-reason">{item.recommendationReason || "Une découverte sélectionnée pour vous"}</p></div>
          </Link>
          <button className="recommend-dismiss" type="button" disabled={busy === key} onClick={() => dismiss(item)}>
            {busy === key ? "Enregistrement…" : "Pas intéressé"}
          </button>
        </article>;
      })}
    </div>
    {message && <p className="recommend-error" role="status">{message}</p>}
  </>;
}
