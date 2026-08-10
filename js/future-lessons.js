const fq=s=>document.querySelector(s);
const FL_KEY="aa_future_lessons";
function fl_esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function fl_toast(m){const t=fq("#toast");if(!t)return;t.textContent=m;t.classList.add("show");clearTimeout(window.aaFlToastTimer);window.aaFlToastTimer=setTimeout(()=>t.classList.remove("show"),2400)}
function getFutureLessons(){return JSON.parse(localStorage.getItem(FL_KEY)||"[]")}
function saveFutureLessons(a){localStorage.setItem(FL_KEY,JSON.stringify(a))}

function fl_setupChrome(){
  if(localStorage.getItem("aa_theme")==="dark")document.body.classList.add("dark");
  fq("#themeToggle")?.addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("aa_theme",document.body.classList.contains("dark")?"dark":"light")});
  fq("#mobileMenu")?.addEventListener("click",()=>fq("#sidebar")?.classList.toggle("open"));
}

// Simple, honest local "auto-generation" — no external AI call, matches the
// same no-API-key approach used by AI Lessons. The student can refine or
// replace this via the existing "Add your own" flow on the Strands page.
function fl_autoMnemonic(topic,notes){
  return {
    mnemonic:`Focus review: ${topic}`,
    fact: notes && notes.trim() ? notes.trim() : `A topic you're planning to study soon in ${topic}.`
  };
}

function addFutureLesson({topic,subject,strand,targetDate,priority,notes}){
  const gen=fl_autoMnemonic(topic,notes);

  // 1. Auto-generate a mnemonic card (shows up on Strands, editable/removable there)
  const card=window.AA_addCustomCard({strand,subject,title:topic,mnemonic:gen.mnemonic,fact:gen.fact});

  // 2. Auto-create an AI Lessons entry so it's ready to study/quiz right away
  const lessons=JSON.parse(localStorage.getItem("aa_lessons_v2")||"[]");
  const lessonId=crypto.randomUUID();
  lessons.unshift({
    id:lessonId,type:"TOPIC",title:topic,
    text:`${topic} (${subject}). ${notes||""}`.trim(),
    sections:[{title:subject,text:notes||`Planned topic: ${topic}`}],
    createdAt:new Date().toISOString()
  });
  localStorage.setItem("aa_lessons_v2",JSON.stringify(lessons));

  // 3. Mark the target date on the weekly schedule as a deadline
  const schedule=JSON.parse(localStorage.getItem("aa_schedule")||"[]");
  const scheduleId=crypto.randomUUID();
  schedule.push({id:scheduleId,title:`Study: ${topic}`,date:targetDate,time:"",type:"deadline"});
  localStorage.setItem("aa_schedule",JSON.stringify(schedule));

  // 4. Auto-schedule a daily review reminder for the generated mnemonic (default 6:00 PM — editable on the Reminders page)
  const reminder=window.AA_addReminder("18:00",card.id);

  const entry={
    id:crypto.randomUUID(),topic,subject,strand,targetDate,priority,notes,
    mnemonicId:card.id,lessonId,scheduleId,reminderId:reminder.id,
    createdAt:new Date().toISOString()
  };
  const all=getFutureLessons();
  all.push(entry);
  saveFutureLessons(all);
  return entry;
}

function deleteFutureLesson(id){
  const all=getFutureLessons();
  const entry=all.find(x=>x.id===id);
  if(!entry)return;
  window.AA_deleteCustomCard?.(entry.mnemonicId);
  window.AA_deleteReminder?.(entry.reminderId);
  localStorage.setItem("aa_lessons_v2",JSON.stringify(JSON.parse(localStorage.getItem("aa_lessons_v2")||"[]").filter(l=>l.id!==entry.lessonId)));
  localStorage.setItem("aa_schedule",JSON.stringify(JSON.parse(localStorage.getItem("aa_schedule")||"[]").filter(e=>e.id!==entry.scheduleId)));
  saveFutureLessons(all.filter(x=>x.id!==id));
}

function fl_priorityColor(p){return p==="High"?"var(--red)":p==="Medium"?"var(--orange)":"var(--green)"}

// ---- Dashboard mini-panel (index.html) ----
function fl_renderDashboardPanel(){
  const list=fq("#futureLessonsList"); if(!list)return;
  const items=getFutureLessons().sort((a,b)=>a.targetDate.localeCompare(b.targetDate)).slice(0,4);
  list.innerHTML=items.length?items.map(x=>`<div class="list-row"><span class="list-dot" style="background:${fl_priorityColor(x.priority)}"></span><div class="content"><strong>${fl_esc(x.topic)}</strong><span>${fl_esc(x.subject)} • Study by ${fl_esc(x.targetDate)} • ${fl_esc(x.priority)}</span></div></div>`).join(""):`<div class="empty">No topics queued yet. Add one on the Future Lessons page.</div>`;
}

// ---- Full management page (future-lessons.html) ----
function fl_renderList(){
  const list=fq("#futureLessonsFullList"); if(!list)return;
  const items=getFutureLessons().sort((a,b)=>a.targetDate.localeCompare(b.targetDate));
  list.innerHTML=items.length?items.map(x=>`
    <article class="note-item">
      <div class="note-content">
        <span class="type-pill" style="background:${fl_priorityColor(x.priority)};color:#fff">${fl_esc(x.priority).toUpperCase()}</span>
        <h3>${fl_esc(x.topic)}</h3>
        <p>${fl_esc(x.subject)} • ${fl_esc(x.strand)} • Study by ${fl_esc(x.targetDate)}</p>
        ${x.notes?`<p>${fl_esc(x.notes)}</p>`:""}
        <div style="display:flex;gap:14px;margin-top:8px;font-size:11px">
          <a href="strands.html?card=${encodeURIComponent(x.mnemonicId)}">🎧 Open mnemonic</a>
          <a href="lessons.html">📚 Open in AI Lessons</a>
          <a href="reminders.html">⏰ Edit reminder</a>
        </div>
      </div>
      <div class="note-actions"><button title="Delete" aria-label="Delete" data-fl-del="${x.id}">×</button></div>
    </article>`).join(""):`<div class="empty">Nothing queued yet. Add your first topic on the right →</div>`;
  document.querySelectorAll("[data-fl-del]").forEach(b=>b.onclick=()=>{
    deleteFutureLesson(b.dataset.flDel);
    fl_renderList();
    fl_toast("Removed — its mnemonic, lesson, deadline, and reminder were cleaned up too");
  });
}
function fl_setupForm(){
  const form=fq("#futureLessonForm"); if(!form)return;
  form.onsubmit=e=>{
    e.preventDefault();
    const topic=fq("#flTopic").value.trim(), subject=fq("#flSubject").value.trim(), strand=fq("#flStrand").value,
          targetDate=fq("#flDate").value, priority=fq("#flPriority").value, notes=fq("#flNotes").value.trim();
    if(!topic||!subject||!targetDate){fl_toast("Add a topic, subject, and target date.");return}
    addFutureLesson({topic,subject,strand,targetDate,priority,notes});
    form.reset();
    fl_renderList();
    fl_toast("Topic added — mnemonic, AI lesson, deadline, and daily reminder are set ✓");
  };
}

if(document.body.dataset.page==="future-lessons")fl_setupChrome();
fl_setupForm();
fl_renderList();
fl_renderDashboardPanel();
