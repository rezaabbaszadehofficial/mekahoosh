"""Run after building the site with SITE_URL set to its GitHub Pages URL."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,unquote
from xml.etree import ElementTree
import json,re
root=Path("dist")
base="https://rezaabbaszadehofficial.github.io/mekahoosh/"
targets=set()
titles=set()
pages={}
errors=[]
class Scan(HTMLParser):
    def handle_starttag(self,tag,items):
        attr=dict(items)
        if "id" in attr:
            if attr["id"] in self.ids: errors.append((self.path,attr["id"],"duplicate id"))
            self.ids.add(attr["id"])
        refs=[attr.get(k,"") for k in ("src","href")]
        refs.extend(x.strip().split()[0] for x in attr.get("srcset","").split(",") if x.strip())
        for ref in filter(None,refs):
            url=urljoin(self.path,ref)
            if url.startswith(base):
                targets.add(unquote(url[len(base):]))
            elif url.startswith('/') or url.startswith(base.split('mekahoosh')[0]):
                errors.append((self.path,url,"outside base"))
for file in root.rglob("*.html"):
    rel=file.relative_to(root).as_posix().removesuffix("index.html")
    scan=Scan()
    scan.path=base+rel
    scan.ids=set()
    doc=file.read_text()
    scan.feed(doc)
    pages[rel]=scan.ids
    title=re.search("<title>(.*?)</title>",doc)[1]
    assert title not in titles,title
    titles.add(title)
    assert 'rel="canonical" href="'+scan.path+'"' in doc,rel
    assert len(re.findall(r"<h1\b",doc))==1,rel
    for data in re.findall('<script type="application/ld\\+json">(.*?)</script>',doc,re.S):
        json.loads(data)
for target in sorted(targets):
    path,_,fragment=target.partition("#")
    path=path.split("?")[0]
    if path not in pages and not (root/path).is_file():errors.append((target,"missing"))
    elif fragment and fragment not in pages.get(path,set()):errors.append((target,"anchor"))
for file in ("sitemap.xml","rss.xml"): ElementTree.parse(root/file)
for url in ("videos/ai-zero-01/","challenge/","workshop/"): assert base+url in (root/"sitemap.xml").read_text()
assert base+"videos/ai-zero-01/" in (root/"rss.xml").read_text()
sources=json.loads((root/"knowledge.json").read_text())
for source,parts in sources.items():
    assert source.startswith("/mekahoosh/") and source.removeprefix("/mekahoosh/") in pages,source
    assert parts and all(isinstance(part,str) for part in parts),source
print(len(pages),"pages",len(titles),"unique titles",len(targets),"internal destinations",errors)
assert not errors
