/* Hayat — astronaute 3D (Three.js) : combinaison, organes, pastilles de statut.
   Combinaison : modèle « Astronaut » de NASA 3D Resources (libre de droits), avec un modèle simplifié de secours.
   Organes : dessinés par code. */

const $ = id => document.getElementById(id);
const COLORS = [0x3ddc97, 0xffb020, 0xff5d5d];                    // vert, orange, rouge

const view = $('view');
const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, .1, 120);
camera.position.set(0, -.05, 9.6);                                   // centré un peu au-dessus de la barre du bas
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1030, .85));
const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(3, 5, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0xff7a45, .9); rim.position.set(-5, 2, -4); scene.add(rim);

/* étoiles */
{ const n = 900, p = new Float32Array(n * 3);
  for(let i = 0; i < n; i++){ const r = 25 + Math.random() * 25, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1);
    p[i*3] = r * Math.sin(b) * Math.cos(a); p[i*3+1] = r * Math.cos(b); p[i*3+2] = r * Math.sin(b) * Math.sin(a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  var stars = new THREE.Points(g, new THREE.PointsMaterial({color: 0xcfd8ff, size: .13, transparent: true, opacity: .8, depthWrite: false}));
  scene.add(stars); }

const root = new THREE.Group(); scene.add(root);
const suit = new THREE.Group(), inner = new THREE.Group(); root.add(inner, suit); suit.position.z = .12;
root.position.y = -1.25;

/* ---------- matériaux et petits outils ---------- */
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .5}, o));
const suitMat  = M(0xeef1f6, {roughness: .5, metalness: .05, transparent: true});
const trimMat  = M(0xff7a45, {roughness: .45, transparent: true});
const darkMat  = M(0x2a3350, {roughness: .7, transparent: true});
const visorMat = M(0xd8a24a, {roughness: .2, metalness: .85, transparent: true});
const ghostMats = [suitMat, trimMat, darkMat, visorMat];
const cyl = (rt, rb, h, s = 20) => new THREE.CylinderGeometry(rt, rb, h, s);
const sph = (r, w = 28, h = 18) => new THREE.SphereGeometry(r, w, h);
function put(g, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0){
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; }

/* ---------- combinaison ---------- */
put(suit, cyl(.36, .31, .78, 32), suitMat, 0, 1.58, 0, 1, 1, .74);                       // torse
put(suit, new THREE.TorusGeometry(.335, .025, 10, 48), trimMat, 0, 1.5, 0, 1, .74, 1, Math.PI/2, 0, 0);
put(suit, sph(.3), suitMat, 0, 1.12, 0, 1.05, .55, .8);                                   // bassin
put(suit, new THREE.BoxGeometry(.5, .72, .22), suitMat, 0, 1.62, -.3);                   // sac à dos
put(suit, new THREE.BoxGeometry(.3, .08, .24), trimMat, 0, 1.78, -.3);
for(const sx of [-1, 1]){
  put(suit, sph(.17), suitMat, sx * .44, 1.88, 0);                                        // épaule
  put(suit, cyl(.1, .085, .4), suitMat, sx * .62, 1.85, 0, 1, 1, 1, 0, 0, sx * Math.PI / 2);   // bras (à l'horizontale)
  put(suit, sph(.095), suitMat, sx * .8, 1.84, 0);
  put(suit, cyl(.085, .07, .32), suitMat, sx * .96, 1.83, 0, 1, 1, 1, 0, 0, sx * Math.PI / 2);  // avant-bras
  put(suit, sph(.095), darkMat, sx * 1.15, 1.82, .02);                                     // gant
  put(suit, cyl(.15, .12, .52), suitMat, sx * .17, .9, 0);                                // cuisse
  put(suit, sph(.125), suitMat, sx * .17, .63, 0);
  put(suit, cyl(.12, .1, .5), suitMat, sx * .17, .37, 0);                                 // jambe
  put(suit, sph(.14), darkMat, sx * .17, .12, .06, 1, .7, 1.5);                           // botte
}
put(suit, new THREE.TorusGeometry(.2, .03, 10, 36), trimMat, 0, 1.98, 0, 1, 1, 1, Math.PI/2, 0, 0);
put(suit, sph(.4, 36, 24), suitMat, 0, 2.25, 0);                                          // casque
put(suit, sph(.34, 32, 20), visorMat, 0, 2.24, .19, 1, .78, .7);                          // visière

/* ---------- combinaison réaliste : modèle NASA (libre de droits), le modèle simplifié ci-dessus sert de secours ---------- */
const suitReal = new THREE.Group(); root.add(suitReal);
function loadAstronaut(){
  if(!THREE.GLTFLoader) return;
  const loader = new THREE.GLTFLoader();
  if(THREE.DRACOLoader){ const dr = new THREE.DRACOLoader(); dr.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/'); loader.setDRACOLoader(dr); }
  loader.load('models/Astronaut.glb', g => {
    const m = g.scene, size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
    m.scale.setScalar(2.65 / size.y);                                                       // même hauteur que le modèle simplifié
    const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b.min.y, -c.z);                                                   // pieds au sol, centré
    m.traverse(o => { if(o.isMesh){ o.material = o.material.clone(); o.material.transparent = true; ghostMats.push(o.material); } });
    suitReal.add(m); suit.visible = false; Body.model = m; Body.setXray(Body.xray);
  }, undefined, err => console.warn('Modèle NASA indisponible : modèle simplifié utilisé.', err));
}

/* ---------- organes réalistes (dessinés par code, calés sur le modèle NASA, visibles en « rayons X ») ----------
   Repère : pieds à y = 0, visage vers +z, côté gauche de l'astronaute vers +x. Le torse est centré en z = ZC. */
const ZC = .12, HALO_Y = 2.38;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const boneMat   = M(0xd9ceb4, {roughness: .5, emissive: 0x000000});
const skullMat  = M(0xd9ceb4, {roughness: .5, transparent: true, opacity: .32, depthWrite: false, emissive: 0x000000});
const heartMat  = M(0xa3243a, {roughness: .38, emissive: 0x000000});
const veinMat   = M(0x4d5fae, {roughness: .4, emissive: 0x000000});
const lungMat   = M(0xeaa6ae, {roughness: .65, transparent: true, opacity: .62, depthWrite: false, emissive: 0x000000});
const airMat    = M(0xd9c6be, {roughness: .5, emissive: 0x000000});
const muscleMat = M(0xb8433e, {roughness: .6, transparent: true, opacity: .3, depthWrite: false, emissive: 0x000000});
const brainMat  = M(0xe7a7b6, {roughness: .55, emissive: 0x000000});
const eyeMat    = M(0xffffff, {roughness: .25, emissive: 0x000000});
const irisMat   = M(0x3b78c4, {roughness: .3});
const nerveMat  = M(0xf0d070, {roughness: .5, emissive: 0x000000});
const haloMat   = new THREE.MeshBasicMaterial({color: COLORS[0], transparent: true, opacity: .8});

function deform(geo, f){ const p = geo.attributes.position, v = new THREE.Vector3();
  for(let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }
function tube(parent, pts, r, mat, seg = 40){ const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 10, false), mat); parent.add(m); return m; }
function along(parent, a, b, geo, mat){                                                    // place une forme (axe y) entre deux points
  const d = b.clone().sub(a), m = new THREE.Mesh(geo, mat); m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); parent.add(m); return m; }
function longBone(parent, a, b, r){                                                        // os long : diaphyse + deux épiphyses
  const len = a.distanceTo(b), g = along(parent, a, b, cyl(r * .75, r * .75, len, 12), boneMat);
  for(const s of [-1, 1]){ const e = new THREE.Mesh(sph(r * 1.5, 14, 10), boneMat); e.position.y = s * len / 2; e.scale.set(1.25, .8, 1.05); g.add(e); }
  return g; }
function muscle(parent, a, b, r){                                                          // muscle fusiforme autour d'un os
  const len = a.distanceTo(b);
  const geo = deform(new THREE.CylinderGeometry(r, r, len * .92, 18, 12), v => { const t = v.y / (len * .46); const k = Math.cos(t * Math.PI / 2) * .75 + .25; v.x *= k; v.z *= k; });
  return along(parent, a, b, geo, muscleMat); }
const at = (mesh, p) => { mesh.position.copy(p); return mesh; };

/* cœur : ventricules en goutte, pointe vers le bas, la gauche et l'avant, avec gros vaisseaux */
const heartG = new THREE.Group(); heartG.position.set(.045, 1.6, ZC + .1); inner.add(heartG);
const heart = new THREE.Mesh(deform(sph(.085, 40, 28), v => {
  const t = clamp(-v.y / .085, 0, 1); v.x *= 1 - .42 * Math.pow(t, 1.3); v.z *= (1 - .42 * Math.pow(t, 1.3)) * .88;
  if(v.y < 0) v.y *= 1.4; v.x += .006 * Math.sin(v.y * 40);                                // sillon entre les ventricules
}), heartMat);
heart.rotation.set(-.35, 0, .6); heartG.add(heart);
const heartBase = heart.scale.clone();
heartG.add(at(new THREE.Mesh(sph(.045, 20, 14), heartMat), V3(-.045, .06, -.01)));         // oreillette droite
heartG.add(at(new THREE.Mesh(sph(.038, 20, 14), heartMat), V3(.04, .065, -.03)));          // oreillette gauche
tube(heartG, [V3(0, .06, 0), V3(-.01, .16, .01), V3(-.05, .21, -.02), V3(-.07, .16, -.08), V3(-.06, 0, -.1), V3(-.05, -.3, -.1)], .02, heartMat, 60);  // aorte
tube(heartG, [V3(.03, .06, .04), V3(.04, .13, .03), V3(.1, .15, 0), V3(.16, .13, -.01)], .016, veinMat);    // artère pulmonaire (gauche)
tube(heartG, [V3(.04, .13, .03), V3(-.06, .16, -.02), V3(-.15, .13, -.02)], .014, veinMat);                // artère pulmonaire (droite)
tube(heartG, [V3(-.065, .05, -.01), V3(-.07, .16, -.02), V3(-.065, .27, -.02)], .018, veinMat);             // veine cave supérieure

/* poumons : apex étroit, base large et plate, face interne aplatie, encoche cardiaque à gauche */
const lungs = [-1, 1].map(side => {
  const geo = deform(sph(1, 36, 28), v => {
    const k = .52 + .48 * Math.sqrt(clamp((1 - v.y) / 2, 0, 1)); v.x *= k; v.z *= k;
    if(v.x * side < 0) v.x *= .42;                                                          // face médiane aplatie
    if(v.y < -.55) v.y = -.55 + (v.y + .55) * .3;                                           // base posée sur le diaphragme
    if(side > 0 && v.x < 0 && v.z > 0 && v.y < .25) v.x *= .35;                             // encoche cardiaque
  });
  const m = new THREE.Mesh(geo, lungMat); m.position.set(side * .145, 1.66, ZC); m.scale.set(side < 0 ? .135 : .125, .26, .15); inner.add(m); return m; });
tube(inner, [V3(0, 2.08, ZC + .03), V3(0, 1.9, ZC + .02), V3(0, 1.8, ZC)], .018, airMat);                    // trachée
for(const s of [-1, 1]) tube(inner, [V3(0, 1.8, ZC), V3(s * .05, 1.77, ZC - .01), V3(s * .12, 1.72, ZC - .02)], .012, airMat);   // bronches

/* squelette */
const bones = new THREE.Group(); inner.add(bones);
for(let i = 0; i < 24; i++){                                                                // colonne en S (24 vertèbres)
  const t = i / 23, y = 1.07 + t * 1.06, z = ZC - .11 - .03 * Math.sin(t * Math.PI * 1.6), r = .026 - t * .008;
  bones.add(at(new THREE.Mesh(cyl(r, r, .032, 12), boneMat), V3(0, y, z)));
  const sp = at(new THREE.Mesh(new THREE.BoxGeometry(.012, .016, .045), boneMat), V3(0, y - .006, z - .04)); sp.rotation.x = .5; bones.add(sp);
}
for(let i = 0; i < 10; i++){                                                                // 10 paires de côtes, cage en tonneau
  const yb = 1.9 - i * .056, w = .14 + .12 * Math.sin(Math.PI * (i + 1.4) / 12), drop = .14 + i * .012;
  for(const s of [-1, 1]){
    const pts = [V3(s * .03, yb, ZC - .12), V3(s * w * .78, yb - .02, ZC - .12), V3(s * w, yb - drop * .45, ZC + .02), V3(s * w * .82, yb - drop * .8, ZC + .17)];
    if(i < 7) pts.push(V3(s * .05, yb - drop - .02, ZC + .24));                             // vraies côtes : cartilage jusqu'au sternum
    tube(bones, pts, .0075, boneMat, 36);
  }
}
along(bones, V3(0, 1.86, ZC + .245), V3(0, 1.52, ZC + .25), cyl(.026, .018, .34, 10), boneMat).scale.z = .45;    // sternum
for(const s of [-1, 1]){
  tube(bones, [V3(s * .03, 1.88, ZC + .24), V3(s * .2, 1.92, ZC + .17), V3(s * .38, 1.9, ZC + .04)], .012, boneMat);   // clavicule
  const sc = at(new THREE.Mesh(sph(1, 16, 12), boneMat), V3(s * .19, 1.74, ZC - .17)); sc.scale.set(.1, .13, .018); sc.rotation.y = s * .35; bones.add(sc);   // omoplate
}
// bassin : cuvette évasée en haut (crêtes iliaques), étroite en bas, ouverte à l'avant
const pelvisGeo = new THREE.LatheGeometry([new THREE.Vector2(.075, -.075), new THREE.Vector2(.1, -.035), new THREE.Vector2(.148, .02), new THREE.Vector2(.172, .07), new THREE.Vector2(.163, .095)], 40, Math.PI * .62, Math.PI * 1.76);
const pelvis = at(new THREE.Mesh(pelvisGeo, new THREE.MeshStandardMaterial({color: 0xd9ceb4, roughness: .55, side: THREE.DoubleSide})), V3(0, 1.07, ZC - .02));
pelvis.scale.set(1, 1, .68); bones.add(pelvis);
const sacrum = at(new THREE.Mesh(sph(1, 14, 10), boneMat), V3(0, 1.03, ZC - .09)); sacrum.scale.set(.045, .07, .022); bones.add(sacrum);
const pub = at(new THREE.Mesh(new THREE.TorusGeometry(.07, .014, 8, 20, Math.PI), boneMat), V3(0, 1.0, ZC + .07)); pub.rotation.set(-.3, 0, Math.PI); bones.add(pub);

const muscles = [];
for(const s of [-1, 1]){                                                                    // membres (bras à l'horizontale comme le modèle NASA)
  const sh = V3(s * .42, 1.86, ZC), el = V3(s * .79, 1.84, ZC), wr = V3(s * 1.08, 1.82, ZC + .01);
  const hip = V3(s * .15, 1.02, ZC), kn = V3(s * .21, .56, ZC + .02), an = V3(s * .26, .13, ZC);
  longBone(bones, sh, el, .024); longBone(bones, el, wr, .019); longBone(bones, el.clone().add(V3(0, -.02, .02)), wr.clone().add(V3(0, -.02, .02)), .014);   // humérus, radius, cubitus
  for(let f = 0; f < 4; f++) along(bones, wr.clone().add(V3(s * .02, 0, -.03 + f * .02)), wr.clone().add(V3(s * .13, -.01, -.03 + f * .022)), cyl(.006, .005, .12, 6), boneMat);   // doigts
  longBone(bones, hip, kn, .03); longBone(bones, kn, an, .025);                            // fémur, tibia
  along(bones, kn.clone().add(V3(s * .03, -.03, -.01)), an.clone().add(V3(s * .03, .03, -.01)), cyl(.009, .009, .4, 8), boneMat);   // péroné
  bones.add(at(new THREE.Mesh(sph(.025, 12, 10), boneMat), kn.clone().add(V3(0, 0, .04))));   // rotule
  along(bones, an, an.clone().add(V3(s * .01, -.08, .19)), cyl(.022, .014, .2, 10), boneMat);   // pied
  muscles.push(muscle(inner, hip.clone().add(V3(0, -.04, 0)), kn.clone().add(V3(0, .05, 0)), .085),   // cuisse
               muscle(inner, kn.clone().add(V3(0, -.04, -.01)), an.clone().add(V3(0, .07, 0)), .065),   // mollet
               muscle(inner, sh.clone().add(V3(s * .04, 0, 0)), el.clone().add(V3(-s * .03, 0, 0)), .05),   // biceps
               muscle(inner, el.clone().add(V3(s * .03, 0, 0)), wr.clone().add(V3(-s * .04, 0, 0)), .04));  // avant-bras
}

/* tête : crâne translucide, cerveau plissé, cervelet, tronc cérébral, yeux et nerfs optiques */
const HEAD = V3(0, 2.36, .06);
const skull = at(new THREE.Mesh(sph(.125, 32, 24), skullMat), HEAD); skull.scale.set(1, 1.08, 1.2); inner.add(skull);
const jaw = at(new THREE.Mesh(deform(sph(.08, 20, 14), v => { if(v.y > 0) v.y *= .4; }), skullMat), HEAD.clone().add(V3(0, -.1, .07))); jaw.scale.set(1, .8, .9); inner.add(jaw);
const brain = new THREE.Mesh(deform(sph(.1, 72, 54), v => {
  const n = v.clone().normalize(), fold = .007 * (Math.sin(n.x * 22) * Math.sin(n.y * 19 + 1) + Math.sin(n.z * 24 + n.x * 9) * .7);   // circonvolutions
  v.addScaledVector(n, fold); if(Math.abs(v.x) < .01 && v.y > -.02) v.y -= .012 * (1 - Math.abs(v.x) / .01);   // scissure entre les hémisphères
}), brainMat);
brain.position.copy(HEAD).add(V3(0, .025, -.005)); brain.scale.set(.95, .82, 1.12); inner.add(brain);
const cereb = at(new THREE.Mesh(deform(sph(.05, 32, 20), v => { v.multiplyScalar(1 + .06 * Math.sin(v.y * 260)); }), brainMat), HEAD.clone().add(V3(0, -.05, -.07)));
cereb.scale.set(1.3, .7, .9); inner.add(cereb);
tube(inner, [HEAD.clone().add(V3(0, -.02, -.02)), HEAD.clone().add(V3(0, -.1, -.04)), V3(0, 2.15, ZC - .1)], .016, brainMat);   // tronc cérébral
const eyes = [-1, 1].map(s => {
  const g = new THREE.Group(); g.position.copy(HEAD).add(V3(s * .042, 0, .128)); inner.add(g);
  g.add(new THREE.Mesh(sph(.022, 20, 14), eyeMat));
  const ir = new THREE.Mesh(new THREE.CircleGeometry(.011, 20), irisMat); ir.position.z = .0225; g.add(ir);
  const pu = new THREE.Mesh(new THREE.CircleGeometry(.005, 16), M(0x050505)); pu.position.z = .0228; g.add(pu);
  tube(inner, [g.position.clone().add(V3(0, 0, -.02)), HEAD.clone().add(V3(s * .02, -.005, .06)), HEAD.clone().add(V3(0, -.01, .03))], .005, nerveMat, 16);   // nerf optique
  return g; });

const halo = new THREE.Mesh(new THREE.TorusGeometry(.56, .012, 8, 96), haloMat);          // anneau « circadien » (sommeil)
halo.position.set(0, HALO_Y, ZC - .05); halo.rotation.x = Math.PI / 2 + .3; root.add(halo);
const moon = new THREE.Mesh(sph(.045, 16, 12), new THREE.MeshBasicMaterial({color: 0xfff1c9})); root.add(moon);

const EMISSIVE = {heart: [heartMat, veinMat, lungMat, airMat], bone: [boneMat, skullMat, muscleMat], mind: [brainMat], eye: [eyeMat, nerveMat], sleep: []};

/* ---------- pastilles cliquables ---------- */
const ANCHORS = {heart: [.13, 1.62, .58], bone: [.27, .8, .46], sleep: [.58, 2.68, .05], mind: [-.52, 2.64, .05], eye: [0, 2.37, .5]};
const pins = $('pins'), pinEls = {};
for(const s of SYS){
  const b = document.createElement('button'); b.className = 'pin'; b.dataset.sys = s; b.type = 'button';
  b.setAttribute('aria-label', SYS_INFO[s].label);
  b.innerHTML = `<span class="g">${SYS_INFO[s].glyph}</span><span class="lbl">${SYS_INFO[s].label}</span>`;
  b.onclick = () => { Body.select(s); if(Body.onSelect) Body.onSelect(s); };
  pins.appendChild(b); pinEls[s] = b;
}

/* ---------- API publique ---------- */
const Body = {
  levels: {heart: 0, bone: 0, sleep: 0, mind: 0, eye: 0}, selected: 'heart', xray: true, hr: 62, onSelect: null,
  setStatus(levels){ this.levels = levels; for(const s of SYS) pinEls[s].dataset.level = levels[s]; },
  select(s){ this.selected = s; for(const k of SYS) pinEls[k].classList.toggle('on', k === s); },
  setXray(on){ this.xray = on;
    ghostMats.forEach(m => { if(!m.userData.c0) m.userData.c0 = m.color.clone();
      m.color.copy(on ? new THREE.Color(0xb9c9ff) : m.userData.c0); m.opacity = on ? .18 : 1; m.depthWrite = !on; m.needsUpdate = true; });
    inner.visible = true; },
  setHr(hr){ this.hr = hr; },
};
Body.setXray(true); Body.select('heart'); loadAstronaut();

/* ---------- caméra, interaction ---------- */
let drag = false, px = 0, py = 0, rotY = .35, rotX = 0, zoom = 9.6, idle = 0;
const el = renderer.domElement;
el.addEventListener('pointerdown', e => { drag = true; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
el.addEventListener('pointerup', () => { drag = false; el.style.cursor = 'grab'; idle = performance.now(); });
el.addEventListener('pointermove', e => { if(!drag) return; rotY += (e.clientX - px) * .008; rotX = clamp(rotX + (e.clientY - py) * .004, -.3, .3); px = e.clientX; py = e.clientY; });
el.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom + e.deltaY * .006, 6, 15); }, {passive: false});
el.addEventListener('dblclick', () => { rotY = .35; rotX = 0; zoom = 9.6; });

function resize(){
  const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h); camera.aspect = w / h;
  if(w > 900 && !$('card').classList.contains('hidden')) camera.setViewOffset(w, h, w * .12, 0, w, h);
  else if(w <= 900) camera.setViewOffset(w, h, 0, h * .06, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  if(camera.aspect < 1) zoom = Math.max(zoom, 3.6 / (.57 * camera.aspect));
}
addEventListener('resize', resize); resize();

/* ---------- boucle d'animation ---------- */
const tmp = new THREE.Vector3();
function loop(){
  const t = performance.now() / 1000;
  if(!drag && performance.now() - idle > 2500) rotY += .0022;                              // rotation lente au repos
  root.rotation.y += (rotY - root.rotation.y) * .1; root.rotation.x += (rotX - root.rotation.x) * .1;
  root.position.y = -1.25 + Math.sin(t * .7) * .05; root.rotation.z = Math.sin(t * .45) * .03;   // flottement en microgravité
  camera.position.z += (zoom - camera.position.z) * .1; stars.rotation.y = t * .004;

  const ph = (t * Body.hr / 60) % 1, beat = ph < .13 ? Math.sin(ph / .13 * Math.PI) : ph > .22 && ph < .32 ? .45 * Math.sin((ph - .22) / .1 * Math.PI) : 0;
  heart.scale.set(heartBase.x * (1 + .16 * beat), heartBase.y * (1 + .16 * beat), heartBase.z * (1 + .16 * beat));
  const a = t * .6, th = Math.PI / 2 + .3;                                                 // la lune suit l'anneau incliné
  moon.position.set(Math.cos(a) * .56, HALO_Y + Math.sin(a) * .56 * Math.cos(th), ZC - .05 + Math.sin(a) * .56 * Math.sin(th));

  for(const s of SYS){                                                                     // teinte de statut + mise en avant
    const on = Body.selected === s, glow = on ? .22 + .12 * Math.sin(t * 3) : 0;           // léger pouls lumineux sur le système choisi
    for(const m of EMISSIVE[s]){ m.emissive.setHex(COLORS[Body.levels[s]]); m.emissiveIntensity = glow; }
  }
  haloMat.color.setHex(COLORS[Body.levels.sleep]); haloMat.opacity = Body.selected === 'sleep' ? 1 : .55;
  moon.visible = true;

  root.updateMatrixWorld(); const w = view.clientWidth, h = view.clientHeight;
  for(const s of SYS){                                                                     // positions des pastilles
    tmp.set(...ANCHORS[s]); root.localToWorld(tmp); const behind = tmp.z < -.15; tmp.project(camera);
    pinEls[s].style.display = behind ? 'none' : '';
    pinEls[s].style.transform = `translate(${(tmp.x * .5 + .5) * w}px,${(-tmp.y * .5 + .5) * h}px) translate(-50%,-50%)`;
  }
  renderer.render(scene, camera); requestAnimationFrame(loop);
}
loop();
