"use client";
import {useState} from "react";
import ReportButton from "@/components/ReportButton";
type Profile={id:string;username:string|null;display_name:string|null;avatar_url:string|null}|null;
type Comment={id:string;userId:string;content:string;createdAt:string;profile:Profile};
export default function ActivityInteractions({kind,activityId,currentUserId,initialLikes,initialLiked}:{kind:"title"|"collection";activityId:string;currentUserId:string;initialLikes:number;initialLiked:boolean}){
 const [likes,setLikes]=useState(initialLikes);const [liked,setLiked]=useState(initialLiked);const [busy,setBusy]=useState(false);const [expanded,setExpanded]=useState(false);const [loadingComments,setLoadingComments]=useState(false);const [comments,setComments]=useState<Comment[]>([]);const [content,setContent]=useState("");const [message,setMessage]=useState("");
 async function toggleLike(){
  if(busy)return;setBusy(true);setMessage("");
  try{const response=await fetch("/api/actualites/interactions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind,activityId,action:liked?"unlike":"like"})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Action impossible.");setLiked(data.liked);setLikes(n=>Math.max(0,n+(data.liked?1:-1)));}
  catch(e){setMessage(e instanceof Error?e.message:"Une erreur est survenue.");}finally{setBusy(false)}
 }
 async function toggleComments(){
  const next=!expanded;setExpanded(next);setMessage("");
  if(next&&!comments.length){setLoadingComments(true);try{const response=await fetch("/api/actualites/interactions?kind="+kind+"&id="+activityId);const data=await response.json();if(!response.ok)throw new Error(data.error||"Chargement impossible.");setComments(data.comments||[]);}catch(e){setMessage(e instanceof Error?e.message:"Chargement impossible.");}finally{setLoadingComments(false)}}
 }
 async function addComment(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();if(!content.trim()||busy)return;setBusy(true);setMessage("");
  try{const response=await fetch("/api/actualites/interactions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind,activityId,action:"comment",content})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Publication impossible.");setComments(items=>[...items,data.comment]);setContent("");}
  catch(e){setMessage(e instanceof Error?e.message:"Une erreur est survenue.");}finally{setBusy(false)}
 }
 async function deleteComment(commentId:string){
  if(busy)return;setBusy(true);setMessage("");
  try{const response=await fetch("/api/actualites/interactions",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({commentId})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Suppression impossible.");setComments(items=>items.filter(item=>item.id!==commentId));}
  catch(e){setMessage(e instanceof Error?e.message:"Une erreur est survenue.");}finally{setBusy(false)}
 }
 return <div className="activity-interactions"><div className="activity-interaction-actions"><ReportButton targetType={kind} targetId={activityId}/><button type="button" className={liked?"activity-like liked":"activity-like"} onClick={toggleLike} disabled={busy}>{liked?"♥ J’aime":"♡ J’aime"} <span>{likes}</span></button><button type="button" className="activity-comment-toggle" onClick={toggleComments}>💬 Commenter</button></div>{expanded&&<section className="activity-comments"><h3>Commentaires</h3>{loadingComments?<p className="quiet">Chargement…</p>:comments.length?comments.map(comment=><article className="activity-comment" key={comment.id}><div><strong>{comment.profile?.display_name||comment.profile?.username||"Cinéphile"}</strong><small>{new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(comment.createdAt))}</small></div><p>{comment.content}</p>{comment.userId===currentUserId&&<button type="button" onClick={()=>deleteComment(comment.id)} disabled={busy} aria-label="Supprimer mon commentaire">Supprimer</button>}</article>):<p className="quiet">Pas encore de commentaire. Lance la discussion !</p>}<form className="activity-comment-form" onSubmit={addComment}><textarea value={content} onChange={event=>setContent(event.target.value)} maxLength={500} placeholder="Écrire un commentaire…" rows={2}/><div><small>{content.length}/500</small><button type="submit" disabled={busy||!content.trim()}>Publier</button></div></form></section>}{message&&<p className="activity-interaction-message">{message}</p>}</div>;
}