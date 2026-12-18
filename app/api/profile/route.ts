import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

export async function PATCH(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Vous devez être connecté."},{status:401});
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.isPublic!=="boolean")return NextResponse.json({error:"Choix de confidentialité invalide."},{status:400});
 const {data:existing,error:readError}=await supabase.from("profiles").select("id").eq("id",user.id).maybeSingle();
 if(readError)return NextResponse.json({error:"Impossible de lire votre profil."},{status:500});
 const result=existing
  ? await supabase.from("profiles").update({is_public:body.isPublic,updated_at:new Date().toISOString()}).eq("id",user.id)
  : await supabase.from("profiles").insert({id:user.id,is_public:body.isPublic,display_name:user.user_metadata?.display_name||user.email?.split("@")[0]||"Cinéphile"});
 if(result.error)return NextResponse.json({error:"Impossible d'enregistrer votre choix. Vérifiez la configuration du profil."},{status:500});
 return NextResponse.json({success:true,isPublic:body.isPublic});
}
