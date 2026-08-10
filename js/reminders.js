```javascript
const rq=s=>document.querySelector(s);
const REM_KEY="aa_reminders";

function esc(s){
  return String(s).replace(/[&<>"']/g,m=>({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#039;"
  }[m]));
}

function toast(m){
  const t=rq("#toast");
  if(!t)return;
  t.textContent=m;
  t.classList.add("show");
  clearTimeout(window.aaToastTimer);
  window.aaToastTimer=setTimeout(
    ()=>t.classList.remove("show"),
    2400
  );
}

function todayKey(){
  const x=new Date();
  x.setMinutes(
    x.getMinutes()-
    x.getTimezoneOffset()
  );
  return x.toISOString().slice(0,10);
}

function nowHHMM(){
  const d=new Date();
  return String(d.getHours()).padStart(2,"0")+":"+
         String(d.getMinutes()).padStart(2,"0");
}

function getReminders(){
  return JSON.parse(
    localStorage.getItem(REM_KEY)||"[]"
  );
}

function saveReminders(a){
  localStorage.setItem(
    REM_KEY,
    JSON.stringify(a)
  );
}


// ---- Shared header UI (theme + mobile menu), same pattern used on every page ----

function setupChrome(){

  if(
    localStorage.getItem("aa_theme")==="dark"
  ){
    document.body.classList.add("dark");
  }

  rq("#themeToggle")?.addEventListener(
    "click",
    ()=>{
      document.body.classList.toggle("dark");

      localStorage.setItem(
        "aa_theme",
        document.body.classList.contains("dark")
          ?"dark"
          :"light"
      );
    }
  );

  rq("#mobileMenu")?.addEventListener(
    "click",
    ()=>rq("#sidebar")?.classList.toggle("open")
  );
}


// ---- Reminders page UI (only present on reminders.html) ----

function populateCardSelect(){

  const sel=rq("#remCard");

  if(!sel)return;

  const byStrand={};

  window.AA_allCards().forEach(c=>{
    (byStrand[c.strand]=
      byStrand[c.strand]||[]
    ).push(c);
  });

  sel.innerHTML=
    Object.entries(byStrand)
      .map(([st,cards])=>
        `<optgroup label="${esc(st)}">${
          cards.map(c=>
            `<option value="${c.id}">
              ${esc(c.subject)} — ${esc(c.title)}
            </option>`
          ).join("")
        }</optgroup>`
      )
      .join("");
}


function renderReminderList(){

  const list=rq("#reminderList");

  if(!list)return;

  const rems=getReminders()
    .sort((a,b)=>
      a.time.localeCompare(b.time)
    );

  list.innerHTML=
    rems.length
      ?rems.map(r=>{

        const card=
          window.AA_findCard(r.cardId);

        return `
          <div class="list-row">

            <span class="list-dot"></span>

            <div class="content">

              <strong>
                ${esc(r.time)}
              </strong>

              <span>
                ${
                  card
                    ?esc(
                      card.subject+
                      " — "+
                      card.title
                    )
                    :"Mnemonic not found"
                }
              </span>

            </div>

            <button
              class="ghost-btn"
              data-test="${r.id}"
            >
              ▶ Test
            </button>

            <button
              class="ghost-btn"
              data-del="${r.id}"
            >
              Remove
            </button>

          </div>
        `;

      }).join("")
      :`<div class="empty">
          No reminders yet. Add your first review time →
        </div>`;


  document
    .querySelectorAll("[data-del]")
    .forEach(b=>
      b.onclick=()=>{
        saveReminders(
          getReminders()
            .filter(
              r=>r.id!==b.dataset.del
            )
        );

        renderReminderList();

        toast("Reminder removed");
      }
    );


  document
    .querySelectorAll("[data-test]")
    .forEach(b=>
      b.onclick=()=>{

        const r=
          getReminders()
            .find(
              x=>x.id===b.dataset.test
            );

        const card=
          r&&window.AA_findCard(r.cardId);

        if(card){
          playRing(card);
        }else{
          toast("Mnemonic not found");
        }
      }
    );
}


function addReminder(time,cardId){

  const rems=getReminders();

  const r={
    id:crypto.randomUUID(),
    time,
    cardId,
    lastFired:""
  };

  rems.push(r);

  saveReminders(rems);

  return r;
}


function deleteReminder(id){

  saveReminders(
    getReminders()
      .filter(r=>r.id!==id)
  );
}

window.AA_addReminder=addReminder;
window.AA_deleteReminder=deleteReminder;


function setupReminderForm(){

  const form=rq("#reminderForm");

  if(!form)return;

  populateCardSelect();
  renderReminderList();

  form.onsubmit=e=>{

    e.preventDefault();

    const time=rq("#remTime").value;
    const cardId=rq("#remCard").value;

    if(!time||!cardId){
      toast("Pick a time and a mnemonic.");
      return;
    }

    addReminder(time,cardId);

    renderReminderList();

    toast("Reminder added ✓");

    form.reset();
  };
}


function setupNotifPermission(){

  const btn=rq("#enableNotifs");
  const status=rq("#notifStatus");

  if(!btn||!status)return;

  const refresh=()=>{

    if(!("Notification" in window)){
      status.textContent="Not supported";
      btn.hidden=true;
      return;
    }

    if(Notification.permission==="granted"){
      status.textContent="Enabled ✓";
      btn.hidden=true;
    }

    else if(Notification.permission==="denied"){
      status.textContent=
        "Blocked in browser settings";
      btn.hidden=true;
    }

    else{
      status.textContent="Not enabled";
      btn.hidden=false;
    }
  };

  btn.onclick=
    ()=>Notification
      .requestPermission()
      .then(refresh);

  refresh();
}


// ============================================================
// RINGING SYSTEM
// ============================================================
//
// The original version did:
//
//   3 beeps
//      ↓
//   play card.audio on loop
//
// The corrected version does:
//
//   continuous ringtone
//      ↓
//   keeps ringing
//      ↓
//   STOP button
//
// The mnemonic audio is optional and plays separately.
// ============================================================


function ensureOverlay(){

  if(rq("#aaRingOverlay"))return;

  const div=document.createElement("div");

  div.id="aaRingOverlay";
  div.className="ring-overlay";

  div.innerHTML=`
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

  document.body.appendChild(div);

  rq("#ringStop").onclick=stopRing;
}


// ---- Persistent AudioContext ----

let ringContext=null;

function getRingContext(){

  if(ringContext){
    return ringContext;
  }

  const Ctx=
    window.AudioContext||
    window.webkitAudioContext;

  if(!Ctx){
    return null;
  }

  try{
    ringContext=new Ctx();
    return ringContext;
  }catch(e){
    console.warn(
      "AudioContext unavailable",
      e
    );
    return null;
  }
}


// ---- Continuous ringtone state ----

let ringAudio=null;
let ringStopped=false;
let ringTimer=null;


// ---- Create one beep ----

function playOneBeep(frequency){

  const ctx=getRingContext();

  if(!ctx||ringStopped){
    return;
  }

  try{

    if(ctx.state==="suspended"){
      ctx.resume().catch(()=>{});
    }

    const osc=
      ctx.createOscillator();

    const gain=
      ctx.createGain();

    osc.type="sine";

    osc.frequency.value=
      frequency;

    gain.gain.setValueAtTime(
      0.0001,
      ctx.currentTime
    );

    gain.gain.linearRampToValueAtTime(
      0.30,
      ctx.currentTime+0.025
    );

    gain.gain.linearRampToValueAtTime(
      0.0001,
      ctx.currentTime+0.28
    );

    osc.connect(gain);

    gain.connect(
      ctx.destination
    );

    osc.start();

    osc.stop(
      ctx.currentTime+0.30
    );

  }catch(e){
    console.warn(
      "Could not play alarm beep",
      e
    );
  }
}


// ---- Continuous ringtone ----

function startContinuousAlarm(){

  stopContinuousAlarm();

  const ctx=getRingContext();

  if(!ctx){
    return;
  }

  ringStopped=false;

  let step=0;


  const pattern=()=>{

    if(ringStopped){
      return;
    }


    // First beep
    playOneBeep(
      step%2===0
        ?880
        :660
    );

    step++;


    // Second beep
    ringTimer=setTimeout(()=>{

      if(ringStopped){
        return;
      }

      playOneBeep(
        step%2===0
          ?880
          :660
      );

      step++;


      // Pause, then repeat
      ringTimer=setTimeout(
        pattern,
        850
      );

    },180);
  };


  pattern();
}


// ---- Stop ringtone timer ----

function stopContinuousAlarm(){

  if(ringTimer){

    clearTimeout(
      ringTimer
    );

    ringTimer=null;
  }
}


// ---- Speech fallback ----

function speakRingOnce(card){

  if(
    !("speechSynthesis" in window)
  ){
    return;
  }

  speechSynthesis.cancel();

  const u=
    new SpeechSynthesisUtterance(
      `${card.mnemonic}. ${card.fact}`
    );

  u.rate=.95;

  u.onend=()=>{

    if(
      !ringStopped &&
      rq("#aaRingOverlay")
        ?.classList.contains("show")
    ){
      speakRingOnce(card);
    }
  };

  speechSynthesis.speak(u);
}


// ---- Play reminder ----

function playRing(card){

  ensureOverlay();

  rq("#ringTitle").textContent=
    card.title;

  rq("#ringMnemonic").textContent=
    card.mnemonic;

  rq("#ringFact").textContent=
    card.fact;

  rq("#aaRingOverlay")
    .classList.add("show");

  ringStopped=false;


  if(
    "speechSynthesis" in window
  ){
    speechSynthesis.cancel();
  }


  /*
   * Stop any previous mnemonic audio.
   */

  if(ringAudio){

    try{
      ringAudio.pause();
      ringAudio.currentTime=0;
    }catch(e){}
  }


  /*
   * Start the continuous ringtone.
   */

  startContinuousAlarm();


  /*
   * Play the mnemonic audio once.
   *
   * IMPORTANT:
   * It is no longer responsible
   * for keeping the ringtone alive.
   */

  if(card.audio){

    try{

      ringAudio=
        new Audio(card.audio);

      ringAudio.loop=false;

      ringAudio.preload="auto";

      ringAudio.playsInline=true;

      ringAudio.setAttribute(
        "playsinline",
        ""
      );

      ringAudio.setAttribute(
        "webkit-playsinline",
        ""
      );

      ringAudio.onerror=()=>{
        /*
         * If audio fails,
         * keep the ringtone going.
         */
        speakRingOnce(card);
      };

      const p=
        ringAudio.play();

      if(p&&p.catch){
        p.catch(
          ()=>speakRingOnce(card)
        );
      }

    }catch(e){

      speakRingOnce(card);
    }
  }
}


// ---- Stop everything ----

function stopRing(){

  ringStopped=true;

  stopContinuousAlarm();


  if(
    "speechSynthesis" in window
  ){
    speechSynthesis.cancel();
  }


  if(ringAudio){

    try{
      ringAudio.pause();
      ringAudio.currentTime=0;
    }catch(e){}
  }


  rq("#aaRingOverlay")
    ?.classList.remove("show");
}


// ---- The checker: runs on every page, fires reminders whose time has arrived ----

function checkReminders(){

  const now=nowHHMM();
  const today=todayKey();

  const rems=getReminders();

  let changed=false;


  rems.forEach(r=>{

    if(
      r.time===now &&
      r.lastFired!==today
    ){

      r.lastFired=today;

      changed=true;


      const card=
        window.AA_findCard(
          r.cardId
        );


      if(!card){
        return;
      }


      if(
        "Notification" in window &&
        Notification.permission==="granted"
      ){

        const n=
          new Notification(
            "⏰ Time to review: "+
            card.title,
            {
              body:card.mnemonic,
              tag:r.id
            }
          );


        n.onclick=()=>{

          window.focus();

          location.href=
            "strands.html?card="+
            encodeURIComponent(
              card.id
            );
        };
      }


      if(
        document.visibilityState===
        "visible"
      ){
        playRing(card);
      }
    }
  });


  if(changed){
    saveReminders(rems);
  }
}


// ---- Initialization ----

if(
  document.body.dataset.page===
  "reminders"
){
  setupChrome();
}

setupReminderForm();

setupNotifPermission();

setInterval(
  checkReminders,
  20000
);

checkReminders();
```
