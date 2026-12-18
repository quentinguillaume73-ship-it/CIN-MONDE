import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export async function PATCH(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Vous devez être connecté."},{status:401});
 const body=await request.json().catch(()=>null);if(!body||typeof body!=="object")return NextResponse.json({error:"Requête invalide."},{status:400});
 const updates:Record<string,unknown>={updated_at:new Date().toISOString()};
 if(body.isPublic!==undefined){if(typeof body.isPublic!=="boolean")return NextResponse.json({error:"Choix de confidentialité invalide."},{status:400});updates.is_public=body.isPublic;}
 if(body.username!==undefined){if(typeof body.username!=="string")return NextResponse.json({error:"Pseudonyme invalide."},{status:400});const username=body.username.trim().toLowerCase();if(!/^[a-z0-9_.-]{3,24}$/.test(username))return NextResponse.json({error:"Le pseudonyme doit contenir 3 à 24 caractères : lettres, chiffres, point, tiret ou underscore."},{status:400});updates.username=username;}
 if(body.displayName!==undefined){if(typeof body.displayName!=="string"||!body.displayName.trim()||body.displayName.trim().length>50)return NextResponse.json({error:"Le nom affiché doit contenir de 1 à 50 caractères."},{status:400});updates.display_name=body.displayName.trim();}
 if(body.avatarUrl!==undefined){if(typeof body.avatarUrl!=="string"||body.avatarUrl.length>500)return NextResponse.json({error:"Adresse de photo invalide."},{status:400});const url=body.avatarUrl.trim();if(url&&!/^https:\/\//i.test(url))return NextResponse.json({error:"La photo doit utiliser une adresse HTTPS."},{status:400});updates.avatar_url=url||null;}
 const displayName=user.user_metadata?.display_name||user.email?.split("@")[0]||"Cinéphile";
 const ensure=await supabase.from("profiles").upsert({id:user.id,display_name:displayName},{onConflict:"id",ignoreDuplicates:true});
 if(ensure.error)return NextResponse.json({error:"Impossible de préparer votre profil."},{status:500});
 const {data,error}=await supabase.from("profiles").update(updates).eq("id",user.id).select("username,display_name,avatar_url,is_public").single();
 if(error){if(error.code==="23505")return NextResponse.json({error:"Ce pseudonyme est déjà utilisé."},{status:409});return NextResponse.json({error:"Impossible d'enregistrer votre profil."},{status:500});}
 return NextResponse.json({success:true,isPublic:data.is_public,profile:data});
}