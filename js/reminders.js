const rq=s=>document.querySelector(s);
const REM\_KEY="aa\_reminders";
function esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&","<":"<",">":">",'"':""","'":"'"}[m]))}
function toast(m){const t=rq("#toast");if(!t)return;t.textContent=m;t.classList.add("show");clearTimeout(window\.aaToastTimer);window\.aaToastTimer=setTimeout(()=>t.classList.remove("show"),2400)}
function todayKey(){const x=new Date();x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)}
function nowHHMM(){const d=new Date();return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
function getReminders(){return JSON.parse(localStorage.getItem(REM\_KEY)||"[]")}
function saveReminders(a){localStorage.setItem(REM\_KEY,JSON.stringify(a))}
// ---- Shared header UI (theme + mobile menu), same pattern used on every page ----
function setupChrome(){
if(localStorage.getItem("aa\_theme")==="dark")document.body.classList.add("dark");
rq("#themeToggle")?.addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("aa\_theme",document.body.classList.contains("dark")?"dark":"light")});
rq("#mobileMenu")?.addEventListener("click",()=>rq("#sidebar")?.classList.toggle("open"));
}
// ---- Reminders page UI (only present on reminders.html) ----
function populateCardSelect(){
const sel=rq("#remCard"); if(!sel)return;
const byStrand={};
window\.AA\_allCards().forEach(c=>{(byStrand[c.strand]=byStrand[c.strand]||[]).push(c)});
sel.innerHTML=Object.entries(byStrand).map(([st,cards])=>
`<optgroup label="${esc(st)}">${cards.map(c=>`${esc(c.subject)} — ${esc(c.title)}`).join("")}</optgroup>`
).join("");
}
function renderReminderList(){
const list=rq("#reminderList"); if(!list)return;
const rems=getReminders().sort((a,b)=>a.time.localeCompare(b.time));
list.innerHTML=rems.length?rems.map(r=>{
const card=window\.AA\_findCard(r.cardId);
return `<div class="list-row"><span class="list-dot"></span><div class="content"><strong>${esc(r.time)}</strong><span>${card?esc(card.subject+" — "+card.title):"Mnemonic not found"}</span></div><button class="ghost-btn" data-test="${r.id}">▶ Test</button><button class="ghost-btn" data-del="${r.id}">Remove</button></div>`;
}).join(""):`<div class="empty">No reminders yet. Add your first review time →</div>`;
document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{saveReminders(getReminders().filter(r=>r.id!==b.dataset.del));renderReminderList();toast("Reminder removed")});
document.querySelectorAll("[data-test]").forEach(b=>b.onclick=()=>{
const r=getReminders().find(x=>x.id===b.dataset.test);
const card=r&&window\.AA\_findCard(r.cardId);
if(card)playRing(card); else toast("Mnemonic not found");
});
}
function addReminder(time,cardId){
const rems=getReminders();
const r={id\:crypto.randomUUID(),time,cardId,lastFired:""};
rems.push(r);
saveReminders(rems);
return r;
}
function deleteReminder(id){saveReminders(getReminders().filter(r=>r.id!==id))}
window\.AA\_addReminder=addReminder;
window\.AA\_deleteReminder=deleteReminder;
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
// ---- The "ringing" overlay: plays a mnemonic on loop until Stop is pressed ----
function ensureOverlay(){
if(rq("#aaRingOverlay"))return;
const div=document.createElement("div");
div.id="aaRingOverlay";
div.className="ring-overlay";
div.innerHTML=\`
⏰ REVIEW TIME
Mnemonic


■ Stop
// ---- The checker: runs on every page, fires reminders whose time has arrived ----
function checkReminders(){
const now=nowHHMM(), today=todayKey();
const rems=getReminders();
let changed=false;
rems.forEach(r=>{
if(r.time===now && r.lastFired!==today){
r.lastFired=today; changed=true;
const card=window\.AA\_findCard(r.cardId);
if(!card)return;
if("Notification" in window && Notification.permission==="granted"){
const n=new Notification("⏰ Time to review: "+card.title,{body\:card.mnemonic,tag\:r.id});
n.onclick=()=>{window\.focus();location.href="strands.html?card="+encodeURIComponent(card.id)};
}
if(document.visibilityState==="visible")playRing(card);
}
});
if(changed)saveReminders(rems);
}
if(document.body.dataset.page==="reminders")setupChrome();
setupReminderForm();
setupNotifPermission();
setInterval(checkReminders,20000);
checkReminders(); this is the js/reminder.js
