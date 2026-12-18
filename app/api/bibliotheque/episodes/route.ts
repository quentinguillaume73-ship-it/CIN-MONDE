import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

async function context(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();return{supabase,user};}
async function tmdb<T>(path:string):Promise<T>{const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("Catalogue indisponible.");const response=await fetch("https://api.themoviedb.org/3/"+path+"?language=fr-FR",{headers:{Authorization:"Bearer "+token,accept:"application/json"},next:{revalidate:3600}});if(!response.ok)throw new Error("Impossible de charger les épisodes depuis TMDB.");return response.json() as Promise<T>;}
type Show={id:number;number_of_seasons:number;episode_run_time?:number[];seasons:{season_number:number;name:string;episode_count:number;air_date?:string|null}[]};
type Season={id:number;season_number:number;name:string;episodes:{id:number;episode_number:number;name:string;runtime?:number|null;air_date?:string|null}[]};
export async function GET(request:Request){
 const{supabase,user}=await context();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 const id=new URL(request.url).searchParams.get("id");if(!id)return NextResponse.json({error:"Identifiant manquant."},{status:400});
 const {data:item,error}=await supabase.from("library_items").select("id,provider_id,title,media_type,runtime_minutes,episode_count").eq("id",id).eq("user_id",user.id).maybeSingle();
 if(error||!item)return NextResponse.json({error:"Série introuvable."},{status:404});if(item.media_type!=="tv")return NextResponse.json({error:"Ce titre n'est pas une série."},{status:400});
 try{
  const show=await tmdb<Show>("tv/"+item.provider_id);
  const seasons=await Promise.all(show.seasons.filter(s=>s.season_number>=0).slice(0,40).map(async s=>{
   const detail=await tmdb<Season>("tv/"+item.provider_id+"/season/"+s.season_number);
   return {...s,episodes:detail.episodes.map(ep=>({id:ep.id,episode_number:ep.episode_number,name:ep.name,runtime_minutes:ep.runtime||show.episode_run_time?.[0]||item.runtime_minutes||0,air_date:ep.air_date||null}))};
  }));
  const {data:progress,error:progressError}=await supabase.from("library_episodes").select("episode_id,status,watched_at").eq("user_id",user.id).eq("library_item_id",id);
  if(progressError)throw new Error("Impossible de lire la progression des épisodes. Applique la migration SQL épisodes.");
  const byId=new Map((progress||[]).map(p=>[p.episode_id,p]));
  return NextResponse.json({seasons:seasons.map(s=>({...s,episodes:s.episodes.map(ep=>({...ep,status:byId.get(ep.id)?.status||"watchlist",watched_at:byId.get(ep.id)?.watched_at||null}))}))});
 }catch(error){console.error("[CINEMONDE_EPISODES_GET]",error);return NextResponse.json({error:error instanceof Error?error.message:"Chargement des épisodes impossible."},{status:503});}
}
export async function PATCH(request:Request){
 const{supabase,user}=await context();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:Record<string,unknown>;try{body=await request.json()}catch{return NextResponse.json({error:"Requête invalide."},{status:400})}
 const id=typeof body.id==="string"?body.id:"";const episodeId=Number(body.episodeId);const seasonNumber=Number(body.seasonNumber);const episodeNumber=Number(body.episodeNumber);const name=typeof body.name==="string"?body.name.trim():"";const runtime=Number(body.runtimeMinutes);const status=body.status;
 if(!id||!Number.isSafeInteger(episodeId)||episodeId<=0||!Number.isSafeInteger(seasonNumber)||seasonNumber<0||!Number.isSafeInteger(episodeNumber)||episodeNumber<0||!name||name.length>300||!Number.isSafeInteger(runtime)||runtime<0||runtime>1000||!["watchlist","watching","completed"].includes(String(status)))return NextResponse.json({error:"Données d'épisode invalides."},{status:400});
 const {data:item,error:itemError}=await supabase.from("library_items").select("id,title,media_type,runtime_minutes,episode_count").eq("id",id).eq("user_id",user.id).maybeSingle();
 if(itemError||!item||item.media_type!=="tv")return NextResponse.json({error:"Série introuvable."},{status:404});
 const {data:old,error:oldError}=await supabase.from("library_episodes").select("status").eq("user_id",user.id).eq("library_item_id",id).eq("episode_id",episodeId).maybeSingle();
 if(oldError)return NextResponse.json({error:"Lecture de la progression impossible. Applique la migration épisodes."},{status:500});
 const now=new Date().toISOString();const watchedAt=status==="completed"?(old?.status==="completed"?undefined:now):null;
 const row={user_id:user.id,library_item_id:id,episode_id:episodeId,season_number:seasonNumber,episode_number:episodeNumber,episode_name:name,runtime_minutes:runtime,status,watched_at:watchedAt??(status==="completed"?now:null),updated_at:now};
 const {error:saveError}=await supabase.from("library_episodes").upsert(row,{onConflict:"user_id,library_item_id,episode_id"});
 if(saveError){console.error("[CINEMONDE_EPISODE_SAVE]",saveError);return NextResponse.json({error:"Impossible d'enregistrer l'épisode. Vérifie la migration SQL."},{status:500})}
 if(status==="completed"&&old?.status!=="completed"){
  const {error:eventError}=await supabase.from("watch_events").insert({user_id:user.id,library_item_id:id,media_type:"tv",title:item.title,units:1,minutes:runtime,episode_id:episodeId,event_type:"watch",watched_at:now});
  if(eventError){console.error("[CINEMONDE_EPISODE_EVENT]",eventError);return NextResponse.json({error:"L'épisode est enregistré mais son historique n'a pas pu être créé."},{status:500})}
 }else if(status!=="completed"&&old?.status==="completed"){
  const {error:eventDeleteError}=await supabase.from("watch_events").delete().eq("user_id",user.id).eq("library_item_id",id).eq("episode_id",episodeId);
  if(eventDeleteError)return NextResponse.json({error:"Statut modifié, mais suppression de l'événement impossible."},{status:500});
 }
 if(status==="completed"&&Array.isArray(body.remainingEpisodes)){
  const remaining=(body.remainingEpisodes as Record<string,unknown>[]).filter(ep=>Number.isSafeInteger(Number(ep.episodeId))&&Number(ep.episodeId)>0&&Number.isSafeInteger(Number(ep.seasonNumber))&&Number(ep.seasonNumber)>=0&&Number.isSafeInteger(Number(ep.episodeNumber))&&Number(ep.episodeNumber)>0&&typeof ep.name==="string").map(ep=>({user_id:user.id,library_item_id:id,episode_id:Number(ep.episodeId),season_number:Number(ep.seasonNumber),episode_number:Number(ep.episodeNumber),episode_name:String(ep.name).slice(0,300),runtime_minutes:Math.max(0,Number(ep.runtimeMinutes)||0),status:"watching",watched_at:null,updated_at:now}));
  if(remaining.length){const {error:startError}=await supabase.from("library_episodes").upsert(remaining,{onConflict:"user_id,library_item_id,episode_id",ignoreDuplicates:true});if(startError)console.error("[CINEMONDE_START_REMAINING]",startError);}
 }
 const {data:completed,error:countError}=await supabase.from("library_episodes").select("runtime_minutes").eq("user_id",user.id).eq("library_item_id",id).eq("status","completed");
 if(countError)return NextResponse.json({error:"Progression enregistrée, mais calcul du total impossible."},{status:500});
 const count=completed?.length||0;const minutes=(completed||[]).reduce((sum,e)=>sum+Number(e.runtime_minutes||0),0);

 const {error:updateError}=await supabase.from("library_items").update({watch_count:count,watched_minutes:minutes,status:count===0?"watchlist":Number(item.episode_count||0)>0&&count>=Number(item.episode_count)?"completed":"watching",updated_at:now}).eq("id",id).eq("user_id",user.id);
 if(updateError)console.error("[CINEMONDE_EPISODE_TOTALS]",updateError);
 return NextResponse.json({success:true,completedEpisodes:count,watchedMinutes:minutes});
}
