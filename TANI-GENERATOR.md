# Ask Tani Malay generator

Run `node start-tani.mjs` in this project on the configured Windows laptop.
Open http://127.0.0.1:4173/#assistant and wait for the green Tani BM indicator.
If needed, set TANI_PYTHON to the Python 3.12 executable. First startup can take a few minutes.
The service on 127.0.0.1 port 4174 accepts only requests from the loopback app on port 4173.
The static public-site folder provides the guided fallback. It does not contain the generator.

## Training

The [Qwen2.5-0.5B-Instruct base](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct)
and its license are in .training/qwen. The local dependencies are PyTorch 2.8.0
CUDA 12.8 in .training/generative and Transformers 4.53.3 plus dependencies in
.training/genlibs. Use the configured Python executable and `tani-gen.py train`
to train a new adapter. Training replaces .training/tani-adapter.safetensors.
The GPU is required for training. The base parameters remain frozen. Rank-16
updates cover query, value and output projections in the last 12 layers.
At inference the updates are merged in memory. The original weights stay unchanged.

The local corpus uses 26 authored reference notes with 78 starting questions.
Training expands these into 1,560 single-topic examples, 650 two-topic combinations
and 480 simulated visit records. These 2,690 examples are synthetic, not independent
field observations. No farmer conversations, private photos or real visits are used.
See tani-knowledge.txt and samples() in tani-gen.py. The earlier BM intent classifier
is a separate model. Its classification scores do not measure generated answers.

General agricultural background comes from the Malaysian Department of Agriculture
[Pakej Teknologi Pisang](https://www.doa.gov.my/doa/resources/aktiviti_sumber/sumber_awam/penerbitan/pakej_teknologi/buah/pt_pisang_2009.pdf).
The notes contain original summaries and guidance for using this app.
They have not been evaluated by an agricultural adviser.

## Limits

Free-text Malay questions use up to two matching notes as context. A short follow-up
can reuse the previous topics for the same plant. Record and forecast queries use
app data. Treatment and market-price questions have fixed responses. Unmatched
questions use guided mode. Output checks reduce unsupported replies but do not
establish factual accuracy. A plant disease diagnosis requires expert confirmation.
The model is a local demonstration, with no independent field accuracy benchmark.

## Malaysia continuation adapter

Use python prepare-my.py to regenerate the local tables, then python tani-gen.py train-my
with the original adapter present. This saves .training/tani-adapter-my.safetensors
separately. The model service prefers this adapter on restart. Rebuild the client with
node tools-build.cjs. SHA-256 source fingerprints are in ml/banana-my-sources.json.

Input files under .training

- dosm-area.csv from https://storage.data.gov.my/agriculture/crops_district_area.csv
- dosm-production.csv from https://storage.data.gov.my/agriculture/crops_district_production.csv
- doa-pisang.pdf from https://www.doa.gov.my/doa/resources/aktiviti_sumber/sumber_awam/penerbitan/pakej_teknologi/buah/pt_pisang_2009.pdf
- doa-moko.pdf from https://www.doa.gov.my/doa/resources/aktiviti_sumber/sumber_awam/maklumat_biosekuriti/poster_info_diagnostik_edisi_102025.pdf
- doa-vaskular.pdf from https://www.doa.gov.my/doa/resources/aktiviti_sumber/sumber_awam/maklumat_biosekuriti/poster_info_diagnostik_edisi_122025.pdf

OpenDOSM, KPKM, DOA and DOSM, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
The tables were filtered to banana and joined by district, state and year.
The app looks up published data directly and sums reporting districts for state queries.
No incidence, cause of death or farm yield can be inferred from district totals.

The continuation run includes 2,162 Malay template examples based on 1,081 district-year
observations from 2017–2023, 450 variations from 15 new authored notes and 312 examples
reused from the previous run. Terms from 19 Malay document pages are ranked by frequency
within each source against the topic vocabulary. The notes paraphrase educational
material. The questions are synthetic and are not transcripts or verified disease cases.
The 155 observations in 2024 are excluded from optimisation. Run eval-my.py for the
310 evidence-conditioned template completions. This measures copying and formatting
given data, not clinical or field accuracy, independent recall or generalisation to
unseen farm questions.
MY 2 check: 309 of 310 complete sequences matched exactly with evidence supplied. Direct lookup passed 1,236 district-year checks. Disease answers have only been spot checked.
