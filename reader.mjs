import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {forDesk} from './rewrite.mjs'
const read=f=>readFileSync(f,'utf8'),json=f=>JSON.parse(read(f))
const brands=json('desks.json'),origin='https://ramanoid.github.io',base='/edition-house-preview'
const regions={kerala:'കേരളം',india:'ഇന്ത്യ',world:'ലോകം'}
const icons='rail medicine sea school court economy air nature weather power city tech public space sports globe'.split(' ')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const whitelist={'Asianet News':'asianetnews.com','Siraj':'sirajlive.com'}
const incoming=Object.keys(regions).map(k=>existsSync('inputs/'+k+'.json')?json('inputs/'+k+'.json'):null).filter(Boolean)
const previous=existsSync('previous.json')?json('previous.json'):[]
const seen=new Set(),pool=[]
for(const r of [...json('reviewed.json'),...incoming,...previous]){
 if(!r||!/^news-[a-f0-9]{16}$/.test(r.id)||!Object.hasOwn(regions,r.cat)||!Object.hasOwn(whitelist,r.source)||seen.has(r.id)||!Number.isInteger(r.at)||r.at>Date.now()/1000+300||r.at<Date.now()/1000-86400*45)continue
 const u=new URL(r.url)
 if(u.protocol!=='https:'||u.hostname.replace(/^www\./,'')!==whitelist[r.source]||!icons.includes(r.art))continue
 if(!'h topic place alt question lead detail context people close'.split(' ').every(k=>typeof r.copy?.[k]==='string'&&r.copy[k].length>1&&r.copy[k].length<560))continue
 r.date=new Date((r.at+19800)*1000).toISOString().slice(0,10)
 seen.add(r.id);pool.push(r)
}
pool.sort((a,b)=>b.at-a.at)
const archive=Object.keys(regions).flatMap(k=>pool.filter(x=>x.cat===k).slice(0,30))
const digestRecords={}
for(const [i,[slug,name]] of brands.entries()){
 const root='site/'+slug,route=base+'/'+slug+'/story/',home=root+'/index.html'
 const homeText=read(home),[before,fallback,after]=homeText.split('<!--digest-->')
 if(!after||after.includes('class="priority"')||before.includes('demo-'))throw Error('Placement check failed')
 const template=read(root+'/story/brief-supplyco/index.html')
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
  const illustration='<div class="picture drawn subject" role="img" aria-label="പ്രതീകാത്മക ചിത്രം" style="background-position:'+(art%4)*100/3+'% '+Math.floor(art/4)*100/3+'%"></div>'
  const meta='<span class="meta">'+regions[s.cat]+' <time>'+day+'</time></span>'
  const article='<article>'+meta+'<h1>'+h+'</h1>'+template.match(/<div class="tools">.*?<\/div>/)[0]+illustration+'<figcaption>പ്രതീകാത്മക ചിത്രം · എഐ ചിത്രീകരണം</figcaption><div class="prose">'+b.split(/\n\n+/).map(p=>'<p>'+p+'</p>').join('')+'</div><div class="source">ഉറവിടം · <span title="'+esc(s.url)+'">'+esc(s.source)+'</span> · '+day+'<br>എഡിഷൻ ഹൗസ് ശൃംഖലയിലെ എഐ സഹായത്തോടെ തയ്യാറാക്കിയ റിപ്പോർട്ട്</div></article>'
  const html=template.replace(/<title>.*?<\/title>/,()=>'<title>'+h+' | '+name+'</title>').replace(/<meta name="description".*?<meta property="og:site_name"/,()=>'<meta name="description" content="'+esc(s.b.slice(0,150))+'"><meta property="og:title" content="'+h+'"><meta property="og:site_name"').replace('data-story="brief-supplyco"','data-story="'+s.id+'"').replace(/<article>[\s\S]*?<\/article>/,()=>article)
  const dir=root+'/story/'+s.id
  mkdirSync(dir,{recursive:true});writeFileSync(dir+'/index.html',html)
  cards.push({cat:s.cat,html:'<a href="'+link+'">'+illustration+'<span>'+day+' · '+esc(s.source)+'</span>'+h+'</a>'})
  catalog.push('<a class="tile" data-category="'+s.cat+'" data-id="'+s.id+'" href="'+link+'">'+illustration+'<div class="copy">'+meta+'<h2>'+h+'</h2></div></a>')
  rss.push('<item><title>'+h+'</title><link>'+origin+link+'</link><guid>'+origin+link+'</guid><pubDate>'+new Date(s.at*1000).toUTCString()+'</pubDate><description>'+b+'</description></item>')
  urls.push('<url><loc>'+origin+link+'</loc></url>')
 }
 const digest=fallback.replace(/<section id="(kerala|india|world)" data-region="\1"><h2>.*?<\/h2>.*?<\/section>/gs,(match,k)=>{
  const list=cards.filter(c=>c.cat===k).slice(0,3)
  digestRecords[k]=list.length||1
  return list.length?'<section id="'+k+'" data-region="'+k+'"><h2>'+regions[k]+'</h2>'+list.map(c=>c.html).join('')+'</section>':match
 })
 const output=before+digest+after
 if(/href="https?:/.test(output)||!Object.keys(regions).every(k=>output.includes('data-region="'+k+'"')))throw Error('Invalid headline path or regions')
 writeFileSync(home,output)
 const saved=root+'/saved/index.html'
 writeFileSync(saved,read(saved).replace('<div class="grid">',()=>'<div class="grid">'+catalog.join('')))
 const feed=root+'/feed.xml',sitemap=root+'/sitemap.xml'
 writeFileSync(feed,read(feed).replace(/<item><title>[^<]*<\/title><link>[^<]*\/brief-/,v=>rss.join('')+v))
 writeFileSync(sitemap,read(sitemap).replace('</urlset>',urls.join('')+'</urlset>'))
}
writeFileSync('site/archive.json',JSON.stringify(archive))
const summary={updated:new Date().toISOString(),run:process.env.GITHUB_RUN_ID,accepted:incoming.filter(r=>seen.has(r.id)).length,counts:digestRecords,archive:archive.length,individualEditions:archive.reduce((n,r)=>n+Object.keys(r.editions||{}).length,0),sites:brands.length}
console.log(summary)
writeFileSync('site/refresh.json',JSON.stringify(summary))
