"use client";

import {useEffect,useMemo,useState} from "react";
import {createClient} from "@/lib/supabase/client";

type Provider={provider_id:number;provider_name:string;logo_path:string|null;display_priority:number};
type Offers={link?:string;flatrate?:Provider[];rent?:Provider[];buy?:Provider[];free?:Provider[];ads?:Provider[]};
type Payload={country:string;offers:Offers|null;checkedAt:string;error?:string};
const countries=[["auto","Automatique"],["FR","France"],["BE","Belgique"],["CH","Suisse"],["LU","Luxembourg"],["CA","Canada"],["US","États-Unis"],["GB","Royaume-Uni"],["DE","Allemagne"],["ES","Espagne"],["IT","Italie"],["NL","Pays-Bas"],["PT","Portugal"]];
const groups=[["flatrate","Streaming avec abonnement"],["free","Gratuit"],["ads","Avec publicité"],["rent","Location"],["buy","Achat"]] as const;
const logo=(path:string)=>`https://image.tmdb.org/t/p/w92${path}`;
export default function WhereToWatch({type,id}:{type:"movie"|"tv";id:number}){
 const [country,setCountry]=useState("auto");
 const [data,setData]=useState<Payload|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [favorites,setFavorites]=useState<string[]>([]);
 const [favoritesOnly,setFavoritesOnly]=useState(false);
 useEffect(()=>{let active=true;const load=async()=>{try{const localCountry=localStorage.getItem("cinemonde-country")||"auto";const localFavorites=JSON.parse(localStorage.getItem("cinemonde-services")||"[]");if(active){setCountry(localCountry);setFavorites(localFavorites)}}catch{}try{const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return;const {data}=await supabase.from("profile_preferences").select("country,streaming_services").eq("user_id",user.id).maybeSingle();if(active&&data){setCountry(data.country||"auto");setFavorites(Array.isArray(data.streaming_services)?data.streaming_services:[]);}}catch{}};void load();return()=>{active=false}},[]);
 useEffect(()=>{try{localStorage.setItem("cinemonde-country",country)}catch{};let active=true;setLoading(true);setError("");fetch(`/api/disponibilites/${type}/${id}?country=${country}`,{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("Impossible de récupérer les disponibilités.");return r.json()}).then((d:Payload)=>{if(active)setData(d)}).catch(e=>{if(active)setError(e.message||"Une erreur est survenue.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[type,id,country]);
 const providers=useMemo(()=>groups.flatMap(([key,label])=>(data?.offers?.[key]||[]).map(p=>({...p,group:key,label}))),[data]);
 const savePreferences=async(nextCountry:string,nextFavorites:string[])=>{try{const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();if(user){await supabase.from("profile_preferences").upsert({user_id:user.id,country:nextCountry,streaming_services:nextFavorites,updated_at:new Date().toISOString()},{onConflict:"user_id"});}}catch{}};
 const changeCountry=(value:string)=>{setCountry(value);try{localStorage.setItem("cinemonde-country",value)}catch{};void savePreferences(value,favorites)};
 const toggleFavorite=(name:string)=>setFavorites(old=>{const next=old.includes(name)?old.filter(x=>x!==name):[...old,name];try{localStorage.setItem("cinemonde-services",JSON.stringify(next))}catch{};void savePreferences(country,next);return next});
 const countryName=countries.find(c=>c[0]===data?.country)?.[1]||data?.country||"Pays détecté";
 const visibleCount=providers.filter(p=>favorites.includes(p.provider_name)).length;
 return <section className="watch-panel">
  <div className="watch-heading"><div><p className="eyebrow">DISPONIBILITÉ</p><h2>Où regarder ?</h2><p className="watch-subtitle">Les offres disponibles dans votre pays.</p></div><label className="watch-country">Pays<select value={country} onChange={e=>changeCountry(e.target.value)}>{countries.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></label></div>
  {loading?<p className="watch-message">Recherche des plateformes…</p>:error?<p className="watch-message">{error}</p>:!providers.length?<p className="watch-message">Aucune offre répertoriée pour le moment en {countryName}. Les catalogues évoluent régulièrement.</p>:<>
   <div className="watch-results-toolbar"><p className="watch-region">Résultats pour <strong>{countryName}</strong></p><button type="button" className={`watch-filter-button ${favoritesOnly?"active":""}`} aria-pressed={favoritesOnly} onClick={()=>setFavoritesOnly(value=>!value)}>★ Mes plateformes uniquement <span>{visibleCount}</span></button></div>
   {favoritesOnly&&visibleCount===0?<p className="watch-message">Aucune de tes plateformes favorites n’est disponible dans ce pays pour ce titre.</p>:groups.map(([key,label])=>{const list=(data?.offers?.[key]||[]).filter(p=>!favoritesOnly||favorites.includes(p.provider_name));if(!list.length)return null;return <div className="watch-group" key={key}><h3>{label}</h3><div className="watch-providers">{list.map(p=><button type="button" className={`watch-provider ${favorites.includes(p.provider_name)?"is-favorite":""}`} key={p.provider_id} onClick={()=>toggleFavorite(p.provider_name)} title={favorites.includes(p.provider_name)?"Retirer de mes plateformes":"Ajouter à mes plateformes"}><span className="watch-provider-main">{p.logo_path?<img src={logo(p.logo_path)} alt="" loading="lazy"/>:<span className="watch-logo-fallback">{p.provider_name.slice(0,1)}</span>}<span>{p.provider_name}</span></span><span className="watch-star">{favorites.includes(p.provider_name)?"★":"☆"}</span></button>)}</div></div>})}
   <p className="watch-favorites-note">Touchez ☆ pour gérer vos plateformes favorites. Le filtre permet de n’afficher que celles-ci.</p>
   {data?.offers?.link&&<a className="watch-offers-link" href={data.offers.link} target="_blank" rel="noreferrer">Voir toutes les offres et accéder aux services ↗</a>}
  </>}
  <p className="watch-footnote">Consulté le {data?.checkedAt?new Date(data.checkedAt).toLocaleDateString("fr-FR"):"—"}. Disponibilités susceptibles de changer. Données fournies par TMDB et JustWatch.</p>
 </section>
}
