# Tesseract (vendored)

Unmodified files, loaded on demand by `gnss-ocr.js` to read numbers off a photographed GNSS screen on the phone itself:

- `tesseract.esm.min.js`, `worker.min.js`: npm `tesseract.js@7.0.0` (Apache-2.0)
- `tesseract-core-simd-lstm.wasm.js`: npm `tesseract.js-core@7.0.0` (Apache-2.0)
- `eng.traineddata.gz`: npm `@tesseract.js-data/eng@1.0.0`, `4.0.0_best_int` (MIT package; Tesseract trained data, Apache-2.0)

Replacing any of them needs a new `OCR_CACHE` name in `sw.js`.
