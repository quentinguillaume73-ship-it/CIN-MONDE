export type CatalogItem={id:number;media_type:"movie"|"tv"|"person";title?:string;name?:string;overview?:string;release_date?:string;first_air_date?:string;poster_path?:string|null;profile_path?:string|null;genre_ids?:number[];vote_average?:number};
type SearchResponse={page:number;total_pages:number;total_results:number;results:CatalogItem[]};
export type CatalogDetails={id:number;title?:string;name?:string;overview?:string;poster_path?:string|null;profile_path?:string|null;backdrop_path?:string|null;release_date?:string;first_air_date?:string;runtime?:number;episode_run_time?:number[];number_of_seasons?:number;number_of_episodes?:number;genres?:{id:number;name:string}[];status?:string;vote_average?:number;tagline?:string;birthday?:string|null;place_of_birth?:string|null;known_for_department?:string;biography?:string;credits?:{cast?:{id:number;name:string;character?:string;profile_path?:string|null}[];crew?:{id:number;name:string;job?:string;department?:string}[]};videos?:{results:{id:string;key:string;name:string;site:string;type:string;official?:boolean}[]};seasons?:{id:number;name:string;season_number:number;episode_count:number;air_date?:string|null;poster_path?:string|null}[]};
async function tmdb<T>(path:string):Promise<T>{const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");const url=new URL(`https://api.themoviedb.org/3/${path}`);url.searchParams.set("language","fr-FR");const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:300}});if(!response.ok)throw new Error(`TMDB responded with ${response.status}`);return response.json() as Promise<T>;}
export async function searchCatalog(query:string,type="multi",page=1):Promise<SearchResponse>{const endpoint=type==="multi"?"search/multi":`search/${type}`;const url=new URL(`https://api.themoviedb.org/3/${endpoint}`);url.searchParams.set("query",query);url.searchParams.set("include_adult","false");url.searchParams.set("language","fr-FR");url.searchParams.set("page",String(Math.min(500,Math.max(1,page))));const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:300}});if(!response.ok)throw new Error(`TMDB responded with ${response.status}`);const data=await response.json() as SearchResponse;if(type==="multi")data.results=data.results.filter(x=>["movie","tv","person"].includes(x.media_type));else data.results=data.results.map(x=>({...x,media_type:type as CatalogItem["media_type"]}));return data;}
export async function getCatalogDetails(type:"movie"|"tv"|"person",id:number){const extra=type==="person"?"":"?append_to_response=credits,videos";return tmdb<CatalogDetails>(`${type}/${id}${extra}`);}



export type PersonalizedRecommendation = CatalogItem & {
 recommendationReason: string;
 matchCount: number;
};

export async function getPersonalizedRecommendations(
 seeds:{provider_id:number;media_type:"movie"|"tv";rating:number|null;status:string;title:string}[],
 excludeMovieIds:number[],
 excludeTvIds:number[],
 page=1
):Promise<PersonalizedRecommendation[]>{
 const token=process.env.TMDB_READ_ACCESS_TOKEN;
 if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");
 const safePage=Math.min(20,Math.max(1,Math.floor(page)));
 // High ratings are positive signals; unrated completed titles are neutral discovery seeds.
 const positive=seeds.filter(x=>x.rating===null||x.rating>=7);
 const chosen=[...positive].sort((a,b)=>{
  const score=(x:typeof a)=>(x.rating===null?4:x.rating*2)+(x.status==="completed"?3:x.status==="watching"?2:0);
  return score(b)-score(a);
 }).slice(0,8);
 if(!chosen.length)return [];
 const lists=await Promise.all(chosen.map(async seed=>{
  const pages=await Promise.all(Array.from({length:safePage},async(_,index)=>{
   const url=new URL("https://api.themoviedb.org/3/"+seed.media_type+"/"+seed.provider_id+"/recommendations");
   url.searchParams.set("language","fr-FR");
   url.searchParams.set("page",String(index+1));
   const response=await fetch(url,{headers:{Authorization:"Bearer "+token,accept:"application/json"},next:{revalidate:1800}});
   if(!response.ok)return [] as (CatalogItem & {vote_average?:number})[];
   const data=await response.json() as {results:(CatalogItem & {vote_average?:number})[]};
   return data.results;
  }));
  const seedWeight=(seed.rating===null?4:seed.rating*2)+(seed.status==="completed"?3:seed.status==="watching"?2:0);
  return pages.flat().map(item=>({...item,media_type:seed.media_type,seedWeight,seedTitle:seed.title,seedRating:seed.rating}));
 }));
 const scores=new Map<string,{item:CatalogItem & {vote_average?:number};score:number;matches:number;reasonSeeds:{title:string;rating:number|null;weight:number}[]}>();
 for(const list of lists)for(const item of list){
  const key=item.media_type+":"+item.id;
  const old=scores.get(key);
  if(old){old.score+=item.seedWeight;old.matches+=1;old.reasonSeeds.push({title:item.seedTitle,rating:item.seedRating,weight:item.seedWeight});}
  else scores.set(key,{item,score:item.seedWeight,matches:1,reasonSeeds:[{title:item.seedTitle,rating:item.seedRating,weight:item.seedWeight}]});
 }
 const excluded=new Set([...excludeMovieIds.map(id=>"movie:"+id),...excludeTvIds.map(id=>"tv:"+id)]);
 return [...scores.entries()].filter(([key])=>!excluded.has(key))
  .sort((a,b)=>(b[1].score+b[1].matches*3+(b[1].item.vote_average||0)/10)-(a[1].score+a[1].matches*3+(a[1].item.vote_average||0)/10))
  .slice((safePage-1)*24,safePage*24).map(([,value])=>{
   const sources=value.reasonSeeds.sort((a,b)=>b.weight-a.weight).slice(0,2);
   const names=sources.map(x=>x.title);
   const reason=names.length>1
    ? "Retenu grâce à plusieurs titres de votre sélection : "+names.join(" et ")
    : sources[0].rating!==null
      ? "Dans la continuité de "+names[0]+", que vous avez bien noté"
      : "Dans la continuité de "+names[0]+", présent dans vos visionnages";
   return {...value.item,recommendationReason:reason,matchCount:value.matches};
  });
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
