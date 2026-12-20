# index.html ve lab.html içindeki görünen metinleri ve title/aria-label/placeholder değerlerini çıkarır.
# Çıktı: src/en.json'da karşılığı olmayan Türkçe parçalar (anahtar = boşlukları sadeleştirilmiş metin).
import re, json, sys
from html.parser import HTMLParser
YAZI=re.compile('[A-Za-zÇĞİÖŞÜçğıöşü]')
def sade(x): return re.sub(r'\s+',' ',x).strip()
class P(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.t=[]; s.skip=0
    def handle_starttag(s,tag,a):
        if tag in('script','style'): s.skip+=1
        for k,v in a:
            if k in('title','aria-label','placeholder','alt','content') and v and YAZI.search(v) and not v.startswith('width='): s.t.append(sade(v))
    def handle_endtag(s,tag):
        if tag in('script','style'): s.skip-=1
    def handle_data(s,d):
        if not s.skip and YAZI.search(d): s.t.append(sade(d))
def parcalar(dosyalar):
    out=[]
    for f in dosyalar:
        p=P(); p.feed(open(f,encoding='utf-8').read())
        for x in p.t:
            if x not in out: out.append(x)
    return out
if __name__=='__main__':
    sozluk=json.load(open('src/en.json',encoding='utf-8')) if len(sys.argv)<2 else {}
    eksik=[x for x in parcalar(['src/index.html','src/lab.html']) if x not in sozluk]
    print(json.dumps(eksik,ensure_ascii=False,indent=0))
