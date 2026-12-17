import re,unicodedata
from html import unescape
def clean(text):
 s=unescape(unescape(text or ''))
 s=re.sub(r'(?is)<(script|style|iframe|figure|aside)\b.*?</\1>',' ',s)
 s=re.sub(r'(?is)<a\b[^>]*>.*?</a>',' ',s)
 s=re.sub(r'<[^>]*>|https?://\S+',' ',s)
 return unicodedata.normalize('NFC',' '.join(s.split()))
