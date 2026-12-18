import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getCatalogDetails} from "@/lib/tmdb/client";
type Item={provider_id:number;title:string;media_type:"movie"|"tv";status:string;rating:number|null;watched_minutes:number|null;watch_count:number|null;added_at:string|null;updated_at:string|null};
const statusLabels:Record<string,string>={watchlist:"À voir",watching:"En cours",completed:"Terminés",paused:"En pause",dropped:"Abandonnés"};
function Stat({label,value,detail}:{label:string;value:string|number;detail:string}){return <article className="stats-card"><p className="eyebrow">{label}</p><strong>{value}</strong><span>{detail}</span></article>}
export default async function StatisticsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/connexion");
 const {data,error}=await supabase.from("library_items").select("provider_id,title,media_type,status,rating,watched_minutes,watch_count,added_at,updated_at").eq("user_id",user.id);
 const items=(data||[]) as Item[];
 const genreRows=await Promise.all(items.filter(x=>Number(x.watched_minutes||0)>0||Number(x.watch_count||0)>0).map(async item=>{
  const details=await getCatalogDetails(item.media_type,item.provider_id).catch(()=>null);
  return {item,genres:details?.genres||[]};
 }));
 const genreTotals=new Map<string,{minutes:number;units:number}>();
 for(const row of genreRows){
  if(!row.genres.length)continue;
  const titleMinutes=Number(row.item.watched_minutes||0)/row.genres.length;
  const titleUnits=Number(row.item.watch_count||0)/row.genres.length;
  for(const genre of row.genres){
   const current=genreTotals.get(genre.name)||{minutes:0,units:0};
   current.minutes+=titleMinutes;
   current.units+=titleUnits;
   genreTotals.set(genre.name,current);
  }
 }
 const topGenres=[...genreTotals.entries()].map(([name,value])=>({name,...value})).sort((a,b)=>b.minutes-a.minutes||b.units-a.units).slice(0,6);
 const mostWatched=[...items].filter(x=>Number(x.watched_minutes||0)>0||Number(x.watch_count||0)>0).sort((a,b)=>Number(b.watched_minutes||0)-Number(a.watched_minutes||0)).slice(0,5);
 const movies=items.filter(x=>x.media_type==="movie");const series=items.filter(x=>x.media_type==="tv");
 const totalMinutes=items.reduce((s,x)=>s+Number(x.watched_minutes||0),0);const rated=items.filter(x=>x.rating!==null&&Number.isFinite(Number(x.rating)));const average=rated.length? rated.reduce((s,x)=>s+Number(x.rating),0)/rated.length:0;
 const completed=items.filter(x=>x.status==="completed").length;const watching=items.filter(x=>x.status==="watching").length;const watchCount=items.reduce((s,x)=>s+Number(x.watch_count||0),0);
 const best=[...rated].sort((a,b)=>Number(b.rating)-Number(a.rating)).slice(0,5);const worst=[...rated].sort((a,b)=>Number(a.rating)-Number(b.rating)).slice(0,5);
 const statusCounts=Object.keys(statusLabels).map(key=>({key,label:statusLabels[key],count:items.filter(x=>x.status===key).length})).filter(x=>x.count>0);
 const now=new Date();
 const firstMonth=new Date(now.getFullYear(),now.getMonth()-5,1);
 const {data:activityEvents,error:activityError}=await supabase.from("watch_events").select("watched_at,units,media_type").eq("user_id",user.id).gte("watched_at",firstMonth.toISOString());
 const activityByMonth=new Map<string,{movies:number;episodes:number}>();
 for(const event of activityEvents||[]){
  const date=new Date(event.watched_at);
  const key=date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0");
  const current=activityByMonth.get(key)||{movies:0,episodes:0};
  if(event.media_type==="movie")current.movies+=Number(event.units||1);
  else current.episodes+=Number(event.units||1);
  activityByMonth.set(key,current);
 }
 const months=Array.from({length:6},(_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-5+i,1);const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");const value=activityByMonth.get(key)||{movies:0,episodes:0};return{key,label:d.toLocaleDateString("fr-FR",{month:"short"}),movies:value.movies,episodes:value.episodes,count:value.movies+value.episodes}});
 const maxMonth=Math.max(1,...months.map(x=>x.count));const hours=Math.floor(totalMinutes/60);const mins=totalMinutes%60;
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/bibliotheque">Ma bibliothèque</Link><Link href="/profil">Mon profil</Link></nav></header><section className="page-shell stats-page"><Link className="back-link" href="/profil">← Retour à mon profil</Link><p className="eyebrow">VOTRE HISTOIRE EN CHIFFRES</p><h1 className="page-title">Mes statistiques</h1><p className="library-intro">Une vue d’ensemble de votre parcours cinématographique sur CINÉMONDE.</p>{error&&<p className="auth-message">Certaines statistiques n’ont pas pu être chargées.</p>}
 <div className="stats-grid"><Stat label="TITRES EN BIBLIOTHÈQUE" value={items.length} detail={movies.length+" films · "+series.length+" séries"}/><Stat label="TEMPS VISIONNÉ" value={hours+" h "+mins} detail="Durée cumulée enregistrée"/><Stat label="TITRES TERMINÉS" value={completed} detail={watching+" titre(s) en cours"}/><Stat label="VISIONNAGES / ÉPISODES" value={watchCount} detail="Unités comptabilisées"/><Stat label="NOTE MOYENNE" value={rated.length?average.toFixed(1)+"/10":"—"} detail={rated.length+" titre(s) noté(s)"} /><Stat label="FILMS TERMINÉS" value={movies.filter(x=>x.status==="completed").length} detail={series.filter(x=>x.status==="completed").length+" séries terminées"}/></div>
 <section className="stats-panel"><p className="eyebrow">VOS GENRES DE PRÉDILECTION</p><h2>Ce que vous aimez regarder</h2>{topGenres.length?<div className="status-bars">{topGenres.map(x=><div className="status-bar-row" key={x.name}><div><span>{x.name}</span><strong>{Math.floor(x.minutes/60)} h {Math.round(x.minutes%60)} min</strong></div><div className="status-bar-track"><i style={{width:(x.minutes/Math.max(1,...topGenres.map(g=>g.minutes))*100)+"%"}}/></div></div>)}</div>:<p className="stats-empty">Les genres apparaîtront ici après vos premiers visionnages enregistrés.</p>}<p className="stats-footnote">Temps de chaque titre réparti équitablement entre ses genres TMDB, sans double comptage.</p></section>
 <section className="stats-panel"><p className="eyebrow">VOS TITRES LES PLUS REGARDÉS</p><h2>Votre top 5</h2>{mostWatched.length?mostWatched.map((x,i)=><div className="rating-row" key={x.media_type+":"+x.provider_id}><span>{i+1}. {x.title}<small> · {x.media_type==="movie"?"Film":"Série"}</small></span><strong>{Math.floor(Number(x.watched_minutes||0)/60)} h {Number(x.watched_minutes||0)%60} min</strong></div>):<p className="stats-empty">Vos titres les plus regardés apparaîtront ici.</p>}</section>
 <section className="stats-panel"><p className="eyebrow">VOTRE UNIVERS</p><h2>Films et séries</h2><div className="media-split"><div className="media-split-item"><div className="media-split-heading"><span>Films</span><strong>{movies.length}</strong></div><div className="status-bar-track"><i style={{width:(movies.length/Math.max(1,items.length)*100)+"%"}}/></div><small>{items.length?Math.round(movies.length/items.length*100):0}% de votre bibliothèque</small></div><div className="media-split-item"><div className="media-split-heading"><span>Séries</span><strong>{series.length}</strong></div><div className="status-bar-track"><i style={{width:(series.length/Math.max(1,items.length)*100)+"%"}}/></div><small>{items.length?Math.round(series.length/items.length*100):0}% de votre bibliothèque</small></div></div></section>
 <section className="stats-panel"><p className="eyebrow">VOS RECORDS</p><h2>Vos habitudes de visionnage</h2><div className="records-grid"><div className="record-item"><span>Plus de temps consacré</span><strong>{[...items].sort((a,b)=>Number(b.watched_minutes||0)-Number(a.watched_minutes||0))[0]?.title||"—"}</strong><small>{items.length?Math.floor(Math.max(0,...items.map(x=>Number(x.watched_minutes||0)))/60)+" h "+(Math.max(0,...items.map(x=>Number(x.watched_minutes||0)))%60)+" min":"Aucune donnée"}</small></div><div className="record-item"><span>Le plus visionné</span><strong>{[...items].sort((a,b)=>Number(b.watch_count||0)-Number(a.watch_count||0))[0]?.title||"—"}</strong><small>{items.length?Math.max(0,...items.map(x=>Number(x.watch_count||0)))+" visionnage(s) / épisode(s)":"Aucune donnée"}</small></div><div className="record-item"><span>Votre meilleure note</span><strong>{best[0]?.title||"—"}</strong><small>{best[0]?Number(best[0].rating).toFixed(1)+"/10":"Notez un titre pour établir votre record"}</small></div></div></section>
 <section className="stats-panel"><p className="eyebrow">VOTRE BIBLIOTHÈQUE</p><h2>Répartition par statut</h2>{statusCounts.length?<div className="status-bars">{statusCounts.map(x=><div className="status-bar-row" key={x.key}><div><span>{x.label}</span><strong>{x.count}</strong></div><div className="status-bar-track"><i style={{width:(x.count/Math.max(1,items.length)*100)+"%"}}/></div></div>)}</div>:<p className="stats-empty">Ajoutez des titres à votre bibliothèque pour voir cette répartition.</p>}</section>
 <section className="stats-panel"><p className="eyebrow">VOTRE RYTHME</p><h2>Films et épisodes regardés</h2>{activityError&&<p className="stats-empty">L’historique mensuel est momentanément indisponible.</p>}<div className="month-chart">{months.map(x=><div className="month-column" key={x.key}><strong>{x.count}</strong><div className="month-track month-track-stacked"><i className="month-movies" style={{height:(x.movies/maxMonth*100)+"%"}}/><i className="month-episodes" style={{height:(x.episodes/maxMonth*100)+"%"}}/></div><span>{x.label}</span></div>)}</div><div className="month-legend"><span><i className="month-legend-movie"/> Films</span><span><i className="month-legend-episode"/> Épisodes</span></div></section>
 <div className="stats-ratings"><section className="stats-panel"><p className="eyebrow">VOS COUPS DE CŒUR</p><h2>Les mieux notés</h2>{best.length?best.map(x=><div className="rating-row" key={x.title}><span>{x.title}</span><strong>{Number(x.rating).toFixed(1)}/10</strong></div>):<p className="stats-empty">Notez vos titres pour faire apparaître vos favoris.</p>}</section><section className="stats-panel"><p className="eyebrow">VOTRE REGARD</p><h2>Les moins bien notés</h2>{worst.length?worst.map(x=><div className="rating-row" key={x.title}><span>{x.title}</span><strong>{Number(x.rating).toFixed(1)}/10</strong></div>):<p className="stats-empty">Vos notes apparaîtront ici.</p>}</section></div>
 <Link className="profile-library-link" href="/recap">Voir mon récap annuel →</Link><p className="stats-footnote">Les statistiques reposent sur les informations enregistrées dans votre bibliothèque. Le temps visionné et les visionnages ne sont comptabilisés que lorsqu’ils sont renseignés.</p><Link className="profile-library-link" href="/bibliotheque">Mettre à jour ma bibliothèque →</Link></section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>
}
