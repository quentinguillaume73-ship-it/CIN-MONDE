import Link from "next/link";

const statuses = [
  { title: "À voir", key: "watchlist", description: "Les films et séries que vous souhaitez découvrir." },
  { title: "En cours", key: "watching", description: "Vos visionnages actuellement en cours." },
  { title: "Terminés", key: "completed", description: "Votre historique de films et séries terminés." },
  { title: "En pause", key: "paused", description: "Les titres que vous avez mis de côté." },
  { title: "Abandonnés", key: "dropped", description: "Les titres que vous ne souhaitez pas poursuivre." },
];

export default function LibraryPage() {
  return (
    <main className="shell">
      <header className="topbar">
        <Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link>
        <Link className="back-link" href="/">← Accueil</Link>
      </header>
      <section className="page-shell">
        <p className="eyebrow">VOTRE ESPACE PERSONNEL</p>
        <h1 className="page-title">Ma bibliothèque</h1>
        <p className="library-intro">Retrouvez ici vos films et séries : ceux que vous voulez voir, ceux que vous regardez et ceux que vous avez terminés. Votre collection sera synchronisée entre vos appareils après connexion.</p>
        <div className="status-grid">
          {statuses.map((status) => (
            <article className="status-card" key={status.key}>
              <h2>{status.title}</h2>
              <p>{status.description}</p>
            </article>
          ))}
        </div>
        <div className="library-note">
          <strong>La bibliothèque arrive par étapes.</strong><br />
          La structure de données est préparée pour associer votre collection à votre compte et la protéger. La prochaine étape sera la connexion sécurisée et l’enregistrement réel de vos titres.
        </div>
      </section>
      <footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer>
    </main>
  );
}
