```javascript
const rq = s => document.querySelector(s);

const REM_KEY = "aa_reminders";
const SOUND_KEY = "aa_sound_enabled";

function esc(s) {
  return String(s).replace(/[&<>"']/g, m => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[m]));
}

function toast(m) {
  const t = rq("#toast");
  if (!t) return;

  t.textContent = m;
  t.classList.add("show");

  clearTimeout(window.aaToastTimer);

  window.aaToastTimer = setTimeout(
    () => t.classList.remove("show"),
    2400
  );
}

function todayKey() {
  const x = new Date();

  x.setMinutes(
    x.getMinutes() -
    x.getTimezoneOffset()
  );

  return x.toISOString().slice(0, 10);
}

function nowHHMM() {
  const d = new Date();

  return (
    String(d.getHours()).padStart(2, "0") +
    ":" +
    String(d.getMinutes()).padStart(2, "0")
  );
}

function getReminders() {
  return JSON.parse(
    localStorage.getItem(REM_KEY) || "[]"
  );
}

function saveReminders(a) {
  localStorage.setItem(
    REM_KEY,
    JSON.stringify(a)
  );
}


// ============================================================
// SHARED HEADER UI
// ============================================================

function setupChrome() {

  if (
    localStorage.getItem("aa_theme") ===
    "dark"
  ) {
    document.body.classList.add("dark");
  }

  rq("#themeToggle")?.addEventListener(
    "click",
    () => {

      document.body.classList.toggle(
        "dark"
      );

      localStorage.setItem(
        "aa_theme",
        document.body.classList.contains(
          "dark"
        )
          ? "dark"
          : "light"
      );
    }
  );

  rq("#mobileMenu")?.addEventListener(
    "click",
    () => {
      rq("#sidebar")?.classList.toggle(
        "open"
      );
    }
  );
}


// ============================================================
// SOUND SYSTEM
// ============================================================

let ringAudio = null;
let audioCtx = null;

let soundActivated =
  localStorage.getItem(
    SOUND_KEY
  ) === "1";

let ringStopped = false;

let ringFallbackTimer = null;

let alarmTimer = null;


// ============================================================
// AUDIO CONTEXT
// ============================================================

function getAudioContext() {

  if (audioCtx) {
    return audioCtx;
  }

  const Ctx =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!Ctx) {
    return null;
  }

  try {

    audioCtx = new Ctx();

    return audioCtx;

  } catch (e) {

    return null;
  }
}


// ============================================================
// ACTIVATE SOUND
// IMPORTANT FOR MOBILE
// ============================================================

async function activateSound(
  showMessage = true
) {

  const ctx =
    getAudioContext();

  try {

    if (
      ctx &&
      ctx.state === "suspended"
    ) {
      await ctx.resume();
    }

  } catch (e) {}


  /*
   * Create the audio element during
   * a user interaction.
   */

  try {

    if (!ringAudio) {

      ringAudio =
        new Audio();

      ringAudio.preload =
        "auto";

      ringAudio.playsInline =
        true;

      ringAudio.setAttribute(
        "playsinline",
        ""
      );

      ringAudio.setAttribute(
        "webkit-playsinline",
        ""
      );
    }

    const previousSrc =
      ringAudio.src;


    /*
     * Tiny silent WAV used only
     * to unlock the audio element.
     */

    ringAudio.src =
      "data:audio/wav;base64," +
      "UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAA";

    ringAudio.volume =
      0.001;

    const p =
      ringAudio.play();

    if (p && p.then) {
      await p.catch(() => {});
    }

    ringAudio.pause();

    try {
      ringAudio.currentTime = 0;
    } catch (e) {}

    ringAudio.volume = 1;

    if (previousSrc) {
      ringAudio.src =
        previousSrc;
    }

  } catch (e) {}


  soundActivated = true;

  localStorage.setItem(
    SOUND_KEY,
    "1"
  );

  updateSoundUI();

  if (showMessage) {
    toast(
      "🔊 Study ringtone activated"
    );
  }

  return true;
}


// ============================================================
// SOUND UI
// ============================================================

function updateSoundUI() {

  const btn =
    rq("#aaSoundBtn");

  const status =
    rq("#aaSoundStatus");


  if (btn) {

    btn.textContent =
      soundActivated
        ? "🔊 Sound Ready"
        : "🔔 Activate Sound";

    btn.setAttribute(
      "aria-pressed",
      soundActivated
        ? "true"
        : "false"
    );
  }


  if (status) {

    status.textContent =
      soundActivated
        ? "Sound ready ✓"
        : "Tap Activate Sound to enable ringtone";
  }
}


// ============================================================
// SOUND CONTROLS
// ============================================================

function setupSoundControls() {

  if (
    document.body.dataset.page !==
    "reminders"
  ) {
    return;
  }


  const host =
    rq(".top-actions") ||
    rq(".topbar");


  if (
    host &&
    !rq("#aaSoundControls")
  ) {

    const wrap =
      document.createElement(
        "div"
      );

    wrap.id =
      "aaSoundControls";

    wrap.style.display =
      "flex";

    wrap.style.alignItems =
      "center";

    wrap.style.gap =
      "7px";


    const status =
      document.createElement(
        "span"
      );

    status.id =
      "aaSoundStatus";

    status.className =
      "pill";


    if (
      window.innerWidth <= 760
    ) {
      status.style.display =
        "none";
    } else {
      status.style.display =
        "inline-flex";
    }


    const btn =
      document.createElement(
        "button"
      );

    btn.id =
      "aaSoundBtn";

    btn.className =
      "ghost-btn";

    btn.type =
      "button";

    btn.title =
      "Enable reminder ringtone on this device";

    btn.onclick =
      () => activateSound(true);


    wrap.appendChild(status);

    wrap.appendChild(btn);

    host.prepend(wrap);
  }


  updateSoundUI();
}


// ============================================================
// RINGING OVERLAY
// ============================================================

function ensureOverlay() {

  if (
    rq("#aaRingOverlay")
  ) {
    return;
  }


  const div =
    document.createElement(
      "div"
    );

  div.id =
    "aaRingOverlay";

  div.className =
    "ring-overlay";


  div.innerHTML = `
    <div class="ring-card">

      <p class="eyebrow">
        ⏰ REVIEW TIME
      </p>

      <h2 id="ringTitle">
        Mnemonic
      </h2>

      <p
        id="ringMnemonic"
        class="ring-mnemonic"
      ></p>

      <p
        id="ringFact"
        class="ring-fact"
      ></p>

      <button
        class="primary-btn full"
        id="ringStop"
        type="button"
      >
        ■ Stop
      </button>

    </div>
  `;


  document.body.appendChild(
    div
  );


  rq("#ringStop").onclick =
    stopRing;
}


// ============================================================
// CONTINUOUS ALARM
//
// BEEP-BEEP
// pause
// BEEP-BEEP
// pause
// BEEP-BEEP
// ...
//
// Continues until STOP.
// ============================================================

function startContinuousAlarm() {

  stopContinuousAlarm();


  const ctx =
    getAudioContext();

  if (!ctx) {
    return;
  }


  try {

    if (
      ctx.state ===
      "suspended"
    ) {
      ctx.resume().catch(
        () => {}
      );
    }


    let step = 0;


    const beep = () => {

      if (ringStopped) {
        return;
      }


      try {

        const osc =
          ctx.createOscillator();

        const gain =
          ctx.createGain();


        /*
         * Alternate between
         * two frequencies.
         */

        osc.type =
          "sine";

        osc.frequency.value =
          step % 2 === 0
            ? 880
            : 660;


        /*
         * Fade the beep in/out
         * so it sounds cleaner.
         */

        gain.gain.setValueAtTime(
          0.0001,
          ctx.currentTime
        );

        gain.gain.linearRampToValueAtTime(
          0.34,
          ctx.currentTime + 0.025
        );

        gain.gain.linearRampToValueAtTime(
          0.0001,
          ctx.currentTime + 0.30
        );


        osc.connect(gain);

        gain.connect(
          ctx.destination
        );


        osc.start();


        osc.stop(
          ctx.currentTime + 0.32
        );


        step++;

      } catch (e) {}
    };


    /*
     * BEEP
     */

    beep();


    /*
     * Second BEEP
     */

    alarmTimer =
      setTimeout(() => {

        if (ringStopped) {
          stopContinuousAlarm();
          return;
        }

        beep();


        /*
         * Wait before starting
         * the next BEEP-BEEP cycle.
         */

        alarmTimer =
          setTimeout(() => {

            if (ringStopped) {
              stopContinuousAlarm();
              return;
            }

            beep();


            alarmTimer =
              setTimeout(
                () => {

                  if (
                    !ringStopped
                  ) {
                    startContinuousAlarm();
                  }

                },
                850
              );

          }, 180);

      }, 180);

  } catch (e) {

    console.warn(
      "Alarm could not start:",
      e
    );
  }
}


// ============================================================
// STOP CONTINUOUS ALARM
// ============================================================

function stopContinuousAlarm() {

  if (alarmTimer) {

    clearTimeout(
      alarmTimer
    );

    alarmTimer =
      null;
  }
}


// ============================================================
// SPEECH FALLBACK
// ============================================================

function speakRingOnce(card) {

  if (
    !("speechSynthesis" in window)
  ) {
    return;
  }


  speechSynthesis.cancel();


  const u =
    new SpeechSynthesisUtterance(
      `${card.mnemonic}. ${card.fact}`
    );


  u.rate =
    0.95;


  u.onend = () => {

    if (
      !ringStopped &&
      rq("#aaRingOverlay")
        ?.classList.contains(
          "show"
        )
    ) {

      speakRingOnce(
        card
      );
    }
  };


  u.onerror = () => {

    if (!ringStopped) {

      ringFallbackTimer =
        setTimeout(
          () =>
            speakRingOnce(
              card
            ),
          500
        );
    }
  };


  speechSynthesis.speak(
    u
  );
}


// ============================================================
// LOAD MNEMONIC AUDIO
// ============================================================

function loadRingAudio(src) {

  if (!src) {
    return null;
  }


  if (!ringAudio) {

    ringAudio =
      new Audio();

    ringAudio.preload =
      "auto";

    ringAudio.playsInline =
      true;

    ringAudio.setAttribute(
      "playsinline",
      ""
    );

    ringAudio.setAttribute(
      "webkit-playsinline",
      ""
    );
  }


  try {

    ringAudio.pause();

    ringAudio.currentTime =
      0;

  } catch (e) {}


  ringAudio.src =
    src;

  /*
   * The mnemonic audio itself
   * does NOT loop anymore.
   *
   * The alarm handles the loop.
   */

  ringAudio.loop =
    false;

  ringAudio.volume =
    1;


  return ringAudio;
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
    .classList.add(
      "show"
    );


  ringStopped =
    false;


  clearTimeout(
    ringFallbackTimer
  );


  if (
    "speechSynthesis" in window
  ) {
    speechSynthesis.cancel();
  }


  /*
   * Make sure mobile sound
   * has been initialized.
   */

  if (!soundActivated) {

    await activateSound(
      false
    );
  }


  /*
   * Stop previous audio.
   */

  stopContinuousAlarm();


  if (ringAudio) {

    try {

      ringAudio.pause();

      ringAudio.currentTime =
        0;

    } catch (e) {}
  }


  /*
   * START THE CONTINUOUS RINGTONE.
   *
   * This keeps running until
   * stopRing() is called.
   */

  startContinuousAlarm();


  /*
   * Play the mnemonic audio once
   * if the card has an audio file.
   *
   * If this fails, the ringtone
   * still continues.
   */

  if (card.audio) {

    const audio =
      loadRingAudio(
        card.audio
      );


    if (audio) {

      audio.onerror =
        () => {

          console.warn(
            "Mnemonic audio could not be played."
          );
        };


      try {

        const p =
          audio.play();


        if (
          p &&
          p.catch
        ) {

          p.catch(
            () => {}
          );
        }

      } catch (e) {}
    }
  }
}


// ============================================================
// STOP EVERYTHING
// ============================================================

function stopRing() {

  ringStopped =
    true;


  /*
   * Stop continuous ringtone.
   */

  stopContinuousAlarm();


  /*
   * Stop speech.
   */

  clearTimeout(
    ringFallbackTimer
  );


  if (
    "speechSynthesis" in window
  ) {

    speechSynthesis.cancel();
  }


  /*
   * Stop mnemonic audio.
   */

  if (ringAudio) {

    try {

      ringAudio.pause();

      ringAudio.currentTime =
        0;

    } catch (e) {}
  }


  /*
   * Hide alarm overlay.
   */

  rq("#aaRingOverlay")
    ?.classList.remove(
      "show"
    );
}


// ============================================================
// POPULATE MNEMONIC SELECT
// ============================================================

function populateCardSelect() {

  const sel =
    rq("#remCard");

  if (!sel) {
    return;
  }


  const byStrand =
    {};


  window
    .AA_allCards()
    .forEach(c => {

      (
        byStrand[c.strand] =
          byStrand[c.strand] ||
          []
      ).push(c);

    });


  sel.innerHTML =
    Object.entries(
      byStrand
    )
      .map(
        ([st, cards]) =>

          `<optgroup label="${esc(st)}">
            ${cards
              .map(
                c =>
                  `<option value="${c.id}">
                    ${esc(c.subject)} — ${esc(c.title)}
                  </option>`
              )
              .join("")}
          </optgroup>`
      )
      .join("");
}


// ============================================================
// RENDER REMINDER LIST
// ============================================================

function renderReminderList() {

  const list =
    rq("#reminderList");

  if (!list) {
    return;
  }


  const rems =
    getReminders()
      .sort(
        (a, b) =>
          a.time.localeCompare(
            b.time
          )
      );


  list.innerHTML =
    rems.length

      ? rems
          .map(r => {

            const card =
              window.AA_findCard(
                r.cardId
              );


            return `
              <div class="list-row">

                <span
                  class="list-dot"
                ></span>

                <div class="content">

                  <strong>
                    ${esc(r.time)}
                  </strong>

                  <span>
                    ${
                      card
                        ? esc(
                            card.subject +
                            " — " +
                            card.title
                          )
                        : "Mnemonic not found"
                    }
                  </span>

                </div>

                <button
                  class="ghost-btn"
                  data-test="${r.id}"
                  type="button"
                >
                  ▶ Test
                </button>

                <button
                  class="ghost-btn"
                  data-del="${r.id}"
                  type="button"
                >
                  Remove
                </button>

              </div>
            `;

          })
          .join("")

      : `
          <div class="empty">
            No reminders yet.
            Add your first review time →
          </div>
        `;


  /*
   * Remove buttons
   */

  document
    .querySelectorAll(
      "[data-del]"
    )
    .forEach(
      b => {

        b.onclick =
          () => {

            saveReminders(
              getReminders()
                .filter(
                  r =>
                    r.id !==
                    b.dataset.del
                )
            );


            renderReminderList();


            toast(
              "Reminder removed"
            );
          };
      }
    );


  /*
   * Test ringtone buttons
   */

  document
    .querySelectorAll(
      "[data-test]"
    )
    .forEach(
      b => {

        b.onclick =
          () => {

            const r =
              getReminders()
                .find(
                  x =>
                    x.id ===
                    b.dataset.test
                );


            const card =
              r &&
              window.AA_findCard(
                r.cardId
              );


            if (card) {

              /*
               * Because this is a
               * direct button click,
               * mobile browsers are
               * more likely to permit
               * audio.
               */

              playRing(
                card
              );

            } else {

              toast(
                "Mnemonic not found"
              );
            }
          };
      }
    );
}


// ============================================================
// ADD REMINDER
// ============================================================

function addReminder(
  time,
  cardId
) {

  const rems =
    getReminders();


  const r = {

    id:
      crypto.randomUUID(),

    time,

    cardId,

    lastFired:
      ""
  };


  rems.push(r);


  saveReminders(
    rems
  );


  return r;
}


// ============================================================
// DELETE REMINDER
// ============================================================

function deleteReminder(
  id
) {

  saveReminders(
    getReminders()
      .filter(
        r =>
          r.id !== id
      )
  );
}


window.AA_addReminder =
  addReminder;

window.AA_deleteReminder =
  deleteReminder;


// ============================================================
// REMINDER FORM
// ============================================================

function setupReminderForm() {

  const form =
    rq("#reminderForm");

  if (!form) {
    return;
  }


  populateCardSelect();

  renderReminderList();


  form.onsubmit =
    e => {

      e.preventDefault();


      const time =
        rq("#remTime").value;


      const cardId =
        rq("#remCard").value;


      if (
        !time ||
        !cardId
      ) {

        toast(
          "Pick a time and a mnemonic."
        );

        return;
      }


      addReminder(
        time,
        cardId
      );


      renderReminderList();


      toast(
        "Reminder added ✓"
      );


      form.reset();
    };
}


// ============================================================
// NOTIFICATION PERMISSION
// ============================================================

function setupNotifPermission() {

  const btn =
    rq("#enableNotifs");

  const status =
    rq("#notifStatus");


  if (
    !btn ||
    !status
  ) {
    return;
  }


  const refresh =
    () => {

      if (
        !("Notification" in window)
      ) {

        status.textContent =
          "Not supported";

        btn.hidden =
          true;

        return;
      }


      if (
        Notification.permission ===
        "granted"
      ) {

        status.textContent =
          "Enabled ✓";

        btn.hidden =
          true;

      }

      else if (
        Notification.permission ===
        "denied"
      ) {

        status.textContent =
          "Blocked in browser settings";

        btn.hidden =
          true;

      }

      else {

        status.textContent =
          "Not enabled";

        btn.hidden =
          false;
      }
    };


  btn.onclick =
    () => {

      Notification
        .requestPermission()
        .then(
          refresh
        );
    };


  refresh();
}


// ============================================================
// REMINDER CHECKER
// ============================================================

function checkReminders() {

  const now =
    nowHHMM();

  const today =
    todayKey();


  const rems =
    getReminders();


  let changed =
    false;


  rems.forEach(
    r => {

      if (
        r.time === now &&
        r.lastFired !== today
      ) {

        r.lastFired =
          today;

        changed =
          true;


        const card =
          window.AA_findCard(
            r.cardId
          );


        if (!card) {
          return;
        }


        /*
         * Browser notification
         */

        if (
          "Notification" in window &&
          Notification.permission ===
            "granted"
        ) {

          try {

            const n =
              new Notification(
                "⏰ Time to review: " +
                  card.title,
                {
                  body:
                    card.mnemonic,

                  tag:
                    r.id
                }
              );


            n.onclick =
              () => {

                window.focus();


                location.href =
                  "strands.html?card=" +
                  encodeURIComponent(
                    card.id
                  );
              };

          } catch (e) {}
        }


        /*
         * Start ringtone when
         * the webpage is visible.
         *
         * A normal website cannot
         * guarantee JavaScript
         * execution after the phone
         * completely suspends the page.
         */

        if (
          document.visibilityState ===
          "visible"
        ) {

          playRing(
            card
          );
        }
      }
    }
  );


  if (changed) {

    saveReminders(
      rems
    );
  }
}


// ============================================================
// INITIALIZATION
// ============================================================

if (
  document.body.dataset.page ===
  "reminders"
) {

  setupChrome();

  setupSoundControls();
}


setupReminderForm();

setupNotifPermission();


/*
 * Check every 20 seconds.
 */

setInterval(
  checkReminders,
  20000
);


checkReminders();
```
