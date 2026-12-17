import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {forDesk} from './rewrite.mjs'
const read=f=>readFileSync(f,'utf8'),json=f=>JSON.parse(read(f))
const brands=json('desks.json')
const regions={kerala:'കേരളം',india:'ഇന്ത്യ',world:'ലോകം'}
const icons='rail medicine sea school court economy air nature weather power city tech public space sports globe'.split(' ')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const whitelist={'Asianet News':'asianetnews.com','Siraj':'sirajlive.com'}
const schemaJSON=data=>JSON.stringify(data).replaceAll('<','\\u003c')
const metadata=(s,name,portal,canonical,image)=>{
 const description=s.b.replace(/\s+/gu,' ').trim().slice(0,180).replace(/\s+\S*$/u,'')
 const publisher={'@type':'NewsMediaOrganization',name,url:portal}
 const section=regions[s.cat]
 const data={'@context':'https://schema.org','@type':'NewsArticle','@id':canonical+'#article',
  url:canonical,mainEntityOfPage:canonical,inLanguage:'ml-IN',headline:s.h,description,articleBody:s.b,
  articleSection:section,datePublished:new Date(s.at*1000).toISOString(),author:publisher,publisher,
  citation:{'@type':'CreativeWork',url:s.url,publisher:{'@type':'Organization',name:s.source}},
  ...(image?{image:[image]}:{})}
 const meta=(key,v)=>'<meta '+(key.startsWith('og:')||key.startsWith('article:')?'property':'name')+'="'+key+'" content="'+esc(v)+'">'
 return ['<!--seo-->','<link rel="canonical" href="'+esc(canonical)+'">',meta('robots','index,follow,max-image-preview:large'),
  meta('description',description),meta('og:type','article'),meta('og:site_name',name),meta('og:locale','ml_IN'),
  meta('og:url',canonical),meta('og:title',s.h),meta('og:description',description),
  meta('article:published_time',data.datePublished),meta('article:section',section),
  meta('twitter:card',image?'summary_large_image':'summary'),meta('twitter:title',s.h),meta('twitter:description',description),
  image?meta('og:image',image)+meta('twitter:image',image)+meta('og:image:alt','പ്രതീകാത്മക ചിത്രം · '+s.h):'',
  '<script type="application/ld+json">'+schemaJSON(data)+'</script>','<!--/seo-->'].join('')
}
const incoming=Object.keys(regions).map(k=>existsSync('inputs/'+k+'.json')?json('inputs/'+k+'.json'):null).filter(Boolean)
const previous=existsSync('previous.json')?json('previous.json'):[]
const seen=new Set(),pool=[]
for(const r of [...json('reviewed.json'),...incoming,...previous]){
 if(!r||!/^news-[a-f0-9]{16}$/.test(r.id)||!Object.hasOwn(regions,r.cat)||!Object.hasOwn(whitelist,r.source)||seen.has(r.id)||!Number.isInteger(r.at)||r.at>Date.now()/1000+300||r.at<Date.now()/1000-86400*45)continue
 const u=new URL(r.url)
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.hostname.replace(/^www\./,'')!==whitelist[r.source]||!icons.includes(r.art))continue
 if(!'h topic place alt question lead detail context people close'.split(' ').every(k=>typeof r.copy?.[k]==='string'&&r.copy[k].length>1&&r.copy[k].length<560))continue
 r.date=new Date((r.at+19800)*1000).toISOString().slice(0,10)
 seen.add(r.id);pool.push(r)
}
pool.sort((a,b)=>b.at-a.at)
const archive=Object.keys(regions).flatMap(k=>pool.filter(x=>x.cat===k).slice(0,30))
const digestRecords={}
for(const [i,[slug,name]] of brands.entries()){
 const root='site/'+slug,home=root+'/index.html'
 const homeText=read(home),[before,fallback,after]=homeText.split('<!--digest-->')
 if(!after||after.includes('class="priority"')||before.includes('demo-'))throw Error('Placement check failed')
 const template=read(root+'/story/brief-supplyco/index.html')
 const templateURL=template.match(/<link rel="canonical" href="([^"]+)"/)?.[1]||'https://ramanoid.github.io/edition-house-preview/'+slug+'/story/brief-supplyco/'
 const portal=new URL('../../',templateURL).href
 const {origin,pathname:route}=new URL('story/',portal)
 const assetRoot=new URL('.',new URL(template.match(/href="([^"]*\/news\.css[^"]*)"/)[1],templateURL))
 // Templates from before the SEO migration need a clean, article-specific head too.
 const shell=template.includes('<!--seo-->')?template:template
  .replace(/<meta (?:name="(?:robots|description)"|property="og:[^"]+") [^>]*>/g,'')
  .replace('</head>','<!--seo--><!--/seo--></head>')
 const cards=[],rss=[],urls=[],catalog=[]
 const items=archive.map(r=>{
  const s=forDesk(r,i)
  const variant=r.editions?.[slug]
  if(variant&&typeof variant.h==='string'&&typeof variant.b==='string'&&variant.b.length>=320&&variant.b.length<4000){
    s.h=variant.h;s.b=variant.b
  }
  return s
 }).sort((a,b)=>b.at-a.at)
 for(const s of items){
  const link=route+s.id+'/',h=esc(s.h),b=esc(s.b),day=s.date,art=icons.indexOf(s.art)
  const image=existsSync('site/assets/topics-'+art+'.jpg')?new URL('topics-'+art+'.jpg',assetRoot):null
  const illustration=image?'<img class="picture" src="'+esc(image.pathname)+'" alt="പ്രതീകാത്മക ചിത്രം · '+h+'">':'<div class="picture drawn subject" role="img" aria-label="പ്രതീകാത്മക ചിത്രം" style="background-position:'+(art%4)*100/3+'% '+Math.floor(art/4)*100/3+'%"></div>'
  const meta='<span class="meta">'+regions[s.cat]+' <time datetime="'+day+'">'+day+'</time></span>'
  const article='<article>'+meta+'<h1>'+h+'</h1>'+template.match(/<div class="tools">.*?<\/div>/)[0]+illustration+'<figcaption>പ്രതീകാത്മക ചിത്രം · എഐ ചിത്രീകരണം</figcaption><div class="prose">'+b.split(/\n\n+/).map(p=>'<p>'+p+'</p>').join('')+'</div><div class="source">ഉറവിടം · <a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.source)+' ↗</a> · '+day+'<br>എഡിഷൻ ഹൗസ് ശൃംഖലയിലെ എഐ സഹായത്തോടെ തയ്യാറാക്കിയ റിപ്പോർട്ട്</div></article>'
  const html=shell.replace(/<title>[\s\S]*?<\/title>/,()=>'<title>'+h+' | '+esc(name)+'</title>')
   .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/,()=>metadata(s,name,portal,origin+link,image?.href))
   .replace('data-story="brief-supplyco"','data-story="'+s.id+'"')
   .replace(/<article>[\s\S]*?<\/article>/,()=>article)
  if(!html.includes('rel="canonical" href="'+origin+link+'"')||html.includes('noindex'))throw Error('Story not indexable: '+link)
  const dir=root+'/story/'+s.id
  mkdirSync(dir,{recursive:true});writeFileSync(dir+'/index.html',html)
  cards.push({cat:s.cat,html:'<a href="'+link+'">'+illustration+'<span>'+day+' · '+esc(s.source)+'</span>'+h+'</a>'})
  catalog.push('<a class="tile" data-category="'+s.cat+'" data-id="'+s.id+'" href="'+link+'">'+illustration+'<div class="copy">'+meta+'<h2>'+h+'</h2></div></a>')
  rss.push('<item><title>'+h+'</title><link>'+origin+link+'</link><guid>'+origin+link+'</guid><pubDate>'+new Date(s.at*1000).toUTCString()+'</pubDate><description>'+b+'</description></item>')
  urls.push('<url><loc>'+origin+link+'</loc></url>')
 }
 const digest=fallback.replace(/<section id="(kerala|india|world)" data-region="\1"><h2>.*?<\/h2>.*?<\/section>/gs,(match,k)=>{
  const all=cards.filter(c=>c.cat===k),list=all.slice(0,3)
  digestRecords[k]=list.length||1
  return list.length?'<section id="'+k+'" data-region="'+k+'"><h2>'+regions[k]+'</h2>'+list.map(c=>c.html).join('')+(all.length>3?'<details><summary>കൂടുതൽ വാർത്തകൾ</summary>'+all.slice(3).map(c=>c.html).join('')+'</details>':'')+'</section>':match
 })
 const output=before+digest+after
 if(/<a\s[^>]*href="https?:/.test(output.match(/<main[\s\S]*?<\/main>/)[0])||!Object.keys(regions).every(k=>output.includes('data-region="'+k+'"')))throw Error('Invalid headline path or regions')
 writeFileSync(home,output)
 const saved=root+'/saved/index.html'
 writeFileSync(saved,read(saved).replace('<div class="grid">',()=>'<div class="grid">'+catalog.join('')))
 const feed=root+'/feed.xml',sitemap=root+'/sitemap.xml'
 const feedText=read(feed)
 const firstBrief=feedText.search(/<item>\s*<title>[^<]*<\/title>\s*<link>[^<]*\/brief-/)
 const at=firstBrief<0?feedText.indexOf('</channel>'):firstBrief
 if(at<0)throw Error('Invalid RSS '+slug)
 writeFileSync(feed,feedText.slice(0,at)+rss.join('')+feedText.slice(at))
 writeFileSync(sitemap,read(sitemap).replace('</urlset>',()=>urls.join('')+'</urlset>'))
}
writeFileSync('site/archive.json',JSON.stringify(archive))
const summary={updated:new Date().toISOString(),run:process.env.GITHUB_RUN_ID,accepted:incoming.filter(r=>seen.has(r.id)).length,counts:digestRecords,archive:archive.length,individualEditions:archive.reduce((n,r)=>n+Object.keys(r.editions||{}).length,0),sites:brands.length}
console.log(summary)
writeFileSync('site/refresh.json',JSON.stringify(summary))
// Direct URL list for crawlers that cannot process the sitemap index.
if(existsSync('site/sitemap.xml')){
 const start='https://ramanoid.github.io/edition-house-preview/'
 const entries=brands.map(([slug])=>read('site/'+slug+'/sitemap.xml').split(/<urlset[^>]*>/)[1].split('</urlset>')[0])
 writeFileSync('site/pages.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+start+'</loc></url>'+entries.join('')+'</urlset>')
}
