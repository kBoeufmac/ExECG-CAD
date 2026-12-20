# Inference interfaces

[Pipeline](pipeline.js) separates signal segmentation, network inference and clinical risk estimation.

| Function | Contract |
| --- | --- |
| `validate(record)` | Accepts `{rate:500, lead:'I', samples:Float32Array}` and returns the number of complete segments. |
| `segment(samples, i)` | Selects 5,000 samples at offset `2500 * i`. Incomplete trailing segments are excluded. |
| `run(record, provider)` | Calls `provider.preprocess(record, {size, stride, count})`, then `provider.logits(windows)`. Expects ordered 5,000-point Float32Array windows and one finite logit per window. Converts each logit with sigmoid and returns segment scores and their mean. |
| `predict(clinical, ais, config)` | Takes six clinical variables, Exercise AIS, a fitted logistic model and two thresholds. Returns the CAD probability and risk group. |

## Aggregation and risk groups

Average all eligible segment scores for each participant before calling the fusion model. If recordings differ in length, weight recording means by their segment counts.

The feature order is age, sex (female 0, male 1), BMI, hypertension, diabetes, hyperlipidemia and Exercise AIS. Conditions use 0 or 1. Supply `config.model.intercept` and an ordered `config.model.terms` array. Each term contains `key`, `beta`, `center` and `scale`. Its contribution is beta × (value − center) / scale.

Apply sigmoid to the sum including the intercept. Compare the unrounded probability with `config.low` and `config.high`. Equality at either threshold places a participant in the higher group. Missing inputs or configurations raise errors.

## Web-based demo

The [signal module](../web/src/signal.js) resamples the waveform to 500 Hz using a windowed-sinc filter. The filtered view applies a 0.5 Hz high-pass filter, a 50 Hz notch and a 40 Hz low-pass filter. The normalized view computes a z-score within the selected segment.

The [simulation](../web/src/examples.js) generates scores from the recording index and a risk group from the example profile and mean score. Loading a CSV changes the waveform only. The scores remain tied to the synthetic Gradual rise recording. The [tests](../tests/check.js) use generated signals and numerical fixtures.
