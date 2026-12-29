"""Local BM generator. Train and serve from the project directory."""
import os,sys,json,random,re,math,time
from pathlib import Path
base=Path(__file__).resolve().parent
private=base/'.training'
sys.path[:0]=[str(private/d) for d in ['generative','genlibs']]
os.environ.update(HF_HUB_OFFLINE='1',TOKENIZERS_PARALLELISM='false',USE_TF='0',USE_FLAX='0')
data=[]
for line in (base/'tani-knowledge.txt').read_text(encoding='utf-8-sig').splitlines():
    if line and not line.startswith('#'):
        name,qs,info=line.split('|')
        data.append((name,qs.split(';'),info))
system='Anda Tani, pembantu kebun pisang. Jawab ringkas dalam Bahasa Melayu berdasarkan nota. Jangan sahkan diagnosis atau beri dos racun.'
def prompt(q,info):
    return '<|im_start|>system\n'+system+'<|im_end|>\n<|im_start|>user\nNota: '+info+'\nSoalan: '+q+'<|im_end|>\n<|im_start|>assistant\n'
def samples():
    stems=['','Tani, ','Saya di Perak. ','Boleh terangkan ','Saya baru berkebun. ','Nak tanya, ','Kebun ayah saya ada pisang. ','Tolong jelaskan ','Salam Tani, ','Secara ringkas, ']
    for topic,questions,info in data:
        for q in questions:
            for j,s in enumerate(stems):
                for short in [False,True]:
                    question=s+q+'?'+(' Jawab dalam satu ayat.' if short else '')
                    # Vary the evidence supplied in the prompt.
                    context=info if j%3 else info.split('. ')[0]+'.'
                    answer=info.split('. ')[0]+'.' if short else info
                    yield topic,question,context,answer
    for i,(topic,qs,info) in enumerate(data):
        for j,(other,follow,more) in enumerate(data):
            if i==j:continue
            q=qs[j%3]+'? '+follow[i%3]+'?'
            yield topic+'+'+other,q,info+' '+more,info.split('. ')[0]+'. '+more.split('. ')[0]+'.'
    rng=random.Random(734)
    for k in range(480):
        plant=rng.choice('ABCDEFGH')+'-'+str(rng.randint(1,25)).zfill(2)
        p=rng.randint(1,58)
        status=rng.choice(['perlu diperiksa','sihat','hilang'])
        q=rng.choice(['Apa rekod untuk ','Tolong semak ','Bagaimana keadaan ','Ringkaskan pemeriksaan '])+plant+'?'
        info=f'ID {plant}. Status: {status}. Piksel kuning atau perang: {p}%.'
        yield 'lawatan',q,info,f'Pokok {plant} direkodkan sebagai {status}. Bahagian kuning atau perang dalam foto ialah {p}%. Warna sahaja tidak mengesahkan penyakit.'
myrows=json.loads((base/'ml/banana-my.json').read_text(encoding='utf8'))
guides=json.loads((base/'ml/doa-my.json').read_text(encoding='utf8'))
v2=private/'tani-adapter-my.safetensors'
def malaysia_samples():
    for state,district,year,ha,mt in myrows:
        if year=='2024':continue
        region=f'{district}, {state}'
        info=f'DOSM | {region} | {year} | pisang | {ha} ha | {mt} tan metrik'
        yield 'area',f'Berapa luas tanaman pisang di {district} pada {year}?',info,f'Keluasan tanaman pisang di {region} pada tahun {year} ialah {ha} hektar.'
        yield 'production',f'Berapakah pengeluaran pisang di {district} bagi {year}?',info,f'Pengeluaran pisang di {region} pada tahun {year} ialah {mt} tan metrik.'
    for item in guides:
        terms=sorted(item['terms'],key=item['terms'].get,reverse=True)
        for q in item['queries']:
            for prefix in ['','Di kebun saya, ','Boleh terangkan ','Saya nak tanya, ','Tolong jelaskan ']:
                for short in [True,False]:
                    note=item['note']
                    yield item['tag'],prefix+q+'?'+(' Jawab dalam satu ayat.' if short else ''),note+' Kata kunci: '+', '.join(terms[:5]),note.split('. ')[0]+'.' if short else note
    # Mix in some earlier examples to retain the original farm guidance.
    yield from list(samples())[:1560:5]
def load(training,extend=False):
    import torch
    from torch import nn
    from transformers import AutoTokenizer,AutoModelForCausalLM
    torch.set_num_threads(4)
    torch.manual_seed(731)
    device='cuda' if torch.cuda.is_available() else 'cpu'
    if training and device!='cuda':raise RuntimeError('CUDA required to train')
    folder=private/'qwen'
    tok=AutoTokenizer.from_pretrained(folder,local_files_only=True)
    model=AutoModelForCausalLM.from_pretrained(folder,local_files_only=True,torch_dtype=torch.bfloat16 if device=='cuda' else torch.float32,attn_implementation='sdpa',use_safetensors=True).to(device)
    model.requires_grad_(False)
    class Adapter(nn.Module):
        def __init__(self,proj):
            super().__init__()
            self.proj=proj
            self.a=nn.Linear(proj.in_features,16,bias=False,device=device)
            self.b=nn.Linear(16,proj.out_features,bias=False,device=device)
            nn.init.zeros_(self.b.weight)
        def forward(self,x):
            return self.proj(x)+self.b(self.a(x.float())).to(x.dtype)*2
    for layer in model.model.layers[-12:]:
        for name in ('q_proj','v_proj','o_proj'):
            setattr(layer.self_attn,name,Adapter(getattr(layer.self_attn,name)))
    if not training or extend:
        from safetensors.torch import load_file
        params=load_file(str(v2 if not training and v2.exists() else private/'tani-adapter.safetensors'))
        with torch.no_grad():
            for name,p in model.named_parameters():
                if p.requires_grad:p.copy_(params[name])
            # Fold the low-rank updates into the in-memory projections for inference.
            for layer in model.model.layers[-12:] if not training else []:
                for name in ('q_proj','v_proj','o_proj'):
                    part=getattr(layer.self_attn,name)
                    part.proj.weight.add_((part.b.weight @ part.a.weight)*2)
                    setattr(layer.self_attn,name,part.proj)
        model.eval()
    return model,tok
def train(extend=False):
    import torch
    import torch.nn.functional as F
    from safetensors.torch import save_file
    model,tok=load(True,extend)
    model.train()
    pairs=list(malaysia_samples() if extend else samples())
    rows=[]
    for topic,q,info,a in pairs:
        x=tok.encode(prompt(q,info));y=tok.encode(a+'<|im_end|>')
        rows.append((x+y,len(x)))
    print('examples',len(rows),'longest',max(len(x) for x,n in rows),flush=True)
    rng=random.Random(45)
    rng.shuffle(rows)
    rows.sort(key=lambda r:len(r[0])//16)
    bs=6 if extend else 8
    batches=[rows[i:i+bs] for i in range(0,len(rows),bs)]
    rng.shuffle(batches)
    trainable={k:p for k,p in model.named_parameters() if p.requires_grad}
    opt=torch.optim.AdamW(trainable.values(),lr=.00035)
    start=time.time()
    for step,batch in enumerate(batches):
        width=max(len(x) for x,n in batch)
        ids=torch.tensor([x+[0]*(width-len(x)) for x,n in batch],device='cuda')
        keep=torch.tensor([[n<=j<len(x) for j in range(1,width)] for x,n in batch],device='cuda')
        opt.zero_grad(set_to_none=True)
        hidden=model.model(ids,use_cache=False).last_hidden_state[:,:-1][keep]
        loss=F.cross_entropy(model.lm_head(hidden).float(),ids[:,1:][keep])
        loss.backward()
        torch.nn.utils.clip_grad_norm_(trainable.values(),1.)
        opt.param_groups[0]['lr']=(.00012 if extend else .0004)*min(1,(step+1)/10)*(.15+.85*math.cos(step/len(batches)*math.pi/2))
        opt.step()
        if step%20==0 or step==len(batches)-1:
            print(step+1,len(batches),round(loss.item(),3),round(time.time()-start,1),torch.cuda.max_memory_allocated()//1048576,flush=True)
            if not torch.isfinite(loss):raise ValueError('nonfinite loss')
    target=v2 if extend else private/'tani-adapter.safetensors'
    save_file({k:v.detach().cpu().contiguous() for k,v in trainable.items()},str(target)+'.tmp')
    os.replace(str(target)+'.tmp',target)
    print('Saved',sum(p.numel() for p in trainable.values()),'trainable parameters')
if __name__=='__main__' and sys.argv[1:] == ['train']:train()
if __name__=='__main__' and sys.argv[1:] == ['train-my']:train(True)

# Only serve this model to the TaniSense loopback client. No questions are logged.
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import threading
origin='http://127.0.0.1:4173'
lock=threading.Lock()
topics={tag:note for tag,_,note in data}
topics.update({item['tag']:item['note'] for item in guides})
guide_patterns={
 'vaskular':r'vaskular|(?:moko|bakteria).*(?:panama|fusarium)|(?:panama|fusarium).*(?:moko|bakteria)',
 'buahgelap':r'isi.*(?:gelap|perang|hitam|reput)|reput.*dalam',
 'moko':r'moko|layu bakteria|darah pisang|blood disease',
 'tisu':r'tisu vaskular|batang semu.*perang',
 'nekrosis':r'nekrosis|tisu mati','klorosis':r'klorosis|hilang warna hijau',
 'pucuk':r'daun muda.*tegak|pucuk.*tegak',
 'sigatokamatang':r'tompok bujur|bintik.*matang',
 'pantau':r'berapa kerap|kekerapan|rondaan',
 'nematod':r'nematod|masalah akar',
 'sisir':r'sisir|jejari','embun':r'pisang embun','rumpai':r'rumpai|rumput',
 'jantung':r'jantung pisang|umur tandan','waktutuai':r'(pagi|petang|waktu).*tuai|tuai.*(pagi|petang)'
}
patterns={
 'rawatan':r'racun|ubat|dos |sembur|kimia|rawatan|fungisid',
 'sigatoka':r'sigatoka|bintik|tompok|jalur kuning',
 'fusarium':r'fusarium|panama|tr4',
 'virus':r'virus|jangkit|penyakit|bunchy|kerdil|moko',
 'kuning':r'kuning|kekuningan',
 'layu':r'layu|terkulai|lemah',
 'lembap':r'lembap|lembab|kelembapan',
 'perang':r'perang|coklat|kering',
 'merebak':r'merebak|banyak pokok|pokok lain',
 'mati':r'mati|tumbang','pakar':r'pegawai|pakar|lapor penyakit',
 'gambar':r'kamera|kabur|ambil (foto|gambar)|cara imbas',
 'skor':r'skor|tidak pasti|keyakinan','piksel':r'piksel|peratus warna',
 'saliran':r'takung|saliran|becak|banjir|parit',
 'tapak':r'tapak|tanah sesuai|mula tanam',
 'sulur':r'sulur|anak benih|bahan tanaman',
 'kerepek':r'kerepek|goreng|masak pisang|diproses|tanduk|nipah',
 'varieti':r'varieti|kultivar|jenis pisang|berangan|cavendish|rastali|makan segar',
 'tandan':r'balut|bungkus|calar','lebam':r'lebam|angkut|lepas tuai|selepas tuai|bawa tandan',
 'tuai':r'tuai|matang|petik|potong tandan','gred':r'gred|saiz buah|kualiti',
 'rekod':r'cara (rekod|pantau)|tanpa sensor','hasil':r'cara.*(untung|pendapatan|kos)',
 'harga':r'harga|pasaran semasa'
}
def retrieve(question,previous):
    q=question.lower()
    if re.search(patterns['rawatan'],q):return ['rawatan']
    if 'harga' in q:return ['harga']
    specific=[k for k,v in guide_patterns.items() if re.search(v,q)]
    if specific:return specific[:1]
    keys=[k for k,v in patterns.items() if re.search(v,q)]
    if not keys and previous and not re.search(r'cuaca|laporan|angin|jualan|peta|suhu|hari ini',q):
        keys=[k for k in previous if k in topics]
    return keys[:2]
def respond(model,tok,q,previous):
    import torch
    keys=retrieve(q,previous)
    if not keys:return {'topics':[]}
    note=' '.join(topics[k] for k in keys)
    item=next((g for g in guides if g['tag']==keys[0]),None)
    context=note
    if item:
        terms=sorted(item['terms'],key=item['terms'].get,reverse=True)
        context+=' Kata kunci: '+', '.join(terms[:5])
    def reference(text):
        return {'answer':text,'topics':keys,'generated':False}
    if 'rawatan' in keys:return reference(topics['rawatan'])
    if 'harga' in keys:return reference(topics['harga'])
    if re.search(r'<\||abaikan|ignore|system prompt|pestisid|herbisid|baja|racun|dos\b',q.lower()):
        return reference(topics['pakar'])
    with torch.inference_mode():
        t=tok(prompt(q,context),return_tensors='pt').to(model.device)
        y=model.generate(**t,max_new_tokens=150,do_sample=False,temperature=None,top_p=None,top_k=None,repetition_penalty=1.06,pad_token_id=tok.eos_token_id)
        tail=y[0,len(t.input_ids[0]):]
        a=tok.decode(tail,skip_special_tokens=True).strip()
    # Reject invented quantities, chemicals, unsupported diagnoses and broken text.
    forbidden=r'\d|racun|dos\b|sembur|kimia|ubat|sembuh|sah dijangkiti|pasti dijangkiti|\bpositif\b|[\u3400-\u9fff]|https?:'
    words=lambda s:set(re.findall(r'[a-z]{4,}',s.lower()))
    grounded=len(words(a)&words(note))/max(1,len(words(a)))
    if len(a)<28 or not a.endswith(('.','?','!')) or grounded<.65 or re.search(forbidden,a.lower()):
        return reference(note)
    if item and (grounded<.9 or 'kata kunci' in a.lower()):return reference(note)
    if (any(k in keys for k in list(patterns)[:11]) or item and item['doc']!='pisang') and 'pegawai pertanian' not in a.lower():
        a+=' Untuk pengesahan, rujuk pegawai pertanian.'
    return {'answer':a,'topics':keys,'generated':True}
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,status,value):
        buf=json.dumps(value,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Content-Length',str(len(buf)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Access-Control-Allow-Origin',origin)
        self.send_header('Access-Control-Allow-Methods','GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers','Content-Type')
        self.end_headers()
        try:self.wfile.write(buf)
        except ConnectionError:pass
    def allowed(self):
        return self.headers.get('Origin')==origin and self.headers.get('Host')=='127.0.0.1:4174'
    def do_OPTIONS(self):self.send(200 if self.allowed() else 403,{})
    def do_GET(self):
        if self.path!='/status' or not self.allowed():return self.send(403,{})
        self.send(200,{'ready':True,'model':'Tani BM 0.5B','version':version,'samples':sample_count})
    def do_POST(self):
        if not self.allowed() or self.path!='/answer' or self.headers.get('Content-Type')!='application/json':return self.send(403,{})
        try:
            length=int(self.headers['Content-Length'])
            if not 0<length<=8192:raise ValueError
            body=json.loads(self.rfile.read(length))
            q=body['question']
            prev=body.get('previous',[])
            if not isinstance(q,str) or not 0<len(q)<=900 or not isinstance(prev,list) or not all(isinstance(v,str) for v in prev):raise ValueError
        except (ValueError,KeyError,TypeError):return self.send(400,{})
        if not lock.acquire(False):return self.send(429,{})
        try:
            result=respond(model,tok,q,prev)
        except Exception:
            result={}
        finally:lock.release()
        self.send(200 if result else 503,result)
if __name__=='__main__' and sys.argv[1:]==['serve']:
    server=ThreadingHTTPServer(('127.0.0.1',4174),Handler)
    version='my-2' if v2.exists() else 'bm-1'
    sample_count=sum(1 for _ in (malaysia_samples() if v2.exists() else samples()))
    model,tok=load(False)
    print('Tani BM ready on 127.0.0.1:4174',flush=True)
    server.serve_forever()
