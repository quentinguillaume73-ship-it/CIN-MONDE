export type CatalogItem={id:number;media_type:"movie"|"tv"|"person";title?:string;name?:string;overview?:string;release_date?:string;first_air_date?:string;poster_path?:string|null;profile_path?:string|null};
type SearchResponse={page:number;total_pages:number;total_results:number;results:CatalogItem[]};
export type CatalogDetails={id:number;title?:string;name?:string;overview?:string;poster_path?:string|null;profile_path?:string|null;backdrop_path?:string|null;release_date?:string;first_air_date?:string;runtime?:number;episode_run_time?:number[];number_of_seasons?:number;number_of_episodes?:number;genres?:{id:number;name:string}[];status?:string;vote_average?:number;tagline?:string;birthday?:string|null;place_of_birth?:string|null;known_for_department?:string;biography?:string};
async function tmdb<T>(path:string):Promise<T>{const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");const url=new URL(`https://api.themoviedb.org/3/${path}`);url.searchParams.set("language","fr-FR");const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:300}});if(!response.ok)throw new Error(`TMDB responded with ${response.status}`);return response.json() as Promise<T>;}
export async function searchCatalog(query:string,type="multi",page=1):Promise<SearchResponse>{const endpoint=type==="multi"?"search/multi":`search/${type}`;const url=new URL(`https://api.themoviedb.org/3/${endpoint}`);url.searchParams.set("query",query);url.searchParams.set("include_adult","false");url.searchParams.set("language","fr-FR");url.searchParams.set("page",String(Math.min(500,Math.max(1,page))));const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:300}});if(!response.ok)throw new Error(`TMDB responded with ${response.status}`);const data=await response.json() as SearchResponse;if(type==="multi")data.results=data.results.filter(x=>["movie","tv","person"].includes(x.media_type));else data.results=data.results.map(x=>({...x,media_type:type as CatalogItem["media_type"]}));return data;}
export async function getCatalogDetails(type:"movie"|"tv"|"person",id:number){return tmdb<CatalogDetails>(`${type}/${id}`);}



export async function getPersonalizedRecommendations(seeds:{provider_id:number;media_type:"movie"|"tv";rating:number|null;status:string;title:string}[],excludeMovieIds:number[],excludeTvIds:number[]){
 const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");
 // A title rated below 5/10 is a negative signal and must never be used as a positive recommendation seed.
 const positive=seeds.filter(x=>x.rating===null||x.rating>=7);
 const chosen=[...positive].sort((a,b)=>{
  const score=(x:typeof a)=>(x.rating===null?4:x.rating*2)+(x.status==="completed"?3:x.status==="watching"?2:0);
  return score(b)-score(a);
 }).slice(0,8);
 if(!chosen.length)return [];
 const lists=await Promise.all(chosen.map(async seed=>{
  const url=new URL("https://api.themoviedb.org/3/"+seed.media_type+"/"+seed.provider_id+"/recommendations");
  url.searchParams.set("language","fr-FR");url.searchParams.set("page","1");
  const response=await fetch(url,{headers:{Authorization:"Bearer "+token,accept:"application/json"},next:{revalidate:0}});
  if(!response.ok)return [] as (CatalogItem & {vote_average?:number;seedWeight:number;seedTitle:string})[];
  const data=await response.json() as {results:(CatalogItem & {vote_average?:number})[]};
  const seedWeight=(seed.rating===null?4:seed.rating*2)+(seed.status==="completed"?3:seed.status==="watching"?2:0);
  return data.results.map(item=>({...item,media_type:seed.media_type,seedWeight,seedTitle:seed.title}));
 }));
 const scores=new Map<string,{item:CatalogItem & {vote_average?:number};score:number;matches:number;reasonTitle:string;reasonWeight:number}>();
 for(const list of lists)for(const item of list){const key=item.media_type+":"+item.id;const old=scores.get(key);if(old){old.score+=item.seedWeight;old.matches+=1;if(item.seedWeight>old.reasonWeight){old.reasonTitle=item.seedTitle;old.reasonWeight=item.seedWeight}}else scores.set(key,{item,score:item.seedWeight,matches:1,reasonTitle:item.seedTitle,reasonWeight:item.seedWeight})}
 const excluded=new Set([...excludeMovieIds.map(id=>"movie:"+id),...excludeTvIds.map(id=>"tv:"+id)]);
 return [...scores.entries()].filter(([key])=>!excluded.has(key))
  .sort((a,b)=>(b[1].score+b[1].matches*3+(b[1].item.vote_average||0)/10)-(a[1].score+a[1].matches*3+(a[1].item.vote_average||0)/10))
  .slice(0,24).map(([,value])=>({...value.item,recommendationReason:`Parce que vous avez aimé ${value.reasonTitle}`}));
}

export type UpcomingItem=CatalogItem & {release_date?:string;first_air_date?:string;vote_average?:number};
export async function getUpcomingReleases(days=120){
 const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");
 const today=new Date().toISOString().slice(0,10);
 const until=new Date(Date.now()+days*86400000).toISOString().slice(0,10);
 const headers={Authorization:"Bearer "+token,accept:"application/json"};
 const movieUrl=new URL("https://api.themoviedb.org/3/discover/movie");
 movieUrl.searchParams.set("language","fr-FR");movieUrl.searchParams.set("region","FR");movieUrl.searchParams.set("include_adult","false");movieUrl.searchParams.set("sort_by","primary_release_date.asc");movieUrl.searchParams.set("primary_release_date.gte",today);movieUrl.searchParams.set("primary_release_date.lte",until);movieUrl.searchParams.set("page","1");
 const tvUrl=new URL("https://api.themoviedb.org/3/discover/tv");
 tvUrl.searchParams.set("language","fr-FR");tvUrl.searchParams.set("sort_by","first_air_date.asc");tvUrl.searchParams.set("first_air_date.gte",today);tvUrl.searchParams.set("first_air_date.lte",until);tvUrl.searchParams.set("page","1");
 const [movieResponse,tvResponse]=await Promise.all([fetch(movieUrl,{headers,next:{revalidate:1800}}),fetch(tvUrl,{headers,next:{revalidate:1800}})]);
 if(!movieResponse.ok||!tvResponse.ok)throw new Error("TMDB upcoming releases request failed.");
 const [movies,tv]=await Promise.all([movieResponse.json() as Promise<{results:UpcomingItem[]}>,tvResponse.json() as Promise<{results:UpcomingItem[]}>]);
 return [...movies.results.map(x=>({...x,media_type:"movie" as const})),...tv.results.map(x=>({...x,media_type:"tv" as const}))].sort((a,b)=>(a.release_date||a.first_air_date||"").localeCompare(b.release_date||b.first_air_date||"")).slice(0,60);
}
