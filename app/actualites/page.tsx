import Link from "next/link";
import {createClient} from "@/lib/supabase/server";
import ActivityInteractions from "@/components/ActivityInteractions";

type Profile={id:string;username:string|null;display_name:string|null;avatar_url:string|null};
type Activity={id:string;kind:"title"|"collection";userId:string;date:string;title:string;mediaType?:string;posterPath?:string|null;description?:string};

export default async function ActivityPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/communaute">Communauté</Link><Link href="/connexion">Connexion</Link></nav></header><section className="page-shell activity-page"><Link className="back-link" href="/">← Accueil</Link><p className="eyebrow">VOTRE CERCLE CINÉMA</p><h1 className="page-title">Fil d’actualité</h1><p className="library-intro">Connectez-vous pour retrouver les nouveautés des cinéphiles que vous suivez.</p><Link className="privacy-save" href="/connexion">Se connecter →</Link></section></main>;
 const {data:following}=await supabase.from("profile_follows").select("followed_id").eq("follower_id",user.id);
 const ids=(following||[]).map((item:{followed_id:string})=>item.followed_id);
 const profiles:Profile[]=[];const activities:Activity[]=[];
 if(ids.length){
  const [{data:profileRows},{data:titleRows},{data:collectionRows}]=await Promise.all([
   supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",ids).eq("is_public",true),
   supabase.from("library_items").select("id,user_id,title,media_type,poster_path,added_at").in("user_id",ids).eq("is_public",true).order("added_at",{ascending:false}).limit(60),
   supabase.from("custom_collections").select("id,user_id,name,description,created_at").in("user_id",ids).eq("is_public",true).order("created_at",{ascending:false}).limit(40)
  ]);
  profiles.push(...((profileRows||[]) as Profile[]));
  const allowed=new Set(profiles.map(p=>p.id));
  for(const item of titleRows||[])if(allowed.has(item.user_id))activities.push({id:item.id,kind:"title",userId:item.user_id,date:item.added_at,title:item.title,mediaType:item.media_type,posterPath:item.poster_path});
  for(const item of collectionRows||[])if(allowed.has(item.user_id))activities.push({id:item.id,kind:"collection",userId:item.user_id,date:item.created_at,title:item.name,description:item.description});
 }
 const profileMap=new Map(profiles.map(p=>[p.id,p]));
 activities.sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime());
 const visible=activities.slice(0,50);
 const likeRows=visible.length?(await supabase.from("activity_likes").select("activity_type,activity_id,user_id").in("activity_id",visible.map(a=>a.id))).data||[]:[];
 const likeStats=new Map<string,{count:number;liked:boolean}>();
 for(const row of likeRows){const key=row.activity_type+":"+row.activity_id;const current=likeStats.get(key)||{count:0,liked:false};current.count++;if(row.user_id===user.id)current.liked=true;likeStats.set(key,current);}
 const formatDate=(value:string)=>new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric"}).format(new Date(value));
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">CINÉMONDE<span>✦</span></Link><nav className="top-nav"><Link href="/communaute">Communauté</Link><Link href="/notifications">Notifications</Link><Link href="/bibliotheque">Ma bibliothèque</Link><Link href="/profil">Mon profil</Link></nav></header><section className="page-shell activity-page"><Link className="back-link" href="/">← Accueil</Link><p className="eyebrow">VOTRE CERCLE CINÉMA</p><h1 className="page-title">Fil d’actualité</h1><p className="library-intro">Les dernières découvertes des cinéphiles que vous suivez.</p>{!ids.length?<div className="activity-empty"><h2>Votre fil commence ici.</h2><p>Suivez des membres pour voir leurs nouveaux films, séries et collections partagées.</p><Link href="/communaute">Découvrir la communauté →</Link></div>:!visible.length?<div className="activity-empty"><h2>Rien de nouveau pour le moment.</h2><p>Les prochaines nouveautés partagées par les membres que vous suivez apparaîtront ici.</p><Link href="/communaute">Trouver d’autres cinéphiles →</Link></div>:<div className="activity-list">{visible.map(activity=>{const profile=profileMap.get(activity.userId);if(!profile)return null;const stats=likeStats.get(activity.kind+":"+activity.id)||{count:0,liked:false};return <article className="activity-card" id={activity.kind+"-"+activity.id} key={activity.kind+activity.id}><Link className="activity-author" href={"/membre/"+profile.id}>{profile.avatar_url?<img src={profile.avatar_url} alt=""/>:<span className="activity-avatar">{(profile.display_name||profile.username||"C").slice(0,1).toUpperCase()}</span>}<span><strong>{profile.display_name||profile.username||"Cinéphile"}</strong><small>@{profile.username||"membre"}</small></span></Link><div className="activity-body"><p className="activity-kind">{activity.kind==="title"?"A AJOUTÉ À SA BIBLIOTHÈQUE":"A CRÉÉ UNE COLLECTION"}</p><div className="activity-content">{activity.kind==="title"&&activity.posterPath?<img src={"https://image.tmdb.org/t/p/w185"+activity.posterPath} alt=""/>:<span className="activity-symbol">{activity.kind==="title"?(activity.mediaType==="movie"?"🎬":"📺"):"📚"}</span>}<div><h2>{activity.title}</h2><p>{activity.kind==="title"?(activity.mediaType==="movie"?"Film":"Série"):activity.description||"Une nouvelle collection partagée"}</p></div></div><small className="activity-date">{formatDate(activity.date)}</small><ActivityInteractions kind={activity.kind} activityId={activity.id} currentUserId={user.id} initialLikes={stats.count} initialLiked={stats.liked}/></div></article>})}</div>}</section><footer><span>© {new Date().getFullYear()} CINÉMONDE</span><span>VOTRE HISTOIRE, VOTRE CINÉMA</span></footer></main>;
}
