"""Render a cited Malayalam headline digest. No publisher bodies or images are stored."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone,timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlsplit
from html import escape, unescape
import json, re, subprocess, xml.etree.ElementTree as ET
import os
SOURCES=[
 ('www.asianetnews.com','/rss','Asianet News',{'kerala-news':'kerala','india-news':'india','international-news':'world'}),
 ('www.mathrubhumi.com','/rss','Mathrubhumi',{}),
 ('www.sirajlive.com','/feed/','Siraj',{'Kerala':'kerala','National':'india','International':'world'}),
 ('www.doolnews.com','/feed','DoolNews',{'Kerala':'kerala','India':'india','World':'world'})]
REGIONS={'kerala':'കേരളം','india':'ഇന്ത്യ','world':'ലോകം'}
IST=timezone(timedelta(hours=5,minutes=30))
now=datetime.now(IST)
def fetch(host,endpoint):
 return subprocess.check_output(['curl','-fsSL','--proto','=https','--proto-redir','=https','--max-time','20','--retry','1','--max-filesize','12000000','https://'+host+endpoint],timeout=48)
def feed(cfg):
 host,path,source,mapping=cfg
 try:
  data=fetch(host,path)
  if b'<!ENTITY' in data.upper() or b'<!DOCTYPE' in data.upper():raise ValueError('unsafe XML')
  items=ET.fromstring(data).findall('./channel/item')
 except Exception as e:
  print(host,type(e).__name__);return []
 out=[]
 for x in items:
  try:
   title=' '.join(re.sub('<[^>]+>','',unescape(x.findtext('title'))).split())
   url=x.findtext('link').strip()
   u=urlsplit(url)
   if u.scheme!='https' or u.netloc not in (host,host[4:]) or len(u.path)<12:continue
   cat=mapping.get(x.findtext('category'))
   if host=='www.mathrubhumi.com':cat=next((k for k in REGIONS if u.path.startswith('/news/'+k+'/')),None)
   when=parsedate_to_datetime(x.findtext('pubDate')).astimezone(IST)
   if cat and 12<=len(title)<=205 and re.search('[അ-ൿ]',title) and timedelta(minutes=-5)<=now-when<timedelta(hours=48):
    from newsroom import clean
    out.append(dict(cat=cat,title=title,url=url,source=source,at=int(when.timestamp()),body=clean(x.findtext('{http://purl.org/rss/1.0/modules/content/}encoded'))))
  except (TypeError,AttributeError,ValueError,OverflowError):continue
 print(host,len(out));return out
def select(rows,k):
 chosen=[];seen=set()
 def add(r):
  tokens=set(re.findall(r'[ഀ-ൿa-zA-Z0-9]{4,}',r['title']))
  if r['url'] in seen or any(len(tokens&t)/max(1,len(tokens|t))>.36 for t in [set(re.findall(r'[ഀ-ൿa-zA-Z0-9]{4,}',c['title'])) for c in chosen]):return
  chosen.append(r);seen.add(r['url'])
 rows=sorted([r for r in rows if r['cat']==k],key=lambda r:-r['at'])
 for r in rows:
  if not any(c['source']==r['source'] for c in chosen):add(r)
 for r in rows:
  if len(chosen)>=4:break
  add(r)
 return sorted(chosen,key=lambda r:-r['at'])
def render(groups):
 def card(r):
  stamp=datetime.fromtimestamp(r['at'],IST).strftime('%d/%m · %H:%M')
  return '<a target="_blank" rel="noopener noreferrer" href="'+escape(r['url'])+'"><span>'+escape(r['source'])+' ↗ · '+stamp+'</span>'+escape(r['title'])+'</a>'
 return '<section id="latest"><div class="strap"><b>പുതിയ വാർത്തകൾ</b><span>ഉറവിടത്തിലേക്ക് ↗ · IST</span></div><div class="regions">'+''.join('<section id="'+k+'" data-region="'+k+'"><h2>'+label+'</h2>'+''.join(map(card,groups[k]))+'</section>' for k,label in REGIONS.items())+'</div></section>'
if __name__=='__main__':
 with ThreadPoolExecutor(4) as pool:rows=sum(pool.map(feed,SOURCES),[])
 groups={k:select(rows,k) for k in REGIONS}
 print('Headline counts', {k:len(v) for k,v in groups.items()})
 if not all(groups.values()):raise SystemExit('Missing a region. Keep previous deployment.')
 if os.getenv('LOCAL_DIGEST'):
  Path(os.environ['LOCAL_DIGEST']).write_text(render(groups))
 else:
  pages=list(Path('site').glob('*/index.html'))
  assert len(pages)==20
  for p in pages:
   html=p.read_text()
   assert html.count('<!--digest-->')==2 and 'demo-' not in html
   start,_,end=html.split('<!--digest-->')
   assert 'class="priority"' not in end
   p.write_text(start+render(groups)+end)
  Path('site/refresh.json').write_text(json.dumps({'updated':now.isoformat(),'sources':sorted({r['source'] for v in groups.values() for r in v}),'counts':{k:len(v) for k,v in groups.items()},'run':os.getenv('GITHUB_RUN_ID')}))
