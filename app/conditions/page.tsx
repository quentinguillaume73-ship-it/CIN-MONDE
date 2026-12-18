import Link from "next/link";

export const metadata = { title: "Conditions d’utilisation — CINÉMONDE", description: "Conditions d’utilisation du service CINÉMONDE." };

export default function ConditionsPage() {
  return <main className="shell">
    <header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><Link className="back-link" href="/">← Accueil</Link></header>
    <section className="page-shell" style={{maxWidth:820, paddingTop:32, paddingBottom:64}}>
      <p className="eyebrow">UTILISER CINÉMONDE</p><h1 className="page-title">Conditions d’utilisation</h1>
      <p className="library-intro">Dernière mise à jour : 18 décembre 2026.</p>
      <div className="detail-extra"><h2>Objet du service</h2><p className="detail-credit">CINÉMONDE est un service de découverte de films et séries permettant notamment de consulter un catalogue, créer une bibliothèque personnelle, suivre ses visionnages et, si l’utilisateur le souhaite, participer à des fonctions communautaires.</p></div>
      <div className="detail-extra"><h2>Compte utilisateur</h2><p className="detail-credit">Certaines fonctions nécessitent un compte. Vous devez fournir une adresse e-mail valide, protéger vos identifiants et maintenir les informations de votre compte à jour. Vous êtes responsable des actions réalisées depuis votre compte.</p></div>
      <div className="detail-extra"><h2>Comportement et contenus</h2><p className="detail-credit">Vous vous engagez à ne pas publier de contenu illicite, injurieux, diffamatoire, discriminatoire, portant atteinte aux droits de tiers ou à la sécurité du service. L’éditeur peut retirer un contenu manifestement illicite ou suspendre un compte en cas d’abus ou de risque pour le service.</p></div>
      <div className="detail-extra"><h2>Contenus publics</h2><p className="detail-credit">Vous restez responsable des informations et contenus que vous publiez. Vérifiez les paramètres de confidentialité avant de rendre un profil, une collection ou un élément de bibliothèque public.</p></div>
      <div className="detail-extra"><h2>Disponibilité</h2><p className="detail-credit">Le service est fourni dans la mesure du possible. Des interruptions peuvent survenir pour maintenance, évolution, incident technique ou indisponibilité de prestataires externes. Le catalogue et les informations de disponibilité peuvent être incomplets ou évoluer.</p></div>
      <div className="detail-extra"><h2>Propriété intellectuelle et catalogue</h2><p className="detail-credit">Les marques, images et données de films et séries appartiennent à leurs titulaires respectifs. Les données du catalogue sont notamment fournies par TMDB ; CINÉMONDE n’est ni approuvé ni certifié par TMDB.</p></div>
      <div className="detail-extra"><h2>Contact</h2><p className="detail-credit">Pour toute question : <a href="mailto:contact@quentinstream.fr">contact@quentinstream.fr</a>.</p></div>
    </section>
    <footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span><Link href="/mentions-legales">Mentions légales</Link> · <Link href="/confidentialite">Confidentialité</Link></span></footer>
  </main>;
}
