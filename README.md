# ExECG-CAD

[Source code](web/src/) · [Inference interfaces](inference/)

*Exercise Single-Lead AI-ECG for Coronary Artery Disease Detection: Development and Proof-of-Concept Study*

We investigated whether a single ECG lead recorded during an exercise stress test could help detect coronary artery disease (CAD). Using UK Biobank data, we derived the AI-ECG Ischemia Score (AIS) and assessed its contribution beyond conventional clinical risk factors. Our [web-based demo](https://kboeufmac.github.io/ExECG-CAD/) illustrates AIS trajectories and CAD risk stratification using synthetic exercise ECGs.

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
| Internal Test Cohort | Internal evaluation of CAD detection |
| External Validation Cohort | Evaluation of the fixed models and thresholds at a held-out UK Biobank assessment centre |

A separate exploratory survival analysis examined subsequent CAD events.

## CAD detection performance

**Exercise AIS.** We evaluated discrimination at the participant level using the area under the receiver operating characteristic curve (AUROC) and average precision (AP). We estimated 95% confidence intervals (CIs) by bootstrapping participants.

| UK Biobank cohort | AUROC (95% CI) | AP (95% CI) | CAD prevalence, n/N (%) |
| --- | ---: | ---: | ---: |
| Internal Test Cohort | 0.791 (0.771–0.810) | 0.246 (0.217–0.282) | 622/11,067 (5.62%) |
| External Validation Cohort | 0.798 (0.782–0.814) | 0.243 (0.217–0.272) | 855/14,755 (5.79%) |

Exercise AIS outperformed Resting AIS and the Data-Adaptive Duke-Inspired Score (DADIS) in both cohorts.

**AIS-Fusion Model.** At a target specificity of 95%, sensitivity in the Internal Test Cohort increased from 34.4% with the Clinical Model to 50.2% with the AIS-Fusion Model. Adding Exercise AIS also improved CAD probability estimation and yielded greater net benefit in decision curve analysis.

## Web-based demo

Choose one of three synthetic exercise ECGs in the [web-based demo](https://kboeufmac.github.io/ExECG-CAD/). Select a point on the simulated AIS trajectory to inspect the corresponding 10-second ECG segment in its raw, filtered or normalized form.

Exercise AIS is the mean score across all segments. Adjust the clinical profile to see how the simulated CAD probability and risk group change while Exercise AIS stays fixed.

To inspect your own waveform, select **Open CSV**. See **CSV format** for the input requirements or download **Sample CSV**. The browser processes the file locally. The scores and risk group still refer to a synthetic recording.

For non-commercial research only. Simulated results are not medical advice.
