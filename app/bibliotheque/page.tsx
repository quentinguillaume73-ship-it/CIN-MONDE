import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getCatalogDetails} from "@/lib/tmdb/client";
import LibraryItemActions from "@/components/LibraryItemActions";
const statuses=[{title:"À voir",key:"watchlist",description:"Les films et séries que vous souhaitez découvrir."},{title:"En cours",key:"watching",description:"Vos visionnages actuellement en cours."},{title:"Terminés",key:"completed",description:"Votre historique de films et séries terminés."},{title:"En pause",key:"paused",description:"Les titres que vous avez mis de côté."},{title:"Abandonnés",key:"dropped",description:"Les titres que vous ne souhaitez pas poursuivre."}] as const;
type LibraryItem={id:string;provider_id:number;title:string;media_type:"movie"|"tv";status:string;rating:number|null;release_date:string|null;watched_minutes:number|null;runtime_minutes:number|null;episode_count:number|null;watch_count:number|null};
export default async function LibraryPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/connexion");
 const {data,error}=await supabase.from("library_items").select("id,provider_id,title,media_type,status,rating,release_date,watched_minutes,runtime_minutes,episode_count,watch_count").eq("user_id",user.id).order("updated_at",{ascending:false});
 const raw=(data??[]) as LibraryItem[];
 const items=await Promise.all(raw.map(async item=>{
  if((item.runtime_minutes||0)>0)return item;
  const detail=await getCatalogDetails(item.media_type,item.provider_id).catch(()=>null);
  if(!detail)return item;
  const runtime=item.media_type==="movie"?(detail.runtime||0):(detail.episode_run_time?.[0]||0);
  const episodes=item.media_type==="tv"?(detail.number_of_episodes||0):0;
  if(runtime>0){const oldCount=Number(item.watch_count||0);const initialCount=oldCount===0&&item.status==="completed"?(item.media_type==="movie"?1:episodes):oldCount;const watched=Number(item.watched_minutes||0)>0?Number(item.watched_minutes):runtime*initialCount;
   await supabase.from("library_items").update({runtime_minutes:runtime,episode_count:episodes,watch_count:initialCount,watched_minutes:watched}).eq("id",item.id).eq("user_id",user.id);
   return {...item,runtime_minutes:runtime,episode_count:episodes,watch_count:initialCount,watched_minutes:watched};
  }
  return {...item,episode_count:episodes};
 }));
 const displayName=user.user_metadata?.display_name||user.email||"Cinéphile";
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/profil">Mon profil</Link><span>{displayName}</span><form action="/auth/deconnexion" method="post"><button className="text-button" type="submit">Déconnexion</button></form></nav></header><section className="page-shell"><p className="eyebrow">VOTRE ESPACE PERSONNEL</p><h1 className="page-title">Ma bibliothèque</h1><p className="library-intro">Votre collection personnelle, synchronisée avec votre compte.</p>{error&&<p className="auth-message">Impossible de charger la bibliothèque pour le moment. Réessaie dans quelques instants.</p>}<div className="status-grid">{statuses.map(status=>{const group=items.filter(item=>item.status===status.key);return <section className="status-card" key={status.key}><div className="status-heading"><h2>{status.title}</h2><span>{group.length}</span></div><p>{status.description}</p>{group.length>0?<ul className="library-items">{group.map(item=><li key={item.id}><span className="library-item-title">{item.title}</span><small>{item.media_type==="movie"?"Film":"Série"}{item.release_date?` · ${item.release_date.slice(0,4)}`:""}{item.rating!==null?` · ★ ${item.rating}/10`:""} · ${item.watched_minutes||0} min visionnées</small><LibraryItemActions id={item.id} status={item.status} mediaType={item.media_type} runtimeMinutes={item.runtime_minutes||0} episodeCount={item.episode_count||0} watchCount={item.watch_count||0}/></li>)}</ul>:<p className="empty-status">Aucun titre pour le moment.</p>}</section>})}</div><div className="library-note"><strong>Comptabilisation automatique :</strong><br/>＋ Film vu ajoute la durée du film. ＋ Épisode vu ajoute la durée d&apos;un épisode. ＋ Série revue ajoute une saison complète ou toute la série selon les données TMDB disponibles.</div></section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>
}
