import {NextRequest,NextResponse} from "next/server";
type Provider={provider_name:string;logo_path:string|null;provider_id:number};
export async function GET(request:NextRequest){
 const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)return NextResponse.json({error:"Service indisponible."},{status:503});
 const requested=request.nextUrl.searchParams.get("country")||"auto";const detected=request.headers.get("x-vercel-ip-country")||"FR";const country=(requested==="auto"?detected:requested).toUpperCase();
 if(!/^[A-Z]{2}$/.test(country))return NextResponse.json({error:"Pays invalide."},{status:400});
 try{const response=await fetch(`https://api.themoviedb.org/3/watch/providers/movie?watch_region=${country}&language=fr-FR`,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:86400}});if(!response.ok)throw new Error("TMDB error");const data=await response.json() as {results?:Provider[]};return NextResponse.json({country,providers:data.results||[]},{headers:{"Cache-Control":"private, max-age=3600"}})}catch{return NextResponse.json({error:"Impossible de charger les logos."},{status:502})}
}
