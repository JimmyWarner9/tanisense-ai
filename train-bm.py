"""Train on Amazon MASSIVE ms-MY and TaniSense examples. See ml/tani-bm.txt."""
import json,re,collections
from pathlib import Path
import numpy as np
import pyarrow.parquet as pq
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.preprocessing import normalize
from sklearn.svm import LinearSVC
def features(text):
    for w in re.findall('[a-z0-9]+',text.lower()):
        yield 'w'+w
        s='_'+w+'_'
        for n in (3,4):
            for i in range(len(s)-n+1):yield s[i:i+n]
def massive(split):
    t=pq.read_table('.training/ms-'+split+'.parquet')
    labels=json.loads(t.schema.metadata[b'huggingface'])['info']['features']['intent']['names']
    return [(r['utt'],'weather' if labels[r['intent']]=='weather_query' else 'help') for r in t.select(['utt','intent']).to_pylist()]
train=massive('train')
n=len(train)
hold=[]
for line in Path('bm-questions.txt').read_text(encoding='utf-8-sig').splitlines():
    if not line or line.startswith('#'):continue
    topic,body=line.split(':')
    phrases,test=body.split('|')
    hold.extend((q,topic) for q in test.split(';'))
    for q in phrases.split(';'):
        for a,b in [('',''),('boleh tolong terangkan ',''),('nak tahu ',' kat kebun saya'),('',' ni macam mana'),('saya nak tanya ',' sikit')]:
            train.append((a+q+b,topic))
assert not set(x[0] for x in train)&set(x[0] for x in hold)
v=CountVectorizer(analyzer=features,binary=True,min_df=3,max_features=12500)
X=normalize(v.fit_transform([q for q,_ in train]))
model=LinearSVC(C=2,class_weight={'help':.17},random_state=0,dual=True,max_iter=2500)
model.fit(X,[t for _,t in train])
weights=np.rint(model.coef_*1000).astype(int)
weights[abs(weights)<15]=0
bias=np.rint(model.intercept_*1000).astype(int)
labels=model.classes_.tolist()
out={'labels':labels,'bias':bias.tolist(),'weights':{k:weights[:,i].tolist() for k,i in v.vocabulary_.items()}}
def evaluate(rows):
    text,y=zip(*rows)
    z=normalize(v.transform(text))@weights.T+bias
    pred=[labels[i] if max(row)>-350 and np.partition(row,-2)[-2]<max(row)-90 else 'help' for i,row in zip(z.argmax(1),z)]
    print(len(rows),sum(a==b for a,b in zip(pred,y)),collections.Counter((b,a) for a,b in zip(pred,y) if b!=a).most_common(12))
    if rows is hold:
        Path('.training/bm-test.json').write_text(json.dumps([(q,t,p) for (q,t),p in zip(rows,pred)]))
    return [len(rows),sum(a==b for a,b in zip(pred,y))]
out['stats']={'massiveTrain':n,'farmTrain':len(train)-n,'validation':evaluate(massive('validation')),'general':evaluate(massive('test')),'farm':evaluate(hold)}
Path('ml/tani-bm.js').write_text('/* Amazon MASSIVE ms-MY, CC BY 4.0. See ml/tani-bm.txt */\nconst taniBM='+json.dumps(out,separators=(',',':'))+';\n')
print(out['stats'])
