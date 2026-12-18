import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import LibraryBrowser from "@/components/LibraryBrowser";
type Item={id:string;title:string;media_type:"movie"|"tv";status:string;release_date:string|null;poster_path:string|null;watched_minutes:number|null;runtime_minutes:number|null;episode_count:number|null;watch_count:number|null;rating:number|null;is_public:boolean;is_favorite:boolean};
export default async function FavoritesPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/connexion");
 const {data,error}=await supabase.from("library_items").select("id,title,media_type,status,release_date,poster_path,watched_minutes,runtime_minutes,episode_count,watch_count,rating,is_public,is_favorite").eq("user_id",user.id).eq("is_favorite",true).order("updated_at",{ascending:false});
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/bibliotheque">Ma bibliothèque</Link><Link href="/profil">Mon profil</Link></nav></header><section className="page-shell"><Link className="back-link" href="/">← Accueil</Link><p className="eyebrow">VOTRE SÉLECTION PERSONNELLE</p><h1 className="page-title">Mes favoris</h1><p className="library-intro">Les films et séries que vous souhaitez retrouver en un instant.</p>{error?<p className="auth-message">Impossible de charger vos favoris. Vérifiez que la migration de favoris a été appliquée.</p>:<LibraryBrowser items={(data||[]) as Item[]}/>}</section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>;
}
