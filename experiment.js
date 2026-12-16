const CSV_FIELDS = [
  "participant_id", "participant_gender", "name", "name_gender",
  "listed_unlisted", "response_key", "correct", "response_time_s", "confidence_level"
];

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function csvEscape(value) {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function rowsToCsv(rows) {
  return [
    CSV_FIELDS.join(","),
    ...rows.map(row => CSV_FIELDS.map(field => csvEscape(row[field])).join(","))
  ].join("\r\n") + "\r\n";
}

function downloadCsv(filename, contents) {
  const blob = new Blob(["\ufeff", contents], {type: "text/csv;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 120000);
  return url;
}

function randomShapes(stage, number) {
  const colors = ["#2ab7ca", "#fd9b41", "#e76aff", "#a4e850", "#ffe278", "#4e9aff", "#b59dff", "#ff6959"];
  stage.replaceChildren();
  const placed = [];
  for (let i = 0; i < number; i++) {
    const size = 27 + Math.random() * 52;
    let x = 10, y = 10;
    for (let tries = 0; tries < 65; tries++) {
      x = 9 + Math.random() * 82;
      y = 9 + Math.random() * 82;
      const safe = placed.every(other => {
        const dx = (x - other.x) * stage.clientWidth / 100;
        const dy = (y - other.y) * stage.clientHeight / 100;
        return Math.hypot(dx, dy) > (size + other.size) * 0.6 + 12;
      });
      if (safe) break;
    }
    const shape = document.createElement("div");
    shape.className = "shape " + ["circle", "square", "triangle"][Math.floor(Math.random() * 3)];
    shape.style.left = `${x}%`;
    shape.style.top = `${y}%`;
    shape.style.width = `${size}px`;
    shape.style.height = `${size}px`;
    shape.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    stage.appendChild(shape);
    placed.push({x, y, size});
  }
}

class ConfidenceRatingPlugin {
  static info = {
    name: "confidence-rating",
    version: "1.0.0",
    parameters: {},
    data: {}
  };

  constructor(jsPsych) {
    this.jsPsych = jsPsych;
  }

  trial(displayElement) {
    displayElement.innerHTML = `
      <div class="task-screen">
        <p class="confidence-question">How confident are you that your answer was correct?</p>
        <input id="confidence-slider" class="confidence-slider" type="range" min="1" max="5" step="1" value="3" aria-label="Confidence rating from 1 to 5">
        <div class="confidence-labels"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div>
        <p class="small-note">1 = Not confident at all &nbsp;&nbsp; 5 = Extremely confident</p>
        <p id="confidence-selected" class="confidence-selected" aria-live="polite">No rating selected</p>
        <p class="small-note">Press a number key (1–5) or click the slider, then press <kbd>SPACE</kbd> to continue.</p>
      </div>`;
    const slider = displayElement.querySelector("#confidence-slider");
    const label = displayElement.querySelector("#confidence-selected");
    let rating = null;
    const showRating = value => {
      rating = Number(value);
      slider.value = String(rating);
      label.textContent = `Selected: ${rating} / 5`;
    };
    const sliderChanged = () => showRating(slider.value);
    const keyHandler = event => {
      if (/^[1-5]$/.test(event.key) && !event.repeat) {
        event.preventDefault();
        showRating(event.key);
      } else if (event.code === "Space") {
        event.preventDefault();
        if (rating !== null && !event.repeat) {
          document.removeEventListener("keydown", keyHandler);
          slider.removeEventListener("input", sliderChanged);
          this.jsPsych.finishTrial({rating});
        }
      }
    };
    slider.addEventListener("input", sliderChanged);
    document.addEventListener("keydown", keyHandler);
  }
}

function instructionScreen(title, text, footer = "Press SPACE to continue") {
  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<section class="task-screen task-instructions"><h2>${title}</h2><p>${text}</p><p class="small-note">${footer}</p></section>`,
    choices: [" "]
  };
}

function startExperiment(participant) {
  const root = document.getElementById("experiment-root");
  const setup = document.getElementById("setup-screen");
  const plan = makePlan(NAME_POOL);
  const results = [];
  const hasPipe = /^[A-Za-z0-9]{12}$/.test(EXPERIMENT_CONFIG.datapipeExperimentId);
  const token = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2, 14)}`;
  const safeId = participant.id.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 35) || "anonymous";
  const filename = `${safeId}_${token}_recognition.csv`;

  const options = {
    display_element: root,
    on_finish: () => {
      if (!hasPipe) {
        const csv = rowsToCsv(results);
        downloadCsv(filename, csv);
        root.innerHTML = `<section class="finish"><h1>Thank you for participating</h1><p>Your answers have been downloaded to this computer. They were not sent to a research server.</p><p>We are investigating whether recognition of names varies according to the gender associated with the names.</p><button id="download-again">Download CSV again</button></section>`;
        document.getElementById("download-again").addEventListener("click", () => downloadCsv(filename, csv));
      }
    }
  };

  if (hasPipe) {
    options.extensions = [{
      type: jsPsychExtensionPipe,
      params: {
        experiment_id: EXPERIMENT_CONFIG.datapipeExperimentId,
        filename: () => filename,
        data_string: () => rowsToCsv(results),
        stream: true,
        wait_message: "<p>Saving your responses. Please keep this page open.</p>",
        done_message: "<p>Thank you for participating. Your responses have been saved.</p><p>The study investigated gender-associated names and recognition memory.</p><p>You may now close this page.</p>",
        on_save: result => {
          if (!result || !result.ok) {
            downloadCsv(filename, rowsToCsv(results));
            root.innerHTML = "<section class='finish'><h2>Data upload failed</h2><p>A backup CSV has been downloaded. Please contact the researcher using the approved secure channel.</p></section>";
          }
        }
      }
    }];
  }

  const jsPsych = initJsPsych(options);
  const timeline = [];

  timeline.push(instructionScreen(
    "Visual attention task",
    "You will see first names, one at a time.<br>Please read each name carefully."
  ));

  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: '<div class="task-fixation">+</div>',
    choices: "NO_KEYS",
    trial_duration: EXPERIMENT_CONFIG.fixationSeconds * 1000
  });

  for (const item of plan.study) {
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `<div class="task-name">${escapeText(item.name)}</div>`,
      choices: "NO_KEYS",
      trial_duration: EXPERIMENT_CONFIG.studySeconds * 1000 / plan.study.length
    });
  }

  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<section class="task-screen task-instructions"><h2>Next task</h2><p>Count <strong>backwards aloud</strong> from 100 toward 1 at a normal, steady pace.<br>Keep counting while colored shapes appear on the screen.</p><p class="small-note">The task begins automatically and lasts 60 seconds.</p></section>`,
    choices: "NO_KEYS",
    trial_duration: EXPERIMENT_CONFIG.countingInstructionsSeconds * 1000
  });

  let shapeInterval = null;
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<section class="task-screen"><p class="task-prompt">Count backwards ALOUD: 100, 99, 98, …</p><p class="small-note">Keep a normal, steady pace for the full minute.</p><div id="shape-stage" class="shape-stage"></div></section>`,
    choices: "NO_KEYS",
    trial_duration: EXPERIMENT_CONFIG.distractorSeconds * 1000,
    on_load: () => {
      const stage = document.getElementById("shape-stage");
      randomShapes(stage, EXPERIMENT_CONFIG.shapesPerFrame);
      shapeInterval = window.setInterval(() => randomShapes(stage, EXPERIMENT_CONFIG.shapesPerFrame), EXPERIMENT_CONFIG.shapeRefreshSeconds * 1000);
    },
    on_finish: () => {
      window.clearInterval(shapeInterval);
      shapeInterval = null;
    }
  });

  timeline.push(instructionScreen(
    "Name recognition task",
    "You will now see names one at a time. Decide whether each name appeared in the FIRST name list.<br><br><strong>J = YES</strong> — it was in the first list.<br><strong>F = NO</strong> — it was not in the first list.<br><br>After each answer, rate your confidence from 1 to 5 with your keyboard or the slider, then press SPACE to continue.<br>You will not receive correctness feedback."
  ));

  plan.recognition.forEach((item, index) => {
    if (index === 25) {
      timeline.push(instructionScreen(
        "Short break",
        "You are halfway through the recognition task. Rest as long as you need.<br><br>Remember: <strong>J = YES</strong> (on the original list); <strong>F = NO</strong> (not on the original list).",
        "Press SPACE when you are ready to continue"
      ));
    }

    let pendingResponse = null;
    timeline.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `<section class="task-screen"><div class="task-progress">Name ${index + 1} of 50</div><div class="task-name">${escapeText(item.name)}</div></section>`,
      choices: ["j", "f"],
      on_finish: data => {
        const pressed = String(data.response).toLowerCase();
        pendingResponse = {
          participant_id: participant.id,
          participant_gender: participant.gender,
          name: item.name,
          name_gender: item.gender,
          listed_unlisted: item.old ? "listed" : "unlisted",
          response_key: pressed,
          correct: Number((pressed === "j") === item.old),
          response_time_s: Number((data.rt / 1000).toFixed(5)),
          confidence_level: ""
        };
      }
    });

    timeline.push({
      type: ConfidenceRatingPlugin,
      on_finish: data => {
        if (!pendingResponse || !Number.isInteger(data.rating)) {
          throw new Error("Missing recognition response or confidence rating");
        }
        pendingResponse.confidence_level = data.rating;
        results.push(pendingResponse);
      }
    });
  });

  timeline.push(instructionScreen(
    "Experiment complete",
    "Thank you for participating.<br><br>This study examined whether recognition of first names differs by their gender association and the participant's gender.",
    "Press SPACE to finish and save your answers"
  ));

  setup.remove();
  root.hidden = false;
  jsPsych.run(timeline);
}

window.addEventListener("DOMContentLoaded", () => {
  const warning = document.getElementById("pilot-warning");
  const error = document.getElementById("startup-error");
  if (!EXPERIMENT_CONFIG.datapipeExperimentId) warning.hidden = false;
  if (EXPERIMENT_CONFIG.datapipeExperimentId && !/^[A-Za-z0-9]{12}$/.test(EXPERIMENT_CONFIG.datapipeExperimentId)) {
    error.hidden = false;
    error.textContent = "DataPipe experiment ID is invalid. It must contain exactly 12 letters or digits.";
    document.querySelector("#participant-form button").disabled = true;
  }
  document.getElementById("participant-form").addEventListener("submit", event => {
    event.preventDefault();
    const id = document.getElementById("participant-id").value.trim();
    const gender = document.getElementById("participant-gender").value;
    const consent = document.getElementById("participant-consent").checked;
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(id) || !["male", "female"].includes(gender) || !consent) return;
    try {
      startExperiment({id, gender});
    } catch (reason) {
      error.hidden = false;
      error.textContent = "The experiment could not start: " + reason.message;
    }
  });
});
