import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
const validId=(value:unknown):value is string=>typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 const body=await request.json().catch(()=>null);const targetId=body?.targetId;
 if(!validId(targetId)||targetId===user.id)return NextResponse.json({error:"Profil invalide."},{status:400});
 const {data:allowed, error:limitError}=await supabase.rpc("consume_action_limit",{p_action_key:"follow",p_max_requests:30,p_window_seconds:3600});
 if(limitError)return NextResponse.json({error:"Service temporairement indisponible."},{status:503});
 if(!allowed)return NextResponse.json({error:"Limite atteinte : réessayez dans un moment."},{status:429});
 const {data:profile,error:profileError}=await supabase.from("profiles").select("id,is_public").eq("id",targetId).maybeSingle();
 if(profileError||!profile||!profile.is_public)return NextResponse.json({error:"Ce profil n'est pas public ou n'existe pas."},{status:404});
 const {data:follow,error}=await supabase.from("profile_follows").upsert({follower_id:user.id,followed_id:targetId},{onConflict:"follower_id,followed_id",ignoreDuplicates:true}).select("id").maybeSingle();
 if(error)return NextResponse.json({error:"Impossible de suivre ce profil."},{status:400});
 if(follow){const {error:notificationError}=await supabase.from("notifications").insert({recipient_id:targetId,actor_id:user.id,type:"follow"});if(notificationError)console.error("[CINEMONDE_FOLLOW_NOTIFICATION]",notificationError);}
 return NextResponse.json({success:true});
}
export async function DELETE(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 const body=await request.json().catch(()=>null);const targetId=body?.targetId;
 if(!validId(targetId))return NextResponse.json({error:"Profil invalide."},{status:400});
 const {error}=await supabase.from("profile_follows").delete().eq("follower_id",user.id).eq("followed_id",targetId);
 if(error)return NextResponse.json({error:"Désabonnement impossible."},{status:500});
 return NextResponse.json({success:true});
}