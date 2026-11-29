/* Hayat — « Lien avec la Terre » : prépare le message, affiche le compte à rebours de la réponse
   et guide l'astronaute pendant l'attente. Réponses du sol FICTIVES (démonstration). */

const Earth = (() => {
  const DELAYS = {
    moon: {label: 'Lune (≈ 1,3 s)', s: 1.3},
    near: {label: 'Mars proche (≈ 3 min)', s: 180},
    mid:  {label: 'Mars moyenne distance (≈ 12 min)', s: 720},
    far:  {label: 'Mars lointaine (≈ 22 min)', s: 1320},
  };
  const SPEEDS = [1, 60, 120, 600];
  const ANALYSIS = 240;                       // secondes de mission pour l'analyse au sol (simulation)
  const SEV_NAME = ['Surveillance', 'À surveiller de près', 'Prioritaire'];
  const S = {phase: 'idle', delay: 'mid', speed: 120, offline: false, symptoms: new Set(), sentAt: 0, replyAt: 0,
             sevSent: 0, idxSent: 0, packet: '', checks: {}, escalated: false, day: 0};
  let onChange = () => {};

  const fmt = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0'); };
  const totalSim = () => 2 * DELAYS[S.delay].s + ANALYSIS;

  function severity(ev){
    let sev = ev.global.level;
    for(const id of S.symptoms){ const sy = SYMPTOMS.find(x => x.id === id); sev = Math.max(sev, sy.red ? 2 : 1); }
    return sev;
  }

  function buildPacket(ev, day){
    const lines = ['HAYAT — MESSAGE SANTÉ (simulation)',
      `Jour de mission : ${day}/${MISSION_DAYS}`, `Priorité : ${SEV_NAME[severity(ev)].toUpperCase()}`, `Indice global : ${ev.global.index}/100`, ''];
    for(const s of SYS) lines.push(`• ${SYS_INFO[s].label} : ${LEVEL_NAME[ev[s].level].toUpperCase()} (${ev[s].score}/100) — ${ev[s].reason}`);
    const sym = [...S.symptoms].map(id => SYMPTOMS.find(x => x.id === id).label);
    lines.push('', 'Signes déclarés : ' + (sym.length ? sym.join(' ; ') : 'aucun'), '',
      `Demande : avis médical. Délai de liaison estimé : ${DELAYS[S.delay].label}.`, 'Données simulées, non médicales.');
    return lines.join('\n');
  }

  function guidance(ev){
    const it = [], add = (id, t, red = false) => it.push({id, t, red}), has = id => S.symptoms.has(id), lv = s => ev[s].level;
    if(has('dark') || (lv('mind') === 2)) add('m0', 'Ne restez pas seul·e : prévenez un coéquipier maintenant et restez avec lui ou elle.', true);
    if(has('chest') || lv('heart') === 2)  add('h0', 'Asseyez-vous, restez au calme et prévenez un coéquipier. Préparez le matériel médical de bord.', true);
    if(has('visionloss') || has('flash') || lv('eye') === 2) add('e0', 'Évitez les efforts et la lumière vive. Couvrez un œil pour tester l\'autre et notez ce que vous voyez.', true);
    if(has('bonepain') || lv('bone') === 2) add('b0', 'Immobilisez la zone douloureuse et évitez de la charger.', true);
    if(lv('heart') === 1 || has('palp'))   add('h1', 'Asseyez-vous, mesurez votre fréquence au repos et buvez un verre d\'eau.');
    if(lv('bone') === 1 || has('weak'))    add('b1', 'Reprenez une séance d\'exercice de résistance courte dès que vous vous sentez bien.');
    if(lv('sleep') >= 1 || has('insomnia') || has('fatigue')) add('s1', 'Baissez la lumière, évitez les écrans et demandez à alléger votre planning.');
    if((lv('mind') === 1 || has('anxiety')) && !has('dark')) add('m1', 'Faites une pause respiratoire de 5 minutes et parlez à un coéquipier.');
    if(lv('eye') === 1 || has('blur'))     add('e1', 'Refaites l\'acuité et la grille d\'Amsler, et évitez la lumière vive.');
    add('g1', 'Notez l\'heure et l\'évolution des symptômes : mieux, pareil ou pire.');
    add('g2', 'Refaites un relevé dans 30 minutes (onglet Relevé).');
    add('g3', 'Si cela empire, utilisez « Mon état empire » sans attendre la réponse.');
    return it;
  }

  function reply(sev){
    const t = [
      'Message bien reçu. Rien d\'inquiétant à ce stade. Continuez votre programme habituel et envoyez un relevé demain.',
      'Message bien reçu. Continuez la surveillance toutes les 2 heures, hydratez-vous, reposez-vous et renvoyez un relevé ce soir. Pas de signe d\'urgence pour l\'instant.',
      'Message reçu et traité en priorité. Appliquez le protocole d\'urgence correspondant de votre manuel de bord, restez accompagné·e d\'un coéquipier et envoyez un nouveau relevé dans 30 minutes. Un médecin vous rappelle à la prochaine fenêtre de liaison.',
    ];
    return t[sev];
  }

  function send(){
    if(S.offline){ S.phase = 'queued'; return; }
    S.phase = 'waiting'; S.sentAt = Date.now(); S.replyAt = S.sentAt + totalSim() / S.speed * 1000;
  }

  /* ---------- vue ---------- */
  function view(ev, day){
    const sev = severity(ev);
    const settings = `
      <div class="grid2">
        <div><label for="e-delay">Distance de la Terre</label>
          <select id="e-delay" data-e="delay">${Object.entries(DELAYS).map(([k, v]) => `<option value="${k}"${k === S.delay ? ' selected' : ''}>${v.label}</option>`).join('')}</select></div>
        <div><label for="e-speed">Vitesse de démo</label>
          <select id="e-speed" data-e="speed">${SPEEDS.map(v => `<option value="${v}"${v === S.speed ? ' selected' : ''}>${v === 1 ? '×1 (temps réel)' : '×' + v}</option>`).join('')}</select></div>
      </div>
      <label class="chk"><span>Liaison coupée (panne, éruption…)</span><input type="checkbox" data-e="offline"${S.offline ? ' checked' : ''}></label>`;
    let h = `<h2 class="ctitle"><span class="hl">Lien avec la Terre</span></h2>`;

    if(S.phase === 'idle'){
      const alerts = SYS.filter(s => ev[s].level >= 1);
      h += `<p>Quand la Terre est loin, Hayat prépare le message, guide pendant l'attente et surveille que cela n'empire pas.</p>` + settings + `<hr>
        <h3>État actuel</h3>` +
        (alerts.length ? alerts.map(s => `<div class="alert l${ev[s].level}"><b>${SYS_INFO[s].label} · ${LEVEL_NAME[ev[s].level]}</b><span>${ev[s].reason}</span></div>`).join('')
                       : `<div class="alert l0"><b>Aucune alerte</b><span>Tout est proche de votre référence. Vous pouvez tout de même contacter la Terre.</span></div>`) +
        `<h3>Signes ressentis</h3>` + SYS.map(s => `<div class="symgrp"><small>${SYS_INFO[s].label}</small>` +
          SYMPTOMS.filter(x => x.sys === s).map(x => `<label class="sym${x.red ? ' red' : ''}"><input type="checkbox" data-sym="${x.id}"${S.symptoms.has(x.id) ? ' checked' : ''}><span>${x.label}</span></label>`).join('') + '</div>').join('') +
        `<div class="triage l${sev}"><small>Priorité estimée</small><b>${SEV_NAME[sev]}</b></div>
        <button class="btn big" data-e="prepare">Préparer le message</button>`;
    }
    else if(S.phase === 'draft'){
      h += `<p>Voici le message qui part vers la Terre. Relisez-le, puis envoyez.</p><pre class="packet">${S.packet}</pre>` + settings +
        `<div class="row"><button class="btn big" data-e="send">${S.offline ? 'Mettre en file d\'attente' : 'Envoyer à la Terre'}</button><button class="btn ghost" data-e="back">Retour</button></div>`;
    }
    else if(S.phase === 'queued'){
      h += `<div class="alert l1"><b>Liaison coupée : message en attente</b><span>Il partira automatiquement dès le retour du signal. En attendant, suivez les consignes ci-dessous.</span></div>` + settings +
        guideHTML(ev) + `<button class="btn ghost" data-e="reset">Annuler le message</button>`;
    }
    else if(S.phase === 'waiting'){
      const left = Math.max(0, S.replyAt - Date.now()), tot = S.replyAt - S.sentAt;
      h += (S.escalated ? `<div class="alert l2"><b>Escalade : n'attendez plus la réponse</b><span>Prévenez immédiatement le commandant et l'officier médical de bord, appliquez la procédure d'urgence de votre manuel et gardez un coéquipier près de vous. Le message prioritaire est déjà parti.</span></div>` : '') +
        `<div class="countdown"><small>Réponse de la Terre dans</small><b id="e-cd">${fmt(left / 1000 * S.speed)}</b><small>temps de mission · ${Math.ceil(left / 1000)} s de démo</small>
          <div class="bar"><i id="e-bar" style="width:${Math.round((1 - left / tot) * 100)}%"></i></div>
          <small>Message envoyé · aller-retour ${DELAYS[S.delay].label.split(' (')[0]} + analyse au sol</small></div>` +
        `<p class="lead">Hayat vous guide jusqu'à l'arrivée de la réponse :</p>` + guideHTML(ev) +
        `<div class="row"><button class="btn" data-e="newlog">Nouveau relevé</button>${S.escalated ? '' : '<button class="btn danger" data-e="worse">Mon état empire</button>'}</div>` +
        `<details><summary>Voir le message envoyé</summary><pre class="packet">${S.packet}</pre></details>`;
    }
    else if(S.phase === 'replied'){
      h += `<div class="reply"><small>Centre médical au sol · réponse fictive pour la démonstration</small><p>${reply(S.sevSent)}</p></div>
        <div class="compare"><div><small>À l'envoi</small><b>${S.idxSent}</b></div><span>→</span><div><small>Maintenant (jour ${day})</small><b>${ev.global.index}</b></div></div>
        <p class="muted">La réponse est arrivée après environ ${fmt(totalSim())} de temps de mission.</p>
        <button class="btn big" data-e="reset">Terminer l'échange</button>`;
    }
    return h;
  }

  function guideHTML(ev){
    return `<ul class="guide">` + guidance(ev).map(g => `<li class="${g.red ? 'red' : ''}"><label><input type="checkbox" data-chk="${g.id}"${S.checks[g.id] ? ' checked' : ''}><span>${g.t}</span></label></li>`).join('') + `</ul>`;
  }

  /* ---------- interactions (délégation d'événements) ---------- */
  function bind(root, ctx){
    root.onchange = e => {
      const t = e.target;
      if(t.dataset.sym){ t.checked ? S.symptoms.add(t.dataset.sym) : S.symptoms.delete(t.dataset.sym); onChange(); }
      else if(t.dataset.chk){ S.checks[t.dataset.chk] = t.checked; }
      else if(t.dataset.e === 'delay'){ S.delay = t.value; }
      else if(t.dataset.e === 'speed'){ S.speed = +t.value; }
      else if(t.dataset.e === 'offline'){ S.offline = t.checked; if(!S.offline && S.phase === 'queued') send(); onChange(); }
    };
    root.onclick = e => {
      const b = e.target.closest('[data-e]'); if(!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
      const a = b.dataset.e, {ev, day} = ctx();
      if(a === 'prepare'){ S.packet = buildPacket(ev, day); S.phase = 'draft'; }
      else if(a === 'back') S.phase = 'idle';
      else if(a === 'send'){ S.sevSent = severity(ev); S.idxSent = ev.global.index; S.day = day; S.escalated = false; S.checks = {}; send(); }
      else if(a === 'reset'){ S.phase = 'idle'; S.symptoms.clear(); S.escalated = false; }
      else if(a === 'worse'){ S.escalated = true; S.sevSent = 2; }
      else if(a === 'newlog'){ if(Earth.goLog) Earth.goLog(); return; }
      onChange();
    };
  }

  /* appelé toutes les 500 ms : passe à « réponse reçue » et met à jour le compte à rebours sans tout redessiner */
  function tick(){
    if(S.phase !== 'waiting') return false;
    const left = S.replyAt - Date.now();
    if(left <= 0){ S.phase = 'replied'; return true; }
    const cd = document.getElementById('e-cd'), bar = document.getElementById('e-bar');
    if(cd) cd.textContent = fmt(left / 1000 * S.speed);
    if(bar) bar.style.width = Math.round((1 - left / (S.replyAt - S.sentAt)) * 100) + '%';
    return false;
  }

  return {S, view, bind, tick, DELAYS, goLog: null,
    set onChange(f){ onChange = f; },
    linkLabel: () => S.offline ? 'Liaison coupée' : S.phase === 'waiting' ? 'Réponse attendue' : S.phase === 'queued' ? 'En file d\'attente' : 'Liaison OK',
    linkLevel: () => S.offline ? 2 : S.phase === 'waiting' || S.phase === 'queued' ? 1 : 0};
})();
