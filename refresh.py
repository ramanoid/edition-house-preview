"""Fetch trusted RSS as temporary factual input only."""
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
    from clean import clean
    out.append(dict(cat=cat,title=title,url=url,source=source,at=int(when.timestamp()),body=clean(x.findtext('{http://purl.org/rss/1.0/modules/content/}encoded'))))
  except (TypeError,AttributeError,ValueError,OverflowError):continue
 print(host,len(out));return out
