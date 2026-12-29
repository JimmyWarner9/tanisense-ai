"""Audit the existing model without retraining or changing shipped weights."""
import base64,io,json,hashlib
from pathlib import Path
import numpy as np
import pyarrow.parquet as pq
from PIL import Image,ImageFilter,ImageEnhance
import onnxruntime as ort
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import classification_report,balanced_accuracy_score,confusion_matrix
from sklearn.preprocessing import normalize
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
root=Path('.training')
out=root/'audit'
out.mkdir(exist_ok=True)
data=pq.read_table(root/'leaves.parquet')
y=np.array(data['label'])
weights=Path('ml/weights.js').read_bytes()
m=json.loads(weights.split(b'=',1)[1].rstrip(b';'))
opts=ort.SessionOptions()
opts.intra_op_num_threads=2
model=base64.b64decode(m['model'])
session=ort.InferenceSession(model,opts,providers=['CPUExecutionProvider'])
images=data['image'].to_pylist()
groups=np.arange(len(y))
hashes=[];features=[];color=[]
for i,row in enumerate(images):
    img=Image.open(io.BytesIO(row['bytes'])).convert('RGB')
    thumb=np.asarray(img.convert('L').resize((9,8)),dtype=int)
    h=int.from_bytes(np.packbits(thumb[:,1:]>thumb[:,:-1]).tobytes(),'big')
    for j,prev in enumerate(hashes):
        if (h^prev).bit_count()<=5:groups[groups==groups[j]]=groups[i]
    hashes.append(h)
    a=np.array(img.resize((224,224),Image.Resampling.BILINEAR))/255.
    color.append(np.r_[a.mean((0,1)),a.std((0,1))])
    x=((a-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype('float32')
    features.append(session.run(None,{'pixel_values':x})[0].flatten())
X=normalize(np.stack(features))
train,test=next(StratifiedGroupKFold(5,shuffle=True,random_state=37).split(X,y,groups))
assert not set(groups[train])&set(groups[test])
C=np.array(color)
scores=X[test]@np.array(m['w']).T+m['bias']
pred=scores.argmax(1)
assert confusion_matrix(y[test],pred).tolist()==json.loads(Path('ml/evaluation.json').read_text())['confusion']
results={'sha256':hashlib.sha256(weights).hexdigest(),'model_bytes':len(model),'comparisons':[]}
for name,p in [('Majority',np.full(len(test),np.bincount(y[train]).argmax())),('RGB + logistic',LogisticRegression(class_weight='balanced').fit(C[train],y[train]).predict(C[test])),('MobileNetV3 + 5-NN',KNeighborsClassifier(n_neighbors=5).fit(X[train],y[train]).predict(X[test])),('MobileNetV3 + logistic',pred)]:
    report=classification_report(y[test],p,output_dict=True,zero_division=0)
    results['comparisons'].append([name,report['accuracy'],balanced_accuracy_score(y[test],p),report['macro avg']['f1-score']])
results['classes']=[report[str(i)] for i in range(3)]
Path('research/model.json').write_text(json.dumps(results,indent=2))
manifest=[]
for j,i in enumerate(test):
    raw=images[i]['bytes']
    (out/f'{j}.jpg').write_bytes(raw)
    manifest.append([int(i),int(y[i])])
    if j%10==0:
        im=Image.open(io.BytesIO(raw)).convert('RGB')
        im.filter(ImageFilter.GaussianBlur(7)).save(out/f'blur{j}.png')
        ImageEnhance.Brightness(im).enhance(.08).save(out/f'dark{j}.png')
(out/'cases.json').write_text(json.dumps(manifest))
print(results['comparisons'])
