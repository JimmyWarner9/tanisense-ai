"""Teacher-forced exact match check on 2024. Compare actual next-token argmax to targets."""
import runpy
from pathlib import Path
module=runpy.run_path('tani-gen.py')
assert module['v2'].exists()
import torch
model,tok=module['load'](False)
cases=[]
for state,district,year,ha,mt in module['myrows']:
    if year!='2024':continue
    region=f'{district}, {state}'
    info=f'DOSM | {region} | {year} | pisang | {ha} ha | {mt} tan metrik'
    for q,a in [
        (f'Berapa luas tanaman pisang di {district} pada {year}?',f'Keluasan tanaman pisang di {region} pada tahun {year} ialah {ha} hektar.'),
        (f'Berapakah pengeluaran pisang di {district} bagi {year}?',f'Pengeluaran pisang di {region} pada tahun {year} ialah {mt} tan metrik.')]:
        x=tok.encode(module['prompt'](q,info))
        cases.append((x,tok.encode(a+'<|im_end|>')))
correct=0
with torch.inference_mode():
    for start in range(0,len(cases),6):
        batch=cases[start:start+6]
        w=max(len(x+y) for x,y in batch)
        t=torch.tensor([x+y+[0]*(w-len(x+y)) for x,y in batch],device=model.device)
        hidden=model.model(t,use_cache=False).last_hidden_state
        answers=torch.cat([hidden[k,len(x)-1:len(x+y)-1] for k,(x,y) in enumerate(batch)])
        pred=model.lm_head(answers).argmax(-1).tolist()
        for x,y in batch:
            correct+=pred[:len(y)]==y
            pred=pred[len(y):]
print('2024 exact next-token sequences with evidence and template provided',correct,len(cases))
