import { searchCatalog } from "@/lib/tmdb/client";
type SearchParams = Promise<{q?:string;type?:string;page?:string}>;
function poster(path?:string|null){return path?`https://image.tmdb.org/t/p/w342${path}`:null;}
export default async function SearchPage({searchParams}:{searchParams:SearchParams}){
 const p=await searchParams;const query=p.q?.trim()??"";const type=["movie","tv","person"].includes(p.type??"")?p.type!:"multi";
 const requestedPage=Number.parseInt(p.page??"1",10);const currentPage=Number.isFinite(requestedPage)?Math.min(500,Math.max(1,requestedPage)):1;
 const results=query?await searchCatalog(query,type,currentPage).catch(()=>null):null;
 const pageUrl=(n:number)=>`/recherche?q=${encodeURIComponent(query)}&type=${type}&page=${n}`;
 return <main className="shell page-shell"><a className="back-link" href="/">← Retour à l’accueil</a><p className="eyebrow">CATALOGUE INTERNATIONAL</p><h1 className="page-title">Recherche</h1>
 <form action="/recherche" className="search"><label className="sr-only" htmlFor="q">Votre recherche</label><input id="q" name="q" defaultValue={query} placeholder="Film, série, acteur…"/><input type="hidden" name="type" value={type}/><button type="submit">Rechercher →</button></form>
 {!query&&<p className="quiet">Saisissez un titre ou un nom pour commencer.</p>}
 {query&&results===null&&<p className="notice">Le catalogue n’est pas encore connecté. Vérifiez la configuration du jeton TMDB côté serveur.</p>}
 {results&&<section className="results"><p className="quiet">{results.total_results} résultat(s) au total · page {results.page} sur {results.total_pages}</p><div className="result-grid">{results.results.map(item=>{const image=poster(item.poster_path||item.profile_path);const title=item.title||item.name||"Sans titre";const kind=item.media_type==="movie"?"FILM":item.media_type==="tv"?"SÉRIE":"PERSONNALITÉ";const date=item.release_date||item.first_air_date;return <article className="catalog-card" key={item.id+"-"+item.media_type}>{image?<img className="catalog-poster" src={image} alt={`Affiche de ${title}`} loading="lazy"/>:<div className="poster-placeholder">CINÉMONDE</div>}<div className="catalog-info"><span className="result-type">{kind}</span><h2>{title}</h2><p>{date?date.slice(0,4):"Date inconnue"}</p>{item.overview&&<p className="catalog-overview">{item.overview}</p>}</div></article>})}</div>
 <nav className="pagination" aria-label="Pagination des résultats">{currentPage>1&&<a href={pageUrl(currentPage-1)}>← Précédent</a>}{currentPage<results.total_pages&&<a href={pageUrl(currentPage+1)}>Suivant →</a>}</nav></section>}
 <footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>DONNÉES DE CATALOGUE : TMDB</span></footer></main>;
}
