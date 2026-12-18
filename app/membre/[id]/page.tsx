import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import FollowButton from "@/components/FollowButton";
type Props={params:Promise<{id:string}>};
export default async function MemberPage({params}:Props){
 const {id}=await params;
 const supabase=await createClient();
 const {data:profile}=await supabase.from("profiles").select("id,display_name,username,avatar_url,is_public,created_at").eq("id",id).maybeSingle();
 if(!profile||!profile.is_public)notFound();
 const {data:{user}}=await supabase.auth.getUser();
 const [{count:followers},{count:following},{data:titles},{data:collections}]=await Promise.all([
  supabase.from("profile_follows").select("*",{count:"exact",head:true}).eq("followed_id",id),
  supabase.from("profile_follows").select("*",{count:"exact",head:true}).eq("follower_id",id),
  supabase.from("library_items").select("id,title,media_type,poster_path,release_date,status,rating").eq("user_id",id).eq("is_public",true).order("updated_at",{ascending:false}).limit(30),
  supabase.from("custom_collections").select("id,name,description,collection_items(id,title,media_type,poster_path)").eq("user_id",id).eq("is_public",true).order("created_at",{ascending:false})
 ]);
 let follows=false;
 if(user&&user.id!==id){const {data}=await supabase.from("profile_follows").select("id").eq("follower_id",user.id).eq("followed_id",id).maybeSingle();follows=!!data;}
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/recherche">Découvrir</Link><Link href="/profil">Mon profil</Link></nav></header><section className="page-shell member-page"><p className="eyebrow">COMMUNAUTÉ CINÉMONDE</p><div className="member-heading">{profile.avatar_url?<img src={profile.avatar_url} alt=""/>:<div className="member-avatar">{(profile.display_name||"C").slice(0,1).toUpperCase()}</div>}<div><h1 className="page-title">{profile.display_name||profile.username||"Cinéphile"}</h1><p className="library-intro">@{profile.username||"membre"}</p></div></div><div className="member-stats"><span><strong>{followers||0}</strong> abonnés</span><span><strong>{following||0}</strong> abonnements</span><span><strong>{titles?.length||0}</strong> titres publics</span></div>{user&&user.id!==id&&<FollowButton targetId={id} initialFollowing={follows}/>}<h2 className="member-section-title">Collections partagées</h2>{collections?.length?<div className="member-collections">{collections.map((collection:any)=><section className="member-collection" key={collection.id}><h3>{collection.name}</h3>{collection.description&&<p>{collection.description}</p>}<div className="member-collection-posters">{(collection.collection_items||[]).map((item:any)=><div key={item.id}>{item.poster_path?<img src={"https://image.tmdb.org/t/p/w185"+item.poster_path} alt={item.title||""}/>:<span>{item.title}</span>}</div>)}</div></section>)}</div>:<p className="quiet">Aucune collection partagée pour le moment.</p>}<h2 className="member-section-title">Sa sélection publique</h2>{titles?.length?<div className="library-poster-grid">{titles.map(t=><article className="library-poster-card" key={t.id}>{t.poster_path?<img className="library-poster" src={"https://image.tmdb.org/t/p/w342"+t.poster_path} alt={t.title}/>:<div className="library-poster poster-empty">{t.title}</div>}<div className="library-poster-info"><span className="library-poster-type">{t.media_type==="movie"?"FILM":"SÉRIE"}</span><h3>{t.title}</h3>{t.rating!==null&&<small>Note : {t.rating}/10</small>}</div></article>)}</div>:<p className="quiet">Aucun titre n’a été partagé pour le moment.</p>}</section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>
}