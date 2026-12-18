import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
const allowedStatuses=["watchlist","watching","completed","paused","dropped"];
const validId=(value:unknown):value is string=>typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
async function authenticatedClient(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();return{supabase,user};}
export async function POST(request:Request){
 const{supabase,user}=await authenticatedClient();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Requête invalide."},{status:400})}
 const value=body as Record<string,unknown>;const providerId=Number(value.providerId);const mediaType=value.mediaType;const title=typeof value.title==="string"?value.title.trim():"";const status=value.status;
 if(!Number.isSafeInteger(providerId)||providerId<1||!["movie","tv"].includes(String(mediaType))||!title||title.length>300||!allowedStatuses.includes(String(status)))return NextResponse.json({error:"Informations de titre invalides."},{status:400});
 const releaseDate=typeof value.releaseDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value.releaseDate)?value.releaseDate:null;const posterPath=typeof value.posterPath==="string"?value.posterPath:null;const runtime=Number(value.runtimeMinutes);const runtimeMinutes=Number.isSafeInteger(runtime)&&runtime>0&&runtime<=100000?runtime:0;const episodeCount=Number(value.episodeCount);const episodes=mediaType==="tv"&&Number.isSafeInteger(episodeCount)&&episodeCount>0&&episodeCount<=100000?episodeCount:0;
 const {error}=await supabase.from("library_items").upsert({user_id:user.id,provider:"tmdb",provider_id:providerId,media_type:mediaType,title,poster_path:posterPath,release_date:releaseDate,status,runtime_minutes:runtimeMinutes,episode_count:episodes,watch_count:status==="completed"?(mediaType==="tv"?episodes:1):0,watched_minutes:status==="completed"?runtimeMinutes*(mediaType==="tv"?episodes:1):0,updated_at:new Date().toISOString()},{onConflict:"user_id,provider,provider_id,media_type"});
 if(error){console.error("[CINEMONDE_LIBRARY_UPSERT]",error);return NextResponse.json({error:"La sauvegarde a échoué."},{status:500})}return NextResponse.json({success:true});
}
export async function PATCH(request:Request){
 const{supabase,user}=await authenticatedClient();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Requête invalide."},{status:400})}
 const value=body as Record<string,unknown>;if(!validId(value.id))return NextResponse.json({error:"Identifiant invalide."},{status:400});
 const {data:current,error:readError}=await supabase.from("library_items").select("status,title,watched_minutes,watch_count,runtime_minutes,episode_count,media_type").eq("id",value.id).eq("user_id",user.id).maybeSingle();
 if(readError){console.error("[CINEMONDE_LIBRARY_READ]",readError);return NextResponse.json({error:"Lecture impossible."},{status:500})}if(!current)return NextResponse.json({error:"Titre introuvable."},{status:404});
 const updates:Record<string,unknown>={updated_at:new Date().toISOString()};
 if(value.status!==undefined){
  if(!allowedStatuses.includes(String(value.status)))return NextResponse.json({error:"Statut invalide."},{status:400});
  updates.status=value.status;
  if(value.status==="completed"&&current.media_type==="movie"&&Number(current.watch_count||0)===0){
   const runtime=Number(current.runtime_minutes||0);
   if(runtime>0){
    const {error:eventError}=await supabase.from("watch_events").insert({user_id:user.id,library_item_id:value.id,media_type:"movie",title:current.title,units:1,minutes:runtime,event_type:"watch"});
    if(eventError){console.error("[CINEMONDE_MOVIE_STATUS_EVENT]",eventError);return NextResponse.json({error:"Le statut n'a pas pu être ajouté à l'historique."},{status:500})}
    updates.watch_count=Number(current.watch_count||0)+1;
    updates.watched_minutes=Number(current.watched_minutes||0)+runtime;
   }
  }
 }
 if(value.isPublic!==undefined){if(typeof value.isPublic!=="boolean")return NextResponse.json({error:"Visibilité invalide."},{status:400});updates.is_public=value.isPublic}
 if(value.isFavorite!==undefined){if(typeof value.isFavorite!=="boolean")return NextResponse.json({error:"Favori invalide."},{status:400});updates.is_favorite=value.isFavorite}
 if(value.rating!==undefined){const rating=value.rating===null?null:Number(value.rating);if(rating!==null&&(!Number.isFinite(rating)||rating<0||rating>10||Math.round(rating*2)!==rating*2))return NextResponse.json({error:"La note doit être comprise entre 0 et 10, par demi-point."},{status:400});updates.rating=rating}
 if(value.runtimeMinutes!==undefined){const n=Number(value.runtimeMinutes);if(!Number.isSafeInteger(n)||n<0||n>100000)return NextResponse.json({error:"Durée invalide."},{status:400});updates.runtime_minutes=n}
 if(value.episodeCount!==undefined){const n=Number(value.episodeCount);if(!Number.isSafeInteger(n)||n<0||n>100000)return NextResponse.json({error:"Nombre d’épisodes invalide."},{status:400});updates.episode_count=n}
 if(value.undoWatchUnits!==undefined){
  const units=Number(value.undoWatchUnits);if(!Number.isSafeInteger(units)||units<1||units>100000)return NextResponse.json({error:"Quantité invalide."},{status:400});
  const oldCount=Number(current.watch_count||0);const oldMinutes=Number(current.watched_minutes||0);const runtime=Number(current.runtime_minutes||0);
  if(oldCount<units||runtime<1)return NextResponse.json({error:"Aucun visionnage à annuler."},{status:400});
  const {data:latestEvents,error:eventReadError}=await supabase.from("watch_events").select("id,minutes").eq("library_item_id",value.id).eq("user_id",user.id).order("watched_at",{ascending:false}).limit(units);
  if(eventReadError){console.error("[CINEMONDE_WATCH_EVENT_READ]",eventReadError);return NextResponse.json({error:"Historique de visionnage indisponible. Applique la migration SQL."},{status:500})}
  if(!latestEvents||latestEvents.length<units)return NextResponse.json({error:"Aucun événement récent à annuler dans le nouvel historique."},{status:409});
  const eventIds=latestEvents.map((event)=>event.id);
  const {error:eventDeleteError}=await supabase.from("watch_events").delete().in("id",eventIds).eq("user_id",user.id);
  if(eventDeleteError){console.error("[CINEMONDE_WATCH_EVENT_DELETE]",eventDeleteError);return NextResponse.json({error:"Impossible d’annuler l’événement."},{status:500})}
  updates.watch_count=oldCount-units;updates.watched_minutes=Math.max(0,oldMinutes-runtime*units);
 }
 if(value.addWatchUnits!==undefined){
  const units=Number(value.addWatchUnits);if(!Number.isSafeInteger(units)||units<1||units>100000)return NextResponse.json({error:"Quantité de visionnage invalide."},{status:400});
  const runtime=Number(value.runtimeMinutes??current.runtime_minutes??0);if(!Number.isSafeInteger(runtime)||runtime<1)return NextResponse.json({error:"Durée indisponible pour ce titre."},{status:400});
  const count=Number(current.watch_count||0)+units;const watched=Number(current.watched_minutes||0)+runtime*units;if(count>1000000||watched>1000000)return NextResponse.json({error:"Limite de suivi atteinte."},{status:400});
  const eventRows=Array.from({length:units},()=>({user_id:user.id,library_item_id:value.id,media_type:current.media_type,title:current.title,units:1,minutes:runtime,event_type:units>1?"rewatch":"watch"}));
  const {error:eventError}=await supabase.from("watch_events").insert(eventRows);
  if(eventError){console.error("[CINEMONDE_WATCH_EVENT_INSERT]",eventError);return NextResponse.json({error:"Impossible d’enregistrer l’historique. Applique la migration SQL."},{status:500})}
  updates.runtime_minutes=runtime;updates.watch_count=count;updates.watched_minutes=watched;
 }
 const {error}=await supabase.from("library_items").update(updates).eq("id",value.id).eq("user_id",user.id);
 if(error){console.error("[CINEMONDE_LIBRARY_UPDATE]",error);return NextResponse.json({error:"La modification a échoué."},{status:500})}return NextResponse.json({success:true});
}
export async function DELETE(request:Request){
 const{supabase,user}=await authenticatedClient();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Requête invalide."},{status:400})}
 const value=body as Record<string,unknown>;if(!validId(value.id))return NextResponse.json({error:"Identifiant invalide."},{status:400});
 const {data,error}=await supabase.from("library_items").delete().eq("id",value.id).eq("user_id",user.id).select("id").maybeSingle();
 if(error){console.error("[CINEMONDE_LIBRARY_DELETE]",error);return NextResponse.json({error:"La suppression a échoué."},{status:500})}if(!data)return NextResponse.json({error:"Titre introuvable."},{status:404});return NextResponse.json({success:true});
}
