import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
const validId=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const validKind=(v:unknown):v is "title"|"collection"=>v==="title"||v==="collection";
async function getVisibleActivity(supabase:Awaited<ReturnType<typeof createClient>>,kind:"title"|"collection",id:string){
 const table=kind==="title"?"library_items":"custom_collections";
 const {data,error}=await supabase.from(table).select("id,user_id").eq("id",id).eq("is_public",true).maybeSingle();
 if(error||!data)return null;
 const {data:profile}=await supabase.from("profiles").select("id").eq("id",data.user_id).eq("is_public",true).maybeSingle();
 return profile?data:null;
}
export async function GET(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 const url=new URL(request.url);const kind=url.searchParams.get("kind");const id=url.searchParams.get("id");
 if(!validKind(kind)||!validId(id))return NextResponse.json({error:"Publication invalide."},{status:400});
 if(!await getVisibleActivity(supabase,kind,id))return NextResponse.json({error:"Publication introuvable."},{status:404});
 const {data:comments,error}=await supabase.from("activity_comments").select("id,user_id,content,created_at").eq("activity_type",kind).eq("activity_id",id).order("created_at",{ascending:true}).limit(50);
 if(error)return NextResponse.json({error:"Impossible de charger les commentaires."},{status:500});
 const userIds=[...new Set((comments||[]).map(c=>c.user_id))];
 const profiles = userIds.length ? (await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",userIds)).data ?? [] : [];
 const profileMap=new Map(profiles.map(p=>[p.id,p]));
 return NextResponse.json({comments:(comments||[]).map(c=>({id:c.id,userId:c.user_id,content:c.content,createdAt:c.created_at,profile:profileMap.get(c.user_id)||null}))});
}
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 const body=await request.json().catch(()=>null);if(!body||!validKind(body.kind)||!validId(body.activityId))return NextResponse.json({error:"Publication invalide."},{status:400});
 if(!await getVisibleActivity(supabase,body.kind,body.activityId))return NextResponse.json({error:"Publication introuvable."},{status:404});
 if(body.action==="like"){
  const {data:allowed,error:limitError}=await supabase.rpc("consume_action_limit",{p_action_key:"like",p_max_requests:60,p_window_seconds:3600});
  if(limitError)return NextResponse.json({error:"Service temporairement indisponible."},{status:503});
  if(!allowed)return NextResponse.json({error:"Vous avez atteint la limite de likes pour le moment."},{status:429});
  const {data:like,error}=await supabase.from("activity_likes").upsert({activity_type:body.kind,activity_id:body.activityId,user_id:user.id},{onConflict:"activity_type,activity_id,user_id",ignoreDuplicates:true}).select("id").maybeSingle();
  if(error)return NextResponse.json({error:"Impossible d’ajouter le j’aime."},{status:500});
  if(like){const owner=await getVisibleActivity(supabase,body.kind,body.activityId);if(owner&&owner.user_id!==user.id){const {error:notificationError}=await supabase.from("notifications").insert({recipient_id:owner.user_id,actor_id:user.id,type:"like",activity_type:body.kind,activity_id:body.activityId});if(notificationError)console.error("[CINEMONDE_LIKE_NOTIFICATION]",notificationError);}}
  return NextResponse.json({success:true,liked:true});
 }
 if(body.action==="unlike"){
  const {error}=await supabase.from("activity_likes").delete().eq("activity_type",body.kind).eq("activity_id",body.activityId).eq("user_id",user.id);
  if(error)return NextResponse.json({error:"Impossible de retirer le j’aime."},{status:500});
  return NextResponse.json({success:true,liked:false});
 }
 if(body.action==="comment"){
  const {data:allowed,error:limitError}=await supabase.rpc("consume_action_limit",{p_action_key:"comment",p_max_requests:10,p_window_seconds:3600});
  if(limitError)return NextResponse.json({error:"Service temporairement indisponible."},{status:503});
  if(!allowed)return NextResponse.json({error:"Limite atteinte : 10 commentaires par heure."},{status:429});
  const content=typeof body.content==="string"?body.content.trim():"";
  if(!content||content.length>500)return NextResponse.json({error:"Le commentaire doit contenir entre 1 et 500 caractères."},{status:400});
  const {data,error}=await supabase.from("activity_comments").insert({activity_type:body.kind,activity_id:body.activityId,user_id:user.id,content}).select("id,user_id,content,created_at").single();
  if(error)return NextResponse.json({error:"Impossible de publier le commentaire."},{status:500});
  const owner=await getVisibleActivity(supabase,body.kind,body.activityId);
  if(owner&&owner.user_id!==user.id){const {error:notificationError}=await supabase.from("notifications").insert({recipient_id:owner.user_id,actor_id:user.id,type:"comment",activity_type:body.kind,activity_id:body.activityId,comment_id:data.id});if(notificationError)console.error("[CINEMONDE_COMMENT_NOTIFICATION]",notificationError);}
  const {data:profile}=await supabase.from("profiles").select("id,username,display_name,avatar_url").eq("id",user.id).maybeSingle();
  return NextResponse.json({success:true,comment:{id:data.id,userId:data.user_id,content:data.content,createdAt:data.created_at,profile:profile||null}});
 }
 return NextResponse.json({error:"Action inconnue."},{status:400});
}
export async function DELETE(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Connexion requise."},{status:401});
 const body=await request.json().catch(()=>null);if(!body||!validId(body.commentId))return NextResponse.json({error:"Commentaire invalide."},{status:400});
 const {data,error}=await supabase.from("activity_comments").delete().eq("id",body.commentId).eq("user_id",user.id).select("id").maybeSingle();
 if(error)return NextResponse.json({error:"Suppression impossible."},{status:500});
 if(!data)return NextResponse.json({error:"Commentaire introuvable ou non autorisé."},{status:404});
 return NextResponse.json({success:true});
}