/* Hayat — interface : onglets, carte flottante, relevés, tendances, mission. */

const state = {tab: 'body', day: 90, scenario: 'nominal', sys: 'heart', xray: true, playing: false, overrides: {}};
let baseSeries = null, _series = null, _ev = null, playTimer = null;
const card = $('card'), cardBody = $('cardBody');

/* ---------- données courantes (série simulée + relevés saisis) ---------- */
function series(){
  if(!_series) _series = baseSeries.map(d => { const o = state.overrides[d.day]; if(!o) return d;
    const m = {...d, flags: o.flags || []}; for(const s of SYS) if(o[s]) m[s] = {...d[s], ...o[s]}; return m; });
  return _series;
}
const ev = () => _ev || (_ev = evaluate(series(), state.day));
const invalidate = () => { _series = null; _ev = null; };

function save(){ try { localStorage.setItem('hayat.v1', JSON.stringify({scenario: state.scenario, day: state.day, overrides: state.overrides, sys: state.sys})); } catch(e){} }
function load(){ try { const j = JSON.parse(localStorage.getItem('hayat.v1') || '{}');
  if(SCENARIOS[j.scenario]) state.scenario = j.scenario; if(j.day) state.day = clamp(+j.day, 1, MISSION_DAYS);
  if(j.overrides && typeof j.overrides === 'object') state.overrides = j.overrides; if(SYS.includes(j.sys)) state.sys = j.sys; } catch(e){} }

/* ---------- petites aides d'affichage ---------- */
function toast(title, text, kind = 'info'){
  const box = $('toasts'); while(box.children.length >= 3) box.firstChild.remove();          // 3 alertes visibles au maximum
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = `<b>${title}</b><span>${text}</span>`;
  box.appendChild(t); setTimeout(() => t.classList.add('out'), 4200); setTimeout(() => t.remove(), 4800);
}
const dot = l => `<i class="dot l${l}"></i>`;
const badge = l => `<span class="badge l${l}">${LEVEL_NAME[l]}</span>`;

function metricsOf(s, cur, e){
  const B = e.base, w = series().slice(Math.max(0, state.day - 3), state.day);
  switch(s){
    case 'heart': return [['Fréquence au repos', `${cur.heart.hr.toFixed(0)} bpm`, `référence ${B.hr.toFixed(0)}`], ['Variabilité cardiaque', `${cur.heart.hrv.toFixed(0)} ms`, `référence ${B.hrv.toFixed(0)}`], ['Tension systolique', `${cur.heart.sys.toFixed(0)} mmHg`, '']];
    case 'bone':  return [['Exercice du jour', `${cur.bone.ex.toFixed(0)} min`, 'cible 120'], ['Indice de force', cur.bone.strength.toFixed(0), `référence ${B.strength.toFixed(0)}`], ['Perte osseuse estimée', `${cur.bone.loss.toFixed(1)} %`, 'simulation']];
    case 'sleep': return [['Sommeil (nuit)', `${cur.sleep.hours.toFixed(1)} h`, 'cible 7 h'], ['Moyenne 3 nuits', `${mean(w, x => x.sleep.hours).toFixed(1)} h`, ''], ['Qualité', `${cur.sleep.eff.toFixed(0)} %`, '']];
    case 'mind':  return [['Humeur', `${cur.mind.mood.toFixed(0)}/100`, `référence ${B.mood.toFixed(0)}`], ['Stress', `${cur.mind.stress.toFixed(0)}/100`, ''], ['', '', '']].slice(0, 2);
    case 'eye':   return [['Acuité', cur.eye.acuity.toFixed(2), `référence ${B.acuity.toFixed(2)}`], ['Grille d\'Amsler', ['lignes droites', 'légèrement déformée', 'très déformée'][cur.eye.amsler], '']];
  }
}

/* ---------- onglets ---------- */
function tabBody(){
  const e = ev(), cur = series()[state.day - 1], s = state.sys, lv = e[s].level;
  const rows = SYS.map(k => `<button class="sys${k === s ? ' on' : ''}" data-act="sys" data-sys="${k}">${dot(e[k].level)}<span class="nm">${SYS_INFO[k].label}</span><span class="sc">${e[k].score}</span></button>`).join('');
  return `<h2 class="ctitle"><span class="hl">Corps</span></h2>
    <p>Cliquez sur une pastille du corps ou sur un système. Chaque valeur est comparée à <b>votre propre référence</b>.</p>
    <div class="syslist">${rows}</div>
    <div class="detail l${lv}">
      <div class="dh"><b>${SYS_INFO[s].label}</b>${badge(lv)}</div>
      <p class="why">${e[s].reason}</p>
      <div class="mets">${metricsOf(s, cur, e).filter(m => m[0]).map(m => `<div><small>${m[0]}</small><b>${m[1]}</b><em>${m[2]}</em></div>`).join('')}</div>
      <canvas class="chart" data-chart="${s}"></canvas>
      <div class="advice"><small>Que faire ?</small><p>${ADVICE[s][lv]}</p></div>
      <button class="btn${lv ? ' big' : ' ghost'}" data-act="earth">${lv ? 'Contacter la Terre' : 'Contacter la Terre quand même'}</button>
    </div>`;
}

function tabLog(){
  const e = ev(), d = state.day, cur = series()[d - 1], o = state.overrides[d] || {}, fl = new Set((cur.flags || []));
  const acu = Math.round(clamp((e.base.acuity - cur.eye.acuity) / .12, 0, 2.4));
  return `<h2 class="ctitle"><span class="hl">Relevé du jour ${d}</span></h2>
    <p>Saisissez vos mesures : <b>les statuts se mettent à jour tout de suite</b>.${o.flags || o.sleep ? ' <em class="muted">(relevé déjà saisi pour ce jour)</em>' : ''}</p>
    <div class="grid2">
      <div><label for="l-hours">Sommeil (h)</label><input id="l-hours" type="number" step=".1" min="0" max="14" value="${cur.sleep.hours.toFixed(1)}"></div>
      <div><label for="l-hr">Fréquence au repos</label><input id="l-hr" type="number" min="30" max="200" value="${Math.round(cur.heart.hr)}"></div>
      <div><label for="l-ex">Exercice (min)</label><input id="l-ex" type="number" min="0" max="300" value="${Math.round(cur.bone.ex)}"></div>
      <div><label for="l-acu">Vue</label><select id="l-acu"><option value="0"${acu === 0 ? ' selected' : ''}>Normale</option><option value="1"${acu === 1 ? ' selected' : ''}>Un peu floue</option><option value="2"${acu >= 2 ? ' selected' : ''}>Floue</option></select></div>
    </div>
    <label for="l-mood">Humeur <span id="l-moodv">${Math.round(cur.mind.mood)}</span></label><input id="l-mood" type="range" min="0" max="100" value="${Math.round(cur.mind.mood)}">
    <label for="l-stress">Stress <span id="l-stressv">${Math.round(cur.mind.stress)}</span></label><input id="l-stress" type="range" min="0" max="100" value="${Math.round(cur.mind.stress)}">
    <label for="l-ams">Grille d'Amsler</label><select id="l-ams"><option value="0"${cur.eye.amsler === 0 ? ' selected' : ''}>Lignes droites</option><option value="1"${cur.eye.amsler === 1 ? ' selected' : ''}>Légèrement déformées</option><option value="2"${cur.eye.amsler === 2 ? ' selected' : ''}>Très déformées</option></select>
    <h3>Signes ressentis</h3>
    ${SYMPTOMS.map(x => `<label class="sym${x.red ? ' red' : ''}"><input type="checkbox" data-flag="${x.id}"${fl.has(x.id) ? ' checked' : ''}><span>${x.label}</span></label>`).join('')}
    <div class="row"><button class="btn big" data-act="savelog">Enregistrer le relevé</button><button class="btn ghost" data-act="clearlog">Effacer</button></div>`;
}

function tabTrends(){
  const e = ev(), cur = series()[state.day - 1];
  return `<h2 class="ctitle"><span class="hl">Tendances</span></h2>
    <p>Pointillé : votre référence. Zones orange et rouge : seuils d'alerte. Traits orange : événements de la mission.</p>` +
    SYS.map(s => { const sp = chartSpec(s, e.base);
      return `<div class="trend"><div class="dh"><b>${SYS_INFO[s].label}</b><span class="tv">${sp.label} : <b>${sp.get(cur).toFixed(s === 'eye' ? 2 : s === 'sleep' ? 1 : 0)} ${sp.unit}</b> ${dot(e[s].level)}</span></div><canvas class="chart" data-chart="${s}"></canvas></div>`; }).join('');
}

function tabMission(){
  const sc = SCENARIOS[state.scenario];
  return `<h2 class="ctitle"><span class="hl">Mission</span></h2>
    <p>Choisissez un scénario puis faites avancer le temps avec le curseur du bas (ou ▶) pour voir l'évolution du corps.</p>
    <div class="scns">${Object.entries(SCENARIOS).map(([k, v]) => `<button class="scn${k === state.scenario ? ' on' : ''}" data-act="scn" data-scn="${k}"><b>${v.label}</b><span>${v.desc}</span></button>`).join('')}</div>
    <h3>Événements</h3>
    ${sc.events.length ? sc.events.map(x => `<button class="evt" data-act="goto" data-day="${x.day}"><b>J${x.day}</b> ${x.text}</button>`).join('') : '<p class="muted">Aucun événement dans ce scénario.</p>'}
    <div class="row"><button class="btn" data-act="replay">Rejouer la mission</button><button class="btn ghost" data-act="resetlogs">Effacer mes relevés</button></div>
    <div class="callout">Projet pédagogique : toutes les données sont <b>fictives</b>. Hayat ne remplace pas un avis médical et ne pose aucun diagnostic.</div>`;
}

function renderCard(){
  const top = cardBody.scrollTop;
  if(state.tab === 'earth') cardBody.innerHTML = `<div id="earthRoot">${Earth.view(ev(), state.day)}</div>`;
  else cardBody.innerHTML = {body: tabBody, log: tabLog, trends: tabTrends, mission: tabMission}[state.tab]();
  if(state.tab === 'earth') Earth.bind($('earthRoot'), () => ({ev: ev(), day: state.day}));
  drawCharts(); cardBody.scrollTop = top;
}
function drawCharts(){
  const e = ev(), sr = series(), evs = SCENARIOS[state.scenario].events;
  cardBody.querySelectorAll('canvas.chart').forEach(c => drawChart(c, sr, state.day, chartSpec(c.dataset.chart, e.base), evs));
}

/* ---------- barre du bas, corps 3D ---------- */
function renderDock(){
  const e = ev(), g = e.global;
  $('dayLabel').textContent = 'Jour ' + state.day; $('day').value = state.day;
  $('idx').textContent = g.index; $('idxBox').className = 'index l' + g.level;
  const lc = $('linkChip'); lc.textContent = Earth.linkLabel(); lc.className = 'linkchip l' + Earth.linkLevel();
  $('play').textContent = state.playing ? '❚❚' : '▶'; $('play').setAttribute('aria-label', state.playing ? 'Pause' : 'Lecture');
  Body.setStatus(Object.fromEntries(SYS.map(s => [s, e[s].level]))); Body.setHr(series()[state.day - 1].heart.hr);
}
function renderAll(){ renderDock(); renderCard(); }

/* ---------- actions ---------- */
function setTab(t){
  state.tab = t; document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  card.classList.remove('hidden'); $('btnCard').classList.add('active'); resize(); card.scrollTop = 0; cardBody.scrollTop = 0; renderCard();
}
function setDay(d){
  d = clamp(Math.round(d), 1, MISSION_DAYS); const before = ev(), pl = SYS.map(s => before[s].level), pd = state.day;
  state.day = d; _ev = null; const cur = ev();
  if(d > pd && d - pd <= 3){
    SYS.forEach((s, i) => { if(cur[s].level > pl[i]) toast(`Alerte · ${SYS_INFO[s].label}`, `Passage en ${LEVEL_NAME[cur[s].level].toLowerCase()} : ${cur[s].reason}`, cur[s].level === 2 ? 'bad' : 'warn'); });
    for(const x of SCENARIOS[state.scenario].events) if(x.day > pd && x.day <= d) toast('Événement', x.text, 'info');
  }
  save(); renderAll();
}
function setScenario(k){ state.scenario = k; $('scn').value = k; baseSeries = generateMission(k); state.overrides = {}; invalidate(); save(); renderAll(); }
function play(on){
  state.playing = on; clearInterval(playTimer);
  if(on){ if(state.day >= MISSION_DAYS) setDay(1); playTimer = setInterval(() => { if(state.day >= MISSION_DAYS){ play(false); return; } setDay(state.day + 1); }, 140); }
  renderDock();
}

function saveLog(){
  const d = state.day, B = ev().base, v = id => +$(id).value;
  state.overrides[d] = {sleep: {hours: clamp(v('l-hours'), 0, 14)}, heart: {hr: clamp(v('l-hr'), 30, 200)}, bone: {ex: clamp(v('l-ex'), 0, 300)},
    mind: {mood: v('l-mood'), stress: v('l-stress')}, eye: {acuity: B.acuity - [0, .12, .3][v('l-acu')], amsler: v('l-ams')},
    flags: [...cardBody.querySelectorAll('[data-flag]:checked')].map(x => x.dataset.flag)};
  invalidate(); save(); toast('Relevé enregistré', 'Les statuts sont mis à jour.', 'ok'); renderAll();
}

cardBody.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if(!b) return; const a = b.dataset.act;
  if(a === 'sys'){ state.sys = b.dataset.sys; Body.select(state.sys); renderCard(); save(); }
  else if(a === 'earth'){ Earth.S.symptoms.clear(); setTab('earth'); }
  else if(a === 'savelog') saveLog();
  else if(a === 'clearlog'){ delete state.overrides[state.day]; invalidate(); save(); renderAll(); }
  else if(a === 'scn') setScenario(b.dataset.scn);
  else if(a === 'goto') setDay(+b.dataset.day);
  else if(a === 'replay'){ state.day = 1; _ev = null; renderAll(); play(true); }
  else if(a === 'resetlogs'){ state.overrides = {}; invalidate(); save(); renderAll(); }
});
cardBody.addEventListener('input', e => { if(e.target.id === 'l-mood') $('l-moodv').textContent = e.target.value; if(e.target.id === 'l-stress') $('l-stressv').textContent = e.target.value; });

document.querySelectorAll('.mode-btn').forEach(b => b.onclick = () => setTab(b.dataset.tab));
$('btnCard').onclick = () => { const show = card.classList.contains('hidden'); card.classList.toggle('hidden', !show); $('btnCard').classList.toggle('active', show); resize(); if(show) renderCard(); };
$('cardClose').onclick = () => { card.classList.add('hidden'); $('btnCard').classList.remove('active'); resize(); };
$('btnXray').onclick = () => { state.xray = !state.xray; Body.setXray(state.xray); $('btnXray').classList.toggle('active', state.xray); $('btnXray').lastChild.textContent = state.xray ? 'Rayons X' : 'Combinaison'; };
$('day').oninput = e => setDay(+e.target.value);
$('play').onclick = () => play(!state.playing);
$('scn').onchange = e => setScenario(e.target.value);
$('linkChip').onclick = () => setTab('earth');
Body.onSelect = s => { state.sys = s; save(); setTab('body'); };

Earth.onChange = () => { renderCard(); renderDock(); };
Earth.goLog = () => setTab('log');
setInterval(() => { if(Earth.tick()){ renderCard(); renderDock(); toast('Réponse de la Terre', 'Le centre médical a répondu (simulation).', 'ok'); } }, 500);

/* ---------- démarrage (avec liens profonds : #tab=earth&day=95&scenario=sleep&sys=sleep&xray=0&notes=0&fresh=1) ---------- */
(function init(){
  const q = new URLSearchParams(location.hash.slice(1));
  if(q.get('fresh') !== '1') load();
  if(SCENARIOS[q.get('scenario')]) state.scenario = q.get('scenario');
  if(q.get('day')) state.day = clamp(+q.get('day'), 1, MISSION_DAYS);
  if(SYS.includes(q.get('sys'))) state.sys = q.get('sys');
  if(['body', 'log', 'trends', 'earth', 'mission'].includes(q.get('tab'))) state.tab = q.get('tab');
  baseSeries = generateMission(state.scenario);
  $('scn').innerHTML = Object.entries(SCENARIOS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join(''); $('scn').value = state.scenario;
  Body.select(state.sys); state.xray = q.get('xray') !== '0'; Body.setXray(state.xray);
  $('btnXray').classList.toggle('active', state.xray); $('btnXray').lastChild.textContent = state.xray ? 'Rayons X' : 'Combinaison';
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));
  if(innerWidth < 900 || q.get('notes') === '0'){ card.classList.add('hidden'); $('btnCard').classList.remove('active'); }
  resize(); renderAll();
})();
addEventListener('hashchange', () => location.reload());                                    // un nouveau lien profond recharge l'état
