const $=s=>document.querySelector(s);
const KEY="aa_lessons_v2"; let lessons=JSON.parse(localStorage.getItem(KEY)||"[]"), activeId=null, mode="study", flashIndex=0, quizIndex=0;

const escapeHTML=s=>String(s||"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
function save(){localStorage.setItem(KEY,JSON.stringify(lessons));}
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(window.tt);window.tt=setTimeout(()=>t.classList.remove("show"),2200);}
function typeOf(name){return name.split(".").pop().toUpperCase();}
function active(){return lessons.find(x=>x.id===activeId);}
function renderList(){
 $("#lessonCount").textContent=`${lessons.length} lesson${lessons.length===1?"":"s"}`;
 $("#sourceList").innerHTML=lessons.map(l=>`<div class="source-item ${l.id===activeId?"active":""}" data-id="${l.id}"><strong>${escapeHTML(l.title)}</strong><small>${l.type} · ${l.sections.length} sections</small></div>`).join("")||`<div class="notice">No lessons yet. Upload your first file.</div>`;
 document.querySelectorAll(".source-item").forEach(e=>e.onclick=()=>{activeId=e.dataset.id;mode="study";renderList();renderWorkspace();});
}
function setWorkspaceVisible(v){$("#emptyWorkspace").hidden=v;$("#workspace").hidden=!v;}
function renderWorkspace(){
 const l=active(); if(!l){setWorkspaceVisible(false);return} setWorkspaceVisible(true);
 $("#sourceType").textContent=l.type+" SOURCE";$("#lessonTitle").textContent=l.title;$("#lessonMeta").textContent=`${l.sections.length} sections · ${l.text.length.toLocaleString()} characters`;
 document.querySelectorAll("#modeTabs button").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));
 renderMode();
}
function renderMode(){
 const l=active(), c=$("#modeContent"); if(!l)return;
 const first=l.sections[0]||{title:"Lesson",text:l.text};
 if(mode==="study") c.innerHTML=`<h2>Study Guide</h2><p>Here is a source-grounded starting guide generated from your uploaded material.</p>
 <div class="content-card"><h3>Big idea</h3><p>${escapeHTML(makeSummary(l))}</p></div>
 ${l.sections.slice(0,8).map((s,i)=>`<div class="content-card"><h3>${i+1}. ${escapeHTML(s.title)}</h3><p>${escapeHTML(shorten(s.text,520))}</p></div>`).join("")}
 <p class="notice">For true AI explanations and chat, connect the included server endpoint and your AI API key. The browser never needs to store the secret.</p>`;
 else if(mode==="teach") c.innerHTML=`<h2>🎓 Teach Me</h2><div class="content-card"><h3>Start with the big picture</h3><p>${escapeHTML(makeSummary(l))}</p></div>
 ${l.sections.slice(0,6).map(s=>`<div class="content-card"><h3>Explain: ${escapeHTML(s.title)}</h3><p>${escapeHTML(explainSimple(s.text))}</p></div>`).join("")}`;
 else if(mode==="audio") c.innerHTML=`<h2>🎧 Audio Lesson</h2><div class="content-card"><h3>AI-voice ready lesson script</h3><p>${escapeHTML(makeAudioScript(l))}</p></div><div class="audio-ready"><button class="primary-btn" id="speakBtn">▶ Read aloud</button><button class="ghost-btn" id="stopSpeak">■ Stop</button></div><p class="notice">This preview uses the browser voice. Your existing MP3 mnemonic system remains available on the Mnemonics page. Replace the preview with generated MP3s when you have them.</p>`;
 else if(mode==="chat") renderChat(c,l);
 else if(mode==="quiz") renderQuiz(c,l);
 else if(mode==="cards") renderCards(c,l);
 else if(mode==="mindmap") c.innerHTML=`<h2>🗺️ Mind Map</h2><div class="mindmap"><div class="node"><strong>${escapeHTML(l.title)}</strong></div><div>↓</div><div class="branch">${l.sections.slice(0,8).map(s=>`<div class="node">${escapeHTML(s.title)}</div>`).join("")}</div></div>`;
 else if(mode==="slides") renderPresentation(c,l);
 if($("#speakBtn"))$("#speakBtn").onclick=()=>speech(makeAudioScript(l));
 if($("#stopSpeak"))$("#stopSpeak").onclick=()=>speechSynthesis.cancel();
}
function renderChat(c,l){c.innerHTML=`<h2>🤖 Talk to this lesson</h2><div class="chat-box"><div class="chat-messages" id="chatMessages"><div class="bubble ai">Hi! I can help you study <strong>${escapeHTML(l.title)}</strong>. Ask about the uploaded material.</div></div><div class="chat-input"><input id="chatInput" placeholder="Ask about this lesson…"><button class="primary-btn" id="sendChat">Send</button></div></div><p class="notice">Demo mode answers from the uploaded text. Connect the optional server for a real AI tutor.</p>`;
 const send=()=>{const input=$("#chatInput"),q=input.value.trim();if(!q)return;addBubble(q,"user");input.value="";setTimeout(()=>addBubble(localAnswer(q,l),"ai"),250)};$("#sendChat").onclick=send;$("#chatInput").onkeydown=e=>{if(e.key==="Enter")send()};
}
function addBubble(t,who){const box=$("#chatMessages"),d=document.createElement("div");d.className="bubble "+who;d.innerHTML=escapeHTML(t);box.appendChild(d);box.scrollTop=box.scrollHeight}
function localAnswer(q,l){const words=q.toLowerCase().split(/\W+/).filter(x=>x.length>3);let best=l.sections.find(s=>words.some(w=>(s.title+" "+s.text).toLowerCase().includes(w)));if(best)return `From “${best.title}”: ${shorten(best.text,600)}`;if(/summary|summarize|main|big idea/i.test(q))return makeSummary(l);return "I found the lesson, but this demo tutor could not match that question to a section. Try asking about a topic or slide title. For a real AI tutor, connect the optional server endpoint."; }
function renderCards(c,l){const s=l.sections[flashIndex%Math.max(1,l.sections.length)]||{title:l.title,text:l.text};c.innerHTML=`<h2>🃏 Flashcards</h2><p>Click the card to reveal the explanation.</p><div class="flashcard" id="flash"><div class="question"><small>CONCEPT</small><h2>${escapeHTML(s.title)}</h2><p>What should you remember?</p></div><div class="answer"><small>ANSWER</small><h3>${escapeHTML(s.title)}</h3><p>${escapeHTML(shorten(s.text,650))}</p></div></div><button class="ghost-btn" id="nextCard">Next card →</button>`;$("#flash").onclick=()=>$("#flash").classList.toggle("show");$("#nextCard").onclick=()=>{flashIndex++;renderMode()}}
function renderQuiz(c,l){const s=l.sections[quizIndex%Math.max(1,l.sections.length)]||{title:l.title,text:l.text};const opts=[s.title,"A supporting detail","An unrelated topic"].sort(()=>Math.random()-.5);c.innerHTML=`<h2>🧠 Quiz Me</h2><div class="content-card"><h3>Which topic is covered by this part of the lesson?</h3><p>${escapeHTML(shorten(s.text,260))}</p>${opts.map(o=>`<button class="quiz-option" data-answer="${o===s.title}">${escapeHTML(o)}</button>`).join("")}</div>`;document.querySelectorAll(".quiz-option").forEach(b=>b.onclick=()=>{b.classList.add(b.dataset.answer==="true"?"correct":"wrong");toast(b.dataset.answer==="true"?"Correct!":"Not quite — review the source.");setTimeout(()=>{quizIndex++;renderMode()},700)})}
function renderPresentation(c,l){const s=l.sections[0]||{title:l.title,text:l.text};c.innerHTML=`<h2>🎤 Presentation</h2><div class="presentation-slide"><span>ACADEMIALERT • LESSON</span><h2>${escapeHTML(s.title)}</h2><p>${escapeHTML(explainSimple(s.text))}</p></div><div style="margin-top:12px;display:flex;gap:8px"><button class="ghost-btn" id="prevSlide">← Previous</button><button class="primary-btn" id="nextSlide">Next →</button></div>`;let idx=0;const draw=()=>{const x=l.sections[idx%l.sections.length]||s;c.querySelector(".presentation-slide").innerHTML=`<span>SECTION ${idx%l.sections.length+1} / ${l.sections.length}</span><h2>${escapeHTML(x.title)}</h2><p>${escapeHTML(explainSimple(x.text))}</p>`};$("#nextSlide").onclick=()=>{idx++;draw()};$("#prevSlide").onclick=()=>{idx=Math.max(0,idx-1);draw()}}
function makeSummary(l){return shorten(l.text.replace(/\s+/g," ").trim(),900)||"Your uploaded lesson is ready to explore."}
function explainSimple(t){let x=shorten(t.replace(/\s+/g," ").trim(),650);return x?`In simple terms: ${x}`:"No readable text was found in this section."}
function makeAudioScript(l){return `Welcome to ${l.title}. ${makeSummary(l)} ${l.sections.slice(0,5).map(s=>`Next, ${s.title}. ${shorten(s.text,350)}`).join(" ")}`}
function shorten(s,n){return s.length>n?s.slice(0,n).replace(/\s+\S*$/,"")+"…":s}
function speech(t){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=.96;u.pitch=1;speechSynthesis.speak(u)}

async function parseFile(file){
 const ext=typeOf(file.name);
 if(ext==="TXT"||ext==="MD")return {type:ext,title:file.name.replace(/\.[^.]+$/,""),text:await file.text()};
 if(ext==="PPTX")return await parsePptx(file);
 if(ext==="DOCX"||ext==="PDF")return {type:ext,title:file.name.replace(/\.[^.]+$/,""),text:"This file type is accepted by the interface. For full in-browser extraction, connect the document parser libraries noted in README, or use the server ingestion endpoint.",sections:[{title:"Source file",text:"File received: "+file.name}]};
 throw new Error("Unsupported file type");
}
async function parsePptx(file){
 if(!window.JSZip)throw new Error("PPTX parser library failed to load. Check your internet connection.");
 const zip=await JSZip.loadAsync(await file.arrayBuffer()), names=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/i.test(n)).sort((a,b)=>Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]));
 const sections=[];
 for(const name of names){const xml=await zip.files[name].async("text"), doc=new DOMParser().parseFromString(xml,"application/xml");let texts=[...doc.getElementsByTagNameNS("*","t")].map(n=>n.textContent.trim()).filter(Boolean);if(texts.length)sections.push({title:texts[0],text:texts.join(" ")});}
 const text=sections.map((s,i)=>`Slide ${i+1}: ${s.title}\n${s.text}`).join("\n\n");
 return {type:"PPTX",title:file.name.replace(/\.[^.]+$/,""),text,sections:sections.length?sections:[{title:"Presentation",text:"No readable slide text was found."}]};
}
async function handleFile(file){try{const parsed=await parseFile(file);const lesson={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),...parsed,createdAt:new Date().toISOString()};lessons.unshift(lesson);activeId=lesson.id;save();renderList();renderWorkspace();toast("Lesson imported successfully");}catch(e){toast(e.message||"Could not import lesson")}}
$("#fileInput").onchange=e=>e.target.files[0]&&handleFile(e.target.files[0]);
$("#dropzone").ondragover=e=>{e.preventDefault();$("#dropzone").classList.add("drag")};
$("#dropzone").ondragleave=()=>$("#dropzone").classList.remove("drag");
$("#dropzone").ondrop=e=>{e.preventDefault();$("#dropzone").classList.remove("drag");const f=e.dataTransfer.files[0];if(f)handleFile(f)};
$("#newLessonBtn").onclick=()=>$("#fileInput").click();
$("#deleteLesson").onclick=()=>{if(!active())return;lessons=lessons.filter(x=>x.id!==activeId);activeId=lessons[0]?.id||null;save();renderList();renderWorkspace();toast("Lesson removed")};
document.querySelectorAll("#modeTabs button").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;renderWorkspace()});
$("#themeToggle").onclick=()=>{document.body.classList.toggle("dark");localStorage.setItem("aa_theme",document.body.classList.contains("dark")?"dark":"light")};
$("#mobileMenu").onclick=()=>$("#sidebar").classList.toggle("open");
if(localStorage.getItem("aa_theme")==="dark")document.body.classList.add("dark");
renderList(); if(lessons[0]){activeId=lessons[0].id;renderList();renderWorkspace();}
