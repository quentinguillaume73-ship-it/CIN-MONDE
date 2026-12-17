"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export default function SignInPage() {
  const router = useRouter(); const searchParams = useSearchParams();
  const [mode,setMode] = useState<"login"|"signup">("login");
  const [email,setEmail] = useState(""); const [password,setPassword] = useState(""); const [displayName,setDisplayName] = useState("");
  const [message,setMessage] = useState(""); const [busy,setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const supabase = createClient();
      if(mode==="signup") {
        const {data,error}=await supabase.auth.signUp({email,password,options:{data:{display_name:displayName.trim()},emailRedirectTo:`${window.location.origin}/auth/callback`}});
        if(error) throw error;
        if(data.session){router.push("/bibliotheque");router.refresh();}
        else setMessage("Compte créé. Consulte ta boîte mail pour confirmer ton adresse avant de te connecter.");
      } else {
        const {error}=await supabase.auth.signInWithPassword({email,password}); if(error) throw error;
        router.push("/bibliotheque");router.refresh();
      }
    } catch(error) { setMessage(error instanceof Error ? error.message : "Une erreur est survenue. Réessaie."); }
    finally {setBusy(false);}
  }
  return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><Link className="back-link" href="/">← Accueil</Link></header>
    <section className="auth-wrap"><p className="eyebrow">VOTRE ESPACE PERSONNEL</p><h1 className="page-title">{mode==="login"?"Bon retour.":"Rejoignez CINÉMONDE."}</h1><p className="auth-description">Connectez-vous pour retrouver votre bibliothèque sur tous vos appareils.</p>
      {searchParams.get("erreur")==="confirmation" && <p className="auth-message">Le lien de confirmation n'a pas pu être validé. Réessaie ou demande un nouveau lien.</p>}
      <form className="auth-form" onSubmit={submit}>{mode==="signup" && <label>Nom affiché<input autoComplete="name" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Votre nom" maxLength={60}/></label>}
        <label>Adresse e-mail<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="vous@exemple.fr"/></label>
        <label>Mot de passe<input type="password" autoComplete={mode==="login"?"current-password":"new-password"} required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 caractères minimum"/></label>
        <button type="submit" disabled={busy}>{busy?"Patientez…":mode==="login"?"Se connecter":"Créer mon compte"}</button></form>
      {message && <p className="auth-message" role="status">{message}</p>}
      <p className="auth-switch">{mode==="login"?"Pas encore de compte ? ":"Déjà inscrit ? "}<button type="button" onClick={()=>{setMode(mode==="login"?"signup":"login");setMessage("");}}>{mode==="login"?"Créer un compte":"Se connecter"}</button></p>
    </section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>;
}
