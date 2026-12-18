"use client";
import {useRef,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Props={initialUsername:string;initialDisplayName:string;initialAvatarUrl:string};
const MAX_AVATAR_SIZE=2*1024*1024;
const ALLOWED_TYPES=["image/jpeg","image/png","image/webp"];
export default function ProfileIdentity({initialUsername,initialDisplayName,initialAvatarUrl}:Props){
 const [username,setUsername]=useState(initialUsername);const [displayName,setDisplayName]=useState(initialDisplayName);const [avatarUrl,setAvatarUrl]=useState(initialAvatarUrl);const [busy,setBusy]=useState(false);const [uploading,setUploading]=useState(false);const [message,setMessage]=useState("");const fileRef=useRef<HTMLInputElement>(null);
 async function uploadPhoto(file?:File){
  if(!file)return;
  if(!ALLOWED_TYPES.includes(file.type)){setMessage("Format accepté : JPG, PNG ou WebP.");return;}
  if(file.size>MAX_AVATAR_SIZE){setMessage("La photo doit faire 2 Mo maximum.");return;}
  setUploading(true);setMessage("");
  try{
   const supabase=createClient();const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user)throw new Error("Connectez-vous pour ajouter une photo.");
   const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
   const path=user.id+"/"+Date.now()+"."+ext;
   const {error}=await supabase.storage.from("profile-avatars").upload(path,file,{contentType:file.type,upsert:false,cacheControl:"3600"});
   if(error)throw error;
   const {data}=supabase.storage.from("profile-avatars").getPublicUrl(path);
   const saveResponse=await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({avatarUrl:data.publicUrl})});
   const saved=await saveResponse.json();
   if(!saveResponse.ok)throw new Error(saved.error||"La photo a été envoyée mais son enregistrement a échoué.");
   setAvatarUrl(saved.profile.avatar_url||data.publicUrl);
   setMessage("Photo enregistrée sur votre profil.");
  }catch(e){setMessage(e instanceof Error?e.message:"Envoi de la photo impossible.");}
  finally{setUploading(false);if(fileRef.current)fileRef.current.value="";}
 }
 async function save(){setBusy(true);setMessage("");try{const r=await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,displayName,avatarUrl})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Enregistrement impossible.");setUsername(d.profile.username||"");setDisplayName(d.profile.display_name||"");setAvatarUrl(d.profile.avatar_url||"");setMessage("Identité enregistrée.");}catch(e){setMessage(e instanceof Error?e.message:"Erreur.");}finally{setBusy(false)}}
 return <section className="identity-card"><p className="eyebrow">IDENTITÉ CINÉMONDE</p><h2>Mon identité publique</h2><div className="identity-preview">{avatarUrl?<img src={avatarUrl} alt="Aperçu de votre avatar"/>:<span>{(displayName||"C").slice(0,1).toUpperCase()}</span>}<div><strong>{displayName||"Cinéphile"}</strong><small>@{username||"pseudonyme"}</small></div></div><label>Nom affiché<input value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={50} placeholder="Votre nom"/></label><label>Pseudonyme<input value={username} onChange={e=>setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g,""))} maxLength={24} placeholder="quentin"/></label><small className="identity-hint">3 à 24 caractères : lettres minuscules, chiffres, point, tiret ou underscore.</small><div className="avatar-upload"><span className="avatar-upload-label">Photo de profil</span><input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>uploadPhoto(e.target.files?.[0])} disabled={uploading||busy}/><small className="identity-hint">Choisissez une photo depuis votre téléphone (JPG, PNG ou WebP, 2 Mo maximum).</small></div><label>Ou adresse d’une photo (facultatif)<input type="url" value={avatarUrl} onChange={e=>setAvatarUrl(e.target.value)} maxLength={500} placeholder="https://…"/></label><button className="privacy-save" disabled={busy||username.length<3||!displayName.trim()} onClick={save}>{busy?"Enregistrement…":uploading?"Envoi de la photo…":"Enregistrer mon identité"}</button>{message&&<p className="privacy-message" role="status">{message}</p>}</section>;
}
