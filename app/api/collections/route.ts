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
 if(action==="add"||action==="remove"){
  const collectionId=String(v.collectionId||"");const libraryItemId=String(v.libraryItemId||"");
  if(!/^[0-9a-f-]{36}$/i.test(collectionId)||!/^[0-9a-f-]{36}$/i.test(libraryItemId))return NextResponse.json({error:"Identifiant invalide."},{status:400});
  const {data:owned,error:checkError}=await supabase.from("custom_collections").select("id").eq("id",collectionId).eq("user_id",user.id).maybeSingle();
  if(checkError||!owned)return NextResponse.json({error:"Collection introuvable."},{status:404});
  const {data:item}=await supabase.from("library_items").select("id").eq("id",libraryItemId).eq("user_id",user.id).maybeSingle();
  if(!item)return NextResponse.json({error:"Titre introuvable dans votre bibliothèque."},{status:404});
  if(action==="add"){
   const {error}=await supabase.from("collection_items").upsert({collection_id:collectionId,library_item_id:libraryItemId},{onConflict:"collection_id,library_item_id"});
   if(error)return NextResponse.json({error:"Ajout impossible."},{status:500});
  }else{
   const {error}=await supabase.from("collection_items").delete().eq("collection_id",collectionId).eq("library_item_id",libraryItemId);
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
