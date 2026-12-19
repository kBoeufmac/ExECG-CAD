# ExECG-CAD

**Single-lead exercise ECG for coronary artery disease detection**

**[Open the interactive demo ↗](https://kboeufmac.github.io/ExECG-CAD/)** &nbsp; · &nbsp; [Study overview](#study-overview) &nbsp; · &nbsp; [Model availability](#model-availability) &nbsp; · &nbsp; [Run locally](#run-locally)

Can a single ECG lead recorded during an exercise stress test help detect coronary artery disease (CAD)? ExECG-CAD is the companion repository for *Exercise Single-Lead AI-ECG for Coronary Artery Disease Detection: Development and Proof-of-Concept Study*.

[![Synthetic example showing a 10-second ECG segment, simulated AIS trajectory and mean Exercise AIS. Open the interactive demo.](docs/overview.svg)](https://kboeufmac.github.io/ExECG-CAD/)

> **Research preview v0.2** · The [demo](https://kboeufmac.github.io/ExECG-CAD/) uses synthetic examples and simulated outputs. There are no trained weights in this release. Opening a local CSV enables waveform processing only.

## Study overview

The study used single-lead exercise ECGs from **UK Biobank** to investigate detection of previously recorded CAD. The primary analysis compared participants with CAD recorded before ECG acquisition against participants with no CAD record. The reference labels came from clinical records. The study does not establish performance for detecting previously undiagnosed disease.

| From signal to estimate | What the study model does |
| --- | --- |
| **Exercise ECG** | Divides a 500 Hz recording into 10-second segments with a 5-second overlap. Preprocessing includes band-pass and power-line notch filtering and segment-wise z-score normalization. |
| **Segment-level AIS** | A one-dimensional residual convolutional neural network (Net1D) produces a logit for each segment. Applying a sigmoid gives the **AI-ECG Ischemia Score (AIS)** on a scale from 0 to 1. |
| **Exercise AIS** | Averages segment-level AIS across all eligible segments from a participant's exercise ECG recording(s). Each segment contributes equally. |
| **AIS-Fusion Model** | Combines Exercise AIS with age, sex, body mass index (BMI), hypertension, diabetes and hyperlipidemia in a logistic regression model to estimate CAD probability. Two fixed thresholds define low-, intermediate- and high-risk groups. |

**Exercise AIS and estimated CAD probability have different meanings.** The first summarizes the ECG. The second incorporates clinical information. The primary outcome concerns CAD detection. A separate exploratory survival analysis examined subsequent CAD events.

### Study design

Participants were kept together across all their eligible recordings and segments. The three CAD detection cohorts had distinct roles.

| Cohort | Role |
| --- | --- |
| Training Cohort | Network training, fitting the downstream models and setting decision thresholds. |
| Internal Test Cohort | Checkpoint selection and internal evaluation. Reuse for checkpoint selection may make internal estimates optimistic. |
| External Validation Cohort | Evaluation at a held-out UK Biobank assessment centre with the model, preprocessing and thresholds fixed. |

### Main findings

In both evaluation cohorts, Exercise AIS discriminated CAD better than **Resting AIS** and the **Data-Adaptive Duke-Inspired Score (DADIS)**. Resting AIS used the first six segments of an exercise recording, which include the initial exercise period. Discrimination was evaluated using the area under the receiver operating characteristic curve (AUROC) and average precision (AP).

Adding Exercise AIS to the **Clinical Model** improved CAD probability estimation and yielded greater net benefit in decision curve analysis. These findings support the feasibility of this approach within UK Biobank. Independent evaluation in other populations, clinical settings and acquisition systems is still needed. Population characteristics and CAD prevalence may affect calibration and risk-group thresholds.

## Try the demo

1. Choose **Gradual rise**, **Intervals** or **Early recovery**. Each synthetic recording comes with a fictional clinical profile.
2. Compare the raw, filtered and normalized waveforms. Select a point on the simulated AIS trajectory to inspect its 10-second segment. The mean stays fixed as you move between segments.
3. Edit the fictional profile to see the simulated CAD probability and risk group change. The example follow-up text has no clinical meaning.

**Local CSV preview.** Download a sample in the demo to see the format. Use a de-identified CSV with the header `time_s,lead_I_mV`, timestamps in seconds starting at zero and one Lead I amplitude in mV per row. Use evenly spaced samples at an integer rate of 100–2,000 Hz, preferably 500 Hz, for 10 seconds to 10 minutes (16 MiB maximum). The browser resamples to 500 Hz as needed. The local waveform remains in browser memory. The app never transmits it or uses it to calculate a score, probability or risk group.

## Model availability

| Resource | Status |
| --- | --- |
| [Single-page demo](https://kboeufmac.github.io/ExECG-CAD/) and [source](web/src/) | Available with synthetic recordings and fictional profiles |
| [Inference interfaces](inference/) | Available for development with artificial test fixtures |
| Net1D weights, fitted AIS-Fusion coefficients and study thresholds | Unreleased |
| Training and validation pipelines | Outside the current public release |
| Participant-level data | Excluded from this repository |
| Manuscript and citation | Manuscript in preparation |

## Run locally

Download [the standalone HTML file](docs/index.html) and open it in a browser, or rebuild the page from source with Node.js 20 or later. No package installation is needed.

```sh
node build.js
node tests/check.js
```

The [developer notes](inference/README.md) describe the data interface and the boundary between signal processing and simulation. For software issues, use the [issue tracker](https://github.com/kBoeufmac/ExECG-CAD/issues). Please use synthetic examples and keep personal information and ECG records out of issues.

**Non-commercial research demonstration only.** Simulated outputs provide no medical advice. They must not guide diagnosis, treatment, referral or follow-up decisions.
