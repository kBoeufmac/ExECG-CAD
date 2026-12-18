# AIS-Fusion

**[Open the live AIS-Fusion demo](https://kboeufmac.github.io/ais-fusion/)** · Synthetic data only · No download required

An interactive research prototype for exploring single-lead exercise ECG and the AI-ECG Ischemia Score (AIS). The demo runs locally in a browser, with no external libraries or network calls from the app.

**v0.1 uses synthetic signals, fictional profiles and illustrative scores only.** It contains no participant recordings, trained weights, fitted coefficients or study thresholds. It does not estimate disease probability or recommend care.

## Explore the demo

Download [index.html](docs/index.html) using GitHub's download button and open it in a current browser. The same standalone file is available at the root of the `gh-pages` publication branch.

1. Choose a recording. Raw adds drift and noise to a clean mathematical signal. Download a synthetic recording with **Sample CSV**.
2. Click the trajectory or move the slider to inspect a 10-second segment. Arrow keys move in 5-second steps.
3. Change a fictional profile and switch between M1, Clinical Model (M2), M3 and AIS-Fusion (M4) to compare feature sets. Profile changes do not alter the ECG or simulated AIS.

## Development

Edit the files in `src/`. Rebuild and run the checks with Node.js 20 or later. No package installation is needed.

```sh
node build.js
node tests/check.js
```

Publish only the generated `docs/index.html` as `index.html` in the root of `gh-pages`. Keep clinical exports, private checkpoints and source reports outside the repository.

## Integration contract

The UI currently uses `makeExample(id)` only. The following functions in [pipeline.js](src/pipeline.js) are integration points for a future validated release.

| Function | Input and output |
| --- | --- |
| `Pipeline.validate(record)` | Accepts `{rate: 500, lead: 'I', samples: Float32Array}`. Returns the number of complete 5,000-point windows with a 2,500-point stride. The demo guard allows 10 s to 1 h. |
| `Pipeline.run(record, provider)` | Awaits `provider.preprocess(record, {size,stride,count})` for the ordered Float32Array windows and `provider.logits(windows)` for one finite logit per window. Returns `{scores,mean}` after applying sigmoid to each logit. |
| `Pipeline.predict(clinical, ais, config)` | Accepts numeric age, sex, BMI and three binary conditions. Takes Exercise AIS separately. Returns the four probabilities and the M4 tier. Missing configurations fail closed. |

The synthetic CSV has columns `time_s,lead_I_au`. Its amplitude is in arbitrary units. This build has no patient-file import. The illustrative trajectory is generated separately from the ECG and never sent to the prediction function.

Use `Pipeline.features` for feature order. Sex is coded 0 for female and 1 for male in the demo. Conditions are 0 or 1. The configuration has `low`, `high` and four ordered `models`. Each model contains an intercept and terms with `key`, `beta`, `center` and `scale`. Each term contributes beta × (value − center) / scale. Use center 0 and scale 1 for unscaled features. Equality belongs to the upper stratum at each threshold.

Before enabling inference, verify the preprocessing, coding, signal units, weights and thresholds against the approved reference pipeline. Compare segment logits, mean AIS, all four probabilities and boundary classifications on authorized test fixtures. The current tests use artificial fixtures only. Never commit real records or secrets.
