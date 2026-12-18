import {NextRequest,NextResponse} from "next/server";
type Provider={provider_id:number;provider_name:string;logo_path:string|null;display_priority:number};
type WatchResponse={id:number;results?:Record<string,{link?:string;flatrate?:Provider[];rent?:Provider[];buy?:Provider[];free?:Provider[];ads?:Provider[]}>};
const supported=["movie","tv"];
export async function GET(request:NextRequest,{params}:{params:Promise<{type:string;id:string}>}){
 const {type,id:rawId}=await params;const id=Number(rawId);
 if(!supported.includes(type)||!Number.isInteger(id)||id<1)return NextResponse.json({error:"Requête invalide."},{status:400});
 const token=process.env.TMDB_READ_ACCESS_TOKEN;if(!token)return NextResponse.json({error:"Service momentanément indisponible."},{status:503});
 const requested=request.nextUrl.searchParams.get("country")||"auto";
 const headerCountry=request.headers.get("x-vercel-ip-country")||request.headers.get("cf-ipcountry")||"";
 const country=(requested==="auto"?(headerCountry||"FR"):requested).toUpperCase();
 if(!/^[A-Z]{2}$/.test(country))return NextResponse.json({error:"Pays invalide."},{status:400});
 try{
  const response=await fetch(`https://api.themoviedb.org/3/${type}/${id}/watch/providers`,{headers:{Authorization:`Bearer ${token}`,accept:"application/json"},next:{revalidate:21600}});
  if(!response.ok)throw new Error("TMDB error");
  const payload=await response.json() as WatchResponse;
  return NextResponse.json({country,offers:payload.results?.[country]||null,checkedAt:new Date().toISOString()},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return NextResponse.json({error:"Les disponibilités ne peuvent pas être chargées actuellement."},{status:502})}
}
