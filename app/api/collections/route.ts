import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
async function auth(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();return{supabase,user};}
export async function POST(request:Request){
 const{supabase,user}=await auth();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Requête invalide."},{status:400})}
 const v=body as Record<string,unknown>;const action=String(v.action||"");
 if(action==="create"){
  const name=typeof v.name==="string"?v.name.trim():"";const description=typeof v.description==="string"?v.description.trim():"";
  if(!name||name.length>60||description.length>240)return NextResponse.json({error:"Nom ou description invalide."},{status:400});
  const {data,error}=await supabase.from("custom_collections").insert({user_id:user.id,name,description}).select("id,name,description").single();
  if(error){console.error("[CINEMONDE_COLLECTION_CREATE]",error);return NextResponse.json({error:"Création impossible. Vérifie que la migration SQL a été exécutée."},{status:500})}
  return NextResponse.json({success:true,collection:data});
 }
 if(action==="visibility"){
  const collectionId=String(v.collectionId||"");
  if(!/^[0-9a-f-]{36}$/i.test(collectionId)||typeof v.isPublic!=="boolean")return NextResponse.json({error:"Paramètres invalides."},{status:400});
  const {data,error}=await supabase.from("custom_collections").update({is_public:v.isPublic,updated_at:new Date().toISOString()}).eq("id",collectionId).eq("user_id",user.id).select("id").maybeSingle();
  if(error||!data)return NextResponse.json({error:"Modification de visibilité impossible."},{status:500});
  return NextResponse.json({success:true,isPublic:v.isPublic});
 }
 if(action==="add"||action==="remove"){
  const collectionId=String(v.collectionId||"");
  if(!/^[0-9a-f-]{36}$/i.test(collectionId))return NextResponse.json({error:"Identifiant invalide."},{status:400});
  const {data:owned,error:checkError}=await supabase.from("custom_collections").select("id").eq("id",collectionId).eq("user_id",user.id).maybeSingle();
  if(checkError||!owned)return NextResponse.json({error:"Collection introuvable."},{status:404});
  const providerId=String(v.providerId||"");const mediaType=String(v.mediaType||"");const title=typeof v.title==="string"?v.title.trim():"";
  if(!/^\d+$/.test(providerId)||!["movie","tv"].includes(mediaType)||!title||title.length>300)return NextResponse.json({error:"Informations du titre invalides."},{status:400});
  if(action==="add"){
   const {data:libraryItem}=await supabase.from("library_items").select("id").eq("user_id",user.id).eq("provider","tmdb").eq("provider_id",providerId).eq("media_type",mediaType).maybeSingle();
   const payload={collection_id:collectionId,library_item_id:libraryItem?.id||null,provider:"tmdb",provider_id:providerId,media_type:mediaType,title,poster_path:typeof v.posterPath==="string"?v.posterPath:null,release_date:typeof v.releaseDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v.releaseDate)?v.releaseDate:null};
   const {error}=await supabase.from("collection_items").upsert(payload,{onConflict:"collection_id,provider,provider_id,media_type"});
   if(error){console.error("[CINEMONDE_COLLECTION_ADD]",error);return NextResponse.json({error:"Ajout impossible. Vérifie que la migration SQL a été exécutée."},{status:500});}
  }else{
   const {error}=await supabase.from("collection_items").delete().eq("collection_id",collectionId).eq("provider","tmdb").eq("provider_id",providerId).eq("media_type",mediaType);
   if(error)return NextResponse.json({error:"Retrait impossible."},{status:500});
  }
  return NextResponse.json({success:true});
 }
 return NextResponse.json({error:"Action inconnue."},{status:400});
}
export async function DELETE(request:Request){
 const{supabase,user}=await auth();if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 const id=new URL(request.url).searchParams.get("id");if(!id||!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:"Identifiant invalide."},{status:400});
 const {data,error}=await supabase.from("custom_collections").delete().eq("id",id).eq("user_id",user.id).select("id").maybeSingle();
 if(error)return NextResponse.json({error:"Suppression impossible."},{status:500});if(!data)return NextResponse.json({error:"Collection introuvable."},{status:404});
 return NextResponse.json({success:true});
}
