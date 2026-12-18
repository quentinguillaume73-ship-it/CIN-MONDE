import Link from "next/link";

export const metadata = { title: "Mentions légales — CINÉMONDE", description: "Mentions légales du site CINÉMONDE." };

export default function MentionsLegalesPage() {
  return <main className="shell">
    <header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><Link className="back-link" href="/">← Accueil</Link></header>
    <section className="page-shell" style={{maxWidth:820, paddingTop:32, paddingBottom:64}}>
      <p className="eyebrow">INFORMATIONS JURIDIQUES</p><h1 className="page-title">Mentions légales</h1>
      <p className="library-intro">Dernière mise à jour : 18 décembre 2026.</p>
      <div className="detail-extra">
        <h2>Éditeur du site</h2>
        <p className="detail-credit"><strong>QUENTINGUILL</strong>, nom commercial de Quentin Jason Jessy GUILLAUME, entrepreneur individuel (micro-entrepreneur).<br/>SIREN : 835 386 806<br/>SIRET : 835 386 806 00029<br/>Adresse de l’établissement : Bâtiment A, appartement A106, 4 rue de la Clef des Champs, 77700 Magny-le-Hongre, France.<br/>Courriel : <a href="mailto:contact@quentinstream.fr">contact@quentinstream.fr</a><br/>Téléphone : <a href="tel:+33777057052">07 77 05 70 52</a></p>
      </div>
      <div className="detail-extra">
        <h2>Directeur de la publication</h2><p className="detail-credit">Quentin Jason Jessy GUILLAUME, en qualité d’éditeur du site.</p>
      </div>
      <div className="detail-extra">
        <h2>Hébergement</h2><p className="detail-credit"><strong>Vercel Inc.</strong><br/>440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis.<br/>Site : <a href="https://vercel.com" target="_blank" rel="noreferrer">vercel.com</a> · Contact : <a href="mailto:privacy@vercel.com">privacy@vercel.com</a>.</p>
      </div>
      <div className="detail-extra">
        <h2>Services tiers</h2><p className="detail-credit">CINÉMONDE utilise les services de Supabase pour l’authentification et le stockage des données de compte, ainsi que l’API de The Movie Database (TMDB) pour les informations du catalogue. Ces services sont exploités selon leurs propres conditions et politiques.</p>
      </div>
      <div className="detail-extra">
        <h2>Propriété intellectuelle</h2><p className="detail-credit">La structure, les textes et les éléments propres à CINÉMONDE sont protégés par les règles applicables de propriété intellectuelle. Les affiches, images et données relatives aux films et séries peuvent appartenir à leurs ayants droit ou fournisseurs respectifs. Leur présence sur CINÉMONDE ne transfère aucun droit de propriété à l’éditeur.</p>
      </div>
      <div className="detail-extra">
        <h2>Crédits du catalogue</h2><p className="detail-credit">Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB. <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">The Movie Database (TMDB)</a>.</p>
      </div>
      <p className="quiet">Pour toute question relative au site : <a href="mailto:contact@quentinstream.fr">contact@quentinstream.fr</a>.</p>
    </section>
    <footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span><Link href="/confidentialite">Confidentialité</Link> · <Link href="/conditions">Conditions d’utilisation</Link></span></footer>
  </main>;
}
