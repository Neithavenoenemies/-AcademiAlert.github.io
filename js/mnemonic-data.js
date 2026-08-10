const AA_DATA={
STEM:[
{name:"Mathematics",desc:"Numbers, algebra & problem solving",cards:[
{title:"Order of Operations",mnemonic:"Please Excuse My Dear Aunt Sally",fact:"Parentheses, Exponents, Multiplication, Division, Addition, Subtraction",audio:"assets/audio/stem/mathematics/order-of-operations.mp3"},
{title:"Slope Formula",mnemonic:"Rise over Run",fact:"Slope is the change in y divided by the change in x.",audio:"assets/audio/stem/mathematics/slope-formula.mp3"}]},
{name:"Biology",desc:"Life, cells & living systems",cards:[
{title:"Taxonomy",mnemonic:"Dear King Philip Came Over For Good Soup",fact:"Domain to Kingdom to  Phylum, Class, Order, Family, Genus, Species.",audio:"assets/audio/stem/biology/taxonomy.mp3"}]},
{name:"Physics",desc:"Motion, forces & energy",cards:[
{title:"Newton's Laws",mnemonic:"Inertia • F = ma • Action = Reaction",fact:"Newton's three laws describe inertia, acceleration from net force, and paired forces.",audio:"assets/audio/stem/physics/newtons-laws.mp3"}]}
],
ABM:[
{name:"Accounting",desc:"Money, records & business",cards:[
{title:"Accounting Equation",mnemonic:"A = L + E",fact:"Assets = Liabilities + Equity. Every accounting transaction keeps the equation balanced.",audio:"assets/audio/abm/accounting/accounting-equation.mp3"}]},
{name:"Business Math",desc:"Percentages & financial decisions",cards:[
{title:"Simple Interest",mnemonic:"I = PRT",fact:"Interest equals Principal × Rate × Time.",audio:"assets/audio/abm/business-math/simple-interest.mp3"}]},
{name:"Economics",desc:"Markets, resources & choices",cards:[
{title:"Opportunity Cost",mnemonic:"Next Best Choice",fact:"Opportunity cost is the value of the next-best alternative you give up.",audio:"assets/audio/abm/economics/opportunity-cost.mp3"}]}
],
GAS:[
{name:"Communication",desc:"Language, media & expression",cards:[
{title:"Communication Cycle",mnemonic:"Sender to Message to Channel to Receiver to Feedback",fact:"Effective communication includes a sender, message, channel, receiver, and feedback.",audio:"assets/audio/gas/communication/communication-cycle.mp3"}]},
{name:"Social Science",desc:"People, culture & society",cards:[
{title:"Primary Sources",mnemonic:"Created by the Witness",fact:"Primary sources are original materials created during or close to the event being studied.",audio:"assets/audio/gas/social-science/primary-sources.mp3"}]},
{name:"Research",desc:"Questions, evidence & conclusions",cards:[
{title:"Research Process",mnemonic:"Question, Gather, Analyze, Conclude",fact:"A clear question guides evidence gathering, analysis, and a defensible conclusion.",audio:"assets/audio/gas/research/research-process.mp3"}]}
]};

function aa_slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"")}
Object.entries(AA_DATA).forEach(([st,subs])=>subs.forEach(sub=>sub.cards.forEach(c=>{c.id=c.id||`${aa_slug(st)}__${aa_slug(sub.name)}__${aa_slug(c.title)}`})));

const AA_CUSTOM_KEY="aa_custom_mnemonics";
function AA_getCustom(){return JSON.parse(localStorage.getItem(AA_CUSTOM_KEY)||"[]")}
function AA_saveCustom(a){localStorage.setItem(AA_CUSTOM_KEY,JSON.stringify(a))}
function AA_addCustomCard({strand,subject,title,mnemonic,fact}){
  const id="custom__"+aa_slug(strand)+"__"+aa_slug(subject)+"__"+aa_slug(title)+"__"+Date.now();
  const card={id,strand,subject,title,mnemonic,fact,audio:`assets/audio/custom/${id}.mp3`,custom:true};
  const all=AA_getCustom();all.push(card);AA_saveCustom(all);
  return card;
}
function AA_deleteCustomCard(id){AA_saveCustom(AA_getCustom().filter(c=>c.id!==id))}

function AA_flat(){
  const built=Object.entries(AA_DATA).flatMap(([st,subs])=>subs.map(x=>({...x,strand:st})));
  const merged=built.map(s=>({...s,cards:[...s.cards]}));
  const bySubject={};
  AA_getCustom().forEach(c=>{
    const key=c.strand+"||"+c.subject;
    if(!bySubject[key])bySubject[key]={name:c.subject,desc:"Your custom topics",strand:c.strand,cards:[],custom:true};
    bySubject[key].cards.push(c);
  });
  Object.values(bySubject).forEach(cs=>{
    const existing=merged.find(s=>s.strand===cs.strand&&s.name===cs.name);
    if(existing)existing.cards=[...existing.cards,...cs.cards];
    else merged.push(cs);
  });
  return merged;
}
function AA_allCards(){return AA_flat().flatMap(sub=>sub.cards.map(c=>({...c,strand:sub.strand,subject:sub.name})))}
function AA_findCard(id){return AA_allCards().find(c=>c.id===id)||null}

window.AA_DATA=AA_DATA;window.AA_flat=AA_flat;window.AA_allCards=AA_allCards;window.AA_findCard=AA_findCard;
window.AA_addCustomCard=AA_addCustomCard;window.AA_deleteCustomCard=AA_deleteCustomCard;
