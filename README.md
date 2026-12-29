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

The separate `public-site/` directory contains a static snapshot. The local account server and optional AI services require separate hosting. Keep credentials, local databases and identifiable farm records out of version control.
