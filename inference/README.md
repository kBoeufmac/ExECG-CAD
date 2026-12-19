# Inference interfaces

The preview has no model provider. The public interface uses only [synthetic examples](../web/src/examples.js) for scores and risk groups. The numerical fixtures in [the tests](../tests/check.js) check the interface and have no clinical interpretation.

## Study model integration

[Pipeline](pipeline.js) defines the following functions for a future release.

| Function | Contract |
| --- | --- |
| `validate(record)` | Accepts `{rate:500, lead:'I', samples:Float32Array}` and returns the number of complete segments. Lead I is the preview input convention. |
| `segment(samples, i)` | Selects 5,000 samples at offset `2500 * i`. Drops any incomplete trailing segment. |
| `run(record, provider)` | Awaits `provider.preprocess(record, {size, stride, count})`, then `provider.logits(windows)`. Expects ordered 5,000-point Float32Array windows and one finite logit per window. Converts each logit with sigmoid, then returns scores and their mean for one recording. |
| `predict(clinical, ais, config)` | Requires all six clinical variables plus Exercise AIS, a fitted logistic model and two ordered thresholds. Returns one CAD probability and its tier. |

For multiple recordings from one participant, aggregate **all eligible segment scores** before calling the fusion model. Averaging recording means without weighting by segment count can give a different answer.

The feature order is age, sex (female 0, male 1), BMI, hypertension, diabetes, hyperlipidemia and Exercise AIS. Conditions use 0 or 1. Supply `config.model.intercept` and an ordered `config.model.terms` array. Each term contains `key`, `beta`, `center` and `scale`. Its contribution is beta × (value − center) / scale. The estimated probability is the sigmoid of the sum including the intercept. Compare the unrounded probability with `config.low` and `config.high`. Equality at either threshold places a participant in the higher group. Missing inputs or configurations raise errors.

## Browser preview

The [signal module](../web/src/signal.js) handles local CSV input and the synthetic waveform. Its preview settings are a windowed-sinc resampler, a 0.5 Hz high-pass filter, a 50 Hz notch and a 40 Hz low-pass filter. The normalized view applies a z-score within each displayed segment. The raw view is the 500 Hz waveform before filtering. These filter settings and upload limits are implementation choices for visualization.

The trajectory generator accepts a synthetic case index only. Its deterministic values, the example point formula and the illustrative cutoffs are invented for the UI. Importing a file keeps rendered scores tied to the first fictional case. The file name, data and profile are never sent over the network by the app. Printing a local preview may include the displayed waveform.

## Release checks

Validate acquisition conventions, filtering, windowing, missing-data handling, feature coding, model versions, logits and threshold boundaries against the approved reference implementation before enabling inference. Keep study records, private weights and metadata outside the repository. The standalone document is built by `node build.js`. Run `node tests/check.js` before publishing the generated `docs/index.html` to the root of the `gh-pages` branch.
