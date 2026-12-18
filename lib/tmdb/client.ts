export type CatalogItem={id:number;media_type:"movie"|"tv"|"person";title?:string;name?:string;overview?:string;release_date?:string;first_air_date?:string;poster_path?:string|null;profile_path?:string|null};
type SearchResponse={page:number;total_pages:number;total_results:number;results:CatalogItem[]};
export type CatalogDetails={id:number;title?:string;name?:string;overview?:string;poster_path?:string|null;profile_path?:string|null;backdrop_path?:string|null;release_date?:string;first_air_date?:string;runtime?:number;episode_run_time?:number[];number_of_seasons?:number;number_of_episodes?:number;genres?:{id:number;name:string}[];status?:string;vote_average?:number;tagline?:string;birthday?:string|null;place_of_birth?:string|null;known_for_department?:string;biography?:string};
async function tmdb<T>(path:string):Promise<T>{const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");const url=new URL(`https://api.themoviedb.org/3/${path}`);url.searchParams.set("language","fr-FR");const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:300}});if(!response.ok)throw new Error(`TMDB responded with ${response.status}`);return response.json() as Promise<T>;}
export async function searchCatalog(query:string,type="multi",page=1):Promise<SearchResponse>{const endpoint=type==="multi"?"search/multi":`search/${type}`;const url=new URL(`https://api.themoviedb.org/3/${endpoint}`);url.searchParams.set("query",query);url.searchParams.set("include_adult","false");url.searchParams.set("language","fr-FR");url.searchParams.set("page",String(Math.min(500,Math.max(1,page))));const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:300}});if(!response.ok)throw new Error(`TMDB responded with ${response.status}`);const data=await response.json() as SearchResponse;if(type==="multi")data.results=data.results.filter(x=>["movie","tv","person"].includes(x.media_type));else data.results=data.results.map(x=>({...x,media_type:type as CatalogItem["media_type"]}));return data;}
export async function getCatalogDetails(type:"movie"|"tv"|"person",id:number){return tmdb<CatalogDetails>(`${type}/${id}`);}

export async function getRecommendations(seedGenres:number[],excludeMovieIds:number[],excludeTvIds:number[]){
 const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");
 const genres=[...new Set(seedGenres)].slice(0,8);const genreParam=genres.join("|");
 const discover=async(type:"movie"|"tv")=>{
  const url=new URL(`https://api.themoviedb.org/3/discover/${type}`);
  url.searchParams.set("language","fr-FR");url.searchParams.set("sort_by","vote_average.desc");url.searchParams.set("vote_count.gte","80");url.searchParams.set("page","1");url.searchParams.set("include_adult","false");
  if(genreParam)url.searchParams.set("with_genres",genreParam);
  const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:3600}});
  if(!response.ok)throw new Error(`TMDB recommendations failed: ${response.status}`);
  const data=await response.json() as {results:CatalogItem[]};
  const excluded=type==="movie"?excludeMovieIds:excludeTvIds;
  return data.results.filter(item=>!excluded.includes(item.id)).slice(0,12).map(item=>({...item,media_type:type}));
 };
 const [movies,tv]=await Promise.all([discover("movie"),discover("tv")]);
 return [...movies,...tv].sort((a,b)=>((b as CatalogItem & {vote_average?:number}).vote_average||0)-((a as CatalogItem & {vote_average?:number}).vote_average||0)).slice(0,18);
}
