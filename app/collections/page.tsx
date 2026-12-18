import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import CollectionsManager from "@/components/CollectionsManager";
type Item={id:string;title:string;media_type:"movie"|"tv";poster_path:string|null;release_date:string|null};
type CollectionRow={id:string;name:string;description:string|null;collection_items:{library_items:Item|null}[]};
export default async function CollectionsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/connexion");
 const [{data:library},{data:rows}]=await Promise.all([
  supabase.from("library_items").select("id,title,media_type,poster_path,release_date").eq("user_id",user.id).order("title"),
  supabase.from("custom_collections").select("id,name,description,collection_items(library_items(id,title,media_type,poster_path,release_date))").eq("user_id",user.id).order("created_at",{ascending:false})
 ]);
 const collectionRows=(rows||[]) as unknown as CollectionRow[];
 const collections=collectionRows.map(c=>({id:c.id,name:c.name,description:c.description||"",items:c.collection_items.map(x=>x.library_items).filter((item):item is Item=>item!==null)}));
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/bibliotheque">Ma bibliothèque</Link><Link href="/profil">Mon profil</Link></nav></header><section className="page-shell"><Link className="back-link" href="/">← Retour à l’accueil</Link><p className="eyebrow">ORGANISEZ VOTRE UNIVERS</p><h1 className="page-title">Mes collections</h1><p className="library-intro">Créez vos propres sélections : sagas, soirées cinéma, réalisateurs préférés ou univers à explorer.</p><CollectionsManager initialCollections={collections} library={(library||[]) as Item[]}/></section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>
}
