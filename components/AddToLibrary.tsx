"use client";
import Link from "next/link";
import { useState } from "react";
type Props={providerId:number;mediaType:"movie"|"tv";title:string;posterPath?:string|null;releaseDate?:string|null;runtimeMinutes?:number;episodeCount?:number};
const statuses=[["watchlist","À voir"],["watching","En cours"],["completed","Terminé"],["paused","En pause"],["dropped","Abandonné"]] as const;
export default function AddToLibrary({providerId,mediaType,title,posterPath,releaseDate,runtimeMinutes=0,episodeCount=0}:Props){
 const [status,setStatus]=useState("watchlist");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 async function add(){setBusy(true);setMessage("");try{const response=await fetch("/api/bibliotheque",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({providerId,mediaType,title,posterPath,releaseDate,status,runtimeMinutes,episodeCount})});const data=await response.json();if(response.status===401){setMessage("Connectez-vous pour enregistrer ce titre.");return}if(!response.ok)throw new Error(data.error||"Impossible d’ajouter ce titre.");setMessage(status==="completed"?"Titre ajouté et durée comptabilisée.":"Titre ajouté à votre bibliothèque.");}catch(error){setMessage(error instanceof Error?error.message:"Une erreur est survenue.")}finally{setBusy(false)}}
 return <div className="add-library"><label htmlFor="library-status">Ajouter à ma bibliothèque</label><div className="add-library-controls"><select id="library-status" value={status} onChange={e=>setStatus(e.target.value)}>{statuses.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select><button type="button" onClick={add} disabled={busy}>{busy?"Ajout…":"＋ Ajouter"}</button></div>{message&&<p className="auth-message" role="status">{message}{message.startsWith("Connectez-vous")&&<> <Link href="/connexion">Se connecter</Link></>}</p>}</div>;
}
