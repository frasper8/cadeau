// Modifie ici les questions, les chiffres et les souvenirs avant de partager le site.
const CONFIG = {
  image: "assets/foto_amsterdam.jpeg",
  scratchImage: "assets/contrat-donation.png",
  originalDifferencesImage: "assets/foto_differences_originale.jpg",
  alteredDifferencesImage: "assets/foto_differences_retouchee.jpeg",
  stages: [
    { id: "casefile", label: "Le dossier", icon: "01", type: "question-set", digit: "2",
      title: "Cinq verrous pour ouvrir le dossier",
      prompt: "Chaque réponse correcte déverrouille la question suivante. Résous les cinq pour récupérer le premier chiffre.",
      questions: [
        { prompt: "Quelle est la date de mise en couple ?", answers: ["10/08/2023", "10/08/23", "10 août 2023", "10-08-2023"] },
        { prompt: "Quelle est la destination de notre premier voyage ?", answers: ["Florence"] },
        { prompt: "Quel surnom je t'ai donné, et que tu m'interdis maintenant d'utiliser ?", answers: ["baleine"] },
        { prompt: "Qui est le/la meilleur(e) à Astro Bot ?", choices: ["Francesco", "Lucie"], answers: ["Francesco"] },
        { prompt: "Quelle est la date de la Sainte Victoria ?", answers: ["15/11", "15-11", "15 novembre"] }
      ] },
    { id: "puzzle", label: "La preuve", icon: "02", type: "puzzle", digit: "4",
      title: "Preuve photographique",
      prompt: "Reconstitue la photo. Clique sur deux morceaux pour les échanger ; il y en a 16." },
    { id: "scratch", label: "Le ticket", icon: "03", type: "scratch", digit: "1",
      title: "Zone de grattage sécurisée",
      prompt: "Le message est masqué. Gratte la surface avec la souris ou le doigt pour le révéler." },
    { id: "timeline", label: "La chronologie", icon: "04", type: "timeline", digit: "6",
      title: "Remets les preuves dans l'ordre",
      prompt: "Replace ces souvenirs du plus ancien au plus récent. Tu peux les glisser ou utiliser les flèches.",
      events: [
        { id: "escalade", year: "ARCHIVE", title: "À la salle d'escalade", image: "assets/1_foto_escalade.jpg", tint: "#394c53" },
        { id: "nice", year: "ARCHIVE", title: "Au-dessus de Nice", image: "assets/2_foto_nice.jpg", tint: "#425b68" },
        { id: "rando", year: "ARCHIVE", title: "En randonnée", image: "assets/3_foto_rando.jpg", tint: "#4b5c4c" },
        { id: "paris", year: "ARCHIVE", title: "Paris à deux", image: "assets/4_paris_a_deux.jpg", tint: "#505064" },
        { id: "lulu-paris", year: "ARCHIVE", title: "Lulu à Paris", image: "assets/5_lulu_a_paris.jpg", tint: "#5c5145" },
        { id: "chien", year: "ARCHIVE", title: "La rencontre avec le chien", image: "assets/6_chien.jpg", tint: "#615641" },
        { id: "mer", year: "ARCHIVE", title: "Un souvenir au bord de la mer", image: "assets/7_mer.jpg", tint: "#3d5d70" },
        { id: "braquage", year: "ARCHIVE", title: "Le braquage", image: "assets/8_braquage.jpg", tint: "#664d47" },
        { id: "dep", year: "ARCHIVE", title: "Un instant à deux", image: "assets/9_dep.jpg", tint: "#51505a" },
        { id: "plongee", year: "ARCHIVE", title: "La sortie plongée", image: "assets/10_plonge.jpg", tint: "#42656c" }
      ] },
    { id: "map", label: "Les coordonnées", icon: "05", type: "map", digit: "3",
      title: "Localise le bar Mamma Mia",
      prompt: "Le bar se trouve cours Saleya, dans le Vieux-Nice. Place ton repère au bon endroit sur le plan.",
      // Coordonnées en pourcentage de la carte. Ajuste-les à votre lieu avant publication.
      target: { x: 57, y: 53 } },
    { id: "differences", label: "Les anomalies", icon: "06", type: "differences", digit: "8",
      title: "Repère les huit anomalies",
      prompt: "Compare attentivement les deux photographies. Clique sur chaque différence ; elle sera entourée une fois trouvée." }
  ]
};

const STORAGE_KEY = "un-noel-rien-qua-nous-v1";
const root = document.querySelector("[data-game]");
const nav = document.querySelector("[data-stage-nav]");
const solved = new Set(loadProgress());
let current = firstUnsolvedStage();
let puzzleOrder = shuffledTiles();
let selectedTile = null;
let timelineOrder = [];
let timelineCheck = null;
let diffFound = new Set();
let diffFinishTimer = null;
let diffCompleting = false;
let diffOrderFound = [];
let mapSolved = false;
let scratched = false;
let questionIndex = 0;
let lastFleeAt = 0;

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(id => CONFIG.stages.some(stage => stage.id === id)) : [];
  } catch (error) {
    console.warn("La progression ne peut pas être chargée depuis ce navigateur.", error);
    return [];
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...solved]));
  } catch (error) {
    console.warn("La progression ne peut pas être enregistrée dans ce navigateur.", error);
  }
}

function firstUnsolvedStage() {
  return CONFIG.stages.find(stage => !solved.has(stage.id))?.id || "home";
}

function shuffledTiles() {
  const tiles = Array.from({ length: 16 }, (_, index) => index);
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  if (tiles.every((tile, i) => tile === i)) [tiles[0], tiles[1]] = [tiles[1], tiles[0]];
  return tiles;
}

function currentStageIndex() {
  return CONFIG.stages.findIndex(stage => stage.id === current);
}

function stageIsUnlocked(index) {
  return index === 0 || CONFIG.stages.slice(0, index).every(stage => solved.has(stage.id));
}

function clearDiffTimer() {
  if (diffFinishTimer) {
    clearTimeout(diffFinishTimer);
    diffFinishTimer = null;
  }
  diffCompleting = false;
}

function render() {
  clearDiffTimer();
  const shell = document.querySelector(".page-shell");
  if (shell) shell.classList.toggle("page-shell--differences", current === "differences" && !solved.has("differences"));
  renderNav();
  renderProgress();
  if (current === "home") return renderHome();
  if (solved.has(current)) {
    root.innerHTML = renderSolvedStage();
    return;
  }
  const stage = CONFIG.stages.find(item => item.id === current);
  if (!stage) return renderHome();
  const views = { "question-set": renderQuestionSet, puzzle: renderPuzzle, scratch: renderScratch, timeline: renderTimeline, map: renderMap, differences: renderDifferences };
  root.innerHTML = views[stage.type](stage);
  if (stage.type === "scratch") setupScratch();
  if (stage.type === "differences") setupDifferences();
}

function renderNav() {
  nav.innerHTML = CONFIG.stages.map((stage, index) => {
    const isActive = current === stage.id;
    const done = solved.has(stage.id);
    const locked = !stageIsUnlocked(index);
    return `<button type="button" class="stage-pill${isActive ? " active" : ""}${done ? " done" : ""}" data-stage="${stage.id}" ${locked ? "disabled" : ""} aria-current="${isActive ? "step" : "false"}">
      <span class="pill-icon">${done ? "✓" : locked ? "··" : stage.icon}</span><span>${stage.label}</span>
    </button>`;
  }).join("");
}

function renderProgress() {
  const count = solved.size;
  document.querySelector("[data-progress-count]").textContent = `${count} / ${CONFIG.stages.length}`;
  document.querySelector("[data-progress-bar]").style.width = `${count / CONFIG.stages.length * 100}%`;
}

function heading(stage, index) {
  return `<div class="game-heading"><p class="step-kicker">Énigme ${index + 1} sur ${CONFIG.stages.length}</p><h2>${stage.title}</h2><p>${stage.prompt}</p></div>`;
}

function renderHome() {
  const count = solved.size;
  const complete = count === CONFIG.stages.length;
  root.innerHTML = `<div class="home-content">
    <div class="home-art"><img src="${CONFIG.image}" alt="Photographie classée dans le dossier privé"><div class="art-caption"><span class="stamp">${complete ? "DOSSIER RÉSOLU" : "PIÈCE À CONVICTION · 01"}</span><br>${complete ? "Combinaison reconstituée." : "Photographie classée : Amsterdam"}</div></div>
    <div class="home-copy">
      <p class="step-kicker">${complete ? "RAPPORT DE MISSION · COMPLET" : "DOSSIER PERSONNEL · OUVERTURE VERROUILLÉE"}</p>
      <h2>${complete ? "Combinaison retrouvée." : "Les archives ont été verrouillées."}</h2>
      <p>${complete ? "Envoie ce code à Francesco par message. Si la combinaison est correcte, il te donnera accès à ta surprise :" : "Résous les épreuves dans l'ordre pour débloquer le cadeau. Chaque épreuve terminée te donne un chiffre. Aligne-les dans l'ordre pour former le code, puis envoie-le à Francesco par message. Si le code est bon, il te dira comment trouver ta surprise."}</p>
      ${complete ? `<div class="code-digits" aria-label="Code à envoyer à Francesco">${CONFIG.stages.map(stage => `<span class="code-digit">${stage.digit}</span>`).join("")}</div>` : `<button class="button" type="button" data-start>${count ? "Reprendre l'enquête" : "Ouvrir le dossier"} <span aria-hidden="true">→</span></button>`}
    </div>
  </div>`;
}

function renderQuestionSet(stage) {
  const question = stage.questions[questionIndex];
  const questionNumber = String(questionIndex + 1).padStart(2, "0");
  const questionMarks = stage.questions.map((_, index) => `<span class="question-mark${index < questionIndex ? " unlocked" : index === questionIndex ? " current" : ""}">${index < questionIndex ? "✓" : String(index + 1).padStart(2, "0")}</span>`).join("");
  const answerControl = question.choices
    ? `<div class="answer-choices" data-choice-zone>${question.choices.map(choice => `<button type="button" class="choice-button${choice === "Lucie" ? " escape-button" : ""}" data-choice="${choice}">${choice}<span>${choice === "Lucie" ? "réponse incorrecte" : "valider la réponse"}</span></button>`).join("")}</div>`
    : `<form class="answer-form" data-question-form>
        <input name="answer" type="text" autocomplete="off" placeholder="Saisir la réponse…" aria-label="Ta réponse" required>
        <button class="button" type="submit">Déverrouiller <span aria-hidden="true">→</span></button>
      </form>`;
  return `${heading(stage, currentStageIndex())}
    <section class="question-console">
      <div class="question-console-top"><span>INTERROGATION ${questionNumber} / 05</span><span>ÉTAT : <b>VERROUILLÉ</b></span></div>
      <div class="question-track" aria-label="${questionIndex} question(s) résolue(s) sur 5">${questionMarks}</div>
      <p class="question-prompt">${question.prompt}</p>
      ${answerControl}
      <p class="feedback" data-feedback aria-live="polite">${question.choices ? "Choisis la bonne réponse." : ""}</p>
    </section>`;
}

function normalizeAnswer(value) {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function answerQuestion(rawAnswer) {
  const stage = CONFIG.stages.find(item => item.id === "casefile");
  const question = stage.questions[questionIndex];
  const answer = normalizeAnswer(rawAnswer);
  if (question.answers.some(valid => normalizeAnswer(valid) === answer)) {
    questionIndex++;
    if (questionIndex === stage.questions.length) {
      questionIndex = 0;
      finishStage(stage.id);
    } else {
      render();
      showFeedback("Accès accordé. Verrou suivant déverrouillé.", "success");
    }
    return true;
  }
  showFeedback("Réponse incorrecte. Le verrou reste fermé.", "error");
  return false;
}

function renderPuzzle(stage) {
  const solvedPuzzle = puzzleOrder.every((tile, i) => tile === i);
  const tiles = puzzleOrder.map((tile, index) => {
    const x = tile % 4 / 3 * 100;
    const y = Math.floor(tile / 4) / 3 * 100;
    return `<button type="button" class="puzzle-tile${selectedTile === index ? " selected" : ""}" data-tile="${index}" aria-label="Pièce ${index + 1} sur 16" style="background-position:${x}% ${y}%"></button>`;
  }).join("");
  return `${heading(stage, currentStageIndex())}
    <div class="puzzle-wrap">
      <div class="puzzle-board${solvedPuzzle ? " revealed" : ""}"><img class="puzzle-underlay" src="${CONFIG.image}" alt=""><div class="puzzle-grid">${tiles}</div></div>
      <div class="puzzle-side"><strong>${solvedPuzzle ? "Image restaurée" : "Indice de déchiffrement"}</strong>${solvedPuzzle ? "La preuve photographique est complète. Récupère le chiffre du dossier." : "Échange deux morceaux à la fois. Les 16 pièces doivent retrouver leur place."}
        <p class="feedback" data-feedback aria-live="polite">${solvedPuzzle ? "Bravo, tu l'as reconstituée !" : " "}</p>
        ${solvedPuzzle ? `<button type="button" class="button" data-complete>Gagner mon chiffre →</button>` : ""}
      </div>
    </div>`;
}

function renderScratch(stage) {
  return `${heading(stage, currentStageIndex())}
    <div class="scratch-area">
      <div class="scratch-reveal"><img src="${CONFIG.scratchImage}" alt="Contrat de donation modifié et annulé"></div>
      <canvas class="scratch-canvas${scratched ? " scratched" : ""}" aria-label="Zone à gratter"></canvas>
    </div>
    <p class="feedback${scratched ? " success" : ""}" data-feedback aria-live="polite">${scratched ? "Document révélé ! Prends le temps de le lire, puis continue quand tu es prête." : "Gratte le document pour révéler son contenu."}</p>
    <div class="actions scratch-actions" data-scratch-actions${scratched ? "" : " hidden"}><button type="button" class="button" data-complete-scratch>Récupérer mon chiffre →</button></div>`;
}

function setupScratch() {
  const canvas = root.querySelector(".scratch-canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const area = root.querySelector(".scratch-area");
  const image = root.querySelector(".scratch-reveal img");
  if (scratched) return;
  let drawing = false;
  let initialized = false;
  function initializeScratchSurface() {
    const width = Math.round(area.clientWidth);
    const height = Math.round(area.clientHeight);
    if (width <= 2 || height <= 2) return;
    canvas.width = width;
    canvas.height = height;
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#d5d6ca");
    gradient.addColorStop(.52, "#bfc7bd");
    gradient.addColorStop(1, "#d9d4c8");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#52665a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fontSize = Math.max(16, Math.min(24, width * .045));
    ctx.font = `600 ${fontSize}px Consolas, monospace`;
    ctx.fillText("GRATTE POUR RÉVÉLER LE DOCUMENT", width / 2, height / 2);
    initialized = true;
  }
  function handleImageError() {
    console.error(`Impossible de charger le document à gratter : ${image.src}`);
    showFeedback("Le document ne se charge pas. Vérifie le fichier du contrat dans le dossier assets.", "error");
  }
  if (image.complete && image.naturalWidth > 0) initializeScratchSurface();
  else {
    image.addEventListener("load", initializeScratchSurface, { once: true });
    image.addEventListener("error", handleImageError, { once: true });
  }
  function erase(event) {
    if (!drawing || !initialized) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, Math.max(18, canvas.width * .035), 0, Math.PI * 2);
    ctx.fill();
  }
  canvas.addEventListener("pointerdown", event => {
    if (!initialized) return;
    drawing = true;
    canvas.setPointerCapture(event.pointerId);
    erase(event);
  });
  canvas.addEventListener("pointermove", erase);
  const stop = () => {
    if (!drawing) return;
    drawing = false;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    let sampled = 0;
    for (let i = 3; i < pixels.length; i += 400) {
      sampled++;
      if (pixels[i] < 20) cleared++;
    }
    if (cleared / sampled > .45 && !scratched) {
      scratched = true;
      canvas.classList.add("scratched");
      const actions = root.querySelector("[data-scratch-actions]");
      if (actions) actions.hidden = false;
      showFeedback("Document révélé ! Prends le temps de le lire, puis continue quand tu es prête.", "success");
    }
  };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);
  area.addEventListener("pointerleave", stop);
}

function timelineItemMarkup(event, index, total) {
  const status = timelineCheck ? (timelineCheck[event.id] ? "is-correct" : "is-wrong") : "";
  const statusBadge = timelineCheck ? `<span class="timeline-status" aria-hidden="true">${timelineCheck[event.id] ? "✓" : "✕"}</span>` : "";
  return `<article class="timeline-item${status ? ` ${status}` : ""}" draggable="true" data-event="${event.id}" style="--tint:${event.tint}">
    <div class="timeline-picture" aria-hidden="true">${event.image ? `<img src="${event.image}" alt="">` : event.icon}${statusBadge}</div>
    <span class="timeline-year">${event.year}</span><span class="timeline-name">${event.title}</span>
    <div class="timeline-controls"><button type="button" data-move="${index}" data-direction="-1" aria-label="Déplacer ${event.title} vers la gauche" ${index === 0 ? "disabled" : ""}>←</button><button type="button" data-move="${index}" data-direction="1" aria-label="Déplacer ${event.title} vers la droite" ${index === total - 1 ? "disabled" : ""}>→</button></div>
  </article>`;
}

function renderTimeline(stage) {
  if (!timelineOrder.length) timelineOrder = stage.events.map(event => event.id).sort(() => Math.random() - .5);
  const orderedEvents = timelineOrder.map(id => stage.events.find(event => event.id === id));
  const cards = orderedEvents.map((event, index) => timelineItemMarkup(event, index, orderedEvents.length)).join("");
  return `${heading(stage, currentStageIndex())}
    <div class="timeline-list" data-timeline>${cards}</div>
    <div class="timeline-line"><span>PLUS ANCIEN</span><span>PLUS RÉCENT</span></div>
    <div class="actions"><button type="button" class="button" data-check-timeline>Vérifier l'ordre →</button></div>
    <p class="feedback" data-feedback aria-live="polite"></p>`;
}

function renderMap(stage) {
  return `${heading(stage, currentStageIndex())}
    <div class="map-rules">
      <span class="map-rules-title">Règles du jeu</span>
      <ul>
        <li>Clique sur la carte jusqu'à trouver le point exact du <strong>Mamma Mia</strong>.</li>
        <li>À chaque clic, un <strong>score</strong> s'affiche à côté du plan.</li>
        <li><strong>Plus ce score est bas, plus tu te rapproches du Mamma Mia !</strong></li>
      </ul>
    </div>
    <div class="map-game">
      <div class="memory-map" data-map aria-label="Carte souvenir interactive">
        <svg viewBox="0 0 600 410" preserveAspectRatio="none" aria-hidden="true">
          <path class="map-park" d="M25 35h160l35 45-30 70-105 15-70-40zM393 25l157 18 20 83-70 48-86-27-39-55zM40 265l72-53 93 28 22 44-79 45-91-19zM350 272l101-28 97 55-20 34-154-7-55-18z"/>
          <path class="map-water" d="M-10 340Q120 308 245 329T490 323T620 309V420H-10Z"/>
          <path class="map-path" d="M-15 196Q145 170 220 205T390 197T625 215M130 -15Q160 90 205 151T278 243T335 350M-10 318Q115 276 220 306T430 308T620 278"/>
          <path class="map-path" d="M380 -10Q360 70 401 130T430 235T390 325"/>
        </svg>
        <span class="map-landmark l1" aria-hidden="true">☕</span><span class="map-landmark l2" aria-hidden="true">✿</span><span class="map-landmark l3" aria-hidden="true">♡</span><span class="map-landmark l4" aria-hidden="true">⌂</span>
        <span class="map-marker" data-marker></span>
      </div>
      <div class="map-copy"><strong>Plan schématique · Vieux-Nice</strong><span class="distance" data-distance>À toi de jouer…</span><span data-map-hint>Clique sur le plan pour placer ton repère.</span><p class="feedback" data-feedback aria-live="polite"></p></div>
    </div>`;
}

// Coordonnées calibrées au pixel près sur les deux photos (1365 × 768, format 16:9).
const DIFFERENCES_META = { width: 1365, height: 768 };
const DIFFERENCES_LIST = [
  { id: "mailbox",   label: "Étiquette de la boîte aux lettres", cx: 536, cy: 104, rx: 29,  ry: 15, rot: 0,    pad: 15 },
  { id: "beard",     label: "Bouc supprimé",                     cx: 616, cy: 215, rx: 32,  ry: 15, rot: 5,    pad: 12 },
  { id: "bracelets", label: "Bracelets retirés",                 cx: 800, cy: 165, rx: 26,  ry: 28, rot: 0,    pad: 14 },
  { id: "finger",    label: "Doigt supplémentaire",              cx: 803, cy: 58,  rx: 20,  ry: 28, rot: 12,   pad: 15 },
  { id: "wine",      label: "Étiquette de la bouteille",         cx: 532, cy: 490, rx: 24,  ry: 46, rot: 4,    pad: 14 },
  { id: "rug",       label: "Trait supplémentaire sur le tapis", cx: 974, cy: 739, rx: 130, ry: 18, rot: 12.5, pad: 15 },
  { id: "chain",     label: "Chaîne dorée",                      cx: 601, cy: 270, rx: 52,  ry: 40, rot: -6,   pad: 10 },
  { id: "moustache", label: "Moustache ajoutée",                 cx: 700, cy: 244, rx: 25,  ry: 14, rot: 3,    pad: 14 }
];

function diffEllipseMarkup(item, foundIndex) {
  const isFound = diffFound.has(item.id);
  const badge = foundIndex >= 0 ? String(foundIndex + 1) : "";
  const transform = item.rot ? ` transform="rotate(${item.rot} ${item.cx} ${item.cy})"` : "";
  const rad = (item.rot * Math.PI) / 180;
  const localX = item.rx * 0.72;
  const localY = -item.ry * 0.72;
  const bx = item.cx + localX * Math.cos(rad) - localY * Math.sin(rad);
  const by = item.cy + localX * Math.sin(rad) + localY * Math.cos(rad);
  const clampedBx = Math.max(22, Math.min(DIFFERENCES_META.width - 22, bx));
  const clampedBy = Math.max(22, Math.min(DIFFERENCES_META.height - 22, by));
  return `<g class="diff-mark${isFound ? " is-found" : ""}" data-diff-mark="${item.id}">
    <ellipse class="diff-pulse" cx="${item.cx}" cy="${item.cy}" rx="${item.rx}" ry="${item.ry}"${transform}></ellipse>
    <ellipse class="diff-ring-bg" cx="${item.cx}" cy="${item.cy}" rx="${item.rx}" ry="${item.ry}"${transform}></ellipse>
    <ellipse class="diff-ring" pathLength="100" cx="${item.cx}" cy="${item.cy}" rx="${item.rx}" ry="${item.ry}"${transform}></ellipse>
    ${badge ? `<g transform="translate(${clampedBx.toFixed(1)} ${clampedBy.toFixed(1)})"><g class="diff-badge"><circle r="17"></circle><text text-anchor="middle" dominant-baseline="central">${badge}</text></g></g>` : ""}
  </g>`;
}

function renderDifferences(stage) {
  const total = DIFFERENCES_LIST.length;
  const foundCount = diffFound.size;
  const pct = Math.round(foundCount / total * 100);
  const pips = DIFFERENCES_LIST.map((_, idx) => {
    const itemId = diffOrderFound[idx];
    const done = Boolean(itemId);
    return `<span class="diff-pip${done ? " is-found" : ""}" data-diff-pip="${idx}" aria-hidden="true">${done ? "✓" : String(idx + 1).padStart(2, "0")}</span>`;
  }).join("");
  const foundChips = diffOrderFound.map((id, idx) => {
    const item = DIFFERENCES_LIST.find(entry => entry.id === id);
    return item ? `<li class="diff-log-item"><span>${String(idx + 1).padStart(2, "0")}</span>${item.label}</li>` : "";
  }).join("");
  const overlays = DIFFERENCES_LIST.map(item => diffEllipseMarkup(item, diffOrderFound.indexOf(item.id))).join("");

  return `${heading(stage, currentStageIndex())}
    <div class="diff-hud" aria-live="polite">
      <div class="diff-hud-top">
        <div class="diff-counter-wrap">
          <span class="diff-kicker">ANALYSE COMPARATIVE</span>
          <strong class="diff-counter" data-found-count>${foundCount} / ${total} anomalies trouvées</strong>
        </div>
        <div class="diff-pips" data-diff-pips>${pips}</div>
      </div>
      <div class="diff-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${foundCount}" data-diff-progressbar>
        <span data-diff-bar style="width:${pct}%"></span>
      </div>
    </div>

    <div class="difference-grid" data-difference-grid>
      <figure class="diff-panel">
        <div class="difference-photo" data-diff-surface="original" role="img" aria-label="Photographie originale interactive">
          <img src="${CONFIG.originalDifferencesImage}" alt="Photographie originale" draggable="false">
          <svg class="diff-overlay" viewBox="0 0 ${DIFFERENCES_META.width} ${DIFFERENCES_META.height}" preserveAspectRatio="none" aria-hidden="true">${overlays}</svg>
          <div class="diff-miss-layer" data-miss-layer aria-hidden="true"></div>
          <span class="photo-tag">ORIGINALE · RÉF.</span>
        </div>
        <figcaption class="photo-caption">Clique directement sur une anomalie — les deux photos sont interactives</figcaption>
      </figure>

      <figure class="diff-panel">
        <div class="difference-photo" data-diff-surface="altered" role="img" aria-label="Photographie modifiée interactive">
          <img src="${CONFIG.alteredDifferencesImage}" alt="Photographie modifiée" draggable="false">
          <svg class="diff-overlay" viewBox="0 0 ${DIFFERENCES_META.width} ${DIFFERENCES_META.height}" preserveAspectRatio="none" aria-hidden="true">${overlays}</svg>
          <div class="diff-miss-layer" data-miss-layer aria-hidden="true"></div>
          <span class="photo-tag photo-tag--alt">COPIE ALTÉRÉE</span>
        </div>
        <figcaption class="photo-caption">Chaque anomalie détectée s'entoure simultanément sur les deux clichés</figcaption>
      </figure>
    </div>

    <p class="feedback diff-feedback" data-feedback aria-live="polite">Compare les deux clichés et clique sur les détails modifiés.</p>
    <ul class="diff-log" data-diff-log aria-label="Anomalies déjà identifiées">${foundChips}</ul>
    <div class="diff-complete-banner" data-diff-complete hidden>
      <div class="diff-complete-inner">
        <span class="diff-complete-icon">◈</span>
        <div>
          <strong>Analyse terminée — 8 / 8 anomalies authentifiées</strong>
          <p>Toutes les altérations ont été relevées. Déverrouillage du dernier chiffre…</p>
        </div>
        <button type="button" class="button" data-diff-proceed>Voir mon chiffre →</button>
      </div>
    </div>`;
}

function pointEllipseScore(px, py, item, extraPad) {
  const dx = px - item.cx;
  const dy = py - item.cy;
  const rad = (-item.rot * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  const rx = item.rx + extraPad;
  const ry = item.ry + extraPad;
  return Math.sqrt((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry));
}

function spawnDiffMiss(surface, clientX, clientY) {
  const layer = surface.querySelector("[data-miss-layer]");
  if (!layer) return;
  const rect = surface.getBoundingClientRect();
  const mark = document.createElement("span");
  mark.className = "diff-miss";
  mark.style.left = `${((clientX - rect.left) / rect.width) * 100}%`;
  mark.style.top = `${((clientY - rect.top) / rect.height) * 100}%`;
  layer.appendChild(mark);
  mark.addEventListener("animationend", () => mark.remove(), { once: true });
}

function markDiffFoundOnSurfaces(item, orderNum) {
  const rad = (item.rot * Math.PI) / 180;
  const localX = item.rx * 0.72;
  const localY = -item.ry * 0.72;
  const bx = Math.max(22, Math.min(DIFFERENCES_META.width - 22, item.cx + localX * Math.cos(rad) - localY * Math.sin(rad)));
  const by = Math.max(22, Math.min(DIFFERENCES_META.height - 22, item.cy + localX * Math.sin(rad) + localY * Math.cos(rad)));
  root.querySelectorAll(`[data-diff-mark="${item.id}"]`).forEach(group => {
    group.classList.remove("is-fresh");
    void group.getBoundingClientRect();
    group.classList.add("is-found", "is-fresh");
    if (!group.querySelector(".diff-badge")) {
      const svgNS = "http://www.w3.org/2000/svg";
      const posGroup = document.createElementNS(svgNS, "g");
      posGroup.setAttribute("transform", `translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
      const badgeGroup = document.createElementNS(svgNS, "g");
      badgeGroup.setAttribute("class", "diff-badge");
      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("r", "17");
      const text = document.createElementNS(svgNS, "text");
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("dominant-baseline", "central");
      text.textContent = String(orderNum);
      badgeGroup.appendChild(circle);
      badgeGroup.appendChild(text);
      posGroup.appendChild(badgeGroup);
      group.appendChild(posGroup);
    }
  });
}

function pulseAlreadyFoundOnSurfaces(item) {
  root.querySelectorAll(`[data-diff-mark="${item.id}"]`).forEach(group => {
    group.classList.remove("is-repeat");
    void group.getBoundingClientRect();
    group.classList.add("is-repeat");
  });
}

function setupDifferences() {
  const grid = root.querySelector("[data-difference-grid]");
  if (!grid) return;

  const proceedBtn = root.querySelector("[data-diff-proceed]");
  if (proceedBtn) {
    proceedBtn.addEventListener("click", () => {
      clearDiffTimer();
      finishStage("differences");
    });
  }

  grid.querySelectorAll("[data-diff-surface]").forEach(surface => {
    surface.addEventListener("click", event => {
      if (diffCompleting || current !== "differences") return;
      const img = surface.querySelector("img");
      const rect = img.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = ((event.clientX - rect.left) / rect.width) * DIFFERENCES_META.width;
      const py = ((event.clientY - rect.top) / rect.height) * DIFFERENCES_META.height;

      // D'abord chercher une anomalie non encore trouvée dans sa zone calibrée.
      const unfoundMatch = DIFFERENCES_LIST
        .filter(item => !diffFound.has(item.id))
        .map(item => ({ item, score: pointEllipseScore(px, py, item, item.pad) }))
        .filter(entry => entry.score <= 1)
        .sort((a, b) => a.score - b.score)[0];

      if (!unfoundMatch) {
        // Vérifier si la joueuse clique sur une anomalie déjà validée.
        const repeatMatch = DIFFERENCES_LIST
          .filter(item => diffFound.has(item.id))
          .map(item => ({ item, score: pointEllipseScore(px, py, item, 6) }))
          .filter(entry => entry.score <= 1)
          .sort((a, b) => a.score - b.score)[0];

        if (repeatMatch) {
          pulseAlreadyFoundOnSurfaces(repeatMatch.item);
          showFeedback("Anomalie déjà validée. Cherche un autre détail.", "");
          return;
        }

        spawnDiffMiss(surface, event.clientX, event.clientY);
        showFeedback("Aucune anomalie détectée à cet endroit. Observe un autre détail.", "error");
        return;
      }

      const foundItem = unfoundMatch.item;
      diffFound.add(foundItem.id);
      diffOrderFound.push(foundItem.id);
      const count = diffFound.size;
      const total = DIFFERENCES_LIST.length;

      markDiffFoundOnSurfaces(foundItem, count);

      // Mise à jour du compteur, des pastilles et de la barre de progression.
      const counterEl = root.querySelector("[data-found-count]");
      if (counterEl) {
        counterEl.textContent = `${count} / ${total} anomalies trouvées`;
        counterEl.classList.remove("bump");
        void counterEl.offsetWidth;
        counterEl.classList.add("bump");
      }
      const pip = root.querySelector(`[data-diff-pip="${count - 1}"]`);
      if (pip) {
        pip.textContent = "✓";
        pip.classList.add("is-found", "pop");
      }
      const bar = root.querySelector("[data-diff-bar]");
      if (bar) bar.style.width = `${Math.round(count / total * 100)}%`;
      const progressbar = root.querySelector("[data-diff-progressbar]");
      if (progressbar) progressbar.setAttribute("aria-valuenow", String(count));

      const log = root.querySelector("[data-diff-log]");
      if (log) {
        const li = document.createElement("li");
        li.className = "diff-log-item is-new";
        li.innerHTML = `<span>${String(count).padStart(2, "0")}</span>${foundItem.label}`;
        log.appendChild(li);
      }

      if (count === total) {
        diffCompleting = true;
        grid.classList.add("is-complete");
        showFeedback("Toutes les anomalies ont été authentifiées ! Dossier complet.", "success");
        const banner = root.querySelector("[data-diff-complete]");
        if (banner) banner.hidden = false;
        diffFinishTimer = setTimeout(() => {
          diffFinishTimer = null;
          diffCompleting = false;
          finishStage("differences");
        }, 2200);
      } else {
        const remaining = total - count;
        showFeedback(`Anomalie confirmée : ${foundItem.label}. Encore ${remaining} à repérer.`, "success");
      }
    });
  });
}

function renderSolvedStage() {
  const stage = CONFIG.stages.find(item => item.id === current);
  const index = currentStageIndex();
  const next = CONFIG.stages[index + 1];
  return `${heading(stage, index)}
    <div class="finish-card"><span class="finish-symbol">◈</span><p class="step-kicker">ACCÈS ACCORDÉ · ÉPREUVE ${String(index + 1).padStart(2, "0")}</p><h2>Chiffre déverrouillé</h2><p>Ajoute ce chiffre à la combinaison :</p><div class="code-digits"><span class="code-digit">${stage.digit}</span></div>
    ${next ? `<button class="button" type="button" data-next>Charger l'épreuve suivante →</button>` : `<button class="button" type="button" data-home>Ouvrir le rapport final →</button>`}</div>`;
}

function finishStage(id) {
  if (solved.has(id)) return;
  const stage = CONFIG.stages.find(item => item.id === id);
  solved.add(id);
  saveProgress();
  current = id;
  render();
}

function showFeedback(message, kind) {
  const feedback = root.querySelector("[data-feedback]");
  if (!feedback) return;
  feedback.textContent = message;
  feedback.className = `feedback${kind ? ` ${kind}` : ""}`;
}

function updateTimeline() {
  const list = root.querySelector("[data-timeline]");
  const stage = CONFIG.stages.find(item => item.id === "timeline");
  timelineOrder = [...list.querySelectorAll(".timeline-item")].map(item => item.dataset.event);
  list.innerHTML = timelineOrder.map((id, index) => timelineItemMarkup(stage.events.find(item => item.id === id), index, timelineOrder.length)).join("");
}

function moveTimelineItem(from, direction) {
  const to = from + direction;
  if (to < 0 || to >= timelineOrder.length) return;
  timelineCheck = null;
  [timelineOrder[from], timelineOrder[to]] = [timelineOrder[to], timelineOrder[from]];
  render();
}

nav.addEventListener("click", event => {
  const button = event.target.closest("[data-stage]");
  if (!button || button.disabled) return;
  current = button.dataset.stage;
  selectedTile = null;
  render();
});

document.addEventListener("click", event => {
  if (event.target.closest("[data-home]")) {
    event.preventDefault();
    current = "home";
    render();
  }
  if (event.target.closest("[data-start]")) {
    current = firstUnsolvedStage();
    render();
  }
  if (event.target.closest("[data-next]")) {
    const next = CONFIG.stages[currentStageIndex() + 1];
    current = next ? next.id : "home";
    puzzleOrder = shuffledTiles();
    selectedTile = null;
    render();
  }
  if (event.target.closest("[data-complete]")) finishStage("puzzle");
  if (event.target.closest("[data-complete-scratch]")) finishStage("scratch");
  if (event.target.closest("[data-reset]")) {
    if (window.confirm("Recommencer l'aventure depuis le début ? La progression sur cet appareil sera effacée.")) {
      solved.clear();
      saveProgress();
      current = "home";
      puzzleOrder = shuffledTiles();
      selectedTile = null;
      timelineOrder = [];
      timelineCheck = null;
      diffFound.clear();
      diffOrderFound = [];
      clearDiffTimer();
      mapSolved = false;
      scratched = false;
      questionIndex = 0;
      render();
    }
  }
  const choiceButton = event.target.closest("[data-choice]");
  if (choiceButton && current === "casefile") {
    const choice = choiceButton.dataset.choice;
    if (choice === "Lucie") {
      fleeLucie(event.clientX, event.clientY);
      showFeedback("Lucie s'est échappée. Francesco reste la seule bonne réponse.", "error");
    } else {
      answerQuestion(choice);
    }
  }
  const tileButton = event.target.closest("[data-tile]");
  if (tileButton && current === "puzzle") {
    const index = Number(tileButton.dataset.tile);
    if (selectedTile === null) selectedTile = index;
    else if (selectedTile === index) selectedTile = null;
    else {
      [puzzleOrder[selectedTile], puzzleOrder[index]] = [puzzleOrder[index], puzzleOrder[selectedTile]];
      selectedTile = null;
    }
    render();
  }
  const moveButton = event.target.closest("[data-move]");
  if (moveButton && current === "timeline") moveTimelineItem(Number(moveButton.dataset.move), Number(moveButton.dataset.direction));
  if (event.target.closest("[data-check-timeline]")) {
    const stage = CONFIG.stages.find(item => item.id === "timeline");
    const correct = stage.events.map(item => item.id);
    if (timelineOrder.every((id, index) => id === correct[index])) {
      timelineCheck = null;
      showFeedback("Dans le bon ordre… comme tes plus beaux souvenirs. ♡", "success");
      finishStage("timeline");
    } else {
      timelineCheck = {};
      let goodCount = 0;
      timelineOrder.forEach((id, index) => {
        const isGood = id === correct[index];
        timelineCheck[id] = isGood;
        if (isGood) goodCount++;
      });
      render();
      showFeedback(`${goodCount} sur ${correct.length} à la bonne place. En vert : bien placées · en rouge : à déplacer.`, "error");
    }
  }
});

function fleeLucie(pointerX, pointerY) {
  const zone = root.querySelector("[data-choice-zone]");
  const button = root.querySelector('[data-choice="Lucie"]');
  if (!zone || !button) return;
  const zoneRect = zone.getBoundingClientRect();
  const buttonWidth = button.offsetWidth;
  const buttonHeight = button.offsetHeight;
  const localX = pointerX - zoneRect.left;
  const localY = pointerY - zoneRect.top;
  const correctButton = root.querySelector('[data-choice="Francesco"]');
  const correctRect = correctButton.getBoundingClientRect();
  const safeBounds = {
    left: correctRect.left - zoneRect.left - buttonWidth / 2 - 12,
    right: correctRect.right - zoneRect.left + buttonWidth / 2 + 12,
    top: correctRect.top - zoneRect.top - buttonHeight / 2 - 12,
    bottom: correctRect.bottom - zoneRect.top + buttonHeight / 2 + 12
  };
  const minX = buttonWidth / 2;
  const maxX = Math.max(minX, zoneRect.width - buttonWidth / 2);
  const minY = buttonHeight / 2;
  const maxY = Math.max(minY, zoneRect.height - buttonHeight / 2);
  let destination = { x: maxX, y: minY };
  let farthestDistance = 0;
  for (let attempt = 0; attempt < 48; attempt++) {
    const candidate = {
      x: minX + Math.random() * (maxX - minX),
      y: minY + Math.random() * (maxY - minY)
    };
    if (candidate.x > safeBounds.left && candidate.x < safeBounds.right
      && candidate.y > safeBounds.top && candidate.y < safeBounds.bottom) continue;
    const distance = Math.hypot(candidate.x - localX, candidate.y - localY);
    if (distance > farthestDistance) {
      destination = candidate;
      farthestDistance = distance;
    }
  }
  button.style.left = `${destination.x}px`;
  button.style.top = `${destination.y}px`;
  lastFleeAt = Date.now();
}

root.addEventListener("pointermove", event => {
  if (current !== "casefile" || event.pointerType !== "mouse" || Date.now() - lastFleeAt < 220) return;
  const button = root.querySelector('[data-choice="Lucie"]');
  if (!button) return;
  const rect = button.getBoundingClientRect();
  if (Math.hypot(event.clientX - (rect.left + rect.width / 2), event.clientY - (rect.top + rect.height / 2)) < 115) {
    fleeLucie(event.clientX, event.clientY);
    showFeedback("Lucie s'échappe… Francesco reste la seule bonne réponse.", "error");
  }
});

root.addEventListener("submit", event => {
  if (!event.target.matches("[data-question-form]")) return;
  event.preventDefault();
  if (!answerQuestion(new FormData(event.target).get("answer"))) event.target.elements.answer.select();
});

root.addEventListener("click", event => {
  const map = event.target.closest("[data-map]");
  if (!map || mapSolved) return;
  const rect = map.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * 100;
  const y = (event.clientY - rect.top) / rect.height * 100;
  const stage = CONFIG.stages.find(item => item.id === "map");
  const dx = (x - stage.target.x) * rect.width / 100;
  const dy = (y - stage.target.y) * rect.height / 100;
  const distance = Math.round(Math.sqrt(dx * dx + dy * dy) * 1.7);
  const marker = root.querySelector("[data-marker]");
  marker.style.left = `${x}%`;
  marker.style.top = `${y}%`;
  marker.classList.add("visible");
  const distanceText = root.querySelector("[data-distance]");
  const hint = root.querySelector("[data-map-hint]");
  if (distance <= 12) {
    mapSolved = true;
    distanceText.textContent = "Tu y es !";
    hint.textContent = "Cours Saleya. Coordonnées confirmées.";
    showFeedback("Mamma Mia localisé. Coordonnées confirmées.", "success");
    finishStage("map");
  } else {
    distanceText.textContent = `À ${distance} m…`;
    hint.textContent = distance < 110 ? "Tu chauffes, continue par là !" : distance < 240 ? "Pas loin… écoute ton instinct." : "Tu refroidis un peu… cherche ailleurs.";
  }
});

root.addEventListener("dragstart", event => {
  const item = event.target.closest(".timeline-item");
  if (!item) return;
  item.classList.add("dragging");
  event.dataTransfer.setData("text/plain", item.dataset.event);
});
root.addEventListener("dragend", event => event.target.closest(".timeline-item")?.classList.remove("dragging"));
root.addEventListener("dragover", event => {
  const item = event.target.closest(".timeline-item");
  if (item) event.preventDefault();
});
root.addEventListener("drop", event => {
  const target = event.target.closest(".timeline-item");
  if (!target || current !== "timeline") return;
  event.preventDefault();
  const draggedId = event.dataTransfer.getData("text/plain");
  const from = timelineOrder.indexOf(draggedId);
  const to = timelineOrder.indexOf(target.dataset.event);
  if (from < 0 || to < 0 || from === to) return;
  timelineCheck = null;
  timelineOrder.splice(to, 0, timelineOrder.splice(from, 1)[0]);
  updateTimeline();
});

render();
