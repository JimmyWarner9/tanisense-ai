# Reproduce the pre-event benchmark

From the repository root use Python 3.12 with the training dependencies in DESIGN.md, the original .training/leaves.parquet and shipped ml/weights.js. Run python research/evaluate.py, then node research/browser.cjs with Playwright and Chrome installed. No model retraining is needed. The Python script extracts the shipped encoder, reuses its classifier, verifies the raw confusion matrix and writes the held-out files to .training/audit. Never publish that folder.

The original grouped split uses seed 37 and the first of five stratified folds. Difference hashes within five bits are joined before splitting. Near duplicates, site and plant leakage may remain. The four approaches compare the majority label, a balanced logistic regression on RGB means and deviations, five nearest neighbors on normalized embeddings and the shipped balanced linear classifier. These are not four different neural architectures. No claim of statistical significance is made.

The original Python filter checks a 0.75 score and a training-derived embedding similarity floor. Browser decoding and resampling differ. Quality checks precede browser inference. The original Chrome results are in baseline.json. The revised browser.json stores [reference, output, elapsed milliseconds] in test order. Labels 0, 1 and 2 correspond to healthy-looking, Sigatoka and Xanthomonas. Negative codes denote uncertainty (-1), image quality rejection (-2), and withheld healthy-looking match (-3).

Chrome ran on a desktop with a 390px viewport and remote requests blocked. First scan 2299 ms, median of the next 257 scans 45 ms. These are local wall times including image processing and polling. Mobile speed remains unknown. Every tenth image was separately darkened to 8% brightness and blurred with a 7px Gaussian radius. Only two blurred inputs failed the quality gate itself. The confidence or similarity filter withheld the other 24. All dark inputs failed quality. The four controls were site illustrations and the app icon. These controls do not demonstrate rejection of unrelated crop species.

The display rule was changed after reviewing these results. Report the comparison as exploratory. Of 31 healthy labels, two got incorrect disease matches and 29 got no result. Of 227 disease labels, 152 got the exact class, nine got the other disease and 66 got no result. An inconclusive output is never clearance.

Data, model and license details are in ../ml/README.txt. The baseline snapshot contains checksums only, so retain the original code alongside it.
