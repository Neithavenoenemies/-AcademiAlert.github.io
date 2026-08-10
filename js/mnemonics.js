const DATA=AA_DATA;
let strand="ALL",selected=null,currentCard=null,audio=null,loop=false,playing=false;
const $=s=>document.querySelector(s);
const flat=AA_flat;

function renderSubjects(){
 const q=($("#searchInput")?.value||"").toLowerCase();
 let arr=flat().filter(x=>(strand==="ALL"||x.strand===strand)&&(`${x.name} ${x.desc} ${x.cards.map(c=>c.title+" "+c.fact).join(" ")}`.toLowerCase().includes(q)));
 $("#subjectGrid").innerHTML=arr.map(x=>`<article class="subject-card ${selected?.name===x.name?"selected":""}" data-name="${esc(x.name)}" data-strand="${x.strand}">
 <span class="tag" data-strand="${x.strand}">${x.strand}</span><h3>${esc(x.name)}</h3><p>${esc(x.desc)} • ${x.cards.length} cards</p></article>`).join("")||`<div class="empty" style="grid-column:1/-1">No subjects match your search.</div>`;
 document.querySelectorAll(".subject-card").forEach(c=>c.addEventListener("click",()=>{
   selected=flat().find(x=>x.name===c.dataset.name); currentCard=selected?.cards[0]||null; renderFact(); renderSubjects();
 }));
}

function renderFact(){
 if(!selected)return;
 currentCard=selected.cards[0];
 $("#factStrand").textContent=selected.strand;
 $("#factStrand").dataset.strand=selected.strand;
 $("#factSubject").textContent=selected.name.toUpperCase();
 $("#factTitle").textContent=currentCard.title;
 $("#factMnemonic").textContent=currentCard.mnemonic;
 $("#factText").textContent=currentCard.fact;
 $("#playerTitle").textContent=currentCard.title;
 $("#playerStatus").textContent="Ready to listen";
 $("#favoriteBtn").classList.toggle("active",localStorage.getItem("fav_"+selected.name)==="1");
 $("#deleteCustomBtn").hidden=!currentCard.custom;
 $("#playBtn").textContent="▶";
 $("#loopBtn").classList.toggle("active",loop);
 makeWave();
 speechSynthesis.cancel();usingSpeech=false;
 if(audio){audio.pause();audio.currentTime=0;}
 updateProgress();
}

function makeWave(){
 $("#wave").innerHTML=Array.from({length:22},()=>"<i></i>").join("");
 $("#wave").classList.toggle("paused",!playing);
}

let usingSpeech=false;
function speakOnce(){
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(`${currentCard.mnemonic}. ${currentCard.fact}`);
 u.rate=.95;
 u.onend=()=>{
   if(loop && usingSpeech){speakOnce();}
   else{playing=false;usingSpeech=false;$("#playBtn").textContent="▶";$("#playerStatus").textContent="Finished";makeWave();}
 };
 speechSynthesis.speak(u);
}
function speakFallback(){
 if(!currentCard)return;
 usingSpeech=true;playing=true;$("#playBtn").textContent="⏸";$("#playerStatus").textContent="Recording not found — reading it aloud instead";makeWave();
 speakOnce();
}

function loadAudio(){
 if(!currentCard)return null;
 if(!audio || audio.src !== new URL(currentCard.audio,document.baseURI).href){
   if(audio){audio.pause();audio.removeAttribute("src");audio.load();}
   audio=new Audio(currentCard.audio);
   audio.preload="metadata";
   audio.addEventListener("play",()=>{playing=true;$("#playBtn").textContent="⏸";$("#playerStatus").textContent="Playing AI recording…";makeWave();});
   audio.addEventListener("pause",()=>{playing=false;$("#playBtn").textContent="▶";if($("#playerStatus").textContent.includes("Playing"))$("#playerStatus").textContent="Paused";makeWave();});
   audio.addEventListener("ended",()=>{playing=false;$("#playBtn").textContent="▶";$("#playerStatus").textContent="Finished";makeWave();});
   audio.addEventListener("error",()=>{speakFallback();});
   audio.addEventListener("timeupdate",updateProgress);
   audio.addEventListener("loadedmetadata",updateProgress);
 }
 audio.loop=loop;
 return audio;
}

function togglePlay(){
 if(usingSpeech){stopAudio();return}
 const a=loadAudio(); if(!a)return;
 if(a.paused)a.play().catch(()=>{speakFallback();});
 else a.pause();
}

function stopAudio(){
 speechSynthesis.cancel();usingSpeech=false;
 if(audio){audio.pause();audio.currentTime=0;}
 playing=false;$("#playBtn").textContent="▶";$("#playerStatus").textContent="Stopped";makeWave();updateProgress();
}

function toggleLoop(){
 loop=!loop;
 if(audio)audio.loop=loop;
 $("#loopBtn").classList.toggle("active",loop);
 showToast(loop?"Loop enabled":"Loop disabled");
}

function updateProgress(){
 const bar=$("#wave");
 if(!bar||!audio||!Number.isFinite(audio.duration))return;
 const pct=audio.duration?(audio.currentTime/audio.duration)*100:0;
 bar.style.setProperty("--progress",pct+"%");
}

function showToast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.remove("show"),2200)}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}

function setup(){
 if(localStorage.getItem("aa_theme")==="dark")document.body.classList.add("dark");
 $("#themeToggle").onclick=()=>{document.body.classList.toggle("dark");localStorage.setItem("aa_theme",document.body.classList.contains("dark")?"dark":"light")};
 $("#mobileMenu").onclick=()=>$("#sidebar").classList.toggle("open");
 document.querySelectorAll(".strand-tab").forEach(b=>b.onclick=()=>{
   document.querySelectorAll(".strand-tab").forEach(x=>x.classList.remove("active"));b.classList.add("active");strand=b.dataset.strand;renderSubjects();
 });
 $("#searchInput").oninput=renderSubjects;
 $("#playBtn").onclick=togglePlay;
 $("#stopBtn").onclick=stopAudio;
 $("#loopBtn").onclick=toggleLoop;
 $("#favoriteBtn").onclick=()=>{
   if(!selected)return;
   const k="fav_"+selected.name,v=localStorage.getItem(k)==="1"?"0":"1";
   localStorage.setItem(k,v);$("#favoriteBtn").classList.toggle("active",v==="1");showToast(v==="1"?"Added to favorites":"Removed from favorites");
 };
 $("#addMnemonicBtn").onclick=()=>$("#mnemonicModal").classList.add("open");
 $("#closeMnemonicModal").onclick=()=>$("#mnemonicModal").classList.remove("open");
 $("#mnemonicModal").onclick=e=>{if(e.target.id==="mnemonicModal")$("#mnemonicModal").classList.remove("open")};
 $("#mnemonicForm").onsubmit=e=>{
   e.preventDefault();
   const card=AA_addCustomCard({
     strand:$("#cmStrand").value,
     subject:$("#cmSubject").value.trim(),
     title:$("#cmTitle").value.trim(),
     mnemonic:$("#cmMnemonic").value.trim(),
     fact:$("#cmFact").value.trim()
   });
   $("#mnemonicForm").reset();
   $("#mnemonicModal").classList.remove("open");
   strand=card.strand;
   document.querySelectorAll(".strand-tab").forEach(x=>x.classList.toggle("active",x.dataset.strand===strand));
   selected=flat().find(x=>x.name===card.subject&&x.strand===card.strand);
   currentCard=card;
   renderFact();renderSubjects();
   showToast("Mnemonic saved — try it out!");
 };
 $("#deleteCustomBtn").onclick=()=>{
   if(!currentCard?.custom)return;
   AA_deleteCustomCard(currentCard.id);
   showToast("Mnemonic deleted");
   const first=flat()[0];selected=first;currentCard=first.cards[0];renderFact();renderSubjects();
 };
 renderSubjects();

 const wantedId=new URLSearchParams(location.search).get("card");
 const wanted=wantedId&&flat().find(x=>x.cards.some(c=>c.id===wantedId));
 if(wanted){
   strand=wanted.strand;
   document.querySelectorAll(".strand-tab").forEach(x=>x.classList.toggle("active",x.dataset.strand===strand));
   selected=wanted;currentCard=wanted.cards.find(c=>c.id===wantedId);loop=true;renderFact();renderSubjects();
   togglePlay();
   showToast("Playing your scheduled review — tap ■ to stop");
 } else {
   const first=flat()[0];selected=first;currentCard=first.cards[0];renderFact();renderSubjects();
 }
}
setup();
