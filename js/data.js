/* Hayat — simulation des données de santé et moteur d'alertes.
   Toutes les valeurs sont FICTIVES (projet pédagogique). */

const SYS = ['heart', 'bone', 'sleep', 'mind', 'eye'];
const SYS_INFO = {
  heart: {label: 'Cœur',          glyph: '♥', short: 'Fréquence au repos, variabilité, tension'},
  bone:  {label: 'Os et muscles', glyph: '✚', short: 'Exercice, force, perte osseuse estimée'},
  sleep: {label: 'Sommeil',       glyph: '☾', short: 'Durée et qualité des nuits'},
  mind:  {label: 'Mental',        glyph: '◐', short: 'Humeur et stress'},
  eye:   {label: 'Vue',           glyph: '◉', short: 'Acuité et grille d\'Amsler'},
};
const LEVEL_NAME = ['Vert', 'Orange', 'Rouge'];
const MISSION_DAYS = 180;

/* Signes d'alerte que l'astronaute peut déclarer (relevé ou message vers la Terre). red = signal prioritaire */
const SYMPTOMS = [
  {id: 'chest',      sys: 'heart', label: 'Douleur thoracique',                  red: true},
  {id: 'palp',       sys: 'heart', label: 'Palpitations ou vertiges',            red: false},
  {id: 'bonepain',   sys: 'bone',  label: 'Douleur osseuse vive',                red: true},
  {id: 'weak',       sys: 'bone',  label: 'Faiblesse musculaire inhabituelle',   red: false},
  {id: 'insomnia',   sys: 'sleep', label: 'Presque pas dormi depuis 2 nuits',    red: false},
  {id: 'fatigue',    sys: 'sleep', label: 'Fatigue extrême',                     red: false},
  {id: 'anxiety',    sys: 'mind',  label: 'Anxiété forte ou irritabilité',       red: false},
  {id: 'dark',       sys: 'mind',  label: 'Idées noires',                        red: true},
  {id: 'blur',       sys: 'eye',   label: 'Vue floue persistante',               red: false},
  {id: 'visionloss', sys: 'eye',   label: 'Perte de vision soudaine',            red: true},
  {id: 'flash',      sys: 'eye',   label: 'Éclairs ou voile devant l\'œil',      red: true},
];

const SCENARIOS = {
  nominal: {label: 'Mission normale', desc: 'Aucun incident : les valeurs restent proches de la référence, avec une usure normale et un léger creux de moral en milieu de mission.', events: []},
  sleep:   {label: 'Sommeil dégradé', desc: 'À partir du jour 60, les nuits raccourcissent : fatigue, stress et fréquence cardiaque montent.', events: [{day: 60, text: 'Début des nuits courtes'}]},
  solar:   {label: 'Éruption solaire', desc: 'Jour 90 : alerte radiations. L\'équipage s\'abrite, dort peu et le stress grimpe pendant plusieurs jours.', events: [{day: 90, text: 'Éruption solaire : abri de survie'}]},
  eye:     {label: 'Troubles de la vue', desc: 'À partir du jour 50, l\'acuité baisse peu à peu et la grille d\'Amsler se déforme (inspiré du syndrome neuro-oculaire des vols spatiaux).', events: [{day: 50, text: 'Début de la baisse de vue'}, {day: 85, text: 'Grille d\'Amsler déformée'}]},
};

/* ---------- utilitaires ---------- */
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (d, start, len) => clamp((d - start) / len, 0, 1);
const pulse = (d, start, hold, decay) => d < start ? 0 : d < start + hold ? 1 : Math.max(0, 1 - (d - start - hold) / decay);
const mean = (arr, f) => arr.reduce((s, x) => s + f(x), 0) / arr.length;

/* ---------- génération d'une mission ---------- */
function generateMission(scn, seed = 7){
  const R = rng(seed), n = () => (R() + R() + R() + R() - 2) * 1.7;      // bruit ≈ gaussien centré
  const out = []; let loss = 0;
  for(let d = 1; d <= MISSION_DAYS; d++){
    const sl  = scn === 'sleep' ? ramp(d, 60, 12) : 0;
    const sol = scn === 'solar' ? pulse(d, 90, 3, 8) : 0;
    const eye = scn === 'eye'   ? ramp(d, 50, 60) : 0;
    const mid = Math.exp(-Math.pow((d - 115) / 22, 2));                  // creux de moral léger en milieu de mission
    const hours = clamp(7.1 + .5 * n() - 2.0 * sl - 2.6 * sol, 2, 10);
    const ex = clamp(112 + 12 * n() - 30 * sl - 40 * sol, 0, 180);
    loss += (0.6 / 30) * (ex < 90 ? 1.8 : 1);                            // % d'os perdus (estimation simulée)
    out.push({
      day: d, flags: [],
      heart: {hr: 61 + .008 * d + 1.8 * n() + 8 * sl + 9 * sol, hrv: Math.max(15, 58 - .03 * d + 4 * n() - 14 * sl - 16 * sol), sys: 118 + 4 * n() + 4 * sl + 5 * sol},
      bone:  {ex, strength: 100 - .012 * d - Math.max(0, 110 - ex) * .03 + 1.5 * n(), loss},
      sleep: {hours, eff: clamp(89 + 2.5 * n() - 10 * sl - 12 * sol, 40, 98)},
      mind:  {mood: clamp(74 + 4 * n() - 7 * mid - 22 * sl - 30 * sol, 5, 100), stress: clamp(30 + 5 * n() + 6 * mid + 20 * sl + 38 * sol, 0, 100)},
      eye:   {acuity: clamp(1.0 - .0006 * d + .015 * n() - .38 * eye, .2, 1.2), amsler: eye > .9 ? 2 : eye > .55 ? 1 : 0},
    });
  }
  return out;
}

/* ---------- moteur d'alertes ----------
   Chaque système a une « sévérité » continue : 0 = référence, 0,5 = orange, 1 = rouge.
   On compare toujours l'astronaute à SA PROPRE référence (14 premiers jours). */
function evaluate(series, day){
  const i = day - 1, win = w => series.slice(Math.max(0, i - w + 1), i + 1);
  const baseArr = series.slice(0, 14);
  const B = {hr: mean(baseArr, x => x.heart.hr), hrv: mean(baseArr, x => x.heart.hrv), strength: mean(baseArr, x => x.bone.strength),
             mood: mean(baseArr, x => x.mind.mood), acuity: mean(baseArr, x => x.eye.acuity)};
  const w3 = win(3), w5 = win(5), w7 = win(7), cur = series[i];
  const flagged = (sys) => { const act = win(2).flatMap(x => x.flags || []);                 // signes déclarés ces 2 derniers jours
    return SYMPTOMS.filter(s => s.sys === sys && act.includes(s.id)); };
  const mk = (cands, sys) => {                                                              // cands = [[sévérité, motif], …]
    let [sev, why] = cands.reduce((a, b) => b[0] > a[0] ? b : a, [0, 'Valeurs proches de votre référence']);
    for(const f of flagged(sys)){ const s = f.red ? 1.05 : .6; if(s > sev){ sev = s; why = 'Signe déclaré : ' + f.label.toLowerCase(); } }
    sev = Math.max(0, sev);
    return {sev, level: sev >= 1 ? 2 : sev >= .5 ? 1 : 0, score: Math.round(100 * (1 - .5 * Math.min(2, sev))), reason: why};
  };
  const hr3 = mean(w3, x => x.heart.hr), hrv3 = mean(w3, x => x.heart.hrv), ex7 = mean(w7, x => x.bone.ex), h3 = mean(w3, x => x.sleep.hours);
  const mood5 = mean(w5, x => x.mind.mood), st5 = mean(w5, x => x.mind.stress);
  const R = {
    heart: mk([[(hr3 - B.hr) / 12, `Fréquence au repos +${Math.max(0, Math.round(hr3 - B.hr))} bpm par rapport à votre référence`],
               [(B.hrv - hrv3) / B.hrv / .35, `Variabilité cardiaque en baisse de ${Math.max(0, Math.round((B.hrv - hrv3) / B.hrv * 100))} %`]], 'heart'),
    bone:  mk([[(120 - ex7) / 70, `Exercice moyen de ${Math.round(ex7)} min/jour (cible : 120)`],
               [(B.strength - cur.bone.strength) / 25, `Force en baisse de ${Math.max(0, Math.round(B.strength - cur.bone.strength))} points`]], 'bone'),
    sleep: mk([[(7 - h3) / 2, `Sommeil moyen de ${h3.toFixed(1)} h sur 3 nuits`],
               [(88 - mean(w3, x => x.sleep.eff)) / 20, 'Qualité du sommeil en baisse']], 'sleep'),
    mind:  mk([[(B.mood - mood5) / 25, `Humeur en baisse de ${Math.max(0, Math.round(B.mood - mood5))} points`],
               [(st5 - 45) / 40, `Stress élevé (${Math.round(st5)}/100)`]], 'mind'),
    eye:   mk([[(B.acuity - cur.eye.acuity) / .3, `Acuité en baisse de ${Math.max(0, (B.acuity - cur.eye.acuity)).toFixed(2)}`],
               [cur.eye.amsler / 2, cur.eye.amsler ? 'Grille d\'Amsler déformée' : '']], 'eye'),
  };
  R.base = B;
  // Indice global : moyenne des scores, avec un malus quand plusieurs systèmes dérivent ensemble
  let idx = SYS.reduce((s, k) => s + R[k].score, 0) / SYS.length, mal = 0;
  if(R.sleep.level >= 1 && R.mind.level >= 1) mal += 5;
  if(R.sleep.level >= 1 && R.heart.level >= 1) mal += 4;
  if(R.bone.level >= 1 && R.mind.level >= 1) mal += 3;
  const lvls = SYS.map(k => R[k].level);
  R.global = {index: Math.max(0, Math.round(idx - mal)), level: Math.max(...lvls), penalty: mal};
  return R;
}

/* ---------- consignes simples selon le niveau (pédagogique, non médical) ---------- */
const ADVICE = {
  heart: ['Continuez le suivi habituel.', 'Reposez-vous, buvez, et refaites une mesure dans 30 minutes.', 'Asseyez-vous, prévenez un coéquipier et contactez la Terre.'],
  bone:  ['Continuez le programme d\'exercice.', 'Reprenez une séance de résistance courte aujourd\'hui.', 'Évitez de charger la zone douloureuse et contactez la Terre.'],
  sleep: ['Gardez votre rythme.', 'Lumière tamisée une heure avant le coucher et pas d\'écran.', 'Demandez d\'alléger votre planning et contactez la Terre.'],
  mind:  ['Continuez vos routines.', 'Parlez à un coéquipier et faites une pause respiration.', 'Ne restez pas seul·e : prévenez un coéquipier maintenant.'],
  eye:   ['Continuez les tests réguliers.', 'Refaites l\'acuité et la grille d\'Amsler, évitez la lumière vive.', 'Notez ce que vous voyez et contactez la Terre.'],
};
