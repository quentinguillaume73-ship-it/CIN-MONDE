import { NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/lib/tmdb/client";
export async function GET(request:NextRequest){
 const params=request.nextUrl.searchParams;const query=params.get("q")?.trim()??"";
 const raw=params.get("type")??"multi";const type=["multi","movie","tv","person"].includes(raw)?raw:"multi";
 const requestedPage=Number.parseInt(params.get("page")??"1",10);const page=Number.isFinite(requestedPage)?Math.min(500,Math.max(1,requestedPage)):1;
 if(!query)return NextResponse.json({error:"Le paramètre q est obligatoire."},{status:400});
 if(query.length>120)return NextResponse.json({error:"Recherche trop longue."},{status:400});
 try{const data=await searchCatalog(query,type,page);return NextResponse.json(data,{headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=600"}});}
 catch{return NextResponse.json({error:"Le catalogue est momentanément indisponible."},{status:503});}
}
