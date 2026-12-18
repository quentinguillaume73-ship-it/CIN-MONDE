import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getCatalogDetails} from "@/lib/tmdb/client";
import LibraryBrowser from "@/components/LibraryBrowser";
type LibraryItem={id:string;provider_id:number;title:string;media_type:"movie"|"tv";status:string;rating:number|null;release_date:string|null;poster_path:string|null;watched_minutes:number|null;runtime_minutes:number|null;episode_count:number|null;watch_count:number|null;is_public:boolean;is_favorite:boolean};
export default async function LibraryPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/connexion");
 const {data,error}=await supabase.from("library_items").select("id,provider_id,title,media_type,status,rating,release_date,poster_path,watched_minutes,runtime_minutes,episode_count,watch_count,is_public,is_favorite").eq("user_id",user.id).order("updated_at",{ascending:false});
 const raw=(data??[]) as LibraryItem[];
 const movieIds=raw.filter(item=>item.media_type==="movie").map(item=>item.id);
 const eventCounts=new Map<string,number>();
 if(movieIds.length){
  const {data:movieEvents}=await supabase.from("watch_events").select("library_item_id,units").eq("user_id",user.id).in("library_item_id",movieIds);
  for(const event of movieEvents||[])eventCounts.set(event.library_item_id,(eventCounts.get(event.library_item_id)||0)+Number(event.units||1));
 }
 const items=await Promise.all(raw.map(async item=>{
  if(item.media_type==="movie"){
   const realCount=eventCounts.get(item.id)||0;
   if(Number(item.watch_count||0)!==realCount||Number(item.watched_minutes||0)>(realCount*Number(item.runtime_minutes||0))){
    await supabase.from("library_items").update({watch_count:realCount,watched_minutes:realCount*Number(item.runtime_minutes||0)}).eq("id",item.id).eq("user_id",user.id);
    item={...item,watch_count:realCount,watched_minutes:realCount*Number(item.runtime_minutes||0)};
   }
  }
  if((item.runtime_minutes||0)>0)return item;
  const detail=await getCatalogDetails(item.media_type,item.provider_id).catch(()=>null);
  if(!detail)return item;
  const runtime=item.media_type==="movie"?(detail.runtime||0):(detail.episode_run_time?.[0]||0);
  const episodes=item.media_type==="tv"?(detail.number_of_episodes||0):0;
  if(runtime>0){const oldCount=Number(item.watch_count||0);const initialCount=item.media_type==="movie"?oldCount:(oldCount===0&&item.status==="completed"?episodes:oldCount);const watched=Number(item.watched_minutes||0)>0?Number(item.watched_minutes):(item.media_type==="movie"?0:runtime*initialCount);
   await supabase.from("library_items").update({runtime_minutes:runtime,episode_count:episodes,watch_count:initialCount,watched_minutes:watched}).eq("id",item.id).eq("user_id",user.id);
   return {...item,runtime_minutes:runtime,episode_count:episodes,watch_count:initialCount,watched_minutes:watched};
  }
  return {...item,episode_count:episodes};
 }));
 const displayName=user.user_metadata?.display_name||user.email||"Cinéphile";
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/profil">Mon profil</Link><span>{displayName}</span><form action="/auth/deconnexion" method="post"><button className="text-button" type="submit">Déconnexion</button></form></nav></header><section className="page-shell"><p className="eyebrow">VOTRE ESPACE PERSONNEL</p><h1 className="page-title">Ma bibliothèque</h1><p className="library-intro">Votre collection personnelle, synchronisée avec votre compte.</p>{error&&<p className="auth-message">Impossible de charger la bibliothèque pour le moment. Réessaie dans quelques instants.</p>}<LibraryBrowser items={items}/><div className="library-note"><strong>Comptabilisation automatique :</strong><br/>＋ Film vu ajoute la durée du film. ＋ Épisode vu ajoute la durée d&apos;un épisode. Le bouton ↶ permet d’annuler le dernier ajout.</div></section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>
}
