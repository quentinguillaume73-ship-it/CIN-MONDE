import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getCatalogDetails,getRecommendations,type CatalogItem} from "@/lib/tmdb/client";
type Saved={provider_id:number;media_type:"movie"|"tv";rating:number|null;status:string};
export default async function RecommendationsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/connexion");
 const {data}=await supabase.from("library_items").select("provider_id,media_type,rating,status").eq("user_id",user.id);
 const saved=(data||[]) as Saved[];const seeds=[...saved].sort((a,b)=>(b.rating||0)-(a.rating||0)).slice(0,10);
 const details=await Promise.all(seeds.map(x=>getCatalogDetails(x.media_type,x.provider_id).catch(()=>null)));
 const genres=[...new Set(details.flatMap(x=>x?.genres?.map(g=>g.id)||[]))];
 const excludeMovies=saved.filter(x=>x.media_type==="movie").map(x=>x.provider_id);const excludeTv=saved.filter(x=>x.media_type==="tv").map(x=>x.provider_id);
 let recommendations:CatalogItem[]=[];
 try{recommendations=await getRecommendations(genres,excludeMovies,excludeTv)}catch{}
 const displayName=user.user_metadata?.display_name||user.email?.split("@")[0]||"Cinéphile";
 const poster=(path?:string|null)=>path?`https://image.tmdb.org/t/p/w342${path}`:null;
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/bibliotheque">Ma bibliothèque</Link><Link href="/profil">Mon profil</Link><span>{displayName}</span></nav></header><section className="page-shell"><Link className="back-link" href="/">← Retour à l’accueil</Link><p className="eyebrow">VOTRE SÉLECTION PERSONNALISÉE</p><h1 className="page-title">Pour vous</h1><p className="library-intro">{genres.length?"Des films et séries choisis à partir des genres présents dans votre bibliothèque.":"Ajoutez quelques films ou séries à votre bibliothèque pour affiner vos recommandations."}</p>{!saved.length?<div className="recommend-empty"><h2>Votre prochaine découverte commence ici.</h2><p>Ajoutez des titres à votre bibliothèque pour que CINÉMONDE apprenne progressivement vos goûts.</p><Link className="recommend-cta" href="/recherche">Explorer le catalogue →</Link></div>:!recommendations.length?<p className="notice">Nous n’avons pas trouvé de recommandations pour le moment. Ajoutez davantage de titres et réessayez.</p>:<><div className="recommend-grid">{recommendations.map(item=>{const title=item.title||item.name||"Sans titre";const type=item.media_type;const date=item.release_date||item.first_air_date;const img=poster(item.poster_path);return <Link className="recommend-card" href={`/titre/${type}/${item.id}`} key={type+item.id}>{img?<img src={img} alt={`Affiche de ${title}`} loading="lazy"/>:<div className="poster-placeholder">CINÉMONDE</div>}<div><span className="result-type">{type==="movie"?"FILM":"SÉRIE"}</span><h2>{title}</h2><p>{date?.slice(0,4)||"Date inconnue"}</p></div></Link>})}</div><p className="recommend-disclaimer">Suggestions basées sur les genres de votre bibliothèque et la popularité des titres. Elles s’affineront avec vos notes et votre activité.</p></>}</section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>
}
