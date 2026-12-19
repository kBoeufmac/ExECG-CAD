# ExECG-CAD

**[Open the ECG viewer](https://kboeufmac.github.io/ExECG-CAD/)** · [Source code](web/src/) · [Inference interfaces](inference/)

*Exercise Single-Lead AI-ECG for Coronary Artery Disease Detection: Development and Proof-of-Concept Study*

We investigated whether a single ECG lead recorded during an exercise stress test could help detect coronary artery disease (CAD). Using UK Biobank data, we derived the AI-ECG Ischemia Score (AIS) and assessed its contribution beyond conventional clinical risk factors.

[![Filtered single-lead ECG, corresponding segment score and mean Exercise AIS for the synthetic Intervals recording.](docs/overview.svg)](https://kboeufmac.github.io/ExECG-CAD/)

## Methods

**Signal processing.** We divided each 500 Hz recording into 10-second segments with 5 seconds of overlap. Preprocessing included band-pass filtering, a power-line notch filter and segment-wise z-score normalization.

**Exercise AIS.** A one-dimensional residual convolutional network (Net1D) produced a logit for each segment. We applied the sigmoid function to obtain segment-level AIS values between 0 and 1, then averaged all eligible segment scores for each participant. Resting AIS used the first six segments, spanning rest and the start of exercise.

**AIS-Fusion Model.** We added Exercise AIS to the Clinical Model, which included age, sex, body mass index, hypertension, diabetes and hyperlipidemia. The logistic regression model estimated CAD probability. Two thresholds defined low-, intermediate- and high-risk groups.

## Study design

The primary analysis compared participants with CAD recorded before ECG acquisition against those with no CAD record. All recordings from each participant remained in the same cohort.

| Cohort | Role |
| --- | --- |
| Training Cohort | Network training, regression fitting and threshold selection |
| Internal Test Cohort | Checkpoint selection and internal evaluation |
| External Validation Cohort | Evaluation of the fixed models and thresholds at a held-out UK Biobank assessment centre |

A separate exploratory survival analysis examined subsequent CAD events.

## Findings

We evaluated discrimination using the area under the receiver operating characteristic curve (AUROC) and average precision (AP). Exercise AIS outperformed Resting AIS and the Data-Adaptive Duke-Inspired Score (DADIS) in both evaluation cohorts. Adding Exercise AIS to the Clinical Model improved CAD probability estimation and yielded greater net benefit in decision curve analysis.

The Internal Test Cohort contributed to checkpoint selection, which may make internal estimates optimistic. Validation outside UK Biobank and evaluation in people with previously undiagnosed CAD remain open questions.

## ECG viewer

The [viewer](https://kboeufmac.github.io/ExECG-CAD/) pairs three synthetic recordings with simulated AIS trajectories, clinical profiles and risk groups. Select a point on the trajectory to inspect its 10-second ECG segment. Editing the clinical profile changes the simulated CAD probability while Exercise AIS stays fixed.

Local CSV files are processed in the browser for waveform inspection only. Select **CSV format** for the input specification, or download **Sample CSV**. The repository contains the viewer and [inference interfaces](inference/). Participant data, model weights, fitted coefficients, study thresholds and training and validation pipelines are not included.

### Run locally

Download [index.html](docs/index.html) and open it in a browser. To rebuild and test from source, use Node.js 20 or later.

```sh
node build.js
node tests/check.js
```

For non-commercial research only. Simulated results are not medical advice.
