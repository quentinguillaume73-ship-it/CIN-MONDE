import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
const validId=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const reasons=["spam","harassment","inappropriate","impersonation","other"];
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 const body=await request.json().catch(()=>null);
 const targetType=body?.targetType;const targetId=body?.targetId;const reason=body?.reason;
 const details=typeof body?.details==="string"?body.details.trim():"";
 if(!["profile","title","collection","comment"].includes(targetType)||!validId(targetId)||!reasons.includes(reason)||details.length>1000)return NextResponse.json({error:"Signalement invalide."},{status:400});
 const {data:allowed,error:limitError}=await supabase.rpc("consume_action_limit",{p_action_key:"report",p_max_requests:5,p_window_seconds:86400});
 if(limitError)return NextResponse.json({error:"Service de signalement temporairement indisponible."},{status:503});
 if(!allowed)return NextResponse.json({error:"Limite atteinte : vous pouvez envoyer 5 signalements par jour."},{status:429});
 let visible=false;
 if(targetType==="profile"){const {data}=await supabase.from("profiles").select("id").eq("id",targetId).eq("is_public",true).maybeSingle();visible=!!data;}
 if(targetType==="title"){const {data}=await supabase.from("library_items").select("id").eq("id",targetId).eq("is_public",true).maybeSingle();visible=!!data;}
 if(targetType==="collection"){const {data}=await supabase.from("custom_collections").select("id").eq("id",targetId).eq("is_public",true).maybeSingle();visible=!!data;}
 if(targetType==="comment"){const {data}=await supabase.from("activity_comments").select("id").eq("id",targetId).maybeSingle();visible=!!data;}
 if(!visible)return NextResponse.json({error:"Contenu introuvable."},{status:404});
 const {error}=await supabase.from("community_reports").insert({reporter_id:user.id,target_type:targetType,target_id:targetId,reason,details});
 if(error)return NextResponse.json({error:"Impossible d’enregistrer le signalement."},{status:500});
 return NextResponse.json({success:true});
}
