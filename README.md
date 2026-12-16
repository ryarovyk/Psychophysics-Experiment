# Name Recognition Experiment — jsPsych Website

This is the browser-based implementation of PsychoPy Version 6. The active files are `index.html`, `experiment.js`, `planner.js`, `names.js`, `config.js`, and `style.css`. `name_pool_60.csv` is the audit/reference copy of the exact 60 original names.

## Run a local pilot

1. Unzip the folder and keep the website files together.
2. With internet access, open `index.html` in a recent Chrome, Firefox, or Edge browser. The jsPsych library loads from a version-pinned CDN.
3. If your browser restricts local-file JavaScript, run a simple server in the unzipped folder: `python -m http.server 8000`, then open `http://localhost:8000/`.
4. In the default configuration, `config.js` has an empty `datapipeExperimentId`. This is **local test mode**. A nine-column CSV downloads on completion **only to the computer where the study is being run**. It is not sent to the researcher.

## Enable remote data collection

1. Create a DataPipe account at <https://pipe.jspsych.org/> and connect an approved storage destination (Google Drive, Dataverse, or Zenodo).
2. Create an experiment and obtain its **12-character experiment ID**.
3. Open `config.js` and set `datapipeExperimentId` to that exact ID. Keep the quotes around the ID.
4. Upload the contents of this folder to your university website, GitHub Pages, Netlify, or other static web hosting. For GitHub Pages: upload files to a repository, then Settings → Pages → Deploy from branch → main.
5. In DataPipe, enable accepting new data and run a test participant session. Confirm that a CSV appears in the destination storage, and that it has 50 rows and exactly nine columns.
6. Obtain institutional research ethics and data-protection approval for the consent wording, the method of recording participant gender, DataPipe's service, and the selected storage destination **before recruiting**.

When a valid DataPipe ID is configured, the jsPsych DataPipe extension streams study-trial data during the run, then writes the final **nine-column CSV** to your connected storage. If the final upload fails, a backup CSV downloads to the participant's device instead; a researcher-approved secure return channel would then be needed. No researcher-facing hosting or DataPipe account is included in this ZIP.

Do **not** post a GitHub Pages link for real data collection while `datapipeExperimentId` is blank. The first page will warn that the experiment is in local test mode.

## Study procedure

- Participant code and Male/Female selection; consent checkbox.
- Instructions mention reading names but not later recognition.
- Centered fixation cross: 1 second.
- Thirty names shown sequentially, two seconds each: 60 seconds total.
- Six-second, automatically advancing counting instructions.
- Sixty-second backward counting from 100 aloud, with nine random shapes changing every 1.5 seconds.
- Recognition instructions shown only after the distractor: `J = Yes`, `F = No`.
- Fifty recognition items: 20 old studied names and 30 new names.
- After each J/F response, rate confidence from 1–5 using keyboard or slider; press SPACE to confirm.
- Self-paced break after 25 recognition trials.
- Finish and debrief.

## Randomization

The pool has 30 male-associated and 30 female-associated names. For each participant, the algorithm draws 15 opposite-gender pairs matched by **approximate English syllables**, giving 15 names per gender in the study list. The first two and last two study names are two matched pairs and are excluded from recognition. Three additional random pairs are excluded from positions 3–28. Thus five male- and five female-associated studied names are removed, leaving 10 per gender among the 20 old recognition names. The 30 never-studied names become the new recognition items, and all 50 recognition items are shuffled.

Approximate syllable values are inherited from the PsychoPy Version 6 pool. They are not independent phonetic or familiarity norms and may vary by accent/language. Pilot with your target population.

## CSV fields

Exactly these headers, in this order:

```csv
participant_id,participant_gender,name,name_gender,listed_unlisted,response_key,correct,response_time_s,confidence_level
```

Each completed participant has 50 recognition rows. `correct` is 1 or 0, and `response_time_s` is measured from the name's appearance until the J/F keypress, in seconds. Confidence is an integer 1–5. Trial order is represented by **row order**, not an extra field.

## Research and technical limitations

- Online trials rely on participants' hardware, browser load and physical keyboards. Browser timers are not identical to laboratory frame-synchronized stimulus timing.
- The countdown spoken aloud is not externally verified.
- A 60-second study phase comprising thirty nominal two-second trials may be slightly longer than 60.000 seconds due to browser display overhead.
- The participant information and consent text are a template, not an ethics-approved information sheet. Participants should be told any additional required information by the institution.
- The participant's selected gender is deliberately limited to Male/Female to match the requested design; this may limit who can participate and how results should be interpreted.
- DataPipe can recover some partial completions through its stream mode; the **final** researcher-facing CSV contains only the nine requested columns.

## Reference documentation

- jsPsych: <https://www.jspsych.org/>
- DataPipe: <https://pipe.jspsych.org/getting-started>
- DataPipe extension: <https://www.jspsych.org/latest/extensions/pipe/>
