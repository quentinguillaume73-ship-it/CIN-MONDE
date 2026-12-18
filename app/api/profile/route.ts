import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

export async function PATCH(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Vous devez être connecté."},{status:401});
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.isPublic!=="boolean")return NextResponse.json({error:"Choix de confidentialité invalide."},{status:400});

 const displayName=user.user_metadata?.display_name||user.email?.split("@")[0]||"Cinéphile";
 const ensureProfile=await supabase.from("profiles").upsert(
  {id:user.id,display_name:displayName},
  {onConflict:"id",ignoreDuplicates:true}
 );
 if(ensureProfile.error)return NextResponse.json({error:"Impossible de préparer votre profil : "+ensureProfile.error.message},{status:500});

 const result=await supabase.from("profiles")
  .update({is_public:body.isPublic,updated_at:new Date().toISOString()})
  .eq("id",user.id);
 if(result.error)return NextResponse.json({error:"Impossible d'enregistrer votre choix : "+result.error.message},{status:500});
 return NextResponse.json({success:true,isPublic:body.isPublic});
}
