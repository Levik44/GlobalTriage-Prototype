// ===== Global Triage AI — main.js (v3.4.2 clean) =====

// Tiny helpers
const $  = (s)=>document.querySelector(s);
const $$ = (s)=>Array.from(document.querySelectorAll(s));

// --- Simple i18n (English / Spanish / Armenian) ---

// Signature pad globals
let sigCanvas=null, sigCtx=null, sigDrawing=false, sigRect=null;
const I18N_LANGS = ['en','es','hy'];
let currentLang = (localStorage.getItem('gt_lang')||'en');
if(!I18N_LANGS.includes(currentLang)) currentLang='en';

const I18N_STRINGS = {
  en:{
    login_username_label: 'Username',
    login_username_placeholder: 'Enter username',
    login_password_label: 'Password',
    login_password_placeholder: 'Enter password',
    login_button: 'Login',
    login_subtitle: 'AI Powered Clinical Decision Support',
    header_logout: 'Logout',
    provider_encounters_title: 'Provider — Encounters',
    provider_show_active: 'Show Active',
    provider_show_completed: 'Show Completed',
    provider_show_discharged: 'Show Discharged',
    admin_reports_title: 'Admin — Reports',
    quality_kpis_title: 'Quality KPIs'
  },
  es:{
    login_username_label: 'Usuario',
    login_username_placeholder: 'Ingrese el usuario',
    login_password_label: 'Contraseña',
    login_password_placeholder: 'Ingrese la contraseña',
    login_button: 'Iniciar sesión',
    login_subtitle: 'Soporte clínico impulsado por IA',
    header_logout: 'Cerrar sesión',
    provider_encounters_title: 'Médico — Encuentros',
    provider_show_active: 'Mostrar activos',
    provider_show_completed: 'Mostrar completados',
    provider_show_discharged: 'Mostrar dados de alta',
    admin_reports_title: 'Administrador — Informes',
    quality_kpis_title: 'Indicadores de calidad'
  },
  hy:{
    login_username_label: 'Օգտվողի անուն',
    login_username_placeholder: 'Մուտքագրեք օգտվողի անունը',
    login_password_label: 'Գաղտնաբառ',
    login_password_placeholder: 'Մուտքագրեք գաղտնաբառը',
    login_button: 'Մուտք',
    login_subtitle: 'ԲԺՇԿԱԿԱՆ ՈՐՈՇՄԱՆ ԱՋԱԿՑՈՒԹՅՈՒՆ ԱԻ-ԻՆ ՎՐԱՀԵՆՑՎԱԾ',
    header_logout: 'Ելք',
    provider_encounters_title: 'Բժիշկ — Դիմումներ',
    provider_show_active: 'Ցուցադրել ակտիվները',
    provider_show_completed: 'Ցուցադրել ավարտվածները',
    provider_show_discharged: 'Ցուցադրել դուրս գրվածներին',
    admin_reports_title: 'Ադմին — Զեկույցներ',
    quality_kpis_title: 'Որակի հիմնական ցուցանիշներ'
  }
};

function t(key){
  return (I18N_STRINGS[currentLang] && I18N_STRINGS[currentLang][key]) || I18N_STRINGS.en[key] || key;
}

function applyTranslations(){
  // login
  const uLbl = document.querySelector('[data-i18n="login_username_label"]');
  if(uLbl) uLbl.textContent = t('login_username_label');
  const uInput = document.querySelector('#username');
  if(uInput) uInput.placeholder = t('login_username_placeholder');

  const pLbl = document.querySelector('[data-i18n="login_password_label"]');
  if(pLbl) pLbl.textContent = t('login_password_label');
  const pInput = document.querySelector('#password');
  if(pInput) pInput.placeholder = t('login_password_placeholder');

  const loginBtn = document.querySelector('#loginBtn');
  if(loginBtn) loginBtn.textContent = t('login_button');

  const sub = document.querySelector('[data-i18n="login_subtitle"]');
  if(sub) sub.textContent = t('login_subtitle');

  // header logout
  const logoutBtn = document.querySelector('#logoutBtn');
  if(logoutBtn) logoutBtn.textContent = t('header_logout');

  // provider title + filters
  const provTitle = document.querySelector('[data-i18n="provider_encounters_title"]');
  if(provTitle) provTitle.textContent = t('provider_encounters_title');

  const lblActive = document.querySelector('[data-i18n="provider_show_active"]');
  if(lblActive) lblActive.lastChild.textContent = ' ' + t('provider_show_active');

  const lblCompleted = document.querySelector('[data-i18n="provider_show_completed"]');
  if(lblCompleted) lblCompleted.lastChild.textContent = ' ' + t('provider_show_completed');

  const lblDischarged = document.querySelector('[data-i18n="provider_show_discharged"]');
  if(lblDischarged) lblDischarged.lastChild.textContent = ' ' + t('provider_show_discharged');

  // admin reports / Quality KPIs
  const adminTitle = document.querySelector('[data-i18n="admin_reports_title"]');
  if(adminTitle) adminTitle.textContent = t('admin_reports_title');

  const kpiTitle = document.querySelector('[data-i18n="quality_kpis_title"]');
  if(kpiTitle) kpiTitle.textContent = t('quality_kpis_title');
}

function setLanguage(lang){
  if(!I18N_LANGS.includes(lang)) return;
  currentLang = lang;
  localStorage.setItem('gt_lang', lang);
  // update UI toggle
  document.querySelectorAll('.lang-toggle button').forEach(btn=>{
    btn.classList.toggle('active', btn.dataset.lang===lang);
  });
  applyTranslations();
}


function nowLocalDT(){
  const d=new Date(); const pad=n=>String(n).padStart(2,'0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function ageFromDOB(ymd){
  if(!ymd) return '';
  const d=new Date(ymd), t=new Date();
  let a=t.getFullYear()-d.getFullYear();
  const m=t.getMonth()-d.getMonth();
  if(m<0||(m===0&&t.getDate()<d.getDate())) a--;
  return a;
}


function demoPhotoUrlForPatient(patient){
  try{
    if(!patient) return '';
    const sexRaw = (patient.sex || '').toString().toLowerCase();
    let age = null;
    if(typeof patient.age === 'number' && !Number.isNaN(patient.age)){
      age = patient.age;
    }else if(patient.dob){
      const a = ageFromDOB(patient.dob);
      if(a && !Number.isNaN(a)) age = a;
    }

    // Finer-grained age bands for both visuals and accents
    let ageBand = 'adult';
    if(age != null){
      if(age < 3) ageBand = 'infant';
      else if(age < 13) ageBand = 'child';
      else if(age < 20) ageBand = 'teen';
      else if(age < 40) ageBand = 'young-adult';
      else if(age < 60) ageBand = 'adult';
      else if(age < 80) ageBand = 'senior';
      else ageBand = 'elder';
    }

    let genderTag = 'neutral';
    if(sexRaw.startsWith('m')) genderTag = 'male';
    else if(sexRaw.startsWith('f')) genderTag = 'female';
    else if(sexRaw) genderTag = 'other';

    const seedBase = (patient.name || '').trim() || (genderTag + '-' + (age || 'na'));
    const stableId = encodeURIComponent(seedBase);

    // Remote "more realistic" portraits for demo (randomuser + avatar fallback)
    let remoteUrl = '';
    if(genderTag === 'male'){
      let idx = 40;
      if(ageBand === 'infant' || ageBand === 'child') idx = 10;
      else if(ageBand === 'teen') idx = 20;
      else if(ageBand === 'young-adult') idx = 30;
      else if(ageBand === 'adult') idx = 50;
      else if(ageBand === 'senior') idx = 70;
      else if(ageBand === 'elder') idx = 80;
      remoteUrl = `https://randomuser.me/api/portraits/men/${idx}.jpg`;
    }else if(genderTag === 'female'){
      let idx = 40;
      if(ageBand === 'infant' || ageBand === 'child') idx = 10;
      else if(ageBand === 'teen') idx = 20;
      else if(ageBand === 'young-adult') idx = 30;
      else if(ageBand === 'adult') idx = 50;
      else if(ageBand === 'senior') idx = 70;
      else if(ageBand === 'elder') idx = 80;
      remoteUrl = `https://randomuser.me/api/portraits/women/${idx}.jpg`;
    }else{
      // Neutral / "other" – use avatar style fallback
      remoteUrl = `https://api.dicebear.com/9.x/avataaars-neutral/png?seed=${stableId}&size=96&backgroundColor=f3f4f6`;
    }

    // Offline/local fallback path (assets bundled with the app)
    const safeGender = (genderTag === 'other') ? 'neutral' : genderTag;
    const localPath = `assets/photos/${safeGender}_${ageBand}.png`;
    patient.photoUrlLocal = localPath;
    patient.photoAgeBand = ageBand;
    patient.photoGenderTag = genderTag;

    return remoteUrl;
  }catch(e){
    console.warn('demoPhotoUrlForPatient error', e);
    return '';
  }
}

function saveEncounters(){ localStorage.setItem('encounters', JSON.stringify(state.encounters)); }
function getCurrentEncounter(){ return state.encounters.find(e=>e.encounterId===state.currentEncounterId)||null; }
function setCurrentEncounter(id){ state.currentEncounterId=id; sessionStorage.setItem('currentEncounterId', id||''); updateBanner(); }
function showOnly(sel){
  $$('.screen').forEach(s=>{ s.style.display='none'; s.classList.remove('active'); });
  const t=$(sel); if(!t) return;
  t.style.display='block'; setTimeout(()=>t.classList.add('active'),10);
}

// Demo users (no real auth; demo only)
const demoUsers=[
  { username:'admit1',  password:'pass', role:'admission', display:'Admission' },
  { username:'drsmith', password:'pass', role:'provider',  display:'Provider' },
  { username:'quality', password:'pass', role:'admin',     display:'Admin' }
];

let state={
  user:null,
  encounters: JSON.parse(localStorage.getItem('encounters')||'[]'),
  currentEncounterId: null,
  currentModule: null,
  scores: [],
  pendingEncounterSeed: null,
  pendingDischargeId: null
};

// -------- Chief Complaint set --------
const COMMON_CC=[
  "Chest pain","Shortness of breath","Palpitations","Syncope",
  "Fever","Cough","Abdominal pain","Headache","Weakness","Dizziness",
  "Trauma","Back pain","Nausea/Vomiting","Diarrhea","Seizure",
  "Altered mental status","Bleeding","Laceration","Fall","Other"
];

// Typical room list (quality can customize later)
const ROOM_LIST = ["Triage-1","Triage-2","ED-01","ED-02","ED-03","ED-04","ED-05","ED-06",
                   "Ward-101","Ward-102","Ward-103","Ward-201","Ward-202",
                   "ICU-1","ICU-2","ICU-3","StepDown-1","StepDown-2"];

function buildRoomSelect(selId, preset=''){
  const sel=$(selId); if(!sel) return;
  sel.innerHTML='';
  const ph=document.createElement('option'); ph.value=''; ph.text='(select…)';
  sel.appendChild(ph);
  ROOM_LIST.forEach(r=>{ const o=document.createElement('option'); o.value=r; o.text=r; sel.appendChild(o); });
  sel.value = preset || '';
}

function nextMRN(){
  let n = Number(localStorage.getItem('mrnCounter')||'0');
  while (true){
    n += 1;
    if(!state.encounters.some(e => (e.patient?.mrn||'') === String(n))) break;
  }
  localStorage.setItem('mrnCounter', String(n));
  return String(n);
}

function buildComplaintSelect(selId, otherId, blankFirst=true, preset=null){
  const sel=$(selId), other=$(otherId); if(!sel) return; sel.innerHTML='';
  if(blankFirst){
    const ph=document.createElement('option');
    ph.value=''; ph.text='(select…)'; ph.disabled=false; ph.selected=true;
    sel.appendChild(ph);
  }
  COMMON_CC.forEach(c=>{ const o=document.createElement('option'); o.value=c; o.text=c; sel.appendChild(o); });
  if(preset!==null && preset!==undefined){
    if(preset==='' && blankFirst){ sel.value=''; }
    else if(COMMON_CC.includes(preset)){ sel.value=preset; }
    else { sel.value='Other'; if(other){ other.style.display='inline-block'; other.value=preset; } }
  } else if(blankFirst){ sel.value=''; }
  const toggleOther=()=>{
    if(sel.value==='Other'){ if(other){ other.style.display='inline-block'; other.focus(); } }
    else { if(other){ other.style.display='none'; other.value=''; } }
  };
  sel.addEventListener('change', toggleOther); toggleOther();
}
function getComplaintValue(selId, otherId){
  const sel=$(selId), other=$(otherId);
  if(!sel) return '';
  if(sel.value==='Other') return (other?.value.trim()||'Other');
  return (sel.value||'').trim();
}

// -------- Progress / banner (provider only) --------
const STEP_LABELS=["Condition","Assessment","Gestalt","Recommendations","Disposition","Summary"];
let currentStep=0;
function renderProgress(){
  const wrap=$('#progressWrap'); if(!wrap) return; wrap.innerHTML='';
  if(state.user?.role!=='provider') return;
  const line=document.createElement('div'); line.className='progress';
  STEP_LABELS.forEach((label,i)=>{
    const s=document.createElement('div'); s.className='step';
    if(i<currentStep) s.classList.add('done');
    if(i===currentStep) s.classList.add('active');
    s.innerHTML=`<span class="dot"></span><span class="label">${label}</span>`;
    if(i<currentStep){ s.addEventListener('click',()=>goBackTo(i)); s.style.cursor='pointer'; }
    line.appendChild(s);
  });
  wrap.appendChild(line);
}
function setStepWorkflow(i){
  currentStep=i;
  const inWF=state.user?.role==='provider' && i>=0;
  if($('#progressWrap')) $('#progressWrap').style.display=inWF?'block':'none';
  if($('#patientBanner')) $('#patientBanner').style.display=(inWF && i>=0)?'flex':'none';
  if(inWF) updateBanner();
  renderProgress();
}
function goBackTo(i){
  if(i>=currentStep) return;
  const screens=['#conditionScreen','#assessmentScreen','#recScreen','#dispoScreen','#summaryScreen'];
  showOnly(screens[i]||'#providerDash'); setStepWorkflow(i);
}
function hideProgress(){ if($('#progressWrap')) $('#progressWrap').style.display='none'; if($('#patientBanner')) $('#patientBanner').style.display='none'; }
function updateBanner(){
  const enc=getCurrentEncounter();
  if(!enc) return;
  fillSnapshot(enc);
}

// -------- Auth --------
$('#loginBtn')?.addEventListener('click', ()=>{
  const u=$('#username').value.trim(), p=$('#password').value.trim();
  const found=demoUsers.find(x=>x.username===u && x.password===p);
  if(!found){ alert('Invalid credentials'); return; }
  state.user=found; sessionStorage.setItem('user', JSON.stringify(found));
  if($('#userRoleBadge')) $('#userRoleBadge').textContent=found.display;
  if(found.role==='admission'){ showOnly('#admissionDash'); hideProgress(); renderAdmissionList(); }
  if(found.role==='provider'){  showOnly('#providerDash');  hideProgress(); renderProviderList(); }
  if(found.role==='admin'){     showOnly('#adminDash');     hideProgress(); renderAdminReports(); }
});
$('#logoutBtn')?.addEventListener('click', ()=>{
  state.user=null; sessionStorage.clear();
  showOnly('#loginScreen'); hideProgress(); if($('#userRoleBadge')) $('#userRoleBadge').textContent='';
});

document.addEventListener('keydown', (e)=>{
  if(e.key==='Enter'){
    const loginScreen=document.querySelector('#loginScreen');
    if(loginScreen && loginScreen.classList.contains('active')){
      e.preventDefault();
      const btn=document.querySelector('#loginBtn');
      if(btn) btn.click();
    }
  }
});


// -------- Admission: search / create / modal / demographics --------
$('#admitSearchBtn')?.addEventListener('click', renderAdmissionSearch);
$('#admitSearchBox')?.addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); renderAdmissionSearch(); } });

function renderAdmissionSearch(){
  const q=$('#admitSearchBox').value.trim().toLowerCase();
  const tb=$('#admitSearchResults'); tb.innerHTML='';
  if(!q){
    tb.innerHTML='<tr><td colspan="4" class="muted">Type a name or MRN, then Search.</td></tr>';
    return;
  }
  // Group by (name|mrn)
  const map=new Map();
  state.encounters.forEach(e=>{
    const key=`${(e.patient?.name||'').toLowerCase()}|${(e.patient?.mrn||'')}`;
    if(!map.has(key)) map.set(key,[]);
    map.get(key).push(e);
  });
  const rows=[];
  map.forEach(arr=>{
    const name=arr[0]?.patient?.name||'—';
    const mrn =arr[0]?.patient?.mrn ||'—';
    const dob =arr[0]?.patient?.dob ||'';
    const last=arr.reduce((a,b)=>(!a||b.createdAt>a.createdAt)?b:a,null);
    rows.push({name,mrn,dob,last:last?.createdAt||null});
  });
  const filtered=rows.filter(r=> r.name.toLowerCase().includes(q) || r.mrn.toLowerCase().includes(q));
  if(!filtered.length){
    tb.innerHTML='<tr><td colspan="4" class="muted">No match. Use “Create New Patient / Encounter”.</td></tr>';
    return;
  }
  filtered.slice(0,25).forEach(r=>{
const tr=document.createElement('tr');
if(e.priority === 'Urgent'){
  tr.classList.add('urgent-row');
}

    tr.innerHTML=`<td>${r.name}</td><td>${r.mrn}</td><td>${r.last?new Date(r.last).toLocaleString():'—'}</td>
      <td class="row-actions"><button class="btn small" data-newenc="${r.mrn}" data-dob="${r.dob}" data-name="${r.name}">Start New Encounter</button></td>`;
    tb.appendChild(tr);
  });
}

document.addEventListener('click', (e)=>{
  const t=e.target;
  if(t && t.dataset && t.dataset.newenc){
    const {newenc:mrn, dob, name}=t.dataset;
    // Option A: only create encounter after Save. Seed modal and wait for user confirmation.
    state.pendingEncounterSeed = { mrn, dob, name };
    setCurrentEncounter(null);

    // Fill modal
    if($('#m_name')) $('#m_name').value=name;
    if($('#m_mrn'))  $('#m_mrn').value=mrn;
    if($('#m_dob'))  $('#m_dob').value=dob||'';
    if($('#m_admit'))$('#m_admit').value=nowLocalDT();
    if($('#m_room')) $('#m_room').value='';
    buildComplaintSelect('#m_cc1Sel','#m_cc1Other',true);
    buildComplaintSelect('#m_cc2Sel','#m_cc2Other',true);
    if($('#encounterModal')){
      $('#encounterModal').classList.add('show');
      $('#encounterModal').setAttribute('aria-hidden','false');
    }
  }
});

$('#m_cancel')?.addEventListener('click', ()=>{
  // Option A: do NOT create or delete encounters on cancel; simply close and return to intake.
  state.pendingEncounterSeed = null;
  setCurrentEncounter(null);
  if($('#encounterModal')){
    $('#encounterModal').classList.remove('show');
    $('#encounterModal').setAttribute('aria-hidden','true');
  }
  showOnly('#admissionDash'); hideProgress(); renderAdmissionList();
});

$('#m_save')?.addEventListener('click', ()=>{
  let enc=getCurrentEncounter();
  const cc1=getComplaintValue('#m_cc1Sel','#m_cc1Other');
  if(!cc1){ alert('Primary Chief Complaint is required.'); return; }

  // Determine admit datetime
  const admitVal = $('#m_admit')?.value || nowLocalDT();
  const admitIso = new Date(admitVal).toISOString();

  if(!enc){
    // Create a new encounter only when user explicitly saves
    const name = $('#m_name')?.value?.trim() || state.pendingEncounterSeed?.name || '';
    const mrn  = $('#m_mrn')?.value?.trim() || state.pendingEncounterSeed?.mrn  || '';
    const dob  = $('#m_dob')?.value        || state.pendingEncounterSeed?.dob  || '';
    const id   = (crypto.randomUUID?crypto.randomUUID():'enc_'+Date.now());
    enc = {
      encounterId:id,
      status:'active',
      createdAt:new Date().toISOString(),
      completedAt:null,
      dischargeAt:null,
      admittedAt:admitIso,
      patient:{ name, dob, sex:'', mrn },
      cc1:'',
      cc2:'',
      room:'',
      provider:null,
      condition:null,
      score:null,
      risk:null,
      recommendation:null,
      disposition:null,
      notes:null,
      followup:null,
      signature:null
    };
    state.encounters.unshift(enc);
    setCurrentEncounter(id);
  }

  enc.room = ($('#m_roomSel')? $('#m_roomSel').value : $('#m_room')?.value?.trim()) || '';
  enc.admittedAt = admitIso;
  enc.cc1 = cc1;
  enc.cc2 = getComplaintValue('#m_cc1Sel','#m_cc1Other');
  enc.vitals={
    sbp: ($('#v_sbp')?.value ? parseInt($('#v_sbp').value) : null),
    dbp: ($('#v_dbp')?.value ? parseInt($('#v_dbp').value) : null),
    hr: ($('#v_hr')?.value ? parseInt($('#v_hr').value) : null),
    rr: ($('#v_rr')?.value ? parseInt($('#v_rr').value) : null),
    spo2: ($('#v_spo2')?.value ? parseInt($('#v_spo2').value) : null),
    temp: ($('#v_temp')?.value ? parseFloat($('#v_temp').value) : null)
  };
  enc.cc2 = getComplaintValue('#m_cc2Sel','#m_cc2Other');
  enc.vitals={
    sbp: ($('#v_sbp')?.value ? parseInt($('#v_sbp').value) : null),
    dbp: ($('#v_dbp')?.value ? parseInt($('#v_dbp').value) : null),
    hr: ($('#v_hr')?.value ? parseInt($('#v_hr').value) : null),
    rr: ($('#v_rr')?.value ? parseInt($('#v_rr').value) : null),
    spo2: ($('#v_spo2')?.value ? parseInt($('#v_spo2').value) : null),
    temp: ($('#v_temp')?.value ? parseFloat($('#v_temp').value) : null)
  };
  state.pendingEncounterSeed = null;

  saveEncounters();
  if($('#encounterModal')){
    $('#encounterModal').classList.remove('show');
    $('#encounterModal').setAttribute('aria-hidden','true');
  }
  renderAdmissionList();
});

$('#admitNewBtn')?.addEventListener('click', ()=>{
  const id= (crypto.randomUUID?crypto.randomUUID():'enc_'+Date.now());
  const enc={ encounterId:id, status:'active', createdAt:new Date().toISOString(), completedAt:null, dischargeAt:null,
    admittedAt:new Date().toISOString(),
    patient:{name:'',dob:'',sex:'',mrn:''}, cc1:'', cc2:'', room:'',
    provider:null, condition:null, score:null, risk:null, recommendation:null,
    disposition:null, notes:null, followup:null, signature:null
  };
  state.encounters.unshift(enc); saveEncounters(); setCurrentEncounter(id);
  showOnly('#demoScreen'); hideProgress();
  buildComplaintSelect('#cc1Sel','#cc1Other',true);
  buildComplaintSelect('#cc2Sel','#cc2Other',true);
  if($('#pname'))  $('#pname').value='';
  if($('#dob'))    $('#dob').value='';
  if($('#mrn'))    $('#mrn').value='';
  if($('#room'))   $('#room').value='';
  if($('#pfname')) $('#pfname').value='';
  if($('#pmname')) $('#pmname').value='';
  if($('#plname')) $('#plname').value='';
  if($('#v_sbp'))  $('#v_sbp').value='';
  if($('#v_dbp'))  $('#v_dbp').value='';
  if($('#v_hr'))   $('#v_hr').value='';
  if($('#v_rr'))   $('#v_rr').value='';
  if($('#v_spo2')) $('#v_spo2').value='';
  if($('#v_temp')) $('#v_temp').value='';
  if($('#admNotes')) $('#admNotes').value='';
  // clear sex radios
  document.querySelectorAll('input[name="sex"]').forEach(r=>r.checked=false);
  // clear priority pills & hidden priority
  if($('#admPriority')) $('#admPriority').value='';
  document.querySelectorAll('#admPriorityGroup .priority-pill').forEach(btn=>{
    btn.classList.remove('active','low','med','high','critical');
  });
});
$('#genMrnBtn')?.addEventListener('click', ()=> { if($('#mrn')) $('#mrn').value=nextMRN(); });

$('#saveDemoBtn')?.addEventListener('click', (e)=>{
  e.preventDefault(); const enc=getCurrentEncounter(); if(!enc) return;
  const form = $('#demoForm');
  if(form && !form.reportValidity()){
    // browser will highlight required fields (first/last, DOB, etc.)
    return;
  }
  const cc1=getComplaintValue('#cc1Sel','#cc1Other');
  if(!cc1){ alert('Primary Chief Complaint is required.'); return; }
  const fn=($('#pfname')?.value||'').trim();
  const mn=($('#pmname')?.value||'').trim();
  const ln=($('#plname')?.value||'').trim();
  const parts=[fn,mn,ln].filter(Boolean);
  $('#pname').value=parts.join(' ');
  enc.patient.name=$('#pname').value.trim();
  enc.patient.dob=$('#dob').value;
  const sexEl = document.querySelector('input[name="sex"]:checked');
  if(!sexEl){
    alert('Sex is required before saving.');
    return;
  }
  enc.patient.sex = sexEl.value;
  enc.patient.mrn=$('#mrn').value.trim()||nextMRN();
  enc.patient.photoUrl = demoPhotoUrlForPatient(enc.patient);
  enc.room=($('#roomSel')? $('#roomSel').value : $('#room')?.value?.trim()) || '';
  enc.cc1=cc1;
  enc.cc2=getComplaintValue('#cc2Sel','#cc2Other');
  enc.vitals={
    sbp: ($('#v_sbp')?.value ? parseInt($('#v_sbp').value) : null),
    dbp: ($('#v_dbp')?.value ? parseInt($('#v_dbp').value) : null),
    hr: ($('#v_hr')?.value ? parseInt($('#v_hr').value) : null),
    rr: ($('#v_rr')?.value ? parseInt($('#v_rr').value) : null),
    spo2: ($('#v_spo2')?.value ? parseInt($('#v_spo2').value) : null),
    temp: ($('#v_temp')?.value ? parseFloat($('#v_temp').value) : null)
  };
  enc.riskFactors={
    cancer: !!$('#rfCancer')?.checked,
    priorVTE: !!$('#rfVTE')?.checked,
    heartDisease: !!$('#rfHeart')?.checked,
    diabetes: !!$('#rfDiabetes')?.checked,
    copd: !!$('#rfCOPD')?.checked,
    strokeTIA: !!$('#rfStrokeTIA')?.checked,
    renal: !!$('#rfRenal')?.checked,
    liver: !!$('#rfLiver')?.checked,
    anticoagulant: !!$('#rfAnticoag')?.checked,
    hormone: !!$('#rfHormone')?.checked,
    smoker: !!$('#rfSmoker')?.checked,
    recentSurgery: !!$('#rfRecentSurgery')?.checked,
    immobilization: !!$('#rfImmobilization')?.checked,
    longTravel: !!$('#rfLongTravel')?.checked,
    pregnancy: !!$('#rfPregnancy')?.checked
  };
	enc.priority = $('#admPriority')?.value || 'Low';
  enc.admNotes = ($('#admNotes')?.value||'').trim();
  enc.admittedAt= enc.admittedAt || new Date().toISOString();
  saveEncounters(); renderAdmissionList(); showOnly('#admissionDash'); hideProgress();
});
$('#cancelDemoBtn')?.addEventListener('click', ()=>{ showOnly('#admissionDash'); hideProgress(); renderAdmissionList(); });

$('#admitHideDischarged')?.addEventListener('change', renderAdmissionList);

function renderAdmissionList(){
  const tb=$('#admissionList'); if(!tb) return;
  tb.innerHTML='';

  const from = $('#admitFrom')?.value ? new Date($('#admitFrom').value) : null;
  const to   = $('#admitTo')?.value   ? new Date($('#admitTo').value)   : null;

  let data = state.encounters.slice();

  // Optional date range filter (if date inputs exist)
  if (from || to){
    data = data.filter(e=>{
      const dt = new Date(e.admittedAt || e.createdAt);
      if (from && dt < from) return false;
      if (to) {
        const end = new Date(to); end.setHours(23,59,59,999);
        if (dt > end) return false;
      }
      return true;
    });
  }

  // Optional hide discharged toggle
  const hideDisc = $('#admitHideDischarged')?.checked ?? false;
  if(hideDisc){
    data = data.filter(e => e.status !== 'completed');
  }

  data.slice(0,50).forEach(enc=>{
const tr=document.createElement('tr');
if(e.priority === 'Urgent'){
  tr.classList.add('urgent-row');
}


    const vitals = enc.vitals || {};
    const hasVitals = Object.values(vitals).some(v => v !== null && v !== undefined && v !== '');
    const risks = enc.riskFactors || {};
    const hasRisk = Object.values(risks).some(v => !!v);
    const notesText = (enc.notes || '').trim();
    const hasNotes = notesText.length > 0;

    const detailHtml = `<div class="adm-optional-flags">
      <span class="flag ${hasVitals ? 'on' : 'off'}">Vitals ${hasVitals ? '✔' : '—'}</span>
      <span class="flag ${hasRisk ? 'on' : 'off'}">History ${hasRisk ? '✔' : '—'}</span>
      <span class="flag ${hasNotes ? 'on' : 'off'}">Notes ${hasNotes ? '✔' : '—'}</span>
    </div>`;

    tr.innerHTML=`<td>${enc.admittedAt?new Date(enc.admittedAt).toLocaleString():new Date(enc.createdAt).toLocaleString()}</td>
      <td>${enc.patient?.name||'—'}</td><td>${enc.patient?.mrn||'—'}</td><td>${enc.status}</td><td>${enc.room||''}</td>
      <td>${detailHtml}</td>
      <td class="row-actions">
        <button class="btn outline small" data-edit="${enc.encounterId}">Edit</button>
        <button class="btn outline small" data-discharge="${enc.encounterId}">Discharge</button>
      </td>`;
    tb.appendChild(tr);
  });
}

document.addEventListener('click', (e)=>{
  const t=e.target;
  if(t && t.dataset && t.dataset.edit){
    const id=t.dataset.edit; setCurrentEncounter(id);
    const enc=getCurrentEncounter(); if(!enc) return;
    buildComplaintSelect('#cc1Sel','#cc1Other',true,enc.cc1);
    buildComplaintSelect('#cc2Sel','#cc2Other',true,enc.cc2);
  enc.vitals={
    sbp: ($('#v_sbp')?.value ? parseInt($('#v_sbp').value) : null),
    dbp: ($('#v_dbp')?.value ? parseInt($('#v_dbp').value) : null),
    hr: ($('#v_hr')?.value ? parseInt($('#v_hr').value) : null),
    rr: ($('#v_rr')?.value ? parseInt($('#v_rr').value) : null),
    spo2: ($('#v_spo2')?.value ? parseInt($('#v_spo2').value) : null),
    temp: ($('#v_temp')?.value ? parseFloat($('#v_temp').value) : null)
  };
    if($('#pname')) $('#pname').value=enc.patient?.name||'';
    if($('#dob'))   $('#dob').value=enc.patient?.dob||'';
    if($('#sex'))   $('#sex').value=enc.patient?.sex||'Male';
    if($('#mrn'))   $('#mrn').value=enc.patient?.mrn||'';
    if($('#room'))  $('#room').value=enc.room||'';
    showOnly('#demoScreen'); hideProgress();
  }
  if(t && t.dataset && t.dataset.discharge){
    const id=t.dataset.discharge; const enc=state.encounters.find(x=>x.encounterId===id);
    if(enc){
      state.pendingDischargeId = id;
      // Initialize discharge modal fields
      const dtInput = $('#dischargeDate');
      if(dtInput){ dtInput.value = nowLocalDT(); }
      const reasonSel = $('#dischargeReason');
      if(reasonSel){ reasonSel.value=''; }
      const notesArea = $('#dischargeNotes');
      if(notesArea){ /* leave existing notes if any */ if(!notesArea.value) notesArea.value = enc.notes || ''; }
      if($('#dischargeModal')){
        $('#dischargeModal').classList.add('show');
        $('#dischargeModal').setAttribute('aria-hidden','false');
      }
    }
  }
});

// Discharge modal handlers (used by Admission + Provider flows)
$('#dischargeCancelBtn')?.addEventListener('click', ()=>{
  state.pendingDischargeId = null;
  if($('#dischargeModal')){
    $('#dischargeModal').classList.remove('show');
    $('#dischargeModal').setAttribute('aria-hidden','true');
  }
});

$('#dischargeConfirmBtn')?.addEventListener('click', ()=>{
  const id = state.pendingDischargeId;
  const enc = state.encounters.find(e=>e.encounterId===id);
  if(!enc){
    // Nothing to discharge
    if($('#dischargeModal')){
      $('#dischargeModal').classList.remove('show');
      $('#dischargeModal').setAttribute('aria-hidden','true');
    }
    return;
  }
  const dtVal = $('#dischargeDate')?.value || nowLocalDT();
  const reason = $('#dischargeReason')?.value || '';
  const notes = $('#dischargeNotes')?.value?.trim() || '';

  const iso = new Date(dtVal).toISOString();
  enc.completedAt = iso;
  enc.dischargeAt = iso;
  enc.status = 'completed';
  if(reason){ enc.disposition = reason; }
  if(notes){ enc.notes = notes; }

  state.pendingDischargeId = null;
  saveEncounters();
  renderAdmissionList();
  renderProviderList?.();

  if($('#dischargeModal')){
    $('#dischargeModal').classList.remove('show');
    $('#dischargeModal').setAttribute('aria-hidden','true');
  }
});

// -------- Provider list --------
$('#searchBtn')?.addEventListener('click', renderProviderList);
$('#searchBox')?.addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); renderProviderList(); }});
$('#showActive')?.addEventListener('change', renderProviderList);
function renderProviderList(){
  const tb=$('#providerList'); if(!tb) return;
  const q=$('#searchBox').value.trim().toLowerCase();
  const showA=$('#showActive')?.checked ?? true;
  tb.innerHTML='';
  let data=state.encounters;
  if(q){ data=data.filter(e=>(e.patient?.name||'').toLowerCase().includes(q)||(e.patient?.mrn||'').toLowerCase().includes(q)); }
  data=data.filter(e=> showA ? e.status==='active' : true);
  data.slice(0,50).forEach(e=>{
    const tr=document.createElement('tr');
if(e.priority === 'Urgent'){
  tr.classList.add('urgent-row');
}

    tr.innerHTML=`<td>${e.admittedAt?new Date(e.admittedAt).toLocaleString():new Date(e.createdAt).toLocaleString()}</td>
      <td>${e.patient?.name||'—'}</td><td>${e.patient?.mrn||'—'}</td><td>${e.status}</td><td>${e.cc1||'—'}</td><td>${e.room||''}</td>
      <td><button class="btn small" data-open="${e.encounterId}">${e.status==='completed'?'View':'Open'}</button></td>`;
    tb.appendChild(tr);
  });
}

document.addEventListener('click', (e)=>{
  const t=e.target;
  if(t && t.dataset && t.dataset.open){
    const id=t.dataset.open; setCurrentEncounter(id);
    const enc=getCurrentEncounter();
    if($('#decision'))  $('#decision').selectedIndex=0;
    if($('#notes'))     $('#notes').value='';
    if($('#followup'))  $('#followup').value='';
    if($('#signature')) $('#signature').value='';
    if(enc.status==='completed'){
      loadModule(enc.condition||'');
      populateAssessmentFromStored(enc, true);
      fillRecommendationForStored(enc);
      prepareDispoFromStored(enc, true);
      showOnly('#summaryScreen'); setStepWorkflow(5); buildSummary();
    }else{
      showOnly('#conditionScreen'); setStepWorkflow(0);
      highlightConditionForEncounter(enc);
    }
  }
});

function populateAssessmentFromStored(enc, readonly=false){
  if(readonly){
    $$('#questionForm input, #questionForm select, #calcBtn, #assessBackBtn').forEach(el=>{ if(el) el.disabled=true; });
  }
}
function fillRecommendationForStored(enc){
  const spec=(state.scores||[]).find(s=>s.code===(enc.condition||''))||{displayName_en:enc.condition||'Module'};
  if($('#scoreValue')) $('#scoreValue').textContent=enc.score??'—';
  if($('#scoreLabel')) $('#scoreLabel').textContent=spec.displayName_en||spec.code;
  const interp=enc.risk||'';
  if($('#riskValue')) $('#riskValue').textContent=(interp||'—').split('—')[0].trim();
  if($('#riskDesc'))  $('#riskDesc').textContent=(interp||'').split('—')[1]?.trim()||'';
  const text=recommendText(enc.condition||'', enc.score??0);
  if($('#recommendText')) $('#recommendText').textContent=text.recommendation||'';
  if(text.caution){ if($('#cautionPanel')) $('#cautionPanel').style.display='block'; if($('#cautionText')) $('#cautionText').textContent=text.caution; } else { if($('#cautionPanel')) $('#cautionPanel').style.display='none'; }
}
function setupSignaturePad(){
  const canvas = $('#signaturePad');
  if(!canvas) return;
  if(canvas.dataset.bound==='1') return;
  canvas.dataset.bound='1';
  sigCanvas = canvas;
  sigCtx = canvas.getContext('2d');
  sigCtx.lineWidth = 2;
  sigCtx.lineCap = 'round';
  const getPos = (e)=>{
    const rect = canvas.getBoundingClientRect();
    if(e.touches && e.touches.length){
      return {x:e.touches[0].clientX-rect.left, y:e.touches[0].clientY-rect.top};
    }
    return {x:e.clientX-rect.left, y:e.clientY-rect.top};
  };
  const start = (e)=>{ e.preventDefault(); sigDrawing=true; const p=getPos(e); sigRect=canvas.getBoundingClientRect(); sigLastX=p.x; sigLastY=p.y; };
  const move  = (e)=>{ if(!sigDrawing) return; e.preventDefault(); const p=getPos(e); sigCtx.beginPath(); sigCtx.moveTo(sigLastX, sigLastY); sigCtx.lineTo(p.x,p.y); sigCtx.stroke(); sigLastX=p.x; sigLastY=p.y; };
  const end   = (e)=>{ if(!sigDrawing) return; e.preventDefault(); sigDrawing=false; };
  let sigLastX=0, sigLastY=0;
  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, {passive:false});
  canvas.addEventListener('touchmove',  move,  {passive:false});
  canvas.addEventListener('touchend',   end,   {passive:false});
  $('#sigClearBtn')?.addEventListener('click', ()=>{ sigCtx.clearRect(0,0,canvas.width,canvas.height); if($('#signature')) $('#signature').value=''; });
}

function prepareDispoFromStored(enc, readonly=false){
  const code=enc.condition||''; const sel=$('#decision'); if(sel) sel.innerHTML='';
  (moduleDispo[code]||[]).forEach(opt=>{ const o=document.createElement('option'); o.value=opt; o.text=opt; sel?.appendChild(o); });
  if($('#decision')) $('#decision').value=enc.disposition||'';
  if($('#notes'))    $('#notes').value=enc.notes||'';
  if($('#followup')) $('#followup').value=enc.followup||'';
  if($('#signature'))$('#signature').value=enc.signature||'';
  const spec=(state.scores||[]).find(s=>s.code===code)||{displayName_en:code};
  if($('#dispoScoreBadge')) $('#dispoScoreBadge').textContent=`Score: ${enc.score??'—'}`;
  if($('#dispoRecBadge'))  $('#dispoRecBadge').textContent=`Recommendation: ${(recommendText(code, enc.score??0).recommendation||'—')}`;
  if($('#dispoMeta'))      $('#dispoMeta').textContent=`Module: ${spec.displayName_en}`;
  if(readonly){
    $$('#dispoForm select, #dispoForm textarea, #dispoForm input, #saveDispoBtn, #dispoBackBtn').forEach(el=>{ if(el) el.disabled=true; });
  }
}

// -------- Modules & assessment --------
(async function loadScores(){
  try{ const r=await fetch('scores.json'); state.scores=await r.json(); }
  catch{ state.scores=builtinScores; }
})();



// Suggested module highlighting based on primary chief complaint
function recommendModuleForCC(cc){
  if(!cc) return null;
  const t = cc.toLowerCase();

  // Chest pain / ACS
  if(t.includes('chest pain') || t.includes('pressure') || t.includes('tightness')){
    return 'HEART'; // primary default; TIMI/EDACS available as alternatives
  }

  // Shortness of breath / dyspnea / pleuritic pain
  if(t.includes('shortness of breath') || t.includes('dyspnea') || t.includes('sob')){
    return 'sPESI'; // PE-focused, with CURB-65 / NEWS2 / MEWS also available
  }

  // Palpitations / atrial fibrillation
  if(t.includes('palpit') || t.includes('fast heart') || t.includes('atrial fibrillation') || t.includes('afib')){
    return 'CHA2DS2-VASc';
  }

  // Syncope / near-syncope
  if(t.includes('syncope') || t.includes('passed out') || t.includes('faint')){
    return 'CSRS';
  }

  // Stroke-like symptoms
  if(t.includes('weakness') || t.includes('facial droop') || t.includes('slurred speech') || t.includes('stroke')){
    return 'NIHSS';
  }

  // Abdominal pain
  if(t.includes('abdominal pain') || t.includes('rlq') || t.includes('right lower quadrant') || t.includes('appendicitis')){
    return 'Alvarado';
  }

  // Trauma
  if(t.includes('trauma') || t.includes('fall') || t.includes('motor vehicle') || t.includes('mvc')){
    return 'RTS';
  }

  return null;
}


// ---- Score choice guidance (pros/cons) for multi-score chief complaints ----
// Used to explain *why* you might pick one validated score over another when multiple apply.
const SCORE_CHOICE_GUIDE = {
  chest_pain: {
    HEART: {
      bestUse: "Rapid ED risk stratification for undifferentiated chest pain to support discharge vs observation vs admission.",
      pros: [
        "ED-friendly and quick; aligns well with disposition decisions.",
        "Good short-term MACE risk framing when troponin timing/assay is appropriate."
      ],
      cons: [
        "History component is subjective and can vary by clinician.",
        "Requires context for troponin timing/assay; not a cath-lab activation tool."
      ],
      caution: "Do not use to down-triage obviously high-risk ACS (ongoing ischemic pain, dynamic ECG changes, hemodynamic instability)."
    },
    EDACS: {
      bestUse: "Alternative ED chest pain rule-out strategy, especially when using EDACS-based accelerated diagnostic pathways.",
      pros: [
        "Designed for ED chest pain evaluation and rapid rule-out pathways.",
        "More structured history elements than purely gestalt-driven tools."
      ],
      cons: [
        "Depends on pathway adherence (ECG/troponin timing); may not match every site's protocol.",
        "Not intended to replace clinician judgment in high-risk presentations."
      ],
      caution: "Avoid using as a sole discharge gate in patients with concerning ECG changes or unstable vital signs."
    },
    TIMI: {
      bestUse: "Risk framing in suspected UA/NSTEMI when considering intensity of ACS management and early invasive strategy.",
      pros: [
        "Simple checklist; familiar to cardiology.",
        "Useful in higher-likelihood ACS populations."
      ],
      cons: [
        "Less suited for low-risk 'rule-out' chest pain compared with ED-focused scores.",
        "Can be less discriminative in undifferentiated ED chest pain."
      ],
      caution: "Best used when UA/NSTEMI is already reasonably suspected; not ideal for vague chest pain disposition alone."
    },
    GRACE: {
      bestUse: "Prognostic mortality risk stratification in suspected/confirmed ACS (often more inpatient-focused).",
      pros: [
        "Strong for mortality prediction and severity/prognosis framing.",
        "More objective inputs (vitals/labs) reduce subjectivity."
      ],
      cons: [
        "More inputs and slower to complete than HEART/EDACS.",
        "Not optimized as a low-risk ED discharge tool."
      ],
      caution: "Use primarily when ACS is being treated/admitted and prognosis guidance is desired."
    }
  },

  pe_sob: {
    Geneva: {
      bestUse: "Objective pretest probability for suspected PE when you want less reliance on clinical gestalt.",
      pros: [
        "More objective variable set than gestalt-based alternatives.",
        "Helpful for standardizing PE workups across clinicians."
      ],
      cons: [
        "Still requires strict pathway use with D-dimer/imaging.",
        "Not a severity score; it guides testing probability."
      ],
      caution: "Do not use as a severity/disposition tool for confirmed PE—pair with a validated severity score when PE is diagnosed."
    },
    sPESI: {
      bestUse: "Severity risk stratification in confirmed or strongly suspected PE to help frame outpatient vs inpatient management risk.",
      pros: [
        "Fast, binary-style risk assessment for 30-day mortality risk.",
        "Objective and easy to calculate."
      ],
      cons: [
        "Not a diagnostic pretest tool for 'Does the patient have PE?'.",
        "Does not replace clinical judgment for high-risk features (shock, hypoxia, RV strain)."
      ],
      caution: "Use after PE is confirmed or when PE is the working diagnosis; not as the initial rule-out pathway."
    },
    NEWS2: {
      bestUse: "Early warning score for physiologic deterioration in dyspnea/respiratory complaints (broad differential).",
      pros: [
        "Captures evolving clinical deterioration risk across many conditions.",
        "More sensitive to changes in vitals than single-threshold rules."
      ],
      cons: [
        "Not disease-specific; does not diagnose PE/pneumonia/CHF, etc.",
        "May trigger higher acuity pathways even when cause is benign."
      ],
      caution: "Use to escalate monitoring/urgency—not to pick a specific diagnosis module."
    },
    MEWS: {
      bestUse: "Simpler early warning alternative to NEWS2 when fewer inputs or faster workflow is needed.",
      pros: [
        "Quick and straightforward; good for rapid risk flagging.",
        "Works across many undifferentiated ED presentations."
      ],
      cons: [
        "Less granular than NEWS2 in some respiratory scenarios.",
        "Not diagnostic or condition-specific."
      ],
      caution: "Use for deterioration risk flagging only; combine with condition-specific evaluation."
    },
    CURB65: {
      bestUse: "Severity and disposition framing in suspected community-acquired pneumonia (CAP).",
      pros: [
        "Simple and widely used; supports admit vs outpatient decisions.",
        "Pairs naturally with CAP pathways."
      ],
      cons: [
        "Not intended for PE diagnosis; only use when pneumonia is suspected.",
        "May miss social factors or nuanced hypoxia severity."
      ],
      caution: "Reserve for pneumonia/CAP suspicion; do not apply broadly to all dyspnea."
    }
  },

  sepsis_infection: {
    qSOFA: {
      bestUse: "Rapid bedside risk flag for poor outcomes in suspected infection (especially outside ICU settings).",
      pros: [
        "Very fast; no labs required.",
        "Good as a 'high-risk' alert when positive."
      ],
      cons: [
        "Not sensitive—can miss early sepsis.",
        "Not a rule-out tool."
      ],
      caution: "Never use qSOFA to exclude sepsis; treat it as a risk flag only."
    },
    SIRS: {
      bestUse: "Early, sensitive screen for systemic inflammatory response that may indicate infection-related risk.",
      pros: [
        "More sensitive than qSOFA for early detection.",
        "Familiar and simple thresholds."
      ],
      cons: [
        "Low specificity; many false positives.",
        "Not equivalent to sepsis diagnosis."
      ],
      caution: "Use as an early screen, then apply clinical assessment and organ dysfunction evaluation."
    },
    NEWS2: {
      bestUse: "Physiologic deterioration score for infection/possible sepsis to guide urgency and monitoring.",
      pros: [
        "Strong for capturing deterioration risk using vitals trends.",
        "Useful for escalation decisions and reassessment cadence."
      ],
      cons: [
        "Not infection-specific; can be elevated for non-infectious causes.",
        "Does not define sepsis by itself."
      ],
      caution: "Use to escalate care/monitoring; combine with infection workup and organ dysfunction assessment."
    },
    MEWS: {
      bestUse: "Simplified early warning score when NEWS2 is not used locally or fewer inputs are available.",
      pros: [
        "Fast deterioration risk snapshot.",
        "Broad utility in ED/inpatient settings."
      ],
      cons: [
        "Less granular than NEWS2 in some settings.",
        "Not diagnostic."
      ],
      caution: "Use for risk flagging; not a sepsis diagnosis tool."
    }
  },

  stroke_like: {
    NIHSS: {
      bestUse: "Neurologic deficit severity scoring in suspected acute stroke; supports treatment discussions and trending.",
      pros: [
        "Standardized severity grading; useful for monitoring changes.",
        "Communicates stroke severity clearly across teams."
      ],
      cons: [
        "Requires training for consistent scoring.",
        "Not a TIA rule-out tool."
      ],
      caution: "Do not use alone to decide discharge; combine with imaging, timing, and etiologic assessment."
    },
    FASTED: {
      bestUse: "Prehospital/rapid stroke screening and large-vessel-occlusion (LVO) suspicion support.",
      pros: [
        "Quick and focused; useful for triage and activation workflows.",
        "Supports early LVO suspicion when severe findings present."
      ],
      cons: [
        "Screening tool, not a full severity score.",
        "Can miss posterior circulation strokes or atypical symptoms."
      ],
      caution: "Use for rapid triage; confirm with full neuro exam, imaging, and stroke team protocols."
    },
    CPSS: {
      bestUse: "Very rapid stroke screening (face/arm/speech) to support early recognition.",
      pros: [
        "Extremely fast and easy; good for initial recognition.",
        "Minimal training burden."
      ],
      cons: [
        "Coarse; does not grade severity well.",
        "Not sufficient for disposition or thrombolysis decisions."
      ],
      caution: "If positive or concerning symptoms exist, proceed with full stroke pathway and imaging."
    }
  },

  syncope: {
    CSRS: {
      bestUse: "ED syncope risk stratification for short-term serious outcomes to guide discharge vs observation vs admission.",
      pros: [
        "Designed for ED syncope evaluation and near-term outcome prediction.",
        "Supports disposition and follow-up planning."
      ],
      cons: [
        "Requires consistent definitions and inputs.",
        "Not ideal when another acute diagnosis dominates the presentation (e.g., massive GI bleed, sepsis)."
      ],
      caution: "Do not let a score override red flags (abnormal ECG, persistent hypotension, ongoing bleeding, significant comorbidity)."
    }
  },

  appendicitis: {
    Alvarado: {
      bestUse: "Quick appendicitis risk stratification in classic presentations; supports imaging vs observation decisions.",
      pros: [
        "Simple and fast; common teaching tool.",
        "Useful as a structured checklist in suspected appendicitis."
      ],
      cons: [
        "Less reliable in atypical cases and some populations.",
        "Should not replace imaging/clinical judgment when concern is high."
      ],
      caution: "Avoid using as a sole discharge gate in atypical presentations or when high-risk features exist."
    },
    AIR: {
      bestUse: "Appendicitis risk stratification emphasizing objective inflammatory response (labs + exam).",
      pros: [
        "More objective weighting of inflammatory markers.",
        "Can improve discrimination when labs are available."
      ],
      cons: [
        "Requires labs; slightly more complex.",
        "Not a replacement for imaging when diagnosis remains uncertain."
      ],
      caution: "Use to guide next steps (imaging/obs), not as a definitive diagnosis rule."
    }
  },

  trauma: {
    GCS: {
      bestUse: "Neurologic status assessment in trauma/altered mental status; trending over time is key.",
      pros: [
        "Standard communication tool across ED/trauma/ICU.",
        "Useful for airway/trauma activation considerations."
      ],
      cons: [
        "Can be confounded by intoxication, sedation, or language barriers.",
        "Not a full trauma severity tool by itself."
      ],
      caution: "Interpret in clinical context; consider confounders and reassess frequently."
    },
    RTS: {
      bestUse: "Physiologic trauma severity score (often for triage/trauma systems and outcome prediction).",
      pros: [
        "Combines key physiologic variables into a severity estimate.",
        "Helpful for trauma triage and communication."
      ],
      cons: [
        "Not intended for minor trauma rule-outs.",
        "Requires accurate vitals and GCS."
      ],
      caution: "Use for significant trauma evaluation/triage; not needed for minor isolated injuries."
    }
  },

  dvt: {
    Wells_DVT: {
      bestUse: "Pretest probability for suspected lower-extremity DVT to guide D-dimer vs ultrasound pathways.",
      pros: [
        "Common pathway integration with D-dimer/ultrasound.",
        "Simple structured approach to avoid unnecessary imaging."
      ],
      cons: [
        "Includes subjective elements (alternative diagnosis).",
        "Not a PE score; distinct pathway from PE evaluation."
      ],
      caution: "Follow your local D-dimer/ultrasound algorithm; do not use as a severity/disposition tool."
    }
  }
};

// Map free-text chief complaints to a SCORE_CHOICE_GUIDE context key
function inferGuideContextFromCC(ccText){
  const t = String(ccText||'').trim().toLowerCase();
  if(!t) return null;

  // Chest pain / ACS
  if(t.includes('chest pain') || t.includes('pressure') || t.includes('tightness')) return 'chest_pain';

  // SOB / dyspnea / pleuritic (PE/CAP/general deterioration)
  if(t.includes('shortness of breath') || t.includes('dyspnea') || t.includes('sob') || t.includes('pleuritic')) return 'pe_sob';

  // Infection / fever / sepsis
  if(t.includes('fever') || t.includes('sepsis') || t.includes('infection') || t.includes('chills')) return 'sepsis_infection';

  // Stroke / neuro deficit / weakness
  if(t.includes('stroke') || t.includes('tia') || t.includes('weakness') || t.includes('slurred') || t.includes('facial droop')) return 'stroke_like';

  // Syncope
  if(t.includes('syncope') || t.includes('faint')) return 'syncope';

  // Appendicitis / RLQ pain
  if(t.includes('append') || t.includes('rlq') || (t.includes('abdominal') && t.includes('pain'))) return 'appendicitis';

  // Trauma / head injury
  if(t.includes('trauma') || t.includes('fall') || t.includes('head injury') || t.includes('motor') || t.includes('mvc')) return 'trauma';

  // DVT
  if(t.includes('leg swelling') || t.includes('dvt') || t.includes('calf') || t.includes('unilateral')) return 'dvt';

  return null;
}

function getGuideForScore(code, contextKey){
  if(!code || !contextKey) return null;
  const ctx = SCORE_CHOICE_GUIDE[contextKey];
  if(!ctx) return null;
  return ctx[String(code)] || null;
}

// Render the "Why choose this score?" Pros/Cons panel on the Assessment page.
function renderScoreChoicePanel(moduleCode){
  const panel = document.querySelector('#scoreChoicePanel');
  const body  = document.querySelector('#scoreChoiceBody');
  const tgl   = document.querySelector('#scoreChoiceToggle');
  const txt   = document.querySelector('#scoreChoiceToggleText');
  if(!panel || !body || !tgl || !txt){ return; }

  // Default hidden
  panel.style.display = 'none';
  body.style.display  = 'none';
  tgl.setAttribute('aria-expanded', 'false');

  const enc = getCurrentEncounter();
  const ccText = (enc?.cc1 || enc?.cc2 || '').trim();
  const contextKey = inferGuideContextFromCC(ccText);
  if(!contextKey) return;

  const ctx = SCORE_CHOICE_GUIDE[contextKey];
  if(!ctx) return;

  // Only show for multi-score contexts
  const scoreKeys = Object.keys(ctx || {});
  if(scoreKeys.length < 2) return;

  const guide = getGuideForScore(moduleCode, contextKey);
  if(!guide) return;

  // Title text reflects the selected score/module
  const displayName = (state.scores || []).find(s=>s.code===moduleCode)?.displayName_en || moduleCode;
  txt.textContent = `Why choose ${displayName} for this patient?`;

  const section = (label, items, isList=true) => {
    if(!items || (Array.isArray(items) && items.length===0)) return '';
    const val = Array.isArray(items) ? items : [String(items)];
    if(isList){
      return `<div class="sc-section"><div class="sc-label">${label}</div><ul>${val.map(v=>`<li>${escapeHtml(v)}</li>`).join('')}</ul></div>`;
    }
    return `<div class="sc-section"><div class="sc-label">${label}</div><div>${escapeHtml(val[0])}</div></div>`;
  };

  const cautionHtml = guide.caution ?
    `<div class="sc-caution"><div class="sc-label">Use caution / consider alternatives if:</div><div>${escapeHtml(guide.caution)}</div></div>`
    : '';

  body.innerHTML =
    section('Best for:', guide.bestUse, false) +
    section('Advantages:', guide.pros, true) +
    section('Limitations:', guide.cons, true) +
    cautionHtml;

  panel.style.display = '';
}

// Basic HTML escaping for dynamic strings.
function escapeHtml(s){
  return String(s??'')
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'",'&#39;');
}






// Chief complaint → scoring method map (generated from matrix)
const ccScoringMap = {
  "Chest Pain": [
    { code: "HEART", name: "HEART Score (Chest Pain Risk Stratification)", reason: "Used for suspected ACS risk stratification." },
    { code: "TIMI", name: "TIMI Score (ACS)", reason: "Used for suspected ACS risk stratification." },
    { code: "GRACE", name: "GRACE Risk Score (ACS, simplified)", reason: "Used for suspected ACS risk stratification." }
  ],
  "Shortness of Breath / Dyspnea": [
    { code: "sPESI", name: "Simplified PESI (Pulmonary Embolism Severity Index)", reason: "Depends on suspected cause: PE, pneumonia, etc." },
    { code: "CURB65", name: "CURB-65 (Community-Acquired Pneumonia Severity)", reason: "Depends on suspected cause: PE, pneumonia, etc." },
    { code: "Wells_DVT", name: "Wells Score (DVT)", reason: "Depends on suspected cause: PE, pneumonia, etc." }
  ],
  "Fever / Infectious Symptoms": [
    { code: "qSOFA", name: "qSOFA (Sepsis)", reason: "Used when sepsis is suspected." },
    { code: "SIRS", name: "SIRS Criteria", reason: "Used when sepsis is suspected." }
  ],
  "Cough": [
    { code: "CURB65", name: "CURB-65 (Community-Acquired Pneumonia Severity)", reason: "When pneumonia or respiratory compromise suspected." },
    { code: "NEWS2", name: "NEWS2 (Early Warning Score)", reason: "When pneumonia or respiratory compromise suspected." }
  ],
  "Syncope / Fainting": [
    { code: "CSRS", name: "Canadian Syncope Risk Score (simplified)", reason: "Widely validated." }
  ],
  "Trauma / Injury": [
    { code: "RTS", name: "Revised Trauma Score (simplified)", reason: "Trauma-specific scoring." },
    { code: "GCS", name: "Glasgow Coma Scale (category-based placeholder)", reason: "Trauma-specific scoring." }
  ],
  "Generalized Weakness / Malaise": [
    { code: "NEWS2", name: "NEWS2 (Early Warning Score)", reason: "General early-warning scores used when patient appears systemically ill." },
    { code: "MEWS", name: "Modified Early Warning Score (MEWS)", reason: "General early-warning scores used when patient appears systemically ill." }
  ]
};


function getSuggestedModulesForEncounter(enc){
  enc = enc || getCurrentEncounter();
  if(!enc) return { usedCcType:null, usedCc:'', list:[] };

  const primaryRaw = (enc.cc1 || '');
  const secondaryRaw = (enc.cc2 || '');

  const primary = primaryRaw.trim().toLowerCase();
  const secondary = secondaryRaw.trim().toLowerCase();

  // normalize ccScoringMap keys
  const normalizedMap = {};
  for (const key in ccScoringMap){
    const norm = key.trim().toLowerCase();
    normalizedMap[norm] = ccScoringMap[key];
  }

  if(primary && normalizedMap[primary]){
    return { usedCcType:'primary', usedCc:primaryRaw.trim(), list:normalizedMap[primary] };
  }
  if(secondary && normalizedMap[secondary]){
    return { usedCcType:'secondary', usedCc:secondaryRaw.trim(), list:normalizedMap[secondary] };
  }

  // fallback (free-text heuristics)
  const fallback = recommendModuleForCC(primaryRaw || secondaryRaw || '');
  if(fallback){
    const pool = (state.scores||builtinScores||[]);
    const spec = pool.find(s=>s.code===fallback) || {code:fallback, displayName_en:fallback};
    return {
      usedCcType:'fallback',
      usedCc:(primaryRaw||secondaryRaw||'').trim(),
      list:[{ code:String(fallback), name:(spec.displayName_en||spec.code), reason:'Suggested based on chief complaint text.' }]
    };
  }

  return { usedCcType:null, usedCc:primaryRaw.trim(), list:[] };
}


function renderScoreSuggestions(enc){
  const panel = $('#scoreSuggestPanel');
  if(!panel) return;
  enc = enc || getCurrentEncounter();
  panel.innerHTML = '';
  const info = getSuggestedModulesForEncounter(enc);
  const usedCcType = info.usedCcType;
  const usedCc = info.usedCc;
  const list = info.list || [];

  // Helper to get a safe display name
  const pool = (state.scores||builtinScores||[]);
  const getName = (code, fallbackName) => {
    const spec = pool.find(s=>String(s.code)===String(code));
    return (fallbackName || (spec && (spec.displayName_en || spec.code)) || String(code) || 'Unknown score');
  };

  // detect abnormal vitals (very light heuristic; optional UI)
  const v = enc && enc.vitals ? enc.vitals : {};
  const num = (x)=>{ const n=parseFloat(String(x||'').replace(/[^\d.]/g,'')); return isNaN(n)?null:n; };
  const hr = num(v.hr||v.heartRate);
  const sbp = num(v.sbp||v.sysBP||v.systolic);
  const rr = num(v.rr||v.respRate);
  const spo2 = num(v.spo2||v.o2sat);
  const temp = num(v.temp||v.temperature);
  const vitalsAbnormal =
    (hr!=null && (hr>110 || hr<45)) ||
    (sbp!=null && sbp<90) ||
    (rr!=null && rr>=22) ||
    (spo2!=null && spo2<92) ||
    (temp!=null && (temp>=38.3 || temp<=35.0));

  const ccNorm = String((enc?.cc1 || enc?.cc2 || '')).trim().toLowerCase();

  if(!usedCcType || !list.length){
    // Special, clinician-friendly guidance for syncope/unmapped complaints
    if(ccNorm.includes('syncope')){
      let html = '';
      html += '<div class="score-suggest-empty">';
      html += '<h3>No validated scoring method found</h3>';
      html += '<p class="muted small">Syncope often does not have a single universally accepted risk score. Use clinical judgment, observation protocols, and condition-specific pathways as appropriate. You may also consider <strong>Discharge Without Scoring</strong> if appropriate.</p>';
      html += '<div class="score-suggest-cards">';
      // Offer CSRS if available in the build
      const csrsSpec = pool.find(s=>String(s.code)==='CSRS');
      if(csrsSpec){
        html += '<div class="score-suggest-card" data-score-code="CSRS">';
        html += '<div class="score-suggest-name">'+getName('CSRS','Canadian Syncope Risk Score (CSRS)')+'</div>';
        html += '<div class="score-suggest-reason">Contextual option for syncope risk stratification when applicable.</div>';
        html += '</div>';
      }
      if(vitalsAbnormal){
        const newsSpec = pool.find(s=>String(s.code)==='NEWS2');
        const mewsSpec = pool.find(s=>String(s.code)==='MEWS');
        if(newsSpec){
          html += '<div class="score-suggest-card" data-score-code="NEWS2">';
          html += '<div class="score-suggest-name">'+getName('NEWS2','NEWS2')+'</div>';
          html += '<div class="score-suggest-reason">Abnormal vitals detected; consider early warning scoring for deterioration risk.</div>';
          html += '</div>';
        } else if(mewsSpec){
          html += '<div class="score-suggest-card" data-score-code="MEWS">';
          html += '<div class="score-suggest-name">'+getName('MEWS','MEWS')+'</div>';
          html += '<div class="score-suggest-reason">Abnormal vitals detected; consider early warning scoring for deterioration risk.</div>';
          html += '</div>';
        }
      }
      html += '</div></div>';
      panel.innerHTML = html;
      bindScoreSuggestDetails(panel);
      return;
    }

    panel.innerHTML = '<div class="score-suggest-empty">'
      + '<h3>No validated scoring method found</h3>'
      + '<p class="muted small">No specific risk score is mapped to the recorded chief complaint. '
      + 'You may proceed directly to Clinical Gestalt or consider <strong>Discharge Without Scoring</strong> if appropriate.</p>'
      + '</div>';
    return;
  }

  const label = usedCcType === 'primary' ? 'primary' : (usedCcType === 'secondary' ? 'secondary' : 'documented');
  const ccTextForGuide = String(usedCc || (enc?.cc1 || enc?.cc2 || '') || '');
  const guideContext = inferGuideContextFromCC(ccTextForGuide);
  let html = '';
  html += '<div class="score-suggest-panel-inner">';
  html += '<h3>Suggested Scoring Method(s)</h3>';
  html += '<p class="muted small">Based on ' + label + ' chief complaint: "<strong>' + (usedCc||'').replace(/"/g,'&quot;') + '</strong>".</p>';
  html += '<div class="score-suggest-cards">';
  list.forEach(item=>{
    const code = item && item.code ? item.code : '';
    const name = getName(code, item && item.name ? item.name : null);
    const guide = getGuideForScore(code, guideContext);
    html += '<div class="score-suggest-card" data-score-code="'+String(code)+'">';
    html += '<div class="score-suggest-name">'+name+'</div>';
    if(item && item.reason){ html += '<div class="score-suggest-reason">'+item.reason+'</div>'; }

    if(guide){
      html += '<button class="score-details-toggle" type="button" aria-expanded="false">Pros / Cons</button>';
      html += '<div class="score-details-body" hidden>';
      if(guide.bestUse){ html += '<div class="score-details-section"><div class="score-details-h">Best use</div><div class="score-details-p">'+escapeHtml(String(guide.bestUse))+'</div></div>'; }
      if(guide.pros && guide.pros.length){
        html += '<div class="score-details-section"><div class="score-details-h">Pros</div><ul class="score-details-ul">';
        guide.pros.forEach(p=>{ html += '<li>'+escapeHtml(String(p))+'</li>'; });
        html += '</ul></div>';
      }
      if(guide.cons && guide.cons.length){
        html += '<div class="score-details-section"><div class="score-details-h">Cons</div><ul class="score-details-ul">';
        guide.cons.forEach(c=>{ html += '<li>'+escapeHtml(String(c))+'</li>'; });
        html += '</ul></div>';
      }
      if(guide.caution){
        html += '<div class="score-details-section score-details-caution"><div class="score-details-h">Use caution</div><div class="score-details-p">'+escapeHtml(String(guide.caution))+'</div></div>';
      }
      html += '</div>';
    }

    html += '</div>';
  });
  html += '</div></div>';
  panel.innerHTML = html;
  bindScoreSuggestDetails(panel);
}




function bindScoreSuggestDetails(panel){
  try{
    if(!panel || panel.__gtDetailsBound) return;
    panel.addEventListener('click', (e)=>{
      const btn = e.target && e.target.closest ? e.target.closest('.score-details-toggle') : null;
      if(!btn) return;
      e.preventDefault(); e.stopPropagation();
      const card = btn.closest('.score-suggest-card');
      if(!card) return;
      const body = card.querySelector('.score-details-body');
      if(!body) return;
      const isOpen = !body.hasAttribute('hidden') ? true : false;
      if(isOpen){
        body.setAttribute('hidden','');
        btn.setAttribute('aria-expanded','false');
      }else{
        body.removeAttribute('hidden');
        btn.setAttribute('aria-expanded','true');
      }
    });
    panel.__gtDetailsBound = true;
  }catch(_e){}
}


function fillSnapshot(enc){
  try{
    if(!enc) return;
    const patient = enc.patient || {};

    // Name (use patient.name if present, else assemble from parts)
    const first =
      patient.firstName || patient.FirstName ||
      enc.firstName || '';
    const middle =
      patient.middleName || patient.MiddleName ||
      enc.middleName || '';
    const last =
      patient.lastName || patient.LastName ||
      enc.lastName || '';
    let fullName = patient.name || `${first} ${middle} ${last}`.trim().replace(/\s+/g,' ');
    if($('#snapName')) $('#snapName').textContent = fullName || 'Unnamed patient';

    // Photo placeholder (real-ish demo photo or initials)
    const snapPhoto = $('.snap-photo');
    if(snapPhoto){
      const photoUrl = patient.photoUrl || patient.photoUrlLocal || patient.photo;
      if(photoUrl){
        snapPhoto.style.backgroundImage = `url(${photoUrl})`;
        snapPhoto.style.backgroundSize = 'cover';
        snapPhoto.style.backgroundPosition = 'center';
        snapPhoto.textContent = '';
      }else{
        const base = fullName || (first + ' ' + last);
        const parts = base.trim().split(/\s+/);
        let init = '';
        if(parts[0]) init += parts[0][0];
        if(parts[1]) init += parts[1][0];
        snapPhoto.style.backgroundImage = '';
        snapPhoto.textContent = init ? init.toUpperCase() : '👤';
      }
    }

    // Age
    let ageText = '';
    if(typeof enc.age === 'number'){
      ageText = `${enc.age}y`;
    }else if(patient.dob){
      const a = ageFromDOB(patient.dob);
      if(a) ageText = `${a}y`;
    }

    // Sex
    const sex = patient.sex || enc.sex || '';
    let ageSex = '';
    if(ageText) ageSex += ageText;
    if(sex){
      if(ageSex) ageSex += ' • ';
      ageSex += sex;
    }
    if($('#snapAgeSex')){
      $('#snapAgeSex').textContent = ageSex || '';
      $('#snapAgeSex').style.display = ageSex ? 'inline-block' : 'none';
    }

    // MRN pill
    const mrn = patient.mrn || patient.MRN || enc.mrn || enc.medicalRecordNumber || '';
    if($('#snapMRN')){
      $('#snapMRN').textContent = mrn ? `MRN ${mrn}` : '';
      $('#snapMRN').style.display = mrn ? 'inline-block' : 'none';
    }

    // Admission date/time pill (raw text; upstream should format if needed)
    const admit = enc.admitDateTime || enc.admitDate || enc.admissionDateTime || enc.createdAt || '';
    if($('#snapAdmit')){
      $('#snapAdmit').textContent = admit ? `Admitted ${admit}` : '';
      $('#snapAdmit').style.display = admit ? 'inline-block' : 'none';
    }

    // Priority pill with coloring + stripe color
    // Priority pill + banner stripe
const pr = enc.priority || '';
if($('#snapPriority')){
  const pill = $('#snapPriority');
  pill.classList.remove('priority-low','priority-med','priority-high','priority-urgent');
  if(pr){
    pill.textContent = `Priority: ${pr}`;
    pill.classList.add(`priority-${pr.toLowerCase()}`);
    pill.style.display = 'inline-block';
  } else {
    pill.style.display = 'none';
  }
}

// Priority stripe color
const banner = $('#patientBanner');
if(banner){
  let color = '#00c000'; // Low
  if(pr === 'Medium') color = '#e6c400';
  if(pr === 'High') color = '#ff8800';
  if(pr === 'Urgent') color = '#ff4444';
  banner.style.setProperty('--priority-color', color);
}

    if($('#snapPriority')){
      const pill = $('#snapPriority');
      pill.classList.remove('priority-low','priority-med','priority-high');
      if(prVal && !Number.isNaN(prVal)){
        pill.textContent = `Priority ${prVal}`;
        if(prVal <= 2) pill.classList.add('priority-low');
        else if(prVal <= 4) pill.classList.add('priority-med');
        else pill.classList.add('priority-high');
        pill.style.display = 'inline-block';
      }else{
        pill.textContent = '';
        pill.style.display = 'none';
      }
    }
    // Priority stripe color on banner
    const banner = $('#patientBanner');
    if(banner){
      let color = '#00c000'; // low
      if(prVal >= 3) color = '#e6c400';
      if(prVal >= 4) color = '#ff8800';
      if(prVal >= 5) color = '#ff4444';
      banner.style.setProperty('--priority-color', color);
      if(patient.photoAgeBand){
        banner.setAttribute('data-age-band', patient.photoAgeBand);
      }
    }

    // Chief complaint
    if($('#snapCC')){
      const ccTxt = enc.cc1 || enc.cc2 || '';
      $('#snapCC').textContent = ccTxt ? `Chief complaint: ${ccTxt}` : '';
    }

    // Vitals pill
    if($('#snapVitals')){
      const v = enc.vitals || {};
      const parts = [];
      if(v.hr!=null)   parts.push(`HR ${v.hr}`);
      if(v.sbp!=null && v.dbp!=null) parts.push(`BP ${v.sbp}/${v.dbp}`);
      if(v.rr!=null)   parts.push(`RR ${v.rr}`);
      if(v.spo2!=null) parts.push(`SpO₂ ${v.spo2}%`);
      if(v.temp!=null) parts.push(`Temp ${v.temp}°`);
      $('#snapVitals').textContent = parts.join(' | ');
    }

    // Risk factors summary
    if($('#snapRisks')){
      const rf = enc.riskFactors || {};
      const labels = [];
      if(rf.cancer)          labels.push('Cancer');
      if(rf.priorVTE || rf.vte || rf.vteHistory) labels.push('VTE');
      if(rf.heartDisease)    labels.push('CAD/CHF');
      if(rf.diabetes)        labels.push('Diabetes');
      if(rf.copd)            labels.push('COPD');
      if(rf.strokeTIA)       labels.push('Stroke/TIA');
      if(rf.renal)           labels.push('CKD');
      if(rf.liver)           labels.push('Liver disease');
      if(rf.anticoagulant)   labels.push('Anticoagulant');
      if(rf.smoker)          labels.push('Smoker');
      if(rf.recentSurgery)   labels.push('Recent surgery');
      if(rf.immobilization)  labels.push('Immobilization');
      if(rf.longTravel)      labels.push('Long travel');
      if(rf.pregnancy)       labels.push('Pregnancy');
      $('#snapRisks').textContent = labels.length ? labels.join(' • ') : 'No major risk factors recorded';
    }
  }catch(e){
    console.warn('snapshot error', e);
  }
}




function highlightConditionForEncounter(enc){
  enc = enc || getCurrentEncounter();
  const info = getSuggestedModulesForEncounter(enc);
  const codes = (info.list && info.list.length) ? info.list.map(i => String(i.code)) : [];

  const ccText = (enc?.cc1 || enc?.cc2 || '');
  const fallback = (!codes.length) ? recommendModuleForCC(ccText) : null;
  if(fallback) codes.push(String(fallback));

  document.querySelectorAll('#conditionScreen .module-card').forEach(card=>{
    card.classList.remove('recommended');
    if(codes.includes(card.dataset.module)){
      card.classList.add('recommended');
    }
  });

  // Refresh snapshot banner and score suggestion panel
  fillSnapshot(enc);
  renderScoreSuggestions(enc);
}

// -------- Inclusion / Exclusion (per-module) --------
let pendingModule=null;
const iecCriteria={
  "sPESI":{
    reference:{label:"Aujesky et al., JAMA 2005 (PESI)", url:"https://pubmed.ncbi.nlm.nih.gov/16418465/"},
    title:"PESI / sPESI – Inclusion / Exclusion",
    inclusion:[
      "Confirmed or strongly suspected acute pulmonary embolism.",
      "Age ≥ 18 years.",
      "Hemodynamically stable at time of assessment."
    ],
    exclusion:[
      "Persistent hypotension or shock requiring pressors.",
      "Immediate need for thrombolysis or embolectomy.",
      "Pregnancy or other local protocol exclusions."
    ]
  },
  "CHA2DS2-VASc":{
    reference:{label:"Lip et al., Chest 2010 (CHA₂DS₂-VASc)", url:"https://pubmed.ncbi.nlm.nih.gov/20106895/"},
    title:"CHA₂DS₂-VASc – Inclusion / Exclusion",
    inclusion:[
      "Non-valvular atrial fibrillation or flutter.",
      "Adult patient (≥18 years)."
    ],
    exclusion:[
      "Rheumatic mitral stenosis or mechanical heart valves.",
      "Situations where anticoagulation decisions are outside this score (e.g., mechanical valves)."
    ]
  },
  "CURB65":{
    reference:{label:"Lim et al., Thorax 2003 (CURB-65)", url:"https://pubmed.ncbi.nlm.nih.gov/12602640/"},
    title:"CURB-65 – Inclusion / Exclusion",
    inclusion:[
      "Suspected or confirmed community-acquired pneumonia.",
      "Age ≥ 16–18 years (per local policy)."
    ],
    exclusion:[
      "Hospital-acquired pneumonia or ventilator-associated pneumonia.",
      "Primary non-pulmonary sepsis without pneumonia."
    ]
  },
  "HEART":{
    reference:{label:"Backus et al., Heart 2013 (HEART score)", url:"https://pubmed.ncbi.nlm.nih.gov/23493895/"},
    title:"HEART Score – Inclusion / Exclusion",
    inclusion:[
      "Adult patient with chest pain concerning for possible ACS.",
      "Non-diagnostic or equivocal initial ECG."
    ],
    exclusion:[
      "ST-elevation MI (STEMI) or clear NSTEMI on presentation.",
      "Clearly non-cardiac chest pain by history and exam."
    ]
  },
  "TIMI":{
    reference:{label:"Antman et al., JAMA 2000 (TIMI risk score)", url:"https://pubmed.ncbi.nlm.nih.gov/10673253/"},
    title:"TIMI – Inclusion / Exclusion",
    inclusion:[
      "Unstable angina or non–ST elevation myocardial infarction (UA/NSTEMI).",
      "Chest pain suggestive of ACS within the last 24 hours."
    ],
    exclusion:[
      "ST-elevation MI requiring immediate reperfusion.",
      "Clearly non-cardiac chest pain."
    ]
  },
  "GRACE":{
    reference:{label:"Granger et al., Arch Intern Med 2003 (GRACE)", url:"https://pubmed.ncbi.nlm.nih.gov/12622602/"},
    title:"GRACE – Inclusion / Exclusion",
    inclusion:[
      "Acute coronary syndrome (STEMI, NSTEMI, or unstable angina)."
    ],
    exclusion:[
      "Situations where mortality risk is determined by non-cardiac conditions (e.g., terminal cancer)."
    ]
  },
  "EDACS":{
    reference:{label:"Than et al., Emerg Med Australas 2014 (EDACS)", url:"https://pubmed.ncbi.nlm.nih.gov/25145933/"},
    title:"EDACS – Inclusion / Exclusion",
    inclusion:[
      "Adult patient with chest pain presenting to the ED.",
      "Non-diagnostic ECG at presentation."
    ],
    exclusion:[
      "ST-elevation MI or clear NSTEMI on first assessment."
    ]
  },
  "Wells_DVT":{
    reference:{label:"Wells et al., N Engl J Med 1997 (DVT score)", url:"https://pubmed.ncbi.nlm.nih.gov/9316850/"},
    title:"Wells DVT – Inclusion / Exclusion",
    inclusion:[
      "Suspected lower-extremity deep vein thrombosis."
    ],
    exclusion:[
      "Isolated superficial thrombophlebitis without suspicion of DVT."
    ]
  },
  "Geneva":{
    reference:{label:"Le Gal et al., Ann Intern Med 2006 (Revised Geneva)", url:"https://pubmed.ncbi.nlm.nih.gov/16418412/"},
    title:"Geneva – Inclusion / Exclusion",
    inclusion:[
      "Suspected acute pulmonary embolism."
    ],
    exclusion:[
      "Patients already on therapeutic anticoagulation for VTE.",
      "Massive PE with shock requiring immediate intervention."
    ]
  },
  "qSOFA":{
    reference:{label:"Singer et al., JAMA 2016 (Sepsis-3)", url:"https://pubmed.ncbi.nlm.nih.gov/26903338/"},
    title:"qSOFA – Inclusion / Exclusion",
    inclusion:[
      "Adult patient with suspected infection outside the ICU."
    ],
    exclusion:[
      "Patients already in ICU at time of assessment."
    ]
  },
  "SIRS":{
    reference:{label:"Bone et al., Chest 1992 (SIRS criteria)", url:"https://pubmed.ncbi.nlm.nih.gov/1303622/"},
    title:"SIRS – Inclusion / Exclusion",
    inclusion:[
      "Suspected or confirmed infection.",
      "Adult or pediatric patients as per local policy."
    ],
    exclusion:[
      "Isolated non-infectious inflammatory conditions unless used for general physiologic screening."
    ]
  },
  "NEWS2":{
    reference:{label:"Royal College of Physicians, NEWS2 guideline", url:"https://www.rcplondon.ac.uk/projects/outputs/national-early-warning-score-news-2"},
    title:"NEWS2 – Inclusion / Exclusion",
    inclusion:[
      "Adult inpatients or ED patients where early warning scores are used."
    ],
    exclusion:[
      "Children, pregnant patients, or specialist units where alternative early warning scores are mandated."
    ]
  },
  "MEWS":{
    reference:{label:"Subbe et al., QJM 2001 (MEWS)", url:"https://pubmed.ncbi.nlm.nih.gov/11493722/"},
    title:"MEWS – Inclusion / Exclusion",
    inclusion:[
      "Adult inpatients or ED patients needing physiologic monitoring."
    ],
    exclusion:[
      "Settings where a different validated early warning score is mandated instead of MEWS."
    ]
  },
  "NIHSS":{
    reference:{label:"Brott et al., Stroke 1989 (NIHSS)", url:"https://pubmed.ncbi.nlm.nih.gov/2648763/"},
    title:"NIHSS (simplified) – Inclusion / Exclusion",
    inclusion:[
      "Suspected acute ischemic stroke."
    ],
    exclusion:[
      "Non-neurologic conditions presenting without focal deficits."
    ]
  },
  "FASTED":{
    reference:{label:"Nogueira et al., Stroke 2017 (FAST-ED)", url:"https://pubmed.ncbi.nlm.nih.gov/28280135/"},
    title:"FAST-ED – Inclusion / Exclusion",
    inclusion:[
      "Suspected acute stroke in prehospital or ED setting."
    ],
    exclusion:[
      "Clear non-stroke mimics where stroke is no longer suspected."
    ]
  },
  "CPSS":{
    reference:{label:"Kothari et al., Stroke 1999 (CPSS)", url:"https://pubmed.ncbi.nlm.nih.gov/9933264/"},
    title:"Cincinnati Prehospital Stroke Scale – Inclusion / Exclusion",
    inclusion:[
      "Patients with sudden onset of neurologic symptoms (weakness, speech difficulty, facial droop)."
    ],
    exclusion:[
      "Chronic, non-acute neurologic deficits without change."
    ]
  },
  "CSRS":{
    reference:{label:"Thiruganasambandamoorthy et al., CMAJ 2016 (CSRS)", url:"https://pubmed.ncbi.nlm.nih.gov/27378464/"},
    title:"Canadian Syncope Risk Score – Inclusion / Exclusion",
    inclusion:[
      "Adult patients presenting with syncope."
    ],
    exclusion:[
      "Apparent seizure or head trauma causing loss of consciousness without clear syncope."
    ]
  },
  "AIR":{
    reference:{label:"Andersson et al., Br J Surg 2008 (AIR score)", url:"https://pubmed.ncbi.nlm.nih.gov/18236456/"},
    title:"AIR – Inclusion / Exclusion",
    inclusion:[
      "Suspected acute appendicitis."
    ],
    exclusion:[
      "Clearly alternative diagnosis explaining symptoms."
    ]
  },
  "Alvarado":{
    reference:{label:"Alvarado, Ann Emerg Med 1986 (Alvarado score)", url:"https://pubmed.ncbi.nlm.nih.gov/3530574/"},
    title:"Alvarado – Inclusion / Exclusion",
    inclusion:[
      "Suspected acute appendicitis in ED or surgical assessment."
    ],
    exclusion:[
      "Chronic abdominal pain without concern for appendicitis."
    ]
  },
  "RTS":{
    reference:{label:"Champion et al., Crit Care Med 1989 (RTS)", url:"https://pubmed.ncbi.nlm.nih.gov/2914535/"},
    title:"Revised Trauma Score – Inclusion / Exclusion",
    inclusion:[
      "Trauma patients with potential serious injury."
    ],
    exclusion:[
      "Non-traumatic complaints."
    ]
  },
  "GCS":{
    reference:{label:"Teasdale & Jennett, Lancet 1974 (GCS)", url:"https://pubmed.ncbi.nlm.nih.gov/4136544/"},
    title:"Glasgow Coma Scale – Inclusion / Exclusion",
    inclusion:[
      "Patients with altered mental status, head injury, or reduced consciousness."
    ],
    exclusion:[
      "Purely psychiatric presentations without impaired consciousness."
    ]
  },
  "CSpine":{
    reference:{label:"Stiell et al., N Engl J Med 2001 (Canadian C-Spine Rule)", url:"https://pubmed.ncbi.nlm.nih.gov/11794192/"},
    title:"Canadian C-Spine Rule – Inclusion / Exclusion",
    inclusion:[
      "Trauma patients with neck pain or at risk for cervical spine injury."
    ],
    exclusion:[
      "Non-traumatic neck pain, penetrating trauma, or obvious spinal cord injury requiring immediate care."
    ]
  }
};

function showIecModalFor(code){
  pendingModule=code;
  const spec=iecCriteria[code]||null;
  const titleEl=document.querySelector('#iecTitle');
  const bodyEl=document.querySelector('#iecBody');
  if(titleEl) titleEl.textContent = spec?.title || "Inclusion / Exclusion Criteria";
  if(bodyEl){
    let html='<strong>Inclusion:</strong><ul>';
    (spec?.inclusion||["Meets required clinical criteria per local protocol."]).forEach(i=>{
      html+=`<li>${i}</li>`;
    });
    html+='</ul><strong>Exclusion:</strong><ul>';
    (spec?.exclusion||["Any local exclusion criteria present."]).forEach(i=>{
      html+=`<li>${i}</li>`;
    });
    html+='</ul>';
    if(spec?.reference){
      html+=`<div class="iec-ref"><strong>Reference:</strong> <a href="${spec.reference.url}" target="_blank" rel="noopener">${spec.reference.label}</a></div>`;
    }
    bodyEl.innerHTML=html;
  }
  const modal=document.querySelector('#iecModal');
  if(modal) modal.classList.add('show');
}

document.querySelector('#iecNoBtn')?.addEventListener('click', ()=>{
  const modal=document.querySelector('#iecModal');
  if(modal) modal.classList.remove('show');
  pendingModule=null; // stay on condition screen
});

document.querySelector('#iecYesBtn')?.addEventListener('click', ()=>{
  const modal=document.querySelector('#iecModal');
  if(modal) modal.classList.remove('show');
  const code=pendingModule;
  pendingModule=null;
  if(!code) return;
  const enc=getCurrentEncounter();
  if(enc){ enc.condition=code; saveEncounters(); }
  loadModule(code);
  // Auto prefill from demographics: age + female sex when present
  const a=ageFromDOB(enc?.patient?.dob);
  const ageInput=$('#questionForm [data-name="age"]');
  if(ageInput && a!==''){ ageInput.value=a; ageInput.readOnly=true; }
  const sexFemale=$('#questionForm [data-name="sex_female"]');
  if(sexFemale && enc?.patient?.sex){
    const isFemale=(enc.patient.sex||'').toLowerCase().startsWith('f');
    sexFemale.checked=isFemale;
    sexFemale.indeterminate=false;
  }
  showOnly('#assessmentScreen'); setStepWorkflow(1);
});

$$('.module-card').forEach(card=>{
  card.addEventListener('click', ()=>{
    const code=card.dataset.module; state.currentModule=code;
    // Do not immediately load module; first show inclusion/exclusion criteria
    showIecModalFor(code);
  });
});

$('#condBackBtn')?.addEventListener('click', ()=>{
  // From Select Suspected Condition, go back to Provider — Encounters dashboard
  showOnly('#providerDash');
  hideProgress();
});

$('#assessBackBtn')?.addEventListener('click', ()=>{ showOnly('#conditionScreen'); setStepWorkflow(0); });

// Toggle for the score choice guidance panel on Assessment screen
document.querySelector('#scoreChoiceToggle')?.addEventListener('click', ()=>{
  const body = document.querySelector('#scoreChoiceBody');
  const tgl  = document.querySelector('#scoreChoiceToggle');
  if(!body || !tgl) return;
  const expanded = (tgl.getAttribute('aria-expanded') === 'true');
  if(expanded){
    body.style.display = 'none';
    tgl.setAttribute('aria-expanded','false');
  } else {
    body.style.display = '';
    tgl.setAttribute('aria-expanded','true');
  }
});

$('#noScoreDischargeBtn')?.addEventListener('click', ()=>{
  const enc=getCurrentEncounter(); if(!enc) return;
  const notes=document.querySelector('#noScoreNotes')?.value?.trim()||'';
  const dtInput=document.querySelector('#noScoreDischargeAt');
  const dtVal = dtInput?.value || nowLocalDT();
  const iso = new Date(dtVal).toISOString();
  enc.disposition='Discharged without scoring';
  enc.notes=notes;
  enc.completedAt=iso;
  enc.status='completed';
  enc.dischargeAt=iso;
  saveEncounters(); renderAdmissionList(); renderProviderList();
  showOnly('#providerDash'); hideProgress();
});

function loadModule(code){
  const spec=(state.scores||[]).find(s=>s.code===code);
  if(!spec){ alert('Module not found'); return; }
  $('#moduleTitle').textContent=spec.displayName_en||code;
  // NEW: show explanatory Pros/Cons when multiple validated scores apply
  renderScoreChoicePanel(code);
  const form=$('#questionForm'); form.innerHTML='';

  const enc=getCurrentEncounter();
  const baseInputs = enc?.assessmentInputs || {};
  const preset = {...baseInputs};

  // Auto-default from demographics, vitals, and strict admissions risk factors
  window.autoFilledInputs = {}; // track which inputs were auto-filled for UI badges
  const age = enc?.patient?.dob ? ageFromDOB(enc.patient.dob) : null;
  const sex = enc?.patient?.sex || null;
  const vit = enc?.vitals || {};
  const rf  = enc?.riskFactors || {};

  // helper to set preset and remember it was auto-filled
  const markAuto = (name, value) => {
    preset[name] = value;
    if (value === true || value === false || typeof value === 'number') {
      window.autoFilledInputs[name] = true;
    }
  };

  (spec.inputs||[]).forEach(inp=>{
    if(preset[inp.name]!==undefined) return;
    const n = (inp.name||'').toLowerCase();
    if(inp.type==='number'){
      if(n.includes('age') && age!=null) markAuto(inp.name, age);
      if((n.includes('sbp')||n.includes('systolic')) && vit.sbp!=null) markAuto(inp.name, vit.sbp);
      if((n.includes('dbp')||n.includes('diastolic')) && vit.dbp!=null) markAuto(inp.name, vit.dbp);
      if((n.includes('hr')||n.includes('heart')||n.includes('pulse')) && vit.hr!=null) markAuto(inp.name, vit.hr);
      if((n.includes('resp')||n.includes('rr')) && vit.rr!=null) markAuto(inp.name, vit.rr);
      if((n.includes('spo2')||n.includes('oxygen')||n.includes('o2')) && vit.spo2!=null) markAuto(inp.name, vit.spo2);
      if((n.includes('temp')||n.includes('fever')) && vit.temp!=null) markAuto(inp.name, vit.temp);
    }
    if(inp.type==='boolean'){
      // sex-based
      if(sex){
        if(n.includes('female')) markAuto(inp.name, (sex==='Female'));
        if(n.includes('male'))   markAuto(inp.name, (sex==='Male'));
      }
      // age thresholds
      if(age!=null && n.startsWith('age_over_')){
        const m = n.match(/age_over_(\d+)/);
        if(m){ const th = parseInt(m[1]); if(!Number.isNaN(th)) markAuto(inp.name, age>=th); }
      }
      // vitals thresholds
      if(vit.hr!=null && n.startsWith('hr_over_')){
        const m = n.match(/hr_over_(\d+)/);
        if(m){ const th = parseInt(m[1]); if(!Number.isNaN(th)) markAuto(inp.name, vit.hr>th); }
      }
      if(vit.rr!=null && n.startsWith('rr_over_')){
        const m = n.match(/rr_over_(\d+)/);
        if(m){ const th = parseInt(m[1]); if(!Number.isNaN(th)) markAuto(inp.name, vit.rr>=th); }
      }
      if(vit.sbp!=null && n.startsWith('sbp_under_')){
        const m = n.match(/sbp_under_(\d+)/);
        if(m){ const th = parseInt(m[1]); if(!Number.isNaN(th)) markAuto(inp.name, vit.sbp<th); }
      }
      if(vit.spo2!=null && n.startsWith('spo2_under_')){
        const m = n.match(/spo2_under_(\d+)/);
        if(m){ const th = parseInt(m[1]); if(!Number.isNaN(th)) markAuto(inp.name, vit.spo2<th); }
      }

      // STRICT admissions risk-factor mapping: exact input-name matching only
      const strict = n; // already lowercased
      if(rf.cancer && [
        "history_of_cancer",
        "cancer",
        "malignancy",
        "malignancy_history"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.priorVTE && [
        "previous_dvt_pe",
        "history_of_dvt",
        "history_of_pe",
        "vte_history"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.heartDisease && [
        "history_of_cad",
        "history_of_chf",
        "coronary_artery_disease",
        "heart_disease",
        "ischemic_heart_disease"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.diabetes && [
        "diabetes",
        "diabetes_mellitus",
        "dm"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.copd && [
        "copd",
        "chronic_obstructive_pulmonary_disease",
        "chronic_lung_disease"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.strokeTIA && [
        "stroke",
        "tia",
        "cva",
        "cerebrovascular_accident"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.renal && [
        "renal_failure",
        "kidney_disease",
        "ckd",
        "chronic_kidney_disease"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.liver && [
        "liver_disease",
        "hepatic_disease",
        "cirrhosis"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.anticoagulant && [
        "on_anticoagulant",
        "anticoagulant_use",
        "warfarin_use",
        "doac_use",
        "noac_use"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.hormone && [
        "hormone_therapy",
        "estrogen_therapy",
        "oral_contraceptive_use",
        "oestrogen_therapy"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.smoker && [
        "smoker",
        "smoking_status",
        "current_smoker"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.recentSurgery && [
        "recent_surgery",
        "surgery_last_4_weeks",
        "recent_operation"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.immobilization && [
        "recent_immobilization",
        "bedridden"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.longTravel && [
        "long_travel",
        "travel_over_6_hours"
      ].includes(strict)) markAuto(inp.name, true);

      if(rf.pregnancy && [
        "pregnant",
        "pregnancy",
        "pregnancy_status"
      ].includes(strict)) markAuto(inp.name, true);
    }
  });

  (spec.inputs||[]).forEach(inp=>{
    const field=document.createElement('div'); field.className='field';
    const lab=document.createElement('label');
    lab.textContent=inp.label_en||inp.name; 
    lab.title=inp.desc_en||''; // hover explanation
    field.appendChild(lab);

    if(inp.type==='boolean'){
      const wrap=document.createElement('div');
      wrap.className='toggle';
      wrap.title=inp.desc_en||'';

      const chk=document.createElement('input');
      chk.type='checkbox';
      chk.className='switch-input';
      chk.dataset.name=inp.name;
      chk.dataset.required='1';

      chk.indeterminate = (preset[inp.name] === undefined);
      if(preset[inp.name] === true)  { chk.checked=true; chk.indeterminate=false; }
      if(preset[inp.name] === false) { chk.checked=false; chk.indeterminate=false; }

      const sw=document.createElement('span');
      sw.className='switch';

      const txt=document.createElement('span');
      txt.className='switch-label';

      const syncToggle = ()=>{
        const state = chk.indeterminate ? 'unknown' : (chk.checked ? 'yes' : 'no');
        txt.textContent = state === 'unknown' ? 'Unknown' : (state === 'yes' ? 'Yes' : 'No');
        txt.classList.remove('unknown','no','yes');
        txt.classList.add(state);
        sw.classList.toggle('active', state === 'yes');
      };
      syncToggle();

      wrap.addEventListener('click',(ev)=>{
        if(ev.target===chk) return;
        if(chk.indeterminate){
          // Unknown -> No
          chk.indeterminate = false;
          chk.checked = false;
        }else{
          // No <-> Yes
          chk.checked = !chk.checked;
        }
        chk.dataset.touched='1';
        syncToggle();
      });

      chk.addEventListener('change',()=>{
        chk.indeterminate=false;
        chk.dataset.touched='1';
        syncToggle();
      });

      wrap.append(chk,sw,txt);
      field.appendChild(wrap);
      const hint=document.createElement('small');
      hint.textContent='Select Yes or No';
      field.appendChild(hint);
      if(window.autoFilledInputs && window.autoFilledInputs[inp.name]){
        const badge=document.createElement('span');
        badge.className='autofill-badge';
        badge.textContent='auto-filled from Admissions';
        field.appendChild(badge);
      }

    } else if(inp.type==='choice'){
      const sel=document.createElement('select'); sel.dataset.name=inp.name; sel.dataset.required='1';
      const ph=document.createElement('option'); ph.value=''; ph.text='(select…)'; ph.selected=true; sel.appendChild(ph);
      (inp.choices||[]).forEach(c=>{ const o=document.createElement('option'); o.value=c; o.text=c; sel.appendChild(o); });
      if(preset[inp.name]) sel.value=preset[inp.name];
      sel.addEventListener('change',()=> sel.dataset.touched='1');
      field.appendChild(sel); 
      const hint=document.createElement('small'); hint.textContent='Choose one'; field.appendChild(hint);

    } else {
      const num=document.createElement('input'); num.type='number'; num.placeholder='Enter value'; num.dataset.name=inp.name; num.dataset.required='1';
      if(preset[inp.name]!==undefined) num.value=preset[inp.name];
      if(window.autoFilledInputs && window.autoFilledInputs[inp.name]){
        const badge=document.createElement('span');
        badge.className='autofill-badge';
        badge.textContent='auto-filled from Admissions';
        field.appendChild(badge);
      }
      num.addEventListener('input',()=> num.dataset.touched='1');
      field.appendChild(num); 
      const hint=document.createElement('small'); hint.textContent='Required'; field.appendChild(hint);
    }
    form.appendChild(field);
  });
}

$('#calcBtn')?.addEventListener('click', ()=>{
  const code=state.currentModule; const spec=(state.scores||[]).find(s=>s.code===code); if(!spec) return;

  // validation — require all fields to be non-blank
  let invalid=[];
  $$('#questionForm [data-required="1"]').forEach(el=>{
    if(el.type==='checkbox'){
      if(el.indeterminate) invalid.push(el);
    } else if(el.tagName==='SELECT'){
      if(!el.value) invalid.push(el);
    } else {
      if(el.value==='') invalid.push(el);
    }
  });
  if(invalid.length){
    invalid[0].scrollIntoView({behavior:'smooth', block:'center'});
    invalid[0].focus();
    alert('Please complete all required fields.');
    return;
  }

  const inputs={};
  $$('#questionForm [data-name]').forEach(el=>{
    let v=(el.type==='checkbox')?el.checked:el.value;
    if(el.type==='number' && v!=='') v=Number(v);
    inputs[el.dataset.name]=v;
  });

  const {score,interp}=computeScore(spec, inputs);
  const enc=getCurrentEncounter();
  if(enc){ enc.score=score; enc.risk=interp||''; enc.assessmentInputs=inputs; saveEncounters(); }

  // Move to Gestalt screen instead of Recommendation directly
  let gVal = 0;
  if(enc && typeof enc.gestaltScore==='number'){
    gVal = Math.max(0, Math.min(100, enc.gestaltScore));
  }
  if($('#gestaltSlider')) $('#gestaltSlider').value = gVal;
  if($('#gestaltValue')) $('#gestaltValue').textContent = String(gVal);
  showOnly('#gestaltScreen'); setStepWorkflow(2);
  if($('#gestaltNextBtn')) $('#gestaltNextBtn').disabled = (Number($('#gestaltSlider')?.value||0) < 1);
});
// PATCH A: Enforce gestalt selection before continuing
$('#gestaltSlider')?.addEventListener('input', e=>{
  const v = Number(e.target.value||0);
  if($('#gestaltValue')) $('#gestaltValue').textContent = String(v);
  if($('#gestaltNextBtn')) $('#gestaltNextBtn').disabled = (v < 1);
});


function computeScore(spec, inputs){
  const calc=spec.calculation||{}; let score=0;
  if(calc.type==='sum_booleans'||calc.type==='weighted_booleans'){
    for(const [k,w] of Object.entries(calc.map||{})){ if(inputs[k]===true) score+=w; }
  } else if(calc.type==='sum_fields'){
    const ctx={...inputs};
    if(inputs.history){ ctx.history_score=inputs.history==='slight'?0:inputs.history==='moderate'?1:2; }
    if(inputs.ecg){ ctx.ecg_score=inputs.ecg==='normal'?0:inputs.ecg==='nonspecific'?1:2; }
    if(inputs.troponin){ ctx.troponin_score=inputs.troponin==='normal'?0:inputs.troponin==='1-3x'?1:2; }
    ctx.age_score=(Number(inputs.age||0)<45?0:Number(inputs.age)<65?1:2);
    const rf=Number(inputs.risk_factors||0); ctx.risk_factors_score=(rf===0?0:rf<=2?1:2);
    (calc.sum_fields||[]).forEach(f=> score+=Number(ctx[f]||0));
  }
  let interp=null; (calc.interpretation||[]).forEach(i=>{ if(score>=i.min && score<=i.max && !interp) interp=i.label_en||i.label; });
  return {score, interp};
}
function applyGestaltBlend(spec, enc){
  if(!enc) return {finalScore:enc?.score??0, finalInterp:enc?.risk||null};
  const calc=spec.calculation||{};
  const rawScore = Number(enc.score||0);
  let maxScore = 0;
  if(Array.isArray(calc.interpretation) && calc.interpretation.length){
    calc.interpretation.forEach(i=>{ if(typeof i.max==='number' && i.max>maxScore) maxScore=i.max; });
  }
  if(!maxScore) maxScore = rawScore>0?rawScore:1;
  const algoNorm = Math.max(0, Math.min(1, rawScore / maxScore));
  const g = typeof enc.gestaltScore==='number'? enc.gestaltScore : null;
  let finalNorm = algoNorm;
  if(g!==null && !Number.isNaN(g)){
    const gestaltNorm = Math.max(0, Math.min(1, g/100));
    finalNorm = 0.7*algoNorm + 0.3*gestaltNorm;
  }
  const finalScore = finalNorm * maxScore;
  let finalInterp = enc.risk||null;
  if(Array.isArray(calc.interpretation)){
    for(const i of calc.interpretation){
      if(typeof i.min==='number' && typeof i.max==='number'){
        if(finalScore>=i.min && finalScore<=i.max){ finalInterp=i.label_en||i.label||finalInterp; break; }
      }
    }
  }
  return {finalScore, finalInterp};
}

function fillRecommendation(spec, score, interp, finalScoreOverride){
  const displayScore = score;
  const usedScore = (typeof finalScoreOverride==='number') ? finalScoreOverride : score;
  if($('#scoreValue')) $('#scoreValue').textContent=displayScore??'—';
  if($('#scoreLabel')) $('#scoreLabel').textContent=spec.displayName_en||spec.code;
  if($('#riskValue')) $('#riskValue').textContent=(interp||'—').split('—')[0].trim();
  if($('#riskDesc'))  $('#riskDesc').textContent=(interp||'').split('—')[1]?.trim()||'';
  const text=recommendText(spec.code, usedScore);
  if($('#recommendText')) $('#recommendText').textContent=text.recommendation||'';
  if(text.caution){ if($('#cautionText')) $('#cautionText').textContent=text.caution; if($('#cautionPanel')) $('#cautionPanel').style.display='block'; }
  else { if($('#cautionPanel')) $('#cautionPanel').style.display='none'; }
}

$('#gestaltSlider')?.addEventListener('input', (e)=>{
  const v = Number(e.target.value||0);
  if($('#gestaltValue')) $('#gestaltValue').textContent = String(v);
  const nextBtn = $('#gestaltNextBtn');
  if(nextBtn) nextBtn.disabled = (v < 1);
});

$('#gestaltBackBtn')?.addEventListener('click', ()=>{
  showOnly('#assessmentScreen'); setStepWorkflow(1);
});

$('#gestaltNextBtn')?.addEventListener('click', ()=>{
  const enc=getCurrentEncounter();
  if(enc){
    const val = Number($('#gestaltSlider')?.value||0);
    enc.gestaltScore = Math.max(0, Math.min(100, val));
    const spec=(state.scores||[]).find(s=>s.code===(enc.condition||state.currentModule))||{displayName_en:enc.condition||state.currentModule};
    const blend = applyGestaltBlend(spec, enc);
    if(blend.finalInterp) enc.risk = blend.finalInterp;
    enc.finalScore = blend.finalScore;
    saveEncounters();
    fillRecommendation(spec, enc.score??0, enc.risk||'', blend.finalScore);
  }
  showOnly('#recScreen'); setStepWorkflow(3);
});

$('#recBackBtn')?.addEventListener('click', ()=>{ showOnly('#gestaltScreen'); setStepWorkflow(2); });
  if($('#gestaltNextBtn')) $('#gestaltNextBtn').disabled = (Number($('#gestaltSlider')?.value||0) < 1);
$('#toDispositionBtn')?.addEventListener('click', ()=>{
  const code=state.currentModule; const sel=$('#decision'); if(sel) sel.innerHTML='';
  (moduleDispo[code]||[]).forEach(opt=>{ const o=document.createElement('option'); o.value=opt; o.text=opt; sel?.appendChild(o); });
  const enc=getCurrentEncounter(); const spec=(state.scores||[]).find(s=>s.code===code)||{displayName_en:code};
  if($('#dispoScoreBadge')) $('#dispoScoreBadge').textContent=`Score: ${enc?.score??'—'}`;
  if($('#dispoRecBadge')) $('#dispoRecBadge').textContent=`Recommendation: ${(recommendText(code, enc?.score??0).recommendation||'—')}`;
  if($('#dispoMeta'))      $('#dispoMeta').textContent=`Module: ${spec.displayName_en}`;
  if($('#notes'))     $('#notes').value='';
  if($('#followup'))  $('#followup').value='';
  if($('#signature')) $('#signature').value='';
  showOnly('#dispoScreen'); setStepWorkflow(4);
  setupSignaturePad();
});

$('#saveDispoBtn')?.addEventListener('click', (e)=>{
  e.preventDefault();
  const enc=getCurrentEncounter(); if(!enc) return;
  enc.disposition=$('#decision').value||'';
  enc.notes=$('#notes').value||'';
  enc.followup=$('#followup').value||'';
  if($('#signaturePad')){
    try{ $('#signature').value = $('#signaturePad').toDataURL('image/png'); }catch(e){}
  }
  enc.signature=$('#signature').value||'';
  saveEncounters(); buildSummary(); showOnly('#summaryScreen'); setStepWorkflow(5);
});

function renderAdmissionSummaryCard(){
  const enc=getCurrentEncounter();
  const card=$('#admSummaryCard');
  const body=$('#admSummaryBody');
  if(!card||!body||!enc) return;
  const rf=enc.riskFactors||{};
  const items=[];
  if(enc.priority) items.push(`Priority: ${enc.priority}`);
  if(rf.cancer) items.push('History of cancer');
  if(rf.priorVTE) items.push('Prior DVT / PE');
  if(rf.heartDisease) items.push('Heart disease (CAD / CHF)');
  if(rf.diabetes) items.push('Diabetes');
  if(rf.copd) items.push('COPD / chronic lung disease');
  if(rf.strokeTIA) items.push('Stroke / TIA');
  if(rf.renal) items.push('Chronic kidney disease');
  if(rf.liver) items.push('Chronic liver disease');
  if(rf.anticoagulant) items.push('On anticoagulant');
  if(rf.hormone) items.push('On hormonal therapy');
  if(rf.smoker) items.push('Current smoker');
  if(rf.recentSurgery) items.push('Recent surgery (last 4 weeks)');
  if(rf.immobilization) items.push('Recent immobilization');
  if(rf.longTravel) items.push('Long travel > 6 hours');
  if(rf.pregnancy) items.push('Pregnant (if applicable)');
  const notes=(enc.admNotes||'').trim();
  let html='';
  if(items.length){
    html+='<ul>' + items.map(x=>`<li>${x}</li>`).join('') + '</ul>';
  }
  if(notes){
    html += `<div style="margin-top:.5rem;"><strong>Notes:</strong> ${notes}</div>`;
  }
  if(!html){
    card.style.display='none';
  } else {
    body.innerHTML=html;
    card.style.display='block';
  }
}

function buildSummary(){
  const enc=getCurrentEncounter(); if(!enc) return;
  const spec=(state.scores||[]).find(s=>s.code===enc.condition)||{displayName_en:enc.condition||'Module'};
  const a=ageFromDOB(enc.patient?.dob);
  const lines=[];
  lines.push('=== Encounter Summary ===');
  lines.push(`Patient: ${enc.patient?.name||''} (MRN ${enc.patient?.mrn||''})`);
  lines.push(`DOB: ${enc.patient?.dob||''} | Age: ${a||''} | Sex: ${enc.patient?.sex||''}`);
  if(enc.room) lines.push(`Room: ${enc.room}`);
  if(enc.cc1) lines.push(`Chief Complaint: ${enc.cc1}`);
  if(enc.cc2) lines.push(`Additional Complaint: ${enc.cc2}`);
  lines.push('');
  const rf = enc.riskFactors || {};
  if(enc.priority || Object.values(rf).some(Boolean) || (enc.admNotes||'').trim()){
    lines.push('--- Admission Risk Factors ---');
    if(enc.priority) lines.push(`Priority: ${enc.priority}`);
    if(rf.cancer) lines.push('• History of cancer');
    if(rf.priorVTE) lines.push('• Prior DVT / PE');
    if(rf.heartDisease) lines.push('• Heart disease (CAD / CHF)');
    if(rf.diabetes) lines.push('• Diabetes');
    if(rf.copd) lines.push('• COPD / chronic lung disease');
    if(rf.strokeTIA) lines.push('• Stroke / TIA');
    if(rf.renal) lines.push('• Chronic kidney disease');
    if(rf.liver) lines.push('• Chronic liver disease');
    if(rf.anticoagulant) lines.push('• On anticoagulant');
    if(rf.hormone) lines.push('• On hormonal therapy');
    if(rf.smoker) lines.push('• Current smoker');
    if(rf.recentSurgery) lines.push('• Recent surgery (last 4 weeks)');
    if(rf.immobilization) lines.push('• Recent immobilization');
    if(rf.longTravel) lines.push('• Long travel > 6 hours');
    if(rf.pregnancy) lines.push('• Pregnant (if applicable)');
    const notes=(enc.admNotes||'').trim();
    if(notes) lines.push(`Notes: ${notes}`);
    lines.push('');
  }

  lines.push('--- Assessment & Risk ---');
  lines.push(`Module: ${spec.displayName_en} (${enc.condition||''})`);
  if(typeof enc.score!=='undefined') lines.push(`Algorithm Score: ${enc.score}`);
  if(typeof enc.gestaltScore==='number') lines.push(`Clinical Gestalt: ${enc.gestaltScore}%`);
  if(typeof enc.finalScore==='number') lines.push(`Blended Score: ${enc.finalScore.toFixed(1)}`);
  if(enc.risk) lines.push(`Final Risk Interpretation: ${enc.risk}`);
  lines.push('');
  if(enc.vitals){
    const v=enc.vitals;
    lines.push('--- Vital Signs (at assessment) ---');
    const vitLine=[];
    if(v.sbp!=null||v.dbp!=null) vitLine.push(`BP: ${v.sbp||'?'}/${v.dbp||'?'} mmHg`);
    if(v.hr!=null) vitLine.push(`HR: ${v.hr} bpm`);
    if(v.rr!=null) vitLine.push(`RR: ${v.rr} /min`);
    if(v.spo2!=null) vitLine.push(`SpO2: ${v.spo2}%`);
    if(v.temp!=null) vitLine.push(`Temp: ${v.temp} °C`);
    if(vitLine.length) lines.push(vitLine.join(' | '));
    lines.push('');
  }
  lines.push('--- Disposition Plan ---');
  if(enc.disposition) lines.push(`Disposition: ${enc.disposition}`);
  if(enc.notes)       lines.push(`Clinical Notes: ${enc.notes}`);
  if(enc.followup)    lines.push(`Follow-up: ${enc.followup}`);
  lines.push('');
  if(enc.signature) lines.push('[Provider signature on file]');
  lines.push(`---`);
  lines.push(`Generated by Global Triage AI – ${new Date().toLocaleString()}`);
  if($('#summaryText')) $('#summaryText').textContent = lines.join('\n');
}
$('#copyBtn')?.addEventListener('click', async ()=>{
  try{ await navigator.clipboard.writeText($('#summaryText')?.textContent||''); 
       if($('#copyStatus')){ $('#copyStatus').style.display='block'; setTimeout(()=>$('#copyStatus').style.display='none',1600); }
  }catch{ alert('Copy failed.'); }
});
  showOnly('#dispoScreen'); setStepWorkflow(4);
  setupSignaturePad();
$('#submitBtn')?.addEventListener('click', ()=>{
  const enc=getCurrentEncounter(); if(!enc) return;
  enc.status='completed'; enc.completedAt=new Date().toISOString(); enc.dischargeAt=enc.completedAt;
  saveEncounters(); alert('✅ Encounter submitted and saved.');
  if(state.user?.role==='provider'){ showOnly('#providerDash'); hideProgress(); renderProviderList(); }
  else if(state.user?.role==='admission'){ showOnly('#admissionDash'); hideProgress(); renderAdmissionList(); }
  else { showOnly('#adminDash'); hideProgress(); renderAdminReports(); }
});

// Save & continue later (provider)
function saveDraftAndReturn(){
  const enc=getCurrentEncounter(); if(!enc) return;
  const code=state.currentModule;
  if(code){
    const inputs={};
    $$('#questionForm [data-name]').forEach(el=>{
      let v=(el.type==='checkbox')?el.checked:el.value;
      if(el.type==='number' && v!=='') v=Number(v);
      inputs[el.dataset.name]=v;
    });
    enc.condition=code; enc.assessmentInputs=inputs;
  }
  if($('#decision')) enc.disposition=$('#decision').value||enc.disposition;
  if($('#notes')) enc.notes=$('#notes').value||enc.notes;
  if($('#followup')) enc.followup=$('#followup').value||enc.followup;
  if($('#signaturePad')){
    try{ $('#signature').value = $('#signaturePad').toDataURL('image/png'); }catch(e){}
  }
  if($('#signature')) enc.signature=$('#signature').value||enc.signature;

  saveEncounters();
  showOnly('#providerDash'); hideProgress(); renderProviderList();
}
document.addEventListener('DOMContentLoaded', ()=>{
  $('#saveDraftBtn_assess')?.addEventListener('click', saveDraftAndReturn);
  $('#saveDraftBtn_rec')?.addEventListener('click', saveDraftAndReturn);
  $('#saveDraftBtn_dispo')?.addEventListener('click', saveDraftAndReturn);
});

// -------- Admin reports & charts --------

function renderQualityKpis(){
  const host = $('#qualityKpiRow'); if(!host) return;
  host.innerHTML = '';
  const encs = state.encounters || [];
  const total = encs.length;
  const completed = encs.filter(e=>e.status==='completed').length;
  const active = total - completed;
  let completedWithCondition = 0;
  let adherentMatches = 0;
  encs.forEach(e=>{
    if(e.status==='completed' && e.condition){
      completedWithCondition++;
      const rec = recommendText(e.condition||'', e.score ?? 0);
      const recText = rec.recommendation || '';
      if(recText && dispoMatches(recText, e.disposition||'')) adherentMatches++;
    }
  });
  const completionRate = total ? Math.round((completed/total)*100) : 0;
  const adherenceRate = completedWithCondition ? Math.round((adherentMatches/completedWithCondition)*100) : 0;

  // Average scores per module (completed only)
  const byMod = {};
  encs.forEach(e=>{
    if(e.status!=='completed' || !e.condition || e.score==null) return;
    if(!byMod[e.condition]) byMod[e.condition] = {sum:0, n:0};
    byMod[e.condition].sum += e.score;
    byMod[e.condition].n += 1;
  });
  function avgFor(code){
    const m = byMod[code];
    if(!m || !m.n) return '—';
    const v = m.sum / m.n;
    return v % 1 === 0 ? String(v) : v.toFixed(1);
  }

  const kpis = [
    {label:'Total Encounters', value:String(total), sub: active>0 ? active+' active' : 'All completed'},
    {label:'Completion Rate', value: total? (completionRate+'%') : '—', sub: total? completed+'/'+total+' completed' : 'No encounters yet'},
    {label:'Guideline Adherence', value: completedWithCondition? (adherenceRate+'%') : '—', sub: completedWithCondition? adherentMatches+'/'+completedWithCondition+' aligned' : 'No scored encounters yet'},
    {label:'Avg HEART Score', value: avgFor('HEART'), sub:'Completed HEART encounters'},
    {label:'Avg CURB-65 Score', value: avgFor('CURB65'), sub:'Completed CURB-65 encounters'},
    {label:'Avg sPESI Score', value: avgFor('sPESI'), sub:'Completed sPESI encounters'},
    {label:'Avg CHA₂DS₂-VASc Score', value: avgFor('CHA2DS2-VASc'), sub:'Completed CHA₂DS₂-VASc encounters'}
  ];

  kpis.forEach(k=>{
    const card = document.createElement('div');
    card.className = 'kpi';
    card.innerHTML = `
      <div class="kpi-label">${k.label}</div>
      <div class="kpi-value">${k.value}</div>
      <div class="kpi-sub">${k.sub}</div>
    `;
    host.appendChild(card);
  });
}

function renderAdminReports(){
  renderQualityKpis();
  const tb=$('#adhReport'); if(!tb) return;
  tb.innerHTML='';
  const completed=state.encounters.filter(e=>e.status==='completed');
  if(completed.length===0){
    tb.innerHTML='<tr><td colspan="7" class="muted">No completed encounters yet.</td></tr>';
  }else{
    completed.slice(0,200).forEach(e=>{
      const rec=recommendText(e.condition||'', e.score??0); const recText=rec.recommendation||'';
      const match=(!e.disposition||!recText)?'—':(dispoMatches(recText,e.disposition)?'Yes':'No');
     const tr=document.createElement('tr');
if(e.priority === 'Urgent'){
  tr.classList.add('urgent-row');
}

      tr.innerHTML=`<td>${new Date(e.dischargeAt||e.completedAt||e.createdAt).toLocaleString()}</td>
        <td>${e.patient?.name||'—'}</td><td>${e.condition||'—'}</td><td>${e.score??'—'}</td>
        <td>${shorten(recText)}</td><td>${e.disposition||'—'}</td><td>${match}</td>`;
      tb.appendChild(tr);
    });
  }
  drawCharts();
  // simple provider trends demo
  const providers=['drsmith','drlee','drpatel','drwong'];
  const byProv={}; providers.forEach(p=>byProv[p]={count:0, adherent:0, total:0});
  state.encounters.forEach((e,i)=>{
    const p=providers[i%providers.length]; byProv[p].count++;
    if(e.status==='completed'){
      byProv[p].total++;
      const ok=dispoMatches((recommendText(e.condition||'', e.score??0).recommendation||''), e.disposition||'');
      byProv[p].adherent += ok?1:0;
    }
  });
  const byProvBars=Object.entries(byProv).map(([k,v])=>({label:k,count:v.count}));
  renderBarChart('#chartByProvider', byProvBars, {maxWidth:240});
  const adhBars=Object.entries(byProv).map(([k,v])=>({label:k,count: v.total?Math.round((v.adherent/v.total)*100):0 }));
  renderBarChart('#chartAdhProvider', adhBars, {percent:true});
}

function drawCharts(){
  const statusCounts=state.encounters.reduce((m,e)=>{ m[e.status]=(m[e.status]||0)+1; return m; },{});
  renderBarChart('#chartStatus', [{label:'Active',count:statusCounts.active||0},{label:'Completed',count:statusCounts.completed||0}]);
  const byModule={}; state.encounters.forEach(e=>{ if(!e.condition||e.score==null) return;
    if(!byModule[e.condition]) byModule[e.condition]={sum:0,n:0}; byModule[e.condition].sum+=e.score; byModule[e.condition].n+=1; });
  renderBarChart('#chartModuleAvg', Object.entries(byModule).map(([k,v])=>({label:k,count:v.n?(v.sum/v.n):0})), {maxWidth:220});
  const done=state.encounters.filter(e=>e.status==='completed');
  const matches=done.filter(e=>dispoMatches((recommendText(e.condition||'', e.score??0).recommendation||''), e.disposition||'')).length;
  const rate=done.length?Math.round((matches/done.length)*100):0;
  renderBarChart('#chartAdherence', [{label:'Adherence %',count:rate}], {percent:true});
}

function dispoMatches(recText, dispo){
  const r=recText.toLowerCase(), d=(dispo||'').toLowerCase();
  if(r.includes('outpatient')&&d.includes('discharge')) return true;
  if(r.includes('inpatient')&&(d.includes('admit')||d.includes('ward')||d.includes('icu'))) return true;
  if(r.includes('observation')&&d.includes('observation')) return true;
  return false;
}
function shorten(s){ return (s||'').length>80 ? (s.slice(0,77)+'…') : (s||''); }
function renderBarChart(sel, items, {percent=false, maxWidth=320}={}){
  const host=$(sel); if(!host) return; host.innerHTML='';
  if(!items||items.length===0){ host.innerHTML='<div class="muted small">No data yet</div>'; return; }
  const max=Math.max(1,...items.map(i=>i.count));
  items.forEach(i=>{
    const row=document.createElement('div'); row.className='bar';
    const label=document.createElement('div'); label.className='label'; label.textContent=i.label;
    const bar=document.createElement('div'); bar.className='value';
    const w=percent?i.count:Math.round((i.count/max)*maxWidth);
    bar.style.width=(percent?Math.min(100,i.count):w)+'px';
    const count=document.createElement('div'); count.className='count'; count.textContent=percent?(i.count+'%'):i.count;
    row.append(label,bar,count); host.appendChild(row);
  });
}

// -------- Module dispositions & builtin scores (fallback) --------
const moduleDispo={
  "sPESI":["Discharge Home from ED","Observation Unit / Short Stay for further risk stratification","Admit to General Ward","Admit to Step-Down Unit","Admit to Intensive Care Unit (ICU)","Transfer to Higher Level of Care","Palliative / Comfort Care Pathway"],
  "CHA2DS2-VASc":["Discharge Home with outpatient anticoagulation follow-up","Observation for rate or rhythm control","Admit to Ward for monitoring / initiation of anticoagulation","Admit to ICU for hemodynamic instability","Refer to Electrophysiology / Cardiology Specialist","Palliative / Rate-control only management"],
  "CURB65":["Discharge Home (outpatient antibiotics)","Observation / Short-Stay Admission","Admit to General Ward","Admit to ICU (severe pneumonia)","Transfer to Higher Level of Care","Palliative Management"],
  "HEART":["Discharge Home (low risk)","Observation Unit for serial troponins","Admit to Ward for further cardiac workup","Admit to Cardiac ICU (high-risk/ACS)","Transfer to Cath Lab","Palliative / Non-interventional approach"]
};

const builtinScores=[
  { code:"sPESI", displayName_en:"Simplified PESI (Pulmonary Embolism Severity Index)", inputs:[
      {name:"age",label_en:"Age (years)",type:"number",desc_en:"Patient age in full years."},
      {name:"cancer",label_en:"Active Cancer",type:"boolean",desc_en:"Known active malignancy under treatment or palliative care."},
      {name:"chf",label_en:"History of Heart Failure",type:"boolean",desc_en:"Documented diagnosis of congestive heart failure."},
      {name:"hr_over_110",label_en:"Heart Rate > 110 bpm",type:"boolean",desc_en:"Current heart rate exceeds 110 beats per minute."},
      {name:"sbp_under_100",label_en:"Systolic BP < 100 mmHg",type:"boolean",desc_en:"Current systolic blood pressure under 100 mmHg."},
      {name:"spo2_under_90",label_en:"O2 Saturation < 90%",type:"boolean",desc_en:"Pulse oximetry lower than 90% on room air."}
    ],
    calculation:{type:"weighted_booleans",map:{cancer:1,chf:1,hr_over_110:1,sbp_under_100:1,spo2_under_90:1},
    interpretation:[{min:0,max:0,label_en:"Low risk — outpatient treatment likely appropriate"},{min:1,max:5,label_en:"High risk — consider inpatient management"}]}},
  { code:"CHA2DS2-VASc", displayName_en:"CHA₂DS₂-VASc (Atrial Fibrillation Stroke Risk)", inputs:[
      {name:"chf",label_en:"Congestive Heart Failure",type:"boolean",desc_en:"History of LV dysfunction or HF."},
      {name:"htn",label_en:"Hypertension",type:"boolean",desc_en:"History of hypertension or on treatment."},
      {name:"age75",label_en:"Age ≥ 75 years",type:"boolean",desc_en:"Age seventy-five or older."},
      {name:"diabetes",label_en:"Diabetes Mellitus",type:"boolean",desc_en:"Type 1 or Type 2 diabetes."},
      {name:"stroke",label_en:"Prior Stroke/TIA/Thromboembolism",type:"boolean",desc_en:"History of ischemic stroke, TIA, or systemic embolism."},
      {name:"vascular",label_en:"Vascular Disease",type:"boolean",desc_en:"MI, PAD, or aortic plaque."},
      {name:"age65_74",label_en:"Age 65–74 years",type:"boolean",desc_en:"Age between 65 and 74 years."},
      {name:"sex_female",label_en:"Female Sex",type:"boolean",desc_en:"Female sex at birth."}
    ],
    calculation:{type:"weighted_booleans",map:{chf:1,htn:1,age75:2,diabetes:1,stroke:2,vascular:1,age65_74:1,sex_female:1},
    interpretation:[{min:0,max:1,label_en:"Low–Moderate risk — consider anticoagulation"},{min:2,max:9,label_en:"High risk — anticoagulation recommended"}]}},
  { code:"CURB65", displayName_en:"CURB-65 (Community-Acquired Pneumonia Severity)", inputs:[
      {name:"confusion",label_en:"Confusion",type:"boolean",desc_en:"New disorientation to person, place, or time."},
      {name:"urea_over_7",label_en:"Urea > 7 mmol/L",type:"boolean",desc_en:"Blood urea nitrogen above 7 mmol/L (~20 mg/dL)."},
      {name:"rr_over_30",label_en:"Respiratory Rate ≥ 30",type:"boolean",desc_en:"Breathing at or above 30/min."},
      {name:"sbp_under_90",label_en:"Systolic BP < 90 mmHg",type:"boolean",desc_en:"Systolic BP under 90 mmHg."},
      {name:"age_over_65",label_en:"Age ≥ 65",type:"boolean",desc_en:"Age sixty-five or older."}
    ],
    calculation:{type:"sum_booleans",map:{confusion:1,urea_over_7:1,rr_over_30:1,sbp_under_90:1,age_over_65:1},
    interpretation:[{min:0,max:1,label_en:"Low risk — outpatient likely appropriate"},{min:2,max:2,label_en:"Moderate risk — consider inpatient treatment"},{min:3,max:5,label_en:"High risk — consider ICU admission"}]}},
  { code:"HEART", displayName_en:"HEART Score (Chest Pain Risk Stratification)", inputs:[
      {name:"history",label_en:"History (slightly/moderately/highly suspicious)",type:"choice",choices:["slight","moderate","high"],desc_en:"Clinician’s overall impression of history quality."},
      {name:"ecg",label_en:"ECG (normal/nonspecific/ST deviation)",type:"choice",choices:["normal","nonspecific","st_deviation"],desc_en:"Most concerning ECG finding."},
      {name:"age",label_en:"Age (years)",type:"number",desc_en:"Patient age in full years."},
      {name:"risk_factors",label_en:"Number of risk factors (0–3+)",type:"number",desc_en:"Count of CAD risk factors (DM, smoking, HTN, HLD, FHx, obesity)."},
      {name:"troponin",label_en:"Troponin (normal/1–3x/>3x normal)",type:"choice",choices:["normal","1-3x",">3x"],desc_en:"Initial troponin, relative to normal range."}
    ],
    calculation:{type:"sum_fields",sum_fields:["history_score","ecg_score","age_score","risk_factors_score","troponin_score"],
    interpretation:[{min:0,max:3,label_en:"Low risk — discharge possible"},{min:4,max:6,label_en:"Moderate risk — observation advised"},{min:7,max:10,label_en:"High risk — consider early invasive strategy"}]}}
];

// -------- Recommendations helper (restored) --------
function recommendText(code, score){
  if(code==='sPESI'){
    if(score===0) return {recommendation:'Outpatient management appropriate with reliable follow-up within 48h.'};
    return {recommendation:'Inpatient management advised; consider monitored setting.',
            caution:'Assess RV strain, hemodynamic instability, and bleeding risk before anticoagulation.'};
  }
  if(code==='CHA2DS2-VASc'){
    if(score<=1) return {recommendation:'Low–moderate risk: consider anticoagulation based on patient factors.'};
    return {recommendation:'High risk: anticoagulation recommended unless contraindicated.',
            caution:'Assess bleeding risk (HAS-BLED); use shared decision-making.'};
  }
  if(code==='CURB65'){
    if(score<=1) return {recommendation:'Outpatient oral antibiotics with close follow-up.'};
    if(score===2) return {recommendation:'Consider inpatient admission for IV antibiotics and monitoring.'};
    return {recommendation:'High risk: ICU-level care or close monitoring.',
            caution:'Evaluate for sepsis and organ dysfunction.'};
  }
  if(code==='HEART'){
    if(score<=3) return {recommendation:'Low risk: discharge with outpatient stress testing may be appropriate.'};
    if(score<=6) return {recommendation:'Moderate risk: observation with serial troponins/ECGs recommended.'};
    return {recommendation:'High risk: consider early invasive strategy and Cardiology consult.',
            caution:'If dynamic ECG changes or ongoing pain, activate pathway.'};
  }
  return {recommendation:'Proceed per clinical judgment and local protocol.'};
}

// -------- Init --------
(function init(){
  const savedUser=sessionStorage.getItem('user');
  const savedEnc=sessionStorage.getItem('currentEncounterId');
  if(savedUser){ state.user=JSON.parse(savedUser); if($('#userRoleBadge')) $('#userRoleBadge').textContent=state.user.display; }
  if(savedEnc){ state.currentEncounterId=savedEnc; }
  if(!state.user){ showOnly('#loginScreen'); hideProgress(); return; }
  if(state.user.role==='admission'){ showOnly('#admissionDash'); hideProgress(); renderAdmissionList(); }
  if(state.user.role==='provider'){  showOnly('#providerDash');  hideProgress(); renderProviderList(); }
  if(state.user.role==='admin'){     showOnly('#adminDash');     hideProgress(); renderAdminReports(); }
})();

// ===== End main.js =====

document.querySelector('#dischargeNoScoreBtn')?.addEventListener('click', ()=>{
 const enc=getCurrentEncounter(); if(!enc) return;
 enc.disposition="Discharged without scoring";
 enc.notes=document.querySelector('#dischargeNotes')?.value||'';
 enc.completedAt=new Date().toISOString();
 saveEncounters(); renderAdmissionList(); showOnly('#admissionDash'); hideProgress();
});

// --- i18n wiring ---
document.addEventListener('DOMContentLoaded', ()=>{
  // activate lang buttons
  document.querySelectorAll('.lang-toggle button').forEach(btn=>{
    btn.addEventListener('click', ()=>setLanguage(btn.dataset.lang));
    btn.classList.toggle('active', btn.dataset.lang===currentLang);
  });
  applyTranslations();
});

// Admissions: priority triage pill behavior
(function(){
  const group = document.getElementById('admPriorityGroup');
  if(!group) return;
  const hidden = document.getElementById('admPriority');
  const buttons = Array.from(group.querySelectorAll('.priority-pill'));
  buttons.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const val = btn.dataset.priority || '';
      if(hidden) hidden.value = val;
      buttons.forEach(b=>b.classList.remove('active','low','med','high','critical'));
      if(!val) return;
      btn.classList.add('active');
     buttons.forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const val = btn.dataset.priority || '';
    if(hidden) hidden.value = val;

    buttons.forEach(b=>b.classList.remove('active','low','med','high','urgent'));

    if(!val) return;
    btn.classList.add('active');

    if(val === 'Low') btn.classList.add('low');
    if(val === 'Medium') btn.classList.add('med');
    if(val === 'High') btn.classList.add('high');
    if(val === 'Urgent') btn.classList.add('urgent');
  });
});

    });
  });
})();
