TaniSense AI / Leaf classifier v1
Experimental visual similarity only. Class names reflect the dataset labels.
No viral class. No validation in Kampung Bekor. A healthy-looking match does
not rule out disease. Other conditions or unrelated pictures can match.
Scores are uncalibrated. Consult a local agricultural adviser.

Data: Yordanos Hailu (2021), Banana Leaf Disease Images, Mendeley Data V1
https://doi.org/10.17632/rjykr62kdh.1
Via Project-AgML, https://huggingface.co/datasets/Project-AgML/banana_leaf_disease_classification
CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
Changes: resized RGB images, normalized pixels, extracted features and fitted
a classifier. Display spelling normalized from segatoka and xamthomonas.
No raw training images distributed with this app.

Frozen MobileNetV3 Small by timm, Apache 2.0 (APACHE-LICENSE.txt)
https://huggingface.co/timm/mobilenetv3_small_100.lamb_in1k
ONNX conversion https://huggingface.co/onnx-community/mobilenetv3_small_100.lamb_in1k
Changes: removed final ImageNet layer, normalized embeddings and added
a class-balanced logistic regression head. ONNX Runtime Web 1.17.3 by
Microsoft, MIT (ORT-LICENSE.txt). Runs locally on first scan.

Evaluation: 1,288 images. 1,030 training and 258 held out using one
grouped stratified split. Similar difference hashes kept together.
No verified separation by plant, site or photographer.
Python accuracy 204/258 (79.1%), balanced accuracy 79.5%.
Rows are actual classes, columns predicted in the same order.
Healthy-looking   22   3   6
Sigatoka           2  59   3
Xanthomonas       21  19 123
Abstain if top score below 0.75 or nearest centroid similarity below
the training fifth percentile. 65 uncertain, 170 of 193 retained matches
correct. Browser decoding and resizing may produce different scores.
Browser test, December 2026
The original browser pipeline returned 188 matches (167 correct).
10 of 25 healthy-looking outputs had disease labels. We now return
inconclusive for that class, including the other 15 correct predictions.
For the same 258 images, the revised app returned 163 matches (152
correct and 11 wrong) and withheld 95. This is a change in reporting,
not an improvement in the underlying model. All healthy-looking matches
are withheld. Do not use this tool to clear a plant as healthy.
This retrospective comparison reuses the test set for policy selection.
Independent Malaysian evaluation is pending. No virus detection,
early-warning lead time or financial benefit has been established.
