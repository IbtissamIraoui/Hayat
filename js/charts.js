/* Hayat — petits graphiques de tendance en canvas 2D (sans bibliothèque). */

/* Une série par système : valeur affichée, seuils orange/rouge et sens de dégradation (bad = 'up' ou 'down'). */
function chartSpec(sys, B){
  return {
    heart: {label: 'Fréquence cardiaque au repos', unit: 'bpm', get: x => x.heart.hr, min: 50, max: 90, bad: 'up', base: B.hr, warn: B.hr + 6, danger: B.hr + 12, color: '#ff7a8a'},
    bone:  {label: 'Exercice quotidien', unit: 'min', get: x => x.bone.ex, min: 0, max: 160, bad: 'down', base: 120, warn: 85, danger: 50, color: '#f2c98a'},
    sleep: {label: 'Durée de sommeil', unit: 'h', get: x => x.sleep.hours, min: 3, max: 9, bad: 'down', base: 7, warn: 6, danger: 5, color: '#9db4ff'},
    mind:  {label: 'Humeur', unit: '/100', get: x => x.mind.mood, min: 20, max: 100, bad: 'down', base: B.mood, warn: B.mood - 12.5, danger: B.mood - 25, color: '#c9a5ff'},
    eye:   {label: 'Acuité visuelle', unit: '', get: x => x.eye.acuity, min: .4, max: 1.15, bad: 'down', base: B.acuity, warn: B.acuity - .15, danger: B.acuity - .3, color: '#7fe3d4'},
  }[sys];
}

function drawChart(canvas, series, day, spec, events = []){
  const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
  if(!w || !h) return;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const L = 8, R = 8, T = 8, B = 18, X = d => L + (d - 1) / (MISSION_DAYS - 1) * (w - L - R), Y = v => T + (1 - (v - spec.min) / (spec.max - spec.min)) * (h - T - B);
  const yc = v => clamp(Y(v), T, h - B);
  // zones d'alerte
  const zone = (from, to, c) => { const a = yc(from), b = yc(to); g.fillStyle = c; g.fillRect(L, Math.min(a, b), w - L - R, Math.abs(b - a)); };
  if(spec.bad === 'up'){ zone(spec.warn, spec.max, 'rgba(255,176,32,.13)'); zone(spec.danger, spec.max, 'rgba(255,93,93,.16)'); }
  else { zone(spec.warn, spec.min, 'rgba(255,176,32,.13)'); zone(spec.danger, spec.min, 'rgba(255,93,93,.16)'); }
  // repères de temps et événements
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.fillStyle = 'rgba(200,210,235,.55)'; g.font = '10px Plus Jakarta Sans, sans-serif'; g.textAlign = 'center';
  for(const d of [1, 45, 90, 135, 180]){ g.beginPath(); g.moveTo(X(d), T); g.lineTo(X(d), h - B); g.stroke(); g.fillText('J' + d, X(d), h - 5); }
  for(const ev of events){ g.strokeStyle = 'rgba(255,122,69,.55)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(ev.day), T); g.lineTo(X(ev.day), h - B); g.stroke(); g.setLineDash([]); }
  // référence
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(L, Y(spec.base)); g.lineTo(w - R, Y(spec.base)); g.stroke(); g.setLineDash([]);
  // courbe (jusqu'au jour courant)
  g.strokeStyle = spec.color; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
  for(let d = 1; d <= day; d++){ const x = X(d), y = yc(spec.get(series[d - 1])); d === 1 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  // curseur du jour
  const cv = spec.get(series[day - 1]);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(X(day), T); g.lineTo(X(day), h - B); g.stroke();
  g.fillStyle = spec.color; g.beginPath(); g.arc(X(day), yc(cv), 4, 0, 6.3); g.fill();
}
