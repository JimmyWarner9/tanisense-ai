import csv,json,hashlib,logging,re,collections
from pathlib import Path
logging.disable(logging.WARNING)
from pypdf import PdfReader
root=Path('.training')
hashes={}
def source(name):
    p=root/name
    hashes[name]=hashlib.sha256(p.read_bytes()).hexdigest()
    return p
tables=[]
for name,col in [('area','planted_area'),('production','production')]:
    table={}
    with source('dosm-'+name+'.csv').open(encoding='utf-8-sig') as f:
        for row in csv.DictReader(f):
            if row['crop_species']!='banana':continue
            key=(row['state'],row['district'],row['date'][:4])
            assert key not in table and float(row[col])>=0
            table[key]=row[col]
    tables.append(table)
assert tables[0].keys()==tables[1].keys()
rows=[[*key,tables[0][key],tables[1][key]] for key in sorted(tables[0])]
Path('ml/banana-my.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')),encoding='utf8')
# Fit document term frequencies to official Malay pages, keeping only terms in the reviewed topic vocabulary.
lexicon={}
for name,ids in [('pisang',[4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,20,21]),('vaskular',[1]),('moko',[1])]:
    reader=PdfReader(source('doa-'+name+'.pdf'))
    terms=collections.Counter()
    for i in ids:
        terms.update(re.findall('[a-z]{4,}',reader.pages[i-1].extract_text().lower()))
    lexicon[name]=terms
def entries():
    for line in Path('tani-doa-bm.txt').read_text(encoding='utf-8-sig').splitlines():
        if not line or line.startswith('#'):continue
        tag,doc,qs,note=line.split('|')
        words=set(re.findall('[a-z]{4,}',(qs+' '+note).lower()))
        features={w:lexicon[doc][w] for w in sorted(words) if lexicon[doc][w]}
        assert features
        yield dict(tag=tag,doc=doc,queries=qs.split(';'),note=note,terms=features)
items=list(entries())
Path('ml/doa-my.json').write_text(json.dumps(items,ensure_ascii=False),encoding='utf8')
Path('ml/banana-my-sources.json').write_text(json.dumps(dict(sha256=hashes,rows=len(rows),pages=19,terms={k:sum(v.values()) for k,v in lexicon.items()}),indent=2))
print(len(rows),len(items),len([r for r in rows if r[2]!='2024']))
