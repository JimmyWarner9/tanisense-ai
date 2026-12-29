# TaniSense AI

Mobile design brief · First prototype · Kampung Bekor, Perak, Malaysia

## The farmer's question

**Which banana plants should I check today, and what has changed since my last visit?**

The idea comes from a family banana farm that lost many plants to a suspected viral disease. The cause remains unconfirmed. The app should help a farmer notice changes, find the same plant again and share a useful history with an agricultural adviser.

Everything runs through a smartphone. No sensors, gateways or additional equipment. The farmer takes photos during farm visits. Between visits, the app can refresh local weather and send reminders. It cannot observe plants on its own.

## First field test

Start with one farm, one zone and five tagged plants. Use familiar names such as “Back row, plant 3”. A farmer can skip GPS and identify plants by row and number.

1. **Set up the farm.** Choose Bahasa Melayu or English, enter a farm name and optionally select a town for weather. Open directly into the farm after setup.
2. **Record a baseline.** Select a plant, take a whole-plant photo and optionally add a close-up. Save a note by typing or using the phone keyboard's dictation.
3. **Schedule another look.** Offer a one-week reminder with an editable date. Allow the farmer to flag a concern immediately.
4. **Return to the same plant.** Show the previous photo as a framing guide. Compare the two visits side by side.
5. **Decide what to do.** Save the observation, set another reminder or preview a report to share with an adviser.

## Home screen

Design at 390 × 844 logical pixels first. Use one scrollable column. Keep the main camera action within thumb reach. The following content is illustrative.

~~~text
Kebun Ayah ▾                              BM
Selasa, 12 Mei

3 pokok perlu diperiksa
2 susulan hari ini · 1 gambar kurang jelas

┌──────────────────────────────────────┐
│ [photo]  Baris B · Pokok 03          │
│          Susulan hari ini            │
│          Gambar terakhir 5 Mei       │
│          Bandingkan gambar →         │
└──────────────────────────────────────┘
Lihat semua (3)

Cuaca sekitar · Kampung Bekor, Perak, Malaysia
30°C   Kelembapan 82%   Dikemas kini 8:10

          [ + Ambil gambar ]

  Utama       Pokok       Rekod       Tetapan
~~~

Show a single next task with a count of remaining plants. Count each plant once. Prioritize farmer-flagged concerns, then overdue visits, then photo retakes. When the queue is empty, say “Tiada susulan hari ini”. On a new farm, replace the queue with “Tambah pokok pertama”.

## Screen and interaction rules

| Screen | What the farmer sees | Primary action |
| --- | --- | --- |
| Home / Utama | Next inspection, due count and area weather | Take photo |
| Plants / Pokok | Search by plant name, filter by zone and follow-up status | Open plant |
| Camera | Selected plant, framing guide, camera and gallery options | Save photo |
| Comparison | Dated photos at equal scale, editable notes and AI observations | Save visit |
| Records / Rekod | Visits in date order, notes and optional water, fertilizer, expense or loss entries | Preview report |
| Settings / Tetapan | Language, reminders, location permissions and data controls | Update preferences |

The camera opens from Home or a plant record. If launched from Home, confirm the plant before saving. Keep the photo if the farmer changes the selected plant. Offer gallery upload if camera permission is denied.

### Comparison and AI feedback

- Label each image with its date. Tap to zoom. Offer stacked images when large text is enabled.
- On the first visit, show “First photo saved”. Only describe changes when two comparable images exist.
- Separate **What the farmer recorded** from **What AI noticed**. Let the farmer correct or dismiss each observation.
- Example observation — “A yellow patch is visible near the edge of the leaf in today's photo.” Follow with “Review photos” and “Ask an adviser”.
- If framing, lighting or blur prevents comparison, explain why and offer a retake. Always allow saving without analysis.
- Use **Follow-up due**, **Photo needed**, **Farmer flagged** and **Recorded** as task labels. Avoid disease verdicts, unsupported risk percentages and automatic declarations of health.
- Weather describes the surrounding area. Show its source, location and update time. Never use humidity alone to trigger a disease alert.

## Visual direction

The visual reference is [The Solo Edition](https://websitedemoanimation.vercel.app/). Open the farm journal with a dark illustrated grove, large cursive titles and numbered chapter labels. A torn edge leads into the cream inspection list. Keep camera, comparison and data entry screens compact and light. The full-height cover belongs to the journal preview only.

| Token | Value | Use |
| --- | --- | --- |
| Night | #091C16 | Cover and illustration backdrop |
| Paper | #F1EBDB | Journal background and cover text |
| Ink | #17241A | Reading and control text |
| Lime | #D4FC75 | Chapter markers on dark backgrounds and active controls |

Use locally bundled Allura for chapter titles, Silkscreen for brief chapter numbers and Inter Tight for controls and body copy. Provide local system fallbacks. Keep touch targets at least 48 px tall. Let whole words drift in a gentle wave so the cursive strokes stay connected. Respect reduced motion and the page pause control. Never alter the colors of inspection photos.

Open index.html to review the responsive CSS in style.css. The Malay journal is a standalone visual sample with fictional weather and records. Expand a row to read the follow-up note.

## Connectivity and privacy

Save visits locally first. Show “Saved on phone” even when weather or analysis is unavailable. If analysis needs a server, explain the upload and obtain consent before sending photos. Retry pending work without duplicating visits. Keep cached weather visibly dated.

Keep farm records private by default. Reports should preview selected photos, dates, plant labels and notes. Exclude exact coordinates and strip image location metadata by default. Only share after the farmer chooses a recipient and confirms.

## Prototype scope and validation

Build the photo diary, reminders, comparison, area weather and report preview first. Use clearly labelled simulated AI observations until real performance has been evaluated with local farmers and agricultural advisers. Keep resource tracking optional. Defer community alerts, predictive risk maps and the conversational assistant until the core workflow has been tested.

For the first trial, ask the farmer to record five plants offline, revisit one a week later and prepare a report. Check whether they can find the correct plant unaided, distinguish AI suggestions from their own notes and recover every saved photo after reopening the app. Record time per visit, retakes and any misleading prompts. Use those findings to revise the next prototype.

## Interactive prototype

The dashboard begins with 250 example plants in a schematic grid. Selecting a plant connects the scanner, inspection history and comparison view. The scanner groups pixel colors with local k-means clustering and uses a rule to mark yellow or brown groups. The percentage describes the full image, including any background. A person chooses the plant status. No disease classifier has been validated.

The weather panel uses Open-Meteo for the Kampung Bekor area. A missing connection shows an unavailable message. The comparison illustration uses a color filter only while no photos are available. Actual photos are displayed without filters. This prototype stores notes and the two most recent compressed photos per plant in browser local storage, subject to browser quotas. A text report can be downloaded. Feedback opens a blank-recipient email draft.

## Assistant and optional model

Open index.html for guided local answers, color trends and seven-day reports. For optional model features, use Node 22+ with OPENAI_API_KEY configured in the server environment, then run node server.mjs and open http://127.0.0.1:4173. OPENAI_MODEL can select a compatible vision model. Keep credentials out of public files. The file preview and local server use separate browser storage.

Each model request requires confirmation. Photo review sends one resized JPEG. Weekly commentary sends the displayed summary. Chat sends the current question, selected color trend and weekly summary. Requests may incur API charges. No disease model has been validated for this farm. Dictation depends on browser permissions and may use a remote speech service. Weekly reports are generated on demand.
## Local classification

Open index.html and upload a single leaf. The scanner separately displays the color mask and an experimental MobileNetV3 match. The model runs in-browser via local ONNX Runtime Web. It does not use an API key. See ml/README.txt and ml/evaluation.json for provenance and limitations. The optional cloud photo review is separate.

To reproduce, install numpy, Pillow, onnx, onnxruntime, scikit-learn and pyarrow in Python 3.12. Install onnxruntime-web@1.17.3 with npm under .training. Download onnx/model.onnx from the ONNX Community repository named in ml/README.txt to .training/base.onnx and the Project-AgML training parquet to .training/leaves.parquet. Run python train.py from the project root. Keep .training and .ml-lib out of the published site.

## Farm tools and offline installation

Start with Node 24 using node server.mjs and visit http://127.0.0.1:4173. The default database is .tanisense.sqlite in the project working folder. Set TANI_DB for another private location. The site binds to loopback only. Keep all database files outside public-site. No public deployment is needed.

Browser records are device-wide and separate between file and HTTP origins. Account sign-in protects manual encrypted snapshots only. Signing out does not remove browser records. Each backup replaces the previous snapshot. Restoring replaces all TaniSense browser records. Account passwords cannot be recovered. Sessions expire after an hour. No cross-device cloud sync is configured.

After the first online load, the service worker caches the interface, model and posters. Weather, cloud review, account operations and video streaming need their respective connections. Install through a supported browser. The default farm is a demo. Additional farms start with uninspected plants and separate cash books. Each farm starts at Kampung Bekor. Select Location to search worldwide, enter coordinates or review device GPS before saving. Open-Meteo receives searches and forecast coordinates. The forecast uses local time at the selected place. The plot remains a schematic layout. QR codes encode a local farm and plant ID, not a public link.

Orange overlays measure score reductions after masking each of 16 image regions. Quality checks and uncertainty thresholds are heuristics. Farmer feedback is recorded with a saved visit and is not automatically used to retrain the model. The cash book separates estimated loss from net cash and supports PDF export through the print dialog.



## Navigation, satellite imagery and daily briefing

The root and #top keep the animated cover. #rekod opens the dashboard. The menu links to the scanner, map, weather, comparison, assistant, reports, cash book, research, account and story. #location opens weather settings. #profile opens the current plant record.

The map requests Esri World Imagery for the visible area when opened. Internet access is required for imagery. Map tiles show the approximate area to the provider. Coordinates, boundary vertices and individual plant IDs are saved in the farm’s local record and included in manual backups. Switching weather location never relocates pins. Use Fit plot to return to saved coordinates. Estimated area uses a spherical polygon on a mean-radius Earth. Use small local plots, not cadastral measurements.

The daily briefing is rule-based. It ranks expert-review requests, inspection flags, unreviewed visible disease matches, increases of at least ten percentage points in yellow/brown pixels, then visits at least a week old, then first inspections for new farms. Lost plants and unsaved demo entries are excluded. These are workflow defaults, not disease-risk thresholds. Weather is shown separately and does not change the ranking.

To rebuild the bundled assets, install leaflet@1.9.4 under .training with npm and run node tools-build.cjs. Edit records.js, workspace.js, journal.css and workspace.css. The build outputs tools.js and style.css with Leaflet and its license included.

## UI version 3

Open #rekod for the dashboard, #scan for live capture, or #top for the animated cover. The sidebar collapses on desktop. Mobile screens show primary actions in the bottom bar and the full menu at the top. Language, sidebar width and theme preferences are local to the browser. Motion controls are independent of the user-initiated camera stream.

Demo starts a six-step guided walkthrough of the selected farm. It does not create a sandbox or conceal real records. Use a separate sample farm or clean browser profile for public presentations. The tour does not automatically save any visits. Camera access is optional, using getUserMedia on localhost or HTTPS. The camera stops on page changes or when the tab is hidden. The scanner still supports file upload.

The build now also bundles experience.js and experience.css through node tools-build.cjs. Keep the pre-event archive as the prior milestone. Version 3 dashboard, scanner and demo changes were made before the hackathon.
## Research feed

Open #feed to browse the Foundation Models view. Two manually selected PiPress-linked papers are summarized from arXiv. The remaining local notes cover arXiv papers and TaniSense results. PiPress ranking, endorsements and verification scores are not inferred. Crossref provides bibliographic discovery using four fixed public search queries for foundation models, computer vision, agriculture and evaluation. Relevance is approximate. The browser checks for fresh metadata when the feed opens and hourly while visible. Local search terms and farm data are never included in the Crossref queries. Bookmarks and cached metadata are stored per browser and excluded from farm account backups.

Source modules research-feed.js and research-feed.css are bundled by node tools-build.cjs. The references link to original papers. PiPress inspiration https://pipress.xyz/feed?domain=foundation-models


### Research feed checks

Crossref topic queries run in pairs and preserve previously loaded results from failed topics. Articles use DOI links. Saved reading cards retain bibliographic details and a short abstract excerpt when supplied. Topic-specific reading prompts are derived from metadata, not findings from a full-text review. Missing abstracts are explicitly identified. Full articles are not cached. To run the isolated live and offline browser checks, install Playwright and Chrome and run node research/feed-test.cjs with the local server running.
## Interactive farm and presentation

Open #twin to explore illustrated rows or relative positions from the selected farm's saved pins. The 3D world uses Three.js 0.160.1 bundled locally. The animated canopy, terrain, buildings, light and tree sizes are illustrative. Only saved inspection statuses appear in the timeline. Reports reflect the last known observation at the selected time. The chart covers up to 30 recorded days. Use the slider for older individual visits. Pin mode normalizes coordinates to the scene, so use the satellite map for approximate measurements.

Ctrl+K or the command button opens navigation, focus mode, optional synthesized sounds and battery saver. The 3D view and demo have explicit full-screen controls. The camera, voice dictation and external AI remain optional. Choosing a paper in the research galaxy follows topic membership, not a citation graph. Weather uses current Open-Meteo weather code and local time when available. Ambient effects never form evidence for plant status.

Build with leaflet@1.9.4 and three@0.160.1 installed under .training. Run node tools-build.cjs after changing immersive.js, immersive.css or grove.js. The demo is a guided walkthrough of live pages and can display the active farm's records.
