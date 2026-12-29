# TaniSense AI | Hackathon preparation

## Registration correction draft

My father lost banana plants in Kampung Bekor, Perak, to a suspected disease. Can an offline phone app help smallholders decide which leaves need another inspection? I built a prototype that compares photos and shows local weather. During the hackathon I will test when the model should withhold a match and whether farmers can use the results.

The existing registration ends mid-word. PiPress says a replacement under the same email returns to review. Check the separate Eventbrite RSVP with the organizer if needed. Keep the personal registration link private.

## Before the event

This is an individual, pre-existing prototype in Agriculture & Food. The local classifier, weather panel, reports, QR tags, account backups, browser experiments and conservative display rule all predate the event. The source fingerprint is in baseline.sha256. Keep a copy of this folder and record changes separately. The organizer evaluates new progress during the event. See https://pipress.xyz/events/ai-hackathon-malaysia-2027.

AI disclosure. Codex assisted with software, training and evaluation scripts, debugging and drafting this talk. A pretrained MobileNetV3 encoder supplies features. A fitted logistic regression model scores three classes. Color clustering and the optional cloud assistant are separate. The weather feed does not predict disease. The team should review each claim against the data and demonstrate one error. No API key is needed for this demo.

## Two-minute spoken presentation

**0:00–0:25 · Open Kebun Ayah**

My father lost banana plants in Kampung Bekor. We suspected a disease, but we did not have a confirmed cause. I wanted to help him answer a practical question on his next visit. Which plant should he look at again, and what has changed?

**0:25–0:55 · Switch to a separate farm and show a scan**

TaniSense runs on a phone after the app is cached. I can photograph one leaf, record the plant ID and compare it with the last visit. I can switch between Malay and English. A visible match prompts inspection. The scanner cannot tell whether a plant carries a virus.

**0:55–1:30 · Open Research Lab**

I compared four approaches on the same 258 images. The raw classifier matched 204 labels. Then I tested the actual browser. Ten of the 25 leaves it described as healthy-looking had disease labels. That was the mistake I most wanted to avoid. So now those results ask for another look. We lose 15 correct healthy matches too. The revised scanner returned 152 correct matches, 11 wrong ones and 95 inconclusive results.

**1:30–2:00 · Show the inspection record**

I used the same images to find the problem and assess the change, so I need independent evidence. My next test is whether farmers using the tool make better follow-up decisions on local photos. Until then I can demonstrate offline inspection records and failure handling. I cannot claim earlier detection or fewer losses.

At the event, replace the final paragraph with the actual new experiment, one failure and what changed. Do not present preparation as weekend work.

## Demo checklist

1. Open the local app while connected. Let the cache finish. Choose English or BM. Keep demo records separate from field data.
2. Choose a consented leaf photo or a held-out example in .training. Turn off network access and scan again. Show an uncertain result and a retained match. The orange grid indicates model sensitivity, not diseased tissue.
3. Save a visit, revisit the ID, compare a second image and open Research Lab. The public dataset has no verified time pairs. Never describe different test photos as the same plant.
4. Keep a screenshot backup. Do not display personal registration links, farmer contact details, account credentials or precise farm coordinates.

## New work for 23–24 January

Day 1. Before inspecting any new results, record a question, comparison and decision rule. Compare manual inspection with app-assisted review on distinct, previously unseen plant IDs. Randomize the order, balance lighting and use separate, comparable sets per condition to limit recall. Obtain permission for photos. Ask an independent adviser to record whether follow-up is warranted before seeing the app. Leave unknown labels blank. Do not train on these cases.

Day 2. Report missed follow-ups, unnecessary referrals, inconclusive results and time per task with denominators. Document poor light, other crops, confusion and failures. Keep operational failures in the tally. Show a change and test on fresh cases if available. If no adviser is available, report only usability and technical results. A small single-farm pilot cannot establish disease accuracy, reduced losses or earlier detection.

Ask the farmer to locate a plant, photograph it, explain the result in their own words, save a visit, retrieve it and compare two visits. Record where help was needed. Use anonymous IDs. Store completed forms outside public-site and do not upload identifiable farm data.
