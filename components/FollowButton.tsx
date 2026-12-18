"use client";
import {useState} from "react";
export default function FollowButton({targetId,initialFollowing}:{targetId:string;initialFollowing:boolean}){
 const [following,setFollowing]=useState(initialFollowing);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function toggle(){setBusy(true);setMessage("");try{const r=await fetch("/api/follows",{method:following?"DELETE":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({targetId})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Action impossible.");setFollowing(!following);setMessage(following?"Vous ne suivez plus ce membre.":"Vous suivez maintenant ce membre.");}catch(e){setMessage(e instanceof Error?e.message:"Erreur.");}finally{setBusy(false)}}
 return <div className="follow-control"><button className="privacy-save" disabled={busy} onClick={toggle}>{busy?"…":following?"Ne plus suivre":"Suivre ce membre"}</button>{message&&<p className="privacy-message">{message}</p>}</div>;
}