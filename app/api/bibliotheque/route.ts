import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
const allowedStatuses = ["watchlist", "watching", "completed", "paused", "dropped"];
const validId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
async function authenticatedClient() { const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); return { supabase, user }; }
export async function POST(request: Request) {
 const {supabase,user}=await authenticatedClient(); if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:unknown; try{body=await request.json()}catch{return NextResponse.json({error:"Requête invalide."},{status:400})}
 const value=body as Record<string,unknown>; const providerId=Number(value.providerId); const mediaType=value.mediaType; const title=typeof value.title==="string"?value.title.trim():""; const status=value.status;
 if(!Number.isSafeInteger(providerId)||providerId<1||!["movie","tv"].includes(String(mediaType))||!title||title.length>300||!allowedStatuses.includes(String(status)))return NextResponse.json({error:"Informations de titre invalides."},{status:400});
 const releaseDate=typeof value.releaseDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value.releaseDate)?value.releaseDate:null;
 const posterPath=typeof value.posterPath==="string"?value.posterPath:null; const runtime=Number(value.runtimeMinutes); const runtimeMinutes=Number.isSafeInteger(runtime)&&runtime>0&&runtime<=100000?runtime:0;
 const {error}=await supabase.from("library_items").upsert({user_id:user.id,provider:"tmdb",provider_id:providerId,media_type:mediaType,title,poster_path:posterPath,release_date:releaseDate,status,runtime_minutes:runtimeMinutes,watched_minutes:status==="completed"?runtimeMinutes:0,updated_at:new Date().toISOString()},{onConflict:"user_id,provider,provider_id,media_type"});
 if(error){console.error("[CINEMONDE_LIBRARY_UPSERT]",{code:error.code,message:error.message,details:error.details,hint:error.hint});return NextResponse.json({error:"La sauvegarde a échoué. Vérifiez la configuration de la base."},{status:500})}
 return NextResponse.json({success:true});
}
export async function PATCH(request:Request) {
 const {supabase,user}=await authenticatedClient();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Requête invalide."},{status:400})}
 const value=body as Record<string,unknown>;if(!validId(value.id))return NextResponse.json({error:"Identifiant invalide."},{status:400});
 const updates:Record<string,unknown>={updated_at:new Date().toISOString()};
 if(value.status!==undefined){if(!allowedStatuses.includes(String(value.status)))return NextResponse.json({error:"Statut invalide."},{status:400});updates.status=value.status}
 if(value.watchedMinutes!==undefined){const minutes=Number(value.watchedMinutes);if(!Number.isSafeInteger(minutes)||minutes<0||minutes>1000000)return NextResponse.json({error:"Durée invalide (0 à 1 000 000 minutes)."},{status:400});updates.watched_minutes=minutes}
 if(Object.keys(updates).length===1)return NextResponse.json({error:"Aucune modification fournie."},{status:400});
 const {data,error}=await supabase.from("library_items").update(updates).eq("id",value.id).eq("user_id",user.id).select("id").maybeSingle();
 if(error){console.error("[CINEMONDE_LIBRARY_UPDATE]",error);return NextResponse.json({error:"La modification a échoué."},{status:500})}
 if(!data)return NextResponse.json({error:"Titre introuvable dans votre bibliothèque."},{status:404});return NextResponse.json({success:true});
}
export async function DELETE(request:Request) {
 const {supabase,user}=await authenticatedClient();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Requête invalide."},{status:400})}
 const value=body as Record<string,unknown>;if(!validId(value.id))return NextResponse.json({error:"Identifiant invalide."},{status:400});
 const {data,error}=await supabase.from("library_items").delete().eq("id",value.id).eq("user_id",user.id).select("id").maybeSingle();
 if(error){console.error("[CINEMONDE_LIBRARY_DELETE]",error);return NextResponse.json({error:"La suppression a échoué."},{status:500})}
 if(!data)return NextResponse.json({error:"Titre introuvable dans votre bibliothèque."},{status:404});return NextResponse.json({success:true});
}
