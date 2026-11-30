# Hayat — حياة

**La vie, même loin de la Terre.** Hayat est un tableau de bord de santé pour astronautes en mission lointaine.
Il surveille cinq systèmes du corps et, quand quelque chose ne va pas, il **guide l'astronaute pendant l'attente
de la réponse de la Terre** (sur Mars, un message met plusieurs minutes à arriver).

![Aperçu de Hayat](docs/preview.png)

> Projet personnel et pédagogique. **Toutes les données sont fictives.** Hayat ne remplace pas un avis médical
> et ne pose aucun diagnostic.

## Fonctionnalités

| Section | Ce qu'on y fait |
|---|---|
| **Corps** | Combinaison spatiale réaliste (modèle NASA) en microgravité, vue « rayons X » avec une anatomie dessinée par code : cœur avec ses gros vaisseaux qui bat au rythme simulé, poumons, trachée, cage thoracique, colonne en S, bassin, os et muscles des membres, crâne, cerveau plissé, yeux et nerfs optiques. Pastilles vert / orange / rouge et fiche détaillée par système. |
| **Relevé** | Saisie du jour (sommeil, fréquence cardiaque, exercice, humeur, stress, vue, signes ressentis) : les statuts se mettent à jour immédiatement. |
| **Tendances** | Courbes sur 180 jours avec la référence personnelle, les zones d'alerte et les événements de la mission. |
| **Terre** | Triage, message prêt à envoyer, distance réglable (Lune ou Mars), compte à rebours de la réponse, consignes pendant l'attente, bouton « Mon état empire », mode liaison coupée (message en file d'attente) et réponse simulée du sol. |
| **Mission** | Scénarios (mission normale, sommeil dégradé, éruption solaire, troubles de la vue), frise du jour 1 au jour 180 avec lecture automatique et alertes. |

| Lien avec la Terre | Tendances |
|---|---|
| ![Lien avec la Terre](docs/earth.jpg) | ![Tendances](docs/trends.png) |

## Les 5 systèmes

| Système | Mesures simulées | Alerte (exemples) |
|---|---|---|
| Cœur | Fréquence au repos, variabilité, tension | +6 bpm (orange) / +12 bpm (rouge) par rapport à la référence |
| Os et muscles | Exercice quotidien, force, perte osseuse estimée | Moins de 85 min (orange) / 50 min (rouge) d'exercice en moyenne |
| Sommeil | Durée, qualité | Moins de 6 h (orange) / 5 h (rouge) sur 3 nuits |
| Mental | Humeur, stress | Baisse de 12 points (orange) / 25 points (rouge) |
| Vue | Acuité, grille d'Amsler | Baisse de 0,15 (orange) / 0,30 (rouge), grille déformée |

Chaque valeur est comparée à **la référence personnelle** de l'astronaute (ses 14 premiers jours), pas à une moyenne.
Un indice global combine les cinq systèmes, avec un malus quand plusieurs dérivent ensemble (par exemple sommeil + mental).
Les seuils sont des choix pédagogiques, pas des normes médicales.

## Lancer en local

```bash
python -m http.server 8000
```

Puis ouvrir http://localhost:8000.

Liens directs : `index.html#scenario=sleep&day=78&tab=earth&sys=sleep` (paramètres `scenario`, `day`, `tab`, `sys`, `xray=0`, `notes=0`, `fresh=1`).

## Mode démo (vidéo de présentation)

Ouvrez `http://localhost:8000/#demo=1&fresh=1` : une visite guidée automatique d'environ 55 secondes
présente le corps 3D, la combinaison NASA en rayons X, la frise de mission, les tendances, un relevé
et un échange complet avec la Terre, avec des sous-titres. Idéal pour enregistrer une vidéo
(par exemple avec l'outil Capture d'écran de Windows, `Win + Maj + R`).

## Structure

```
index.html      page et chargement des scripts
style.css       thème « espace » (bleu nuit, orange Mars, sable)
js/data.js      génération des données simulées, moteur d'alertes, conseils
js/body3d.js    astronaute 3D, organes, pastilles, animation (Three.js)
js/charts.js    courbes de tendance (canvas 2D)
js/earth.js     Lien avec la Terre (message, compte à rebours, guidage, escalade, liaison coupée)
js/ui.js        onglets, relevés, mission, alertes, liens directs
js/demo.js      mode démo : visite guidée automatique avec sous-titres (#demo=1)
models/         Astronaut.glb (combinaison spatiale, NASA 3D Resources)
```

Aucune étape de build, aucune dépendance installée : Three.js (r128), ses chargeurs glTF et Draco sont chargés
depuis un CDN. Si le modèle ne se charge pas, un astronaute simplifié dessiné par code prend le relais.

## Crédits

- Combinaison : modèle « Astronaut » de [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources),
  diffusé sans droits d'auteur. Son utilisation n'implique aucun soutien ni partenariat de la NASA.
- Moteur 3D : [Three.js](https://threejs.org/) (licence MIT). Polices : Caveat, Plus Jakarta Sans, Reem Kufi (Google Fonts, licence OFL).

## Pistes

- Intégrer l'œil 3D détaillé d'EyeLab dans la fiche **Vue**
- Traduction arabe et anglaise
- Export du message (PDF) et historique des échanges avec la Terre
- Brancher de vraies données (montre connectée) en plus de la simulation
