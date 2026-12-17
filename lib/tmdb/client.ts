export type CatalogItem={id:number;media_type:"movie"|"tv"|"person";title?:string;name?:string;overview?:string;release_date?:string;first_air_date?:string;poster_path?:string|null;profile_path?:string|null};
type SearchResponse={page:number;total_pages:number;total_results:number;results:CatalogItem[]};
export async function searchCatalog(query:string,type="multi",page=1):Promise<SearchResponse>{
 const token=process.env.TMDB_READ_ACCESS_TOKEN;
 if(!token)throw new Error("TMDB_READ_ACCESS_TOKEN is missing.");
 const endpoint=type==="multi"?"search/multi":`search/${type}`;
 const url=new URL(`https://api.themoviedb.org/3/${endpoint}`);
 url.searchParams.set("query",query);url.searchParams.set("include_adult","false");
 url.searchParams.set("language","fr-FR");url.searchParams.set("page",String(Math.min(500,Math.max(1,page))));
 const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:300}});
 if(!response.ok)throw new Error(`TMDB responded with ${response.status}`);
 const data=await response.json() as SearchResponse;
 if(type==="multi")data.results=data.results.filter(x=>["movie","tv","person"].includes(x.media_type));
 else data.results=data.results.map(x=>({...x,media_type:type as CatalogItem["media_type"]}));
 return data;
}
