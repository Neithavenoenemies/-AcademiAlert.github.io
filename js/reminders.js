// ============================================================
// CONTINUOUS ALARM
// Keeps ringing until STOP is pressed
// ============================================================

let alarmTimer = null;
let alarmContext = null;

function startContinuousAlarm() {
  stopContinuousAlarm();

  const Ctx =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!Ctx) {
    return;
  }

  try {
    alarmContext = getAudioContext();

    if (!alarmContext) {
      return;
    }

    if (alarmContext.state === "suspended") {
      alarmContext.resume().catch(() => {});
    }

    let toggle = false;

    const beep = () => {
      if (ringStopped || !alarmContext) {
        return;
      }

      const osc =
        alarmContext.createOscillator();

      const gain =
        alarmContext.createGain();

      toggle = !toggle;

      osc.type = "sine";

      osc.frequency.value =
        toggle ? 880 : 660;

      gain.gain.setValueAtTime(
        0.0001,
        alarmContext.currentTime
      );

      gain.gain.linearRampToValueAtTime(
        0.35,
        alarmContext.currentTime + 0.03
      );

      gain.gain.linearRampToValueAtTime(
        0.0001,
        alarmContext.currentTime + 0.35
      );

      osc.connect(gain);
      gain.connect(
        alarmContext.destination
      );

      osc.start();

      osc.stop(
        alarmContext.currentTime + 0.38
      );
    };

    // Start immediately
    beep();

    // Repeat continuously
    alarmTimer = setInterval(() => {
      if (ringStopped) {
        stopContinuousAlarm();
        return;
      }

      beep();
    }, 550);

  } catch (e) {
    console.warn(
      "Continuous alarm could not start:",
      e
    );
  }
}


// ============================================================
// STOP CONTINUOUS ALARM
// ============================================================

function stopContinuousAlarm() {
  if (alarmTimer) {
    clearInterval(alarmTimer);
    alarmTimer = null;
  }
}


// ============================================================
// PLAY RING
// ============================================================

async function playRing(card) {

  ensureOverlay();

  rq("#ringTitle").textContent =
    card.title;

  rq("#ringMnemonic").textContent =
    card.mnemonic;

  rq("#ringFact").textContent =
    card.fact;

  rq("#aaRingOverlay")
    .classList.add("show");

  ringStopped = false;

  clearTimeout(
    ringFallbackTimer
  );

  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }

  // Make sure mobile audio has been activated.
  if (!soundActivated) {
    await activateSound(false);
  }

  // Stop any previous ringtone.
  stopContinuousAlarm();

  if (ringAudio) {
    try {
      ringAudio.pause();
      ringAudio.currentTime = 0;
    } catch (e) {}
  }

  // ==========================================================
  // START THE REAL CONTINUOUS ALARM
  // ==========================================================

  startContinuousAlarm();

  // ==========================================================
  // OPTIONAL: play the mnemonic audio once
  // ==========================================================

  if (card.audio) {

    const audio =
      loadRingAudio(card.audio);

    if (audio) {

      audio.loop = false;

      audio.onerror = () => {
        // Don't stop the alarm if mnemonic audio fails.
        console.warn(
          "Mnemonic audio could not be played."
        );
      };

      try {

        const p = audio.play();

        if (p && p.catch) {
          p.catch(() => {});
        }

      } catch (e) {}
    }
  }
}


// ============================================================
// STOP EVERYTHING
// ============================================================

function stopRing() {

  ringStopped = true;

  stopContinuousAlarm();

  clearTimeout(
    ringFallbackTimer
  );

  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }

  if (ringAudio) {

    try {
      ringAudio.pause();
      ringAudio.currentTime = 0;
    } catch (e) {}
  }

  rq("#aaRingOverlay")
    ?.classList.remove("show");
}
