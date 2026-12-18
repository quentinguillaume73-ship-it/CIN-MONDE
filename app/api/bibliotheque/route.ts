import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const allowedStatuses=["watchlist","watching","completed","paused","dropped"];
export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:unknown;
 try{body=await request.json();}catch{return NextResponse.json({error:"Requête invalide."},{status:400});}
 const value=body as Record<string,unknown>;
 const providerId=Number(value.providerId);
 const mediaType=value.mediaType;
 const title=typeof value.title==="string"?value.title.trim():"";
 const status=value.status;
 if(!Number.isSafeInteger(providerId)||providerId<1||!["movie","tv"].includes(String(mediaType))||!title||title.length>300||!allowedStatuses.includes(String(status)))return NextResponse.json({error:"Informations de titre invalides."},{status:400});
 const releaseDate=typeof value.releaseDate==="string"&&/^\\d{4}-\\d{2}-\\d{2}$/.test(value.releaseDate)?value.releaseDate:null;
 const posterPath=typeof value.posterPath==="string"?value.posterPath:null;
 const {error}=await supabase.from("library_items").upsert({user_id:user.id,provider:"tmdb",provider_id:providerId,media_type:mediaType,title,poster_path:posterPath,release_date:releaseDate,status,updated_at:new Date().toISOString()},{onConflict:"user_id,provider,provider_id,media_type"});
 if(error){console.error("[CINEMONDE_LIBRARY_UPSERT]",{code:error.code,message:error.message,details:error.details,hint:error.hint});return NextResponse.json({error:"La sauvegarde a échoué. Vérifiez la configuration de la base."},{status:500});}
 return NextResponse.json({success:true});
}
