"use client";
import {useState} from "react";

export default function ProfilePrivacy({initialPublic}:{initialPublic:boolean}){
 const [isPublic,setIsPublic]=useState(initialPublic);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function save(){
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({isPublic})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||"Impossible d'enregistrer la confidentialité.");
   setMessage("Préférence enregistrée.");
  }catch(error){setMessage(error instanceof Error?error.message:"Une erreur est survenue.");}
  finally{setBusy(false);}
 }
 return <section className="profile-privacy-card">
  <p className="eyebrow">CONFIDENTIALITÉ</p>
  <h2>Visibilité de mon profil</h2>
  <p>Choisissez qui peut consulter votre profil CINÉMONDE.</p>
  <div className="privacy-options">
   <button type="button" className={isPublic?"privacy-option active":"privacy-option"} onClick={()=>{setIsPublic(true);setMessage("");}}>
    <strong>{isPublic?"◉":"◯"} Public</strong><small>Votre profil pourra être découvert par les autres membres.</small>
   </button>
   <button type="button" className={!isPublic?"privacy-option active":"privacy-option"} onClick={()=>{setIsPublic(false);setMessage("");}}>
    <strong>{!isPublic?"◉":"◯"} Privé</strong><small>Seul vous pourrez consulter votre profil.</small>
   </button>
  </div>
  <button className="privacy-save" type="button" disabled={busy} onClick={save}>{busy?"Enregistrement…":"Enregistrer mon choix"}</button>
  {message&&<p className="privacy-message" role="status">{message}</p>}
 </section>;
}
