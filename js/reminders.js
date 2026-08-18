const rq=s=>document.querySelector(s);
const REM_KEY="aa_reminders";
function esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function toast(m){const t=rq("#toast");if(!t)return;t.textContent=m;t.classList.add("show");clearTimeout(window.aaToastTimer);window.aaToastTimer=setTimeout(()=>t.classList.remove("show"),2400)}
function todayKey(){const x=new Date();x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)}
function nowHHMM(){const d=new Date();return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
function getReminders(){return JSON.parse(localStorage.getItem(REM_KEY)||"[]")}
function saveReminders(a){localStorage.setItem(REM_KEY,JSON.stringify(a))}

// ---- Shared header UI (theme + mobile menu), same pattern used on every page ----
function setupChrome(){ 
  if(localStorage.getItem("aa_theme")==="dark")document.body.classList.add("dark");
  rq("#themeToggle")?.addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("aa_theme",document.body.classList.contains("dark")?"dark":"light")});
  rq("#mobileMenu")?.addEventListener("click",()=>rq("#sidebar")?.classList.toggle("open"));
}

// ---- Reminders page UI (only present on reminders.html) ----
function populateCardSelect(){
  const sel=rq("#remCard"); if(!sel)return;
  const byStrand={};
  window.AA_allCards().forEach(c=>{(byStrand[c.strand]=byStrand[c.strand]||[]).push(c)});
  sel.innerHTML=Object.entries(byStrand).map(([st,cards])=>
    `<optgroup label="${esc(st)}">${cards.map(c=>`<option value="${c.id}">${esc(c.subject)} — ${esc(c.title)}</option>`).join("")}</optgroup>`
  ).join("");
}
function renderReminderList(){
  const list=rq("#reminderList"); if(!list)return;
  const rems=getReminders().sort((a,b)=>a.time.localeCompare(b.time));
  list.innerHTML=rems.length?rems.map(r=>{
    const card=window.AA_findCard(r.cardId);
    return `<div class="list-row"><span class="list-dot"></span><div class="content"><strong>${esc(r.time)}</strong><span>${card?esc(card.subject+" — "+card.title):"Mnemonic not found"}</span></div><button class="ghost-btn" data-test="${r.id}">▶ Test</button><button class="ghost-btn" data-del="${r.id}">Remove</button></div>`;
  }).join(""):`<div class="empty">No reminders yet. Add your first review time →</div>`;
  document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{saveReminders(getReminders().filter(r=>r.id!==b.dataset.del));renderReminderList();toast("Reminder removed")});
  document.querySelectorAll("[data-test]").forEach(b=>b.onclick=()=>{
    const r=getReminders().find(x=>x.id===b.dataset.test);
    const card=r&&window.AA_findCard(r.cardId);
    if(card)playRing(card); else toast("Mnemonic not found");
  });
}
function addReminder(time,cardId){
  const rems=getReminders();
  const r={id:crypto.randomUUID(),time,cardId,lastFired:""};
  rems.push(r);
  saveReminders(rems);
  return r;
}
function deleteReminder(id){saveReminders(getReminders().filter(r=>r.id!==id))}
window.AA_addReminder=addReminder;
window.AA_deleteReminder=deleteReminder;

function setupReminderForm(){
  const form=rq("#reminderForm"); if(!form)return;
  populateCardSelect();
  renderReminderList();
  form.onsubmit=e=>{
    e.preventDefault();
    const time=rq("#remTime").value, cardId=rq("#remCard").value;
    if(!time||!cardId){toast("Pick a time and a mnemonic.");return}
    addReminder(time,cardId);
    renderReminderList();
    toast("Reminder added ✓");
    form.reset();
  };
}
function setupNotifPermission(){
  const btn=rq("#enableNotifs"), status=rq("#notifStatus"); if(!btn||!status)return;
  const refresh=()=>{
    if(!("Notification" in window)){status.textContent="Not supported";btn.hidden=true;return}
    if(Notification.permission==="granted"){status.textContent="Enabled ✓";btn.hidden=true}
    else if(Notification.permission==="denied"){status.textContent="Blocked in browser settings";btn.hidden=true}
    else{status.textContent="Not enabled";btn.hidden=false}
  };
  btn.onclick=()=>Notification.requestPermission().then(refresh);
  refresh();
}

// ---- Mobile audio unlock ----
// Mobile browsers (iOS Safari, Chrome on Android) block ANY audio — including
// AudioContext beeps and <audio>.play() — unless it happens directly inside a
// real user tap. Our reminder alarm fires on a timer (no tap), so on phones it
// gets silently blocked even though it works fine on desktop.
// Fix: the first time the user taps anywhere on an AcademiAlert page, we
// "unlock" a shared AudioContext + a dummy <audio> element. Once unlocked,
// later programmatic playback in that same tab is allowed for the rest of
// the browser session, so the alarm can then ring on its own.
let aaAudioCtx=null;
let aaAudioUnlocked=false;
function unlockAudio(){
  if(aaAudioUnlocked)return;
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!aaAudioCtx)aaAudioCtx=new Ctx();
    if(aaAudioCtx.state==="suspended")aaAudioCtx.resume();
    const osc=aaAudioCtx.createOscillator(), gain=aaAudioCtx.createGain();
    gain.gain.value=0; osc.connect(gain); gain.connect(aaAudioCtx.destination);
    osc.start(); osc.stop(aaAudioCtx.currentTime+.01);
  }catch(e){}
  try{
    const a=new Audio();
    a.muted=true;
    a.play().catch(()=>{}).finally(()=>a.pause());
  }catch(e){}
  aaAudioUnlocked=true;
  const btn=rq("#enableAudio");
  if(btn){btn.textContent="🔔 Ringtone sound enabled ✓";btn.disabled=true}
}
["pointerdown","touchstart","click"].forEach(evt=>document.addEventListener(evt,unlockAudio,{once:true,passive:true}));
function setupAudioUnlock(){
  const btn=rq("#enableAudio"); if(!btn)return;
  if(aaAudioUnlocked){btn.textContent="🔔 Ringtone sound enabled ✓";btn.disabled=true;return}
  btn.onclick=()=>{unlockAudio();toast("Ringtone sound enabled for this session")};
}

// ---- The "ringing" overlay: plays a mnemonic on loop until Stop is pressed ----
function ensureOverlay(){
  if(rq("#aaRingOverlay"))return;
  const div=document.createElement("div");
  div.id="aaRingOverlay";
  div.className="ring-overlay";
  div.innerHTML=`<div class="ring-card">
    <p class="eyebrow">⏰ REVIEW TIME</p>
    <h2 id="ringTitle">Mnemonic</h2>
    <p id="ringMnemonic" class="ring-mnemonic"></p>
    <p id="ringFact" class="ring-fact"></p>
    <button class="primary-btn full" id="ringStop">■ Stop</button>
  </div>`;
  document.body.appendChild(div);
  rq("#ringStop").onclick=stopRing;
}
// Plays a repeating two-tone alarm pattern (beep-beep-beep, pause, repeat)
// using the already-unlocked AudioContext. No MP3 file or speech synthesis
// needed — this can never fail to find a file, so it's the most reliable
// option for a real alarm.
let ringLoopTimer=null;
function startRingLoop(){
  clearTimeout(ringLoopTimer);
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!aaAudioCtx)aaAudioCtx=new Ctx();
  const ctx=aaAudioCtx;
  if(ctx.state==="suspended")ctx.resume();
  let i=0;
  const playBeep=()=>{
    if(ringStopped)return;
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type="sine";osc.frequency.value=i%2?660:880;
    gain.gain.setValueAtTime(.0001,ctx.currentTime);
    gain.gain.linearRampToValueAtTime(.35,ctx.currentTime+.02);
    gain.gain.linearRampToValueAtTime(.0001,ctx.currentTime+.26);
    osc.connect(gain);gain.connect(ctx.destination);
    osc.start();osc.stop(ctx.currentTime+.28);
    i++;
    ringLoopTimer=setTimeout(playBeep,i%3===0?700:320);
  };
  playBeep();
}
function stopRingLoop(){clearTimeout(ringLoopTimer);ringLoopTimer=null}
let ringStopped=false;
function playRing(card){
  ensureOverlay();
  rq("#ringTitle").textContent=card.title;
  rq("#ringMnemonic").textContent=card.mnemonic;
  rq("#ringFact").textContent=card.fact;
  rq("#aaRingOverlay").classList.add("show");
  ringStopped=false;
  startRingLoop();
}
function stopRing(){
  ringStopped=true;
  stopRingLoop();
  rq("#aaRingOverlay")?.classList.remove("show");
}

// ---- The checker: runs on every page, fires reminders whose time has arrived ----
// NOTE: mobile browsers throttle/pause JS timers while a tab is backgrounded or
// the screen is locked, so the exact minute can be missed even with a 20s poll.
// To not silently lose a reminder, we treat any reminder whose time has already
// passed today (and hasn't fired yet today) as due — so it rings the moment the
// tab becomes active again, even if that's a bit later than the scheduled time.
function checkReminders(){
  const now=nowHHMM(), today=todayKey();
  const rems=getReminders();
  let changed=false;
  rems.forEach(r=>{
    if(r.time<=now && r.lastFired!==today){
      r.lastFired=today; changed=true;
      const card=window.AA_findCard(r.cardId);
      if(!card)return;
      if("Notification" in window && Notification.permission==="granted"){
        const n=new Notification("⏰ Time to review: "+card.title,{body:card.mnemonic,tag:r.id});
        n.onclick=()=>{window.focus();location.href="strands.html?card="+encodeURIComponent(card.id)};
      }
      if(document.visibilityState==="visible")playRing(card);
    }
  });
  if(changed)saveReminders(rems);
}

if(document.body.dataset.page==="reminders")setupChrome();
setupReminderForm();
setupNotifPermission();
setupAudioUnlock();
setInterval(checkReminders,20000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkReminders()});
window.addEventListener("focus",checkReminders);
window.addEventListener("pageshow",checkReminders);
checkReminders();
