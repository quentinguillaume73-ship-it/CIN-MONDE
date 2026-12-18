"use client";
import {useMemo,useState} from "react";
import LibraryItemActions from "@/components/LibraryItemActions";
type Item={id:string;title:string;media_type:"movie"|"tv";status:string;release_date:string|null;poster_path:string|null;watched_minutes:number|null;runtime_minutes:number|null;episode_count:number|null;watch_count:number|null};
const statusNames:Record<string,string>={watchlist:"À voir",watching:"En cours",completed:"Terminés",paused:"En pause",dropped:"Abandonnés"};
export default function LibraryBrowser({items}:{items:Item[]}){
 const [kind,setKind]=useState<"all"|"movie"|"tv">("all");const [status,setStatus]=useState("all");const [query,setQuery]=useState("");const [page,setPage]=useState(1);const pageSize=24;
 const filtered=useMemo(()=>items.filter(i=>(kind==="all"||i.media_type===kind)&&(status==="all"||i.status===status)&&i.title.toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr"))),[items,kind,status,query]);
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize));const visible=filtered.slice((page-1)*pageSize,page*pageSize);
 function changeKind(value:"all"|"movie"|"tv"){setKind(value);setPage(1)}
 return <div className="library-browser">
  <div className="library-summary"><span>{items.filter(i=>i.media_type==="movie").length} films</span><span>{items.filter(i=>i.media_type==="tv").length} séries</span><span>{items.length} titres</span></div>
  <div className="library-tabs"><button className={kind==="all"?"active":""} onClick={()=>changeKind("all")}>Tout</button><button className={kind==="movie"?"active":""} onClick={()=>changeKind("movie")}>Films</button><button className={kind==="tv"?"active":""} onClick={()=>changeKind("tv")}>Séries</button></div>
  <div className="library-filters"><input aria-label="Rechercher dans ma bibliothèque" placeholder="Rechercher un titre…" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/><select aria-label="Filtrer par statut" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="all">Tous les statuts</option>{Object.entries(statusNames).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
  <p className="library-results-count">{filtered.length} résultat(s)</p>
  {visible.length? <div className="library-poster-grid">{visible.map(item=><article className="library-poster-card" key={item.id}>
   {item.poster_path?<div className="library-poster" style={{backgroundImage:`url(https://image.tmdb.org/t/p/w342${item.poster_path})`}} role="img" aria-label={item.title}/>:<div className="library-poster poster-empty">{item.title}</div>}
   <div className="library-poster-info"><span className="library-poster-type">{item.media_type==="movie"?"FILM":"SÉRIE"} · {statusNames[item.status]||item.status}</span><h3>{item.title}</h3><small>{item.release_date?.slice(0,4)||"—"} · {Math.floor((item.watched_minutes||0)/60)} h {(item.watched_minutes||0)%60} min</small>
   <details className="library-item-details"><summary>Gérer ce titre</summary><LibraryItemActions id={item.id} status={item.status} mediaType={item.media_type} runtimeMinutes={item.runtime_minutes||0} episodeCount={item.episode_count||0} watchCount={item.watch_count||0}/></details></div>
  </article>)}</div>:<p className="empty-status">Aucun titre ne correspond à cette recherche.</p>}
  {pages>1&&<div className="library-pagination"><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>← Précédent</button><span>Page {page} / {pages}</span><button disabled={page===pages} onClick={()=>setPage(p=>p+1)}>Suivant →</button></div>}
 </div>
}
