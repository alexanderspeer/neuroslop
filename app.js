import {regions,atlas,counts,groupNames,legacyIDMap} from './data.js';
import {createBrain} from './brain.js';

const $=s=>document.querySelector(s);
const icons={
  brain:'<path d="M12 5c-1-4-6-3-6 1-4 0-5 5-2 7-2 3 0 7 4 6 1 3 4 2 4-1V5Zm0 0c1-4 6-3 6 1 4 0 5 5 2 7 2 3 0 7-4 6-1 3-4 2-4-1"/><path d="M6 6c0 3 2 3 3 3M4 13c2-1 4 0 4 2m10-9c0 3-2 3-3 3m5 4c-2-1-4 0-4 2M8 19v-2m8 2v-2"/>',
  book:'<path d="M3 4h6c2 0 3 1 3 2 0-1 1-2 3-2h6v15h-6c-2 0-3 1-3 2 0-1-1-2-3-2H3V4Zm9 2v15"/>',
  quiz:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6m-6 4h3m-3 3h5"/>',
  chart:'<path d="M4 3v17h17M8 16v-4m5 4V8m5 8V5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4m0 3h.01"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  rotate:'<path d="M4 10a8 8 0 0 1 14-4l2 2m0-5v5h-5M20 14a8 8 0 0 1-14 4l-2-2m0 5v-5h5"/>',
  bookmark:'<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
   mixed:'<path d="M4 5h16v4H4zM4 11h16v4H4zM4 17h16v2H4z"/>',
  slices:'<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M8 5v14m8-14v14M4 9h16m-16 6h16"/>',
  cards:'<rect x="3" y="4" width="13" height="15" rx="1"/><path d="M8 7h4m-4 3h4"/><path d="M8 20h11a2 2 0 0 0 2-2V8"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
   eye:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
   sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
   moon:'<path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z"/>'
};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.brain}</svg>`;
function fillIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));}
fillIcons();
const themeButton=$('#theme-toggle');
const accentOptions={
  orange:{label:'Orange',light:'#b75a38',dark:'#e19a76',fill:'#b75a38',softLight:'#f2e6e0',softDark:'#392b25',lineLight:'#d9a183',lineDark:'#6d4939'},
  blue:{label:'Blue',light:'#356ea5',dark:'#83b5e8',fill:'#356ea5',softLight:'#e4eff9',softDark:'#24374b',lineLight:'#86afd5',lineDark:'#456b8c'},
  teal:{label:'Teal',light:'#197d72',dark:'#76c6b6',fill:'#197d72',softLight:'#e0f1ed',softDark:'#203c39',lineLight:'#7fbdb1',lineDark:'#42766e'},
  violet:{label:'Violet',light:'#7355a6',dark:'#b9a4e9',fill:'#7355a6',softLight:'#eee8f7',softDark:'#352b47',lineLight:'#a895ce',lineDark:'#6d5b8d'},
  rose:{label:'Rose',light:'#a74567',dark:'#e696b0',fill:'#a74567',softLight:'#f7e5eb',softDark:'#442a35',lineLight:'#d28ba2',lineDark:'#825269'},
  green:{label:'Green',light:'#587a31',dark:'#afd17c',fill:'#587a31',softLight:'#e9f1dd',softDark:'#2e3b24',lineLight:'#a1bc7a',lineDark:'#627e45'},
};
let activeAccent='orange';
try{
  const savedAccent=localStorage.getItem('neuroatlas-accent');
  if(savedAccent in accentOptions)activeAccent=savedAccent;
}catch{}
const accentMenu=$('#accent-menu');
accentMenu.innerHTML=Object.entries(accentOptions).map(([id,option])=>
  `<button type="button" class="accent-option" data-accent="${id}" aria-pressed="false"><span class="accent-option-swatch" style="--swatch:${option.fill}"></span>${option.label}</button>`
).join('');
function applyAccent(id=activeAccent){
  if(!accentOptions[id])id='orange';
  activeAccent=id;
  const option=accentOptions[id],dark=document.documentElement.dataset.theme==='dark';
  const root=document.documentElement.style;
  root.setProperty('--accent',dark?option.dark:option.light);
  root.setProperty('--accent-fill',option.fill);
  root.setProperty('--accent-soft',dark?option.softDark:option.softLight);
  root.setProperty('--accent-line',dark?option.lineDark:option.lineLight);
  root.setProperty('--orange-light',dark?option.softDark:option.softLight);
  document.querySelector('.accent-current').style.backgroundColor=option.fill;
  accentMenu.querySelectorAll('[data-accent]').forEach(button=>
    button.setAttribute('aria-pressed',String(button.dataset.accent===id))
  );
}
function applyTheme(theme){
  document.documentElement.dataset.theme=theme;
  themeButton.innerHTML=icon(theme==='dark'?'sun':'moon');
  themeButton.setAttribute('aria-label',`Switch to ${theme==='dark'?'light':'dark'} theme`);
  themeButton.setAttribute('aria-pressed',String(theme==='dark'));
  document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#17191c':'#f7f8fa';
  applyAccent();
}
applyTheme(document.documentElement.dataset.theme||'light');
themeButton.onclick=()=>{
  const next=document.documentElement.dataset.theme==='dark'?'light':'dark';
  applyTheme(next);
  try{localStorage.setItem('neuroatlas-theme',next);}catch{}
};
$('#accent-toggle').onclick=()=>{
  const open=accentMenu.hidden;
  accentMenu.hidden=!open;
  $('#accent-toggle').setAttribute('aria-expanded',String(open));
};
accentMenu.onclick=event=>{
  const option=event.target.closest('[data-accent]');
  if(!option)return;
  applyAccent(option.dataset.accent);
  try{localStorage.setItem('neuroatlas-accent',activeAccent);}catch{}
  accentMenu.hidden=true;
  $('#accent-toggle').setAttribute('aria-expanded','false');
};
document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('.accent-control')){
    accentMenu.hidden=true;
    $('#accent-toggle').setAttribute('aria-expanded','false');
  }
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!accentMenu.hidden){
    accentMenu.hidden=true;
    $('#accent-toggle').setAttribute('aria-expanded','false');
    $('#accent-toggle').focus();
  }
});
const brainArt=`<svg viewBox="0 0 56 44" aria-hidden="true"><path d="M9 31C2 28 2 21 6 18c-1-6 4-11 10-11 3-7 11-5 14-3 6-3 12 1 13 5 8 1 12 8 10 14 1 7-6 12-13 12H15c-3 0-5-1-6-4Z"/><path d="M15 7c-3 5 4 7 5 3s8-3 7 2-7 4-6 9 6 7 10 3m-25-6c5-2 12 0 10 5s-8 2-7 8m21-27c-3 4 4 7 8 6s6 3 3 6-10-1-10 4 5 3 7 7m5-18c-4 7 8 6 6 12s-5 4-3 10M15 35c-2-4 4-6 8-4s7 2 8-4m8 8 3 6h-6l-4-6"/></svg>`;
let state={saved:[],history:[]};
try{const s=JSON.parse(localStorage.getItem('neuroatlas-v1'));if(s&&Array.isArray(s.saved)&&Array.isArray(s.history))state=s;}catch{}
let saveFailed=false;
function persist(){try{localStorage.setItem('neuroatlas-v1',JSON.stringify(state));}catch{saveFailed=true;$('.local-status').textContent='Progress available for this session';toast('Browser storage unavailable. Progress is kept for this session.');}}
// Preserve learned anatomical identities when a supplied SPL model matches.
let migrated=false;
  state.saved=[...new Set(state.saved.map(id=>{if(legacyIDMap[id]){migrated=true;return legacyIDMap[id];}return id;}))];
for(const entry of state.history)for(const answer of entry.answers||[]){
  for(const field of ['region','chosen'])if(legacyIDMap[answer[field]]){answer[field]=legacyIDMap[answer[field]];migrated=true;}
}
let toastTimer;
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2800);}
let selected='spl-11',brain=null,focus=false,labels=true,page='explore',savedOnly=false,quizMode='mixed',quizScope=null,regionKind='internal',quizPool='cortex';
let flashcardPool='cortex',flashcardDeck=[],flashcardIndex=0,flashcardFlipped=false;
if(migrated)persist();
const inPool=(r,pool)=>pool==='all'||pool==='cortex'&&r.type==='cortex'||pool==='internal'&&r.type!=='cortex'&&r.group!=='head-neck'||pool==='external'&&r.group==='head-neck';
const basalGangliaKeys=new Set(['caudate nucleus','putamen','globus pallidus pars externa','globus pallidus pars interna','nucleus accumbens','subthalamic nucleus']);
const limbicKeys=new Set(['hippocampus','amygdala','nucleus accumbens','mammillary body','anterior thalamic nucleus','fornix of forebrain','mammillothalamic tract']);
const quizPools={
  cortex:{label:'All cortical regions',section:'Cerebral cortex',matches:r=>r.type==='cortex'},
  'cortex-frontal':{label:'Frontal lobe',section:'Cerebral cortex',matches:r=>r.type==='cortex'&&r.lobe==='Frontal'},
  'cortex-parietal':{label:'Parietal lobe',section:'Cerebral cortex',matches:r=>r.type==='cortex'&&r.lobe==='Parietal'},
  'cortex-temporal':{label:'Temporal lobe',section:'Cerebral cortex',matches:r=>r.type==='cortex'&&r.lobe==='Temporal'},
  'cortex-occipital':{label:'Occipital lobe',section:'Cerebral cortex',matches:r=>r.type==='cortex'&&r.lobe==='Occipital'},
  'cortex-limbic':{label:'Limbic cortex',section:'Cerebral cortex',matches:r=>r.type==='cortex'&&r.lobe==='Limbic'},
  'cortex-insular':{label:'Insular cortex',section:'Cerebral cortex',matches:r=>r.type==='cortex'&&r.lobe==='Insular'},
  subcortical:{label:'All subcortical structures',section:'Subcortical systems',matches:r=>r.type!=='cortex'&&r.group!=='head-neck'&&r.group!=='sulci'},
  'basal-ganglia':{label:'Basal ganglia',section:'Subcortical systems',matches:r=>basalGangliaKeys.has(r.key)||r.key==='substantia nigra'},
  'limbic-system':{label:'Limbic system',section:'Subcortical systems',matches:r=>(r.type==='cortex'&&r.lobe==='Limbic')||limbicKeys.has(r.key)},
  thalamus:{label:'Thalamus & nuclei',section:'Subcortical systems',matches:r=>r.group==='thalamus'},
  hypothalamus:{label:'Hypothalamus & pituitary',section:'Subcortical systems',matches:r=>r.group==='hypothalamus'},
  brainstem:{label:'Brainstem',section:'Subcortical systems',matches:r=>r.group==='brainstem'},
  cerebellum:{label:'Cerebellum',section:'Subcortical systems',matches:r=>r.group==='cerebellum'},
  pathways:{label:'White matter & pathways',section:'Connections and spaces',matches:r=>r.group==='tracts'},
  ventricles:{label:'Ventricular system',section:'Connections and spaces',matches:r=>r.group==='ventricles'},
  sulci:{label:'Sulcal landmarks',section:'Connections and spaces',matches:r=>r.group==='sulci'},
  'all-brain':{label:'All brain structures',section:'Connections and spaces',matches:r=>r.group!=='head-neck'},
};
const quizPoolRegions=id=>regions.filter(r=>quizPools[id]?.matches(r));
const quizPoolLabel=id=>quizPools[id]?.label||quizPools.cortex.label;
const quizPoolOptions=()=>['Cerebral cortex','Subcortical systems','Connections and spaces'].map(section=>{
  const options=Object.entries(quizPools).filter(([,pool])=>pool.section===section)
    .map(([id,pool])=>`<option value="${id}">${pool.label} · ${quizPoolRegions(id).length}</option>`).join('');
  return `<optgroup label="${section}">${options}</optgroup>`;
}).join('');
$('#total-regions').textContent=counts.total;
$('#atlas-lobe').innerHTML='<option value="">All anatomical groups</option>'+Object.entries(groupNames).map(([key,name])=>`<option value="${key}">${name}</option>`).join('');
$('#anatomy-layer').insertAdjacentHTML('beforeend',`<optgroup label="Quiz groups">${Object.entries(quizPools).map(([id,pool])=>`<option value="quiz:${id}">${pool.label} · ${quizPoolRegions(id).length}</option>`).join('')}</optgroup>`);
let activeExplorePool=null;
$('#deep-controls').innerHTML='<span>SHOW</span>'+Object.entries(groupNames).filter(([key])=>key!=='cortex').map(([key,name])=>`<label><input type="checkbox" data-structure-group="${key}" ${['deep','thalamus','hypothalamus','brainstem'].includes(key)?'checked':''}> ${name}</label>`).join('');
document.querySelectorAll('[data-region-kind]').forEach(b=>b.textContent=({all:`All · ${counts.total}`,cortex:`Cortex · ${counts.cortex}`,internal:`Internal anatomy · ${counts.internal}`,external:`Head & neck · ${counts.external}`})[b.dataset.regionKind]);
function art(r){return `<div class="region-art" style="--region-color:${r.color}">${brainArt}</div>`;}
const escapeHTML=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const functionDetail=label=>{
  const text=label.toLowerCase();
  const patterns=[
    [/retinal signal transmission|prechiasmatic visual pathway/,`Carries output from retinal ganglion cells in the eye toward the optic chiasm, before the visual pathways partially cross.`],
    [/postchiasmatic visual pathway|visual hemifield transmission/,`Carries information about the opposite visual hemifield from both eyes toward thalamic and other visual targets.`],
    [/geniculostriate|visual relay|retinal input processing/,`Relays retinal information through the lateral geniculate pathway toward primary visual cortex.`],
    [/cerebrospinal|csf passage|csf pathway|ventricular continuity|ventricular extension/,`Provides a route or compartment for cerebrospinal fluid within the connected ventricular system.`],
    [/jaw elevation|jaw protrusion|masticatory movement/,`Contributes to moving the jaw during a defined chewing action, such as biting or grinding food.`],
    [/eye (ab|ad)duction|eye elevation|eye depression|eye intorsion/,`Moves the eye in a specific direction to keep a target in view as gaze shifts.`],
    [/action selection|selection/,`Helps choose among competing actions in light of the current goal and expected outcome.`],
    [/cognitive control|executive control|executive processing|higher-order control/,`Supports keeping a goal active, monitoring progress, and adjusting behavior when a task changes.`],
    [/goal-directed learning|reward learning|outcome evaluation/,`Helps connect choices with their consequences so future decisions can be adjusted.`],
    [/working memory/,`Keeps a small amount of task-relevant information available while you use it, such as holding an instruction in mind.`],
    [/memory|mnemonic|episodic|autobiographical|relational|contextual|prospective|retrieval/,`Helps encode, link, or retrieve information so an event can be remembered in context.`],
    [/visual|vision|retinal|optic|eye|gaze|object|scene|contour|orientation|form|face|color|spatial attention/,`Contributes to analyzing visual input and selecting details relevant to the current task.`],
    [/auditory|sound|speech perception|frequency|phonological/,`Helps analyze sound patterns, supporting recognition of speech or meaningful environmental sounds.`],
    [/speech|language|semantic|word|phonological/,`Supports selecting, understanding, or producing language with connected cortical areas.`],
    [/motor|movement|action|jaw|eye (ab|ad)duction|muscle|limb|posture|balance|coordination|skilled/,`Helps prepare, coordinate, or adjust movement; the result depends on a wider circuit.`],
    [/attention|arousal|orienting|salience/,`Helps prioritize relevant signals and orient processing toward what matters in the situation.`],
    [/emotion|affect|reward|motivation|value/,`Contributes to evaluating emotional or motivational significance and shaping a response.`],
    [/sensory|somatosens|touch|body sensation|taste|interoception/,`Helps process or relay information about the body and its sensory state.`],
    [/autonomic|homeostatic|endocrine|hormone|circadian|vasopressin|oxytocin|melatonin|breathing/,`Contributes to coordinating internal body state through autonomic or endocrine signaling.`],
    [/relay|pathway|communication|connection|conduction|projection|signal|connectivity/,`Carries or coordinates information between connected regions as part of a distributed network.`],
    [/csf|ventricular|fluid|cavity/,`Supports cerebrospinal-fluid flow or provides a landmark for understanding that system.`],
    [/sulcal|landmark|boundary|anatom|surface navigation|gyral/,`Provides a reference for identifying neighboring structures in an atlas or scan.`],
    [/cerebellar|learning|error/,`Contributes to comparing intended and actual outcomes, helping refine performance through practice.`],
  ];
  return patterns.find(([pattern])=>pattern.test(text))?.[1]||`Contributes to ${text} through connections with other brain regions rather than acting alone.`;
};
const functionBullets=r=>`<ul class="region-function-list">${r.functions.map(f=>`<li><strong>${escapeHTML(f)}:</strong> ${escapeHTML(functionDetail(f))}</li>`).join('')}</ul>`;
const exampleBlock=r=>`<div class="region-example"><span>EXAMPLE USE</span><p>${escapeHTML(r.example)}</p></div>`;
function selectRegion(id,{navigate=true}={}){
  const r=regions.find(r=>r.id===id);if(!r)return;
  selected=id;
  $('#detail-category').textContent=r.category.toUpperCase();
  $('#detail-dot').style.background=r.color;
  $('#detail-name').textContent=r.title;
  $('#detail-description').textContent=r.description;
  if(r.detail){const note=document.createElement('span');note.className='anatomy-detail';note.textContent=r.detail;$('#detail-description').append(note);}
  const source=document.createElement('a');source.className='source-model';source.href=r.sourceURL;source.download=r.source.split('/').at(-1);source.textContent=`Supplied VTK · label ${r.label} ↗`;$('#detail-description').append(source);
   $('#detail-functions').innerHTML=r.functions.map(f=>`<li><strong>${escapeHTML(f)}:</strong> ${escapeHTML(functionDetail(f))}</li>`).join('');
   $('#detail-example').innerHTML=`<span>EXAMPLE USE</span><p>${escapeHTML(r.example)}</p>`;
  $('#region-number').textContent=String(regions.indexOf(r)+1).padStart(2,'0');
  $('#brain-label b').textContent=r.name;
  $('#brain-label>span').style.background=r.color;
  $('#bookmark').classList.toggle('saved',state.saved.includes(id));
  $('#bookmark').setAttribute('aria-label',state.saved.includes(id)?'Unsave region':'Save region');
  $('#bookmark').setAttribute('aria-pressed',String(state.saved.includes(id)));
  document.querySelectorAll('.region-tile').forEach(el=>{el.classList.toggle('selected',el.dataset.region===id);el.setAttribute('aria-pressed',String(el.dataset.region===id));});
  brain?.select(id,navigate);
  if(brain&&navigate&&r.type==='structure')setFocus(true);
}
function renderRegionGrid(){
  const query=$('#atlas-search').value.toLowerCase().trim(),lobe=$('#atlas-lobe').value;
  const filtered=regions.filter(r=>inPool(r,regionKind)&&(!activeExplorePool||quizPools[activeExplorePool].matches(r))&&(!lobe||r.group===lobe)&&[r.name,r.sourceName,r.key,...r.functions].join(' ').toLowerCase().includes(query));
  $('#atlas-results').textContent=`${filtered.length} regions`;
  $('#region-grid').innerHTML=filtered.map(r=>`<button class="region-tile ${r.id===selected?'selected':''}" data-region="${r.id}" style="--region-color:${r.color}" aria-pressed="${r.id===selected}"><span class="tile-dot"></span><span class="parcel-hemi">${r.hemisphere==='left'?'L':r.hemisphere==='right'?'R':'Midline'} · ${r.lobe}</span><h3>${r.title}</h3><p>${r.short}</p></button>`).join('')||'<p class="empty-state">No matching structures. Try a different search.</p>';
  document.querySelectorAll('.region-tile').forEach(el=>el.onclick=()=>selectRegion(el.dataset.region));
}
$('#atlas-search').oninput=renderRegionGrid;$('#atlas-lobe').onchange=renderRegionGrid;renderRegionGrid();
document.querySelectorAll('[data-region-kind]').forEach(button=>button.onclick=()=>{
  regionKind=button.dataset.regionKind;$('#atlas-lobe').value='';
  document.querySelectorAll('[data-region-kind]').forEach(b=>b.classList.toggle('selected',b===button));
  renderRegionGrid();
});
function cycle(n){selectRegion(regions[(regions.findIndex(r=>r.id===selected)+n+regions.length)%regions.length].id);}
$('#prev-region').onclick=()=>cycle(-1);$('#next-region').onclick=()=>cycle(1);
function toggleSave(id){state.saved=state.saved.includes(id)?state.saved.filter(x=>x!==id):[...state.saved,id];persist();selectRegion(selected,{navigate:false});renderLibrary();toast(state.saved.includes(id)?'Region saved to your library':'Region removed from saved');}
$('#bookmark').onclick=()=>toggleSave(selected);
selectRegion(selected);

const pageCopy={
  explore:['Brain explorer','Brain atlas',`${counts.total} labeled structures · cortical, subcortical, and head-and-neck anatomy.`],
  library:['Region library','Structure index',`${counts.total} anatomical models with descriptions and associated functions.`],
  quiz:['Practice & quizzes','Practice and quizzes','Select a quiz format and anatomical group.'],
  flashcards:['Flashcards','Flashcards','Review structure names and their main functions by anatomical group.'],
  progress:['Quiz results','Quiz results','Scores and correctly identified structures.']
};
function showPage(name){
  page=name;document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===`${name}-page`));
  document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===name));
  const [crumb,title,subtitle]=pageCopy[name];$('#breadcrumb').textContent=crumb;$('#page-title').textContent=title;$('#page-subtitle').textContent=subtitle;
  $('#start-quiz').style.display=name==='quiz'||name==='flashcards'?'none':'flex';
  if(name==='library')renderLibrary();if(name==='progress')renderProgress();
  if(name==='flashcards')renderFlashcards();
  window.scrollTo({top:0,behavior:'smooth'});
}
function openQuiz(scope=null){quizScope=scope;quizMode=scope?'functions':'mixed';showPage('quiz');renderSetup();}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>b.dataset.page==='quiz'?openQuiz():showPage(b.dataset.page));
$('#start-quiz').onclick=()=>openQuiz();$('#daily').onclick=()=>openQuiz();$('#quiz-region').onclick=()=>openQuiz(selected);
$('#open-library').onclick=()=>showPage('library');
$('#brain-label').onclick=()=>{if(innerWidth<650) $('.detail-card').scrollIntoView({behavior:'smooth',block:'center'});else{$('.detail-card').animate([{boxShadow:'0 0 0 3px #e6bba6'},{boxShadow:'0 0 0 0px transparent'}],{duration:700});}};
function setFocus(value){focus=value;brain?.focus(value);$('#view-3d').classList.toggle('selected',!value);$('#view-focus').classList.toggle('selected',value);}
$('#view-3d').onclick=()=>setFocus(false);$('#view-focus').onclick=()=>setFocus(true);
$('#zoom-in').onclick=()=>brain?.zoom(.87);$('#zoom-out').onclick=()=>brain?.zoom(1.15);
$('#reset-view').onclick=()=>{activeExplorePool=null;renderRegionGrid();brain?.reset();selectRegion('spl-11');setFocus(false);brain?.hemisphere('both');$('#isolate-region').setAttribute('aria-pressed','false');};
$('#hemisphere-select').onchange=e=>{
  const side=e.target.value;
  if(side!=='both'){const current=regions.find(r=>r.id===selected),counterpart=regions.find(r=>r.hemisphere===side&&r.key===current.key);if(counterpart)selectRegion(counterpart.id,{navigate:false});}
  brain?.hemisphere(side);
};
$('#anatomy-layer').onchange=e=>{
  const value=e.target.value,current=regions.find(r=>r.id===selected);
  if(value.startsWith('quiz:')){
    const poolId=value.slice(5),pool=quizPoolRegions(poolId);
    activeExplorePool=poolId;$('#atlas-lobe').value='';regionKind='all';
    document.querySelectorAll('[data-region-kind]').forEach(b=>b.classList.toggle('selected',b.dataset.regionKind==='all'));
    if(pool.length)selectRegion(pool[0].id,{navigate:false});
    renderRegionGrid();
    brain?.pool(pool.map(r=>r.id),value);
    return;
  }
  activeExplorePool=null;
  renderRegionGrid();
  brain?.layer(value);
  if(value==='cortex'&&current.type!=='cortex')selectRegion('spl-1024');
  if((value!=='cortex'&&current.type==='cortex')||(value==='whole'&&current.group==='head-neck'))selectRegion('spl-11');
  brain?.layer(value);
};
$('#cortex-opacity').oninput=e=>brain?.opacity(Number(e.target.value));
document.querySelectorAll('[data-structure-group]').forEach(input=>input.onchange=()=>brain?.group(input.dataset.structureGroup,input.checked));
$('#camera-select').onchange=e=>brain?.view(e.target.value);
$('#isolate-region').onclick=()=>{if(!brain)return;const value=!$('#isolate-region').classList.contains('active');brain.isolate(value);$('#isolate-region').setAttribute('aria-pressed',String(value));};
$('#labels-toggle').onclick=()=>{labels=!labels;$('#labels-toggle').classList.toggle('active',labels);$('#labels-toggle').setAttribute('aria-pressed',String(labels));brain?.labels(labels);};
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('.viewer-card').requestFullscreen();}catch{toast('Fullscreen is not available in this browser.');}};
$('#help').onclick=$('#source-info').onclick=()=>$('#info-dialog').showModal();
$('#close-dialog').onclick=()=>$('#info-dialog').close();
$('#info-dialog').addEventListener('click',e=>{if(e.target===$('#info-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});

function renderLibrary(){
  const query=$('#region-search').value.toLowerCase().trim();
  const filtered=regions.filter(r=>(!savedOnly||state.saved.includes(r.id))&&[r.name,r.key,r.lobe,r.description,...r.functions].join(' ').toLowerCase().includes(query));
    $('#library-grid').innerHTML=filtered.map(r=>`<article class="library-card"><div class="library-card-top">${art(r)}<button class="icon-btn ${state.saved.includes(r.id)?'saved':''}" data-save="${r.id}" aria-label="${state.saved.includes(r.id)?'Unsave':'Save'} ${r.name}" aria-pressed="${state.saved.includes(r.id)}">${icon('bookmark')}</button></div><h2>${r.name}</h2><div class="eyebrow">${r.category}</div><div class="study-label">FUNCTIONS IN CONTEXT</div>${functionBullets(r)}${exampleBlock(r)}<details class="region-context"><summary>Anatomical definition</summary><p>${escapeHTML(r.description)}</p></details><button class="text-btn" data-explore="${r.id}">View in 3D →</button></article>`).join('')||'<div class="empty-state">No structures found. Change the search or filter.</div>';
  document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>toggleSave(b.dataset.save));
  document.querySelectorAll('[data-explore]').forEach(b=>b.onclick=()=>{showPage('explore');selectRegion(b.dataset.explore);});
}
$('#region-search').oninput=renderLibrary;
$('#saved-filter').onclick=()=>{savedOnly=!savedOnly;$('#saved-filter').classList.toggle('saved',savedOnly);$('#saved-filter').setAttribute('aria-pressed',String(savedOnly));$('#saved-filter').textContent=savedOnly?'Showing saved ✓':'Saved regions';renderLibrary();};

function renderSetup(){
  const scope=regions.find(r=>r.id===quizScope);
    const questionCount=scope?3:Math.min(6,quizPoolRegions(quizPool).length);
    $('#quiz-content').innerHTML=`<div class="quiz-setup"><div class="quiz-eyebrow">PRACTICE</div><h2>${scope?`Review ${scope.name.toLowerCase()}.`:'Choose a quiz format.'}</h2><p>${scope?'Three questions about this structure and its associated functions.':'Choose a cortical region or subcortical system to practice.'}</p>${scope?`<div class="quiz-region-hint">Focused quiz · ${scope.name} · 3 questions<br>Identify the structure, definition, and associated functions.</div>`:`<div class="mode-grid"><button class="mode-card ${quizMode==='visual'?'selected':''}" data-mode="visual">${icon('eye')}<strong>Structure identification</strong><p>Identify a highlighted SPL-PNL model.</p></button><button class="mode-card ${quizMode==='functions'?'selected':''}" data-mode="functions">${icon('book')}<strong>Function and anatomy</strong><p>Match an anatomical description to its model.</p></button><button class="mode-card ${quizMode==='mixed'?'selected':''}" data-mode="mixed">${icon('mixed')}<strong>Mixed quiz</strong><p>Combine model identification and anatomy questions.</p></button></div>`}<div class="quiz-start-row"><span><b id="quiz-question-count">${questionCount}</b> questions <span style="padding:0 7px">·</span> Untimed</span><button class="primary-btn" id="begin-quiz">Begin <span>→</span></button></div></div>`;
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{quizMode=b.dataset.mode;renderSetup();});
  $('#begin-quiz').onclick=startQuiz;
  if(!scope){
    $('.quiz-start-row').insertAdjacentHTML('beforebegin',`<div class="quiz-pool"><label>Practice set<select id="quiz-pool">${quizPoolOptions()}</select></label></div><div class="quiz-region-hint">Questions are drawn from the selected anatomical group. Choices favor related regions on the same side.</div>`);
    $('#quiz-pool').value=quizPool;
    $('#quiz-pool').onchange=e=>{
      quizPool=e.target.value;
      $('#quiz-question-count').textContent=Math.min(6,quizPoolRegions(quizPool).length);
    };
  }
}
const shuffle=a=>{const result=[...a];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;};
function loadFlashcardPool(id,randomize=false){
  flashcardPool=id;
  flashcardDeck=quizPoolRegions(id);
  if(randomize)flashcardDeck=shuffle(flashcardDeck);
  flashcardIndex=0;
  flashcardFlipped=false;
  renderFlashcards();
}
function renderFlashcards(){
  const select=$('#flashcard-pool');
  if(!select.options.length)select.innerHTML=quizPoolOptions();
  select.value=flashcardPool;
  if(!flashcardDeck.length)flashcardDeck=quizPoolRegions(flashcardPool);
  const region=flashcardDeck[flashcardIndex];
  const card=$('#flashcard-card');
  card.disabled=!region;
  card.classList.toggle('is-flipped',flashcardFlipped);
  card.setAttribute('aria-pressed',String(flashcardFlipped));
  $('#flashcard-face').textContent=flashcardFlipped?'MAIN FUNCTIONS':'STRUCTURE';
  $('#flashcard-text').innerHTML=region?(flashcardFlipped?`${functionBullets(region)}${exampleBlock(region)}`:escapeHTML(region.name)):'No structures in this group.';
  $('#flashcard-count').textContent=region?`Card ${flashcardIndex+1} of ${flashcardDeck.length}`:'Card 0 of 0';
  $('#flashcard-flip').textContent=flashcardFlipped?'Show name':'Show functions';
  $('#flashcard-previous').disabled=flashcardDeck.length<2;
  $('#flashcard-next').disabled=flashcardDeck.length<2;
}
function moveFlashcard(step){
  if(!flashcardDeck.length)return;
  flashcardIndex=(flashcardIndex+step+flashcardDeck.length)%flashcardDeck.length;
  flashcardFlipped=false;
  renderFlashcards();
}
$('#flashcard-pool').innerHTML=quizPoolOptions();
$('#flashcard-pool').onchange=e=>loadFlashcardPool(e.target.value);
$('#flashcard-card').onclick=()=>{flashcardFlipped=!flashcardFlipped;renderFlashcards();};
$('#flashcard-flip').onclick=()=>{flashcardFlipped=!flashcardFlipped;renderFlashcards();};
$('#flashcard-previous').onclick=()=>moveFlashcard(-1);
$('#flashcard-next').onclick=()=>moveFlashcard(1);
$('#flashcard-shuffle').onclick=()=>loadFlashcardPool(flashcardPool,true);
document.addEventListener('keydown',event=>{
  if(page!=='flashcards'||event.altKey||event.ctrlKey||event.metaKey)return;
  const target=event.target instanceof Element?event.target:null;
  if(target?.closest('select,input,textarea,[contenteditable="true"]'))return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    moveFlashcard(event.key==='ArrowLeft'?-1:1);
  }else if(event.code==='Space'&&(!target||target===document.body||target.id==='flashcard-card')){
    event.preventDefault();
    $('#flashcard-card').click();
  }
});
function distractors(region,preferredPool=regions){
  const eligibleFrom=pool=>pool.filter(r=>r.hemisphere===region.hemisphere&&r.guideFamily!==region.guideFamily&&r.id!==region.id
    &&r.description!==region.description&&r.example!==region.example&&r.functions.join('|')!==region.functions.join('|'));
  const preferred=eligibleFrom(preferredPool),eligible=eligibleFrom(regions);
  const close=shuffle(preferred.filter(r=>r.group===region.group));
  const rest=shuffle(preferred.filter(r=>r.group!==region.group));
  const fallback=[...shuffle(eligible.filter(r=>r.group===region.group)),...shuffle(eligible.filter(r=>r.group!==region.group))];
  const chosen=[],families=new Set([region.guideFamily]),descriptions=new Set([region.description]),examples=new Set([region.example]),functions=new Set([region.functions.join('|')]);
  const seen=new Set();
  for(const candidate of [...close,...rest,...fallback]){
    if(seen.has(candidate.id))continue;
    seen.add(candidate.id);
    const tags=candidate.functions.join('|');
    if(families.has(candidate.guideFamily)||descriptions.has(candidate.description)||examples.has(candidate.example)||functions.has(tags))continue;
    chosen.push(candidate);families.add(candidate.guideFamily);descriptions.add(candidate.description);examples.add(candidate.example);functions.add(tags);
    if(chosen.length===3)break;
  }
  return chosen;
}
let questions=[],questionIndex=0,answers=[],answered=false;
function startQuiz(){
  if(!brain&&quizMode!=='functions'&&!quizScope){toast('The 3D model is still loading. Function quizzes are available now.');return;}
  const scope=regions.find(r=>r.id===quizScope);
  if(scope){
    const others=distractors(scope);
    questions=[
      {region:scope,type:'focused',prompt:`Which description best fits the ${scope.name.toLowerCase()}?`,choices:shuffle([scope,...others].map(r=>({id:r.id,text:r.description})))},
      {region:scope,type:'focused',prompt:`Which set of functions is associated with the ${scope.name.toLowerCase()}?`,choices:shuffle([scope,...others].map(r=>({id:r.id,text:r.functions.slice(0,3).join(', ')})))},
      {region:scope,type:'focused',prompt:`Which example is associated with the ${scope.name.toLowerCase()}?`,choices:shuffle([scope,...others].map(r=>({id:r.id,text:r.example})))}
    ];
  }else{
    const pool=quizPoolRegions(quizPool);
    questions=shuffle(pool).slice(0,Math.min(6,pool.length)).map((r,i)=>({
      region:r,type:quizMode==='visual'||(quizMode==='mixed'&&i%2===0)?'visual':'function',
      prompt:r.clues[Math.floor(Math.random()*r.clues.length)],
      choices:shuffle([r,...distractors(r,pool)]).map(x=>({id:x.id,text:x.name}))
    }));
    for(const q of questions)if(q.type==='visual')q.image=brain.snapshot(q.region.id);
  }
  questionIndex=0;answers=[];renderQuestion();
}
function renderQuestion(){
  answered=false;
  const q=questions[questionIndex];
  const caption=`${q.region.hemisphere==='midline'?'Midline':q.region.hemisphere==='left'?'Left side':'Right side'} · ${q.region.view} view · Original SPL-PNL model`;
  $('#quiz-content').innerHTML=`<div class="question-card">
    <div class="question-top"><span>QUESTION ${String(questionIndex+1).padStart(2,'0')} OF ${String(questions.length).padStart(2,'0')}</span><button class="text-btn" id="quit-quiz">Exit practice ×</button></div>
    <div class="question-bar"><div style="width:${questionIndex/questions.length*100}%"></div></div>
    <div class="eyebrow">${q.type==='visual'?'VISUAL IDENTIFICATION':q.type==='focused'?'REGION DEEP DIVE':'CONNECT THE FUNCTION'}</div>
    <h2>${q.type==='visual'?'Which structure is highlighted?':q.prompt}</h2>
    ${q.image?`<img src="${q.image}" alt="The supplied SPL-PNL anatomy with one structure highlighted in amber and neighboring anatomy faded" style="display:block;width:100%;height:auto;max-height:290px;object-fit:contain;margin:-10px 0 20px"><div style="font-size:9px;color:#a1a8b2;margin-bottom:16px">${caption}</div>`:''}
    <div class="answers">${q.choices.map((c,i)=>`<button class="answer" data-answer="${c.id}"><span>${String.fromCharCode(65+i)}</span>${c.text}</button>`).join('')}</div>
    <div id="answer-feedback" aria-live="polite"></div></div>`;
  $('#quit-quiz').onclick=()=>{if(answers.length){toast('Practice ended. Complete a quiz to save your score.');}renderSetup();};
  document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answerQuestion(b.dataset.answer));
}
function answerQuestion(id){
  if(answered)return;answered=true;
  const q=questions[questionIndex],correct=id===q.region.id;
  answers.push({region:q.region.id,correct,chosen:id,prompt:q.type==='visual'?'Identify the highlighted region':q.prompt});
  document.querySelectorAll('[data-answer]').forEach(b=>{b.disabled=true;if(b.dataset.answer===q.region.id)b.classList.add('correct');else if(b.dataset.answer===id)b.classList.add('incorrect');});
  $('#answer-feedback').innerHTML=`<div class="feedback"><strong>${correct?'Correct.':`Incorrect. ${q.type==='focused'?'The correct answer is shown above.':`The answer is ${q.region.name.toLowerCase()}.`}`}</strong>${q.region.fact}</div><button id="next-question" class="primary-btn next-question">${questionIndex===questions.length-1?'View results':'Next question'} <span>→</span></button>`;
  $('#next-question').onclick=()=>{if(++questionIndex<questions.length)renderQuestion();else finishQuiz();};
}
function finishQuiz(){
  const score=answers.filter(a=>a.correct).length;
  state.history.push({date:new Date().toISOString(),score,total:questions.length,mode:quizScope?`Focused · ${quizScope.name}`:`${quizPoolLabel(quizPool)} · ${quizMode==='mixed'?'Mixed':quizMode==='visual'?'Visual':'Functions'}`,answers:[...answers]});
  persist();
  $('#quiz-content').innerHTML=`<div class="results"><div class="quiz-eyebrow">QUIZ RESULTS</div><div class="score-ring">${score}<span style="font-size:13px;color:#ab9c91;margin-top:-28px">of ${questions.length}</span></div><h2>${score} of ${questions.length} correct</h2><p>Review the answers below. ${saveFailed?'Results are available for this session.':'Results are saved on this device.'}</p><div class="results-buttons"><button class="primary-btn" id="again">Repeat quiz →</button><button class="outline-btn" id="back-explore">Back to atlas</button></div><div class="review-list">${answers.map(a=>{const r=regions.find(x=>x.id===a.region);return `<div class="review-row"><span class="${a.correct?'good':'bad'}">${a.correct?'✓ Correct':'↻ Review'}</span> · <strong>${r.name}</strong><br>${r.fact}</div>`;}).join('')}</div></div>`;
  $('#again').onclick=renderSetup;$('#back-explore').onclick=()=>showPage('explore');
  window.scrollTo({top:0,behavior:'smooth'});
}
function renderProgress(){
  const total=state.history.reduce((n,h)=>n+h.total,0),correct=state.history.reduce((n,h)=>n+h.score,0);
  const known=new Set(state.history.flatMap(h=>(h.answers||[]).filter(a=>a.correct&&regions.some(r=>r.id===a.region)).map(a=>a.region)));
  const byGroup=Object.entries(groupNames).map(([group,name])=>{
    const available=regions.filter(r=>r.group===group),learned=available.filter(r=>known.has(r.id)).length;
    return `<div class="coverage-row"><span>${name}</span><span>${learned} / ${available.length}</span><span class="coverage-track"><i style="width:${available.length?learned/available.length*100:0}%"></i></span></div>`;
  }).join('');
  $('#progress-content').innerHTML=`<div class="stats-grid"><div class="stat-card"><p>QUIZZES COMPLETED</p><strong>${state.history.length}</strong></div><div class="stat-card"><p>OVERALL ACCURACY</p><strong>${total?Math.round(correct/total*100)+'%':'—'}</strong></div><div class="stat-card"><p>STRUCTURES ANSWERED CORRECTLY</p><strong>${known.size}<span style="font-size:16px;color:#b2b8c0"> / ${regions.length}</span></strong></div></div><section class="history atlas-coverage"><h2>Coverage by group</h2><p>Correct answers are grouped by anatomical category.</p>${byGroup}</section><section class="history"><h2>Quiz history</h2>${state.history.length?state.history.slice().reverse().slice(0,20).map(h=>`<div class="history-row"><span>${new Date(h.date).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</span><span>${h.mode}</span><strong>${h.score} / ${h.total}</strong></div>`).join(''):'<div class="empty-state">No quiz results yet.</div>'}<button id="progress-practice" class="primary-btn">Start a quiz →</button></section>`;
  $('#progress-practice').onclick=()=>openQuiz();
}

createBrain(selectRegion).then(instance=>{brain=instance;brain.select(selected);brain.hemisphere('both');setFocus(focus);brain.labels(labels);}).catch(error=>{
  console.error(error);
  $('#model-loading').innerHTML='The 3D viewer couldn’t load.<span>Try a browser with WebGL enabled. The library and function quizzes still work.</span>';
  $('#brain-label').style.display='none';
  toast('3D unavailable. You can still explore definitions and function quizzes.');
});
