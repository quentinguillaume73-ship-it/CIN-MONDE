import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getPersonalizedRecommendations,type PersonalizedRecommendation} from "@/lib/tmdb/client";
import RecommendationGrid from "./recommendation-grid";
type Saved={provider_id:number;media_type:"movie"|"tv";rating:number|null;status:string;title:string};
export default async function RecommendationsPage({searchParams}:{searchParams:Promise<{page?:string}>}){
 const params=await searchParams;
 const page=Math.min(20,Math.max(1,Number.parseInt(params.page||"1",10)||1));
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/connexion");
 const {data}=await supabase.from("library_items").select("provider_id,media_type,rating,status,title").eq("user_id",user.id);
 const {data:feedback}=await supabase.from("recommendation_feedback").select("provider_id,media_type").eq("user_id",user.id);
 const dismissed=new Set((feedback||[]).map((x:{provider_id:number;media_type:string})=>x.media_type+":"+x.provider_id));
 const saved=(data||[]) as Saved[];const seeds=[...saved].filter(x=>(x.status==="completed"||x.status==="watching")&&(x.rating===null||x.rating>=7)).sort((a,b)=>((b.rating??4)*2+(b.status==="completed"?3:b.status==="watching"?2:0))-((a.rating??4)*2+(a.status==="completed"?3:a.status==="watching"?2:0))).slice(0,8);

 const excludeMovies=saved.filter(x=>x.media_type==="movie").map(x=>x.provider_id);const excludeTv=saved.filter(x=>x.media_type==="tv").map(x=>x.provider_id);
 let recommendations:PersonalizedRecommendation[]=[];
 let recommendationError=false;
 try{recommendations=await getPersonalizedRecommendations(seeds,excludeMovies,excludeTv,page);recommendations=recommendations.filter(item=>!dismissed.has(item.media_type+":"+item.id))}
 catch(error){console.error("[CINEMONDE_RECOMMENDATIONS]",error);recommendationError=true;}
 const displayName=user.user_metadata?.display_name||user.email?.split("@")[0]||"Cinéphile";
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/bibliotheque">Ma bibliothèque</Link><Link href="/profil">Mon profil</Link><span>{displayName}</span></nav></header><section className="page-shell"><Link className="back-link" href="/">← Retour à l’accueil</Link><p className="eyebrow">VOTRE SÉLECTION PERSONNALISÉE</p><h1 className="page-title">Pour vous</h1><p className="library-intro">{saved.length?"Des suggestions construites à partir des films et séries de votre bibliothèque, en privilégiant les titres terminés, en cours et les mieux notés.":"Ajoutez quelques films ou séries à votre bibliothèque pour affiner vos recommandations."}</p>{!saved.length?<div className="recommend-empty"><h2>Votre prochaine découverte commence ici.</h2><p>Ajoutez des titres à votre bibliothèque pour que CINÉMONDE apprenne progressivement vos goûts.</p><Link className="recommend-cta" href="/recherche">Explorer le catalogue →</Link></div>:!recommendations.length?<div className="recommend-empty"><h2>{recommendationError?"Les recommandations sont momentanément indisponibles.":page>1?"Vous avez parcouru cette sélection.":"Nous affinons vos goûts."}</h2><p>{recommendationError?"Impossible de récupérer les suggestions pour le moment. Réessayez dans quelques instants.":page>1?"Il n'y a pas d'autres suggestions dans cette sélection. Revenez à la page précédente ou enrichissez votre bibliothèque pour découvrir d'autres titres.":dismissed.size?"Les titres que vous avez écartés ne seront plus proposés. De nouvelles suggestions arriveront avec vos prochaines notes et vos prochains visionnages.":"Les titres notés 7/10 ou plus sont privilégiés. Les titres sans note peuvent aussi servir de références de découverte."}</p>{page>1?<Link className="recommend-cta" href={page===2?"/recommandations":`/recommandations?page=${page-1}`}>← Sélection précédente</Link>:<Link className="recommend-cta" href="/bibliotheque">Enrichir ma bibliothèque →</Link>}</div>:<><RecommendationGrid key={page} initialItems={recommendations} page={page}/><p className="recommend-disclaimer">Suggestions issues des recommandations TMDB de vos titres enregistrés. Les œuvres déjà présentes dans votre bibliothèque sont exclues ; les titres terminés et les mieux notés pèsent davantage.</p></>}</section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>
}
