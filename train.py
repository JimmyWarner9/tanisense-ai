import io, json, base64, hashlib
from pathlib import Path
import numpy as np
import pyarrow.parquet as pq
from PIL import Image
import onnx, onnxruntime as ort
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, balanced_accuracy_score
from sklearn.preprocessing import normalize

root=Path('.training')
data=pq.read_table(root/'leaves.parquet')
model=onnx.load(root/'base.onnx')
head=model.graph.node.pop()
assert head.op_type=='Gemm'
for t in list(model.graph.initializer):
    if t.name in head.input[1:]: model.graph.initializer.remove(t)
model.graph.output[0].CopyFrom(onnx.helper.make_tensor_value_info(head.input[0],onnx.TensorProto.FLOAT,[1,1024]))
model.graph.input[0].type.tensor_type.shape.dim[0].dim_value=1
opts=ort.SessionOptions()
opts.intra_op_num_threads=2
session=ort.InferenceSession(model.SerializeToString(),opts,providers=['CPUExecutionProvider'])
y=np.array(data['label'])
hashes=[]; features=[]
for row in data['image'].to_pylist():
    img=Image.open(io.BytesIO(row['bytes'])).convert('RGB')
    thumb=np.asarray(img.convert('L').resize((9,8)),dtype=int)
    hashes.append(int.from_bytes(np.packbits(thumb[:,1:]>thumb[:,:-1]).tobytes(),'big'))
    a=np.array(img.resize((224,224),Image.Resampling.BILINEAR))/255.
    x=((a-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype('float32')
    features.append(session.run(None,{'pixel_values':x})[0].flatten())
X=normalize(np.stack(features))
groups=np.arange(len(y))
for i,h in enumerate(hashes):
    for j in range(i):
        if (h^hashes[j]).bit_count()<=5:
            groups[groups==groups[j]]=groups[i]
train,test=next(StratifiedGroupKFold(5,shuffle=True,random_state=37).split(X,y,groups))
assert not set(groups[train])&set(groups[test])
clf=LogisticRegression(C=20,class_weight='balanced',max_iter=500).fit(X[train],y[train])
centers=normalize(np.stack([X[train][y[train]==label].mean(0) for label in range(3)]))
threshold=np.percentile((X[train]@centers.T).max(1),5)
prob=clf.predict_proba(X[test])
pred=prob.argmax(1)
keep=(prob.max(1)>=.75)&((X[test]@centers.T).max(1)>=threshold)
stats=dict(groups=len(set(groups)),train=len(train),test=len(test),accuracy=float(np.mean(pred==y[test])),balanced_accuracy=balanced_accuracy_score(y[test],pred),confusion=confusion_matrix(y[test],pred).tolist(),accepted=int(keep.sum()),accepted_correct=int((pred[keep]==y[test][keep]).sum()),similarity_floor=float(threshold))
print(stats)
Path('ml/evaluation.json').write_text(json.dumps(stats,indent=2))
for i in range(3):
    idx=int(test[np.where((y[test]==i)&keep)[0][0]])
    (root/f'test{i}.jpg').write_bytes(data['image'][idx].as_py()['bytes'])
    print(i,idx,clf.predict_proba(X[idx:idx+1]))
params=dict(w=clf.coef_.tolist(),bias=clf.intercept_.tolist(),centers=centers.tolist(),floor=float(threshold))
dist=root/'node_modules/onnxruntime-web/dist'
Path('ml/ort.js').write_bytes((dist/'ort.wasm.min.js').read_bytes())
def encode(b):return base64.b64encode(b).decode()
params.update(model=encode(model.SerializeToString()),wasm=encode((dist/'ort-wasm.wasm').read_bytes()))
Path('ml/weights.js').write_text('window.leafModel='+json.dumps(params,separators=(',',':'))+';')
