# TaniSense AI

Official source repository for [TaniSense AI](https://github.com/JimmyWarner9/tanisense-ai), a bilingual field journal for Malaysian banana growers.

The project began on a family farm in Kampung Bekor, Perak. Growers can use a phone to record visits, compare photos of the same plant and decide which plants to inspect again. No farm sensors are required.

## Run locally

Use Node.js 24 from the repository root. The browser bundles are included.

```sh
git clone https://github.com/JimmyWarner9/tanisense-ai.git
cd tanisense-ai
node server.mjs
```

Open [the dashboard](http://127.0.0.1:4173). Start with the demo or add a farm and save a plant visit. Return to the same plant to compare photos.

## Features and limitations

- Track visits on the farm map and illustrated 3D view.
- Compare leaf photos over time. Lighting and backgrounds can affect the results.
- Explore weather forecasts, farm reports and research from Crossref. Live data requires an internet connection.
- Ask Tani questions in Bahasa Melayu or English. See the [local generator guide](TANI-GENERATOR.md) for optional AI setup. Local training dependencies, base model and adapter checkpoints are excluded.

This is a prototype. Photos and weather cannot confirm a disease. Ask a qualified agricultural officer to verify suspected cases. See the [research notes](research/README.md) and [model notes](ml/README.txt) for evaluation details.

## Development

To rebuild the browser bundles after editing their source modules, run

```sh
npm install --prefix .training leaflet@1.9.4 three@0.160.1
node tools-build.cjs
```

## Hosted app

[Open TaniSense AI](https://tanisense-ai.vercel.app) or [watch the Malay video tutorial](https://tanisense-ai.vercel.app/panduan-tanisense.mp4).

Vercel deploys `public-site/` including the functions in `api/`. Registration uses a private Vercel Blob store with OIDC. Hosted accounts are separate from local SQLite accounts. Signing in replaces any previous session for that username. Sessions last one hour. Manual backups include the browser's `tani:` records up to 4 MB. Signing out leaves browser data on the device. Use a private device.

After sign-in, type a question in Ask Tani and confirm the upload. Cloudflare Workers AI runs Gemma 4 with relevant local farming notes. Quick questions and local statistics stay on device. Cloud requests are limited to 12 per account per hour and 40 across the project per UTC day.

The inference Worker in `inference/worker.mjs` is deployed separately with an AI binding named `AI`. A new deployment with a different private store must pin its own public P-256 verification key from `/api/verification-key` and update the Worker URL in `api/ask.mjs`. Keep the private key, credentials, databases and identifiable farm records out of version control.
