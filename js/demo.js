/* Hayat — mode démo (index.html#demo=1) : visite guidée automatique avec sous-titres,
   pensée pour enregistrer une vidéo de présentation (LinkedIn, portfolio). */
(function(){
  const q = new URLSearchParams(location.hash.slice(1));
  if(q.get('demo') !== '1') return;
  document.body.classList.add('demo');
  window.demoDone = false;

  const cap = document.createElement('div'); cap.id = 'caption'; document.body.appendChild(cap);
  const tc = document.createElement('div'); tc.id = 'titlecard'; document.body.appendChild(tc);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const say = (title, sub = '') => { cap.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`; cap.classList.add('on'); };
  const hush = () => cap.classList.remove('on');
  const press = el => { if(!el) return; el.classList.add('demo-press'); setTimeout(() => el.classList.remove('demo-press'), 450); el.click(); };
  const titleCard = async (html, ms) => { tc.innerHTML = html; tc.classList.add('on'); await wait(ms); tc.classList.remove('on'); await wait(700); };
  const turn = (to, ms) => { const from = rotY, t0 = performance.now();                    // rotation douce de l'astronaute
    const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); rotY = from + (to - from) * (1 - Math.pow(1 - k, 3)); if(k < 1) requestAnimationFrame(step); }; step(); };

  // carte de titre visible dès la première image (sans fondu d'entrée)
  tc.style.transition = 'none'; tc.innerHTML = `<span class="ar" lang="ar" dir="rtl">حياة</span><b>Hayat</b><p>Suivi de santé des astronautes,<br>même loin de la Terre</p>`;
  tc.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => { tc.style.transition = ''; }));

  async function run(){
    const t0 = performance.now();
    for(let i = 0; i < 40 && !Body.model; i++) await wait(150);                              // attend le modèle NASA (au plus 6 s)
    idle = performance.now() + 1e9;                                                         // pas de rotation automatique pendant la démo
    setScenario('sleep'); setDay(40); setTab('body'); rotY = .25;
    await wait(Math.max(800, 3600 - (performance.now() - t0))); tc.classList.remove('on'); await wait(700);

    say('5 systèmes du corps surveillés', 'Cœur · Os et muscles · Sommeil · Mental · Vue');
    for(const s of SYS){ press(document.querySelector(`.sys[data-sys="${s}"]`)); await wait(1150); }
    press(document.querySelector('.sys[data-sys="heart"]'));

    say('Une vraie combinaison NASA…', 'Modèle 3D « Astronaut » de NASA 3D Resources');
    press($('btnXray')); turn(.25 + Math.PI * .5, 2600); await wait(2600);
    say('… et toute l\'anatomie en rayons X', 'Cœur qui bat au rythme mesuré, poumons, squelette, cerveau, yeux');
    press($('btnXray')); turn(.25 + Math.PI * 1.05, 3000); await wait(3200); turn(.25, 1500);

    setTab('mission');
    say('Le temps de mission avance…', 'Scénario : le sommeil se dégrade à partir du jour 60');
    await wait(1800);
    for(let d = 41; d <= 92; d++){ setDay(d); await wait(85); }
    say('Hayat détecte les dérives et alerte', 'Chaque valeur est comparée à la référence personnelle de l\'astronaute');
    await wait(2800);

    setTab('trends'); say('Tendances sur 180 jours', 'Zones orange et rouge : seuils d\'alerte');
    await wait(2200); $('cardBody').scrollTo({top: 260, behavior: 'smooth'}); await wait(2200);

    setTab('log'); say('Un relevé… et tout se met à jour', 'Sommeil, cœur, exercice, humeur, vue, signes ressentis');
    await wait(1300); $('l-hours').value = '4.2'; $('l-hours').classList.add('demo-press'); await wait(900);
    press(document.querySelector('[data-flag="fatigue"]')); await wait(900);
    press(document.querySelector('[data-act="savelog"]')); await wait(2300);

    Earth.S.delay = 'mid'; Earth.S.speed = 280; setTab('earth');
    say('Sur Mars, la Terre répond après ~28 minutes', 'Hayat prépare le message pour l\'équipe médicale au sol');
    await wait(1800); press(document.querySelector('[data-sym="insomnia"]')); await wait(1200);
    press(document.querySelector('[data-e="prepare"]')); await wait(2600);
    press(document.querySelector('[data-e="send"]'));
    say('… et guide l\'astronaute pendant l\'attente', 'Compte à rebours, consignes, bouton « Mon état empire »');
    for(let i = 0; i < 4; i++){ await wait(1100); press(document.querySelectorAll('[data-chk]')[i]); }
    while(Earth.S.phase === 'waiting') await wait(200);
    say('Réponse de la Terre reçue', 'Comparaison avant / après pour suivre l\'évolution'); await wait(3400);

    hush();
    await titleCard(`<span class="ar" lang="ar" dir="rtl">حياة</span><b>Hayat</b><p>JavaScript · Three.js · WebGL<br><small>Projet personnel · données fictives, non médical</small></p>`, 4200);
    window.demoDone = true;
  }
  run();
})();
