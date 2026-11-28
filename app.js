const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const CHALLENGES = [
  {
    id: "spider-dune", start: "Spider-Man", end: "Dune",
    routes: [
      { answer: "Zendaya", aliases: ["zendaya coleman"], count: 412, edges: [
        { from: "Spider-Man", relation: "stars Zendaya as MJ", to: "Zendaya", source: "https://en.wikipedia.org/wiki/Spider-Man:_Homecoming" },
        { from: "Zendaya", relation: "stars as Chani in", to: "Dune", source: "https://en.wikipedia.org/wiki/Dune_(2021_film)" }
      ]}
    ]
  },
  {
    id: "minecraft-microsoft", start: "Minecraft", end: "Microsoft",
    routes: [
      { answer: "Mojang", aliases: ["mojang studios"], count: 338, edges: [
        { from: "Minecraft", relation: "was created by", to: "Mojang", source: "https://en.wikipedia.org/wiki/Minecraft" },
        { from: "Mojang", relation: "was acquired by", to: "Microsoft", source: "https://en.wikipedia.org/wiki/Mojang_Studios" }
      ]}
    ]
  },
  {
    id: "barbie-lalaland", start: "Barbie", end: "La La Land",
    routes: [
      { answer: "Ryan Gosling", aliases: ["gosling"], count: 516, edges: [
        { from: "Barbie", relation: "stars", to: "Ryan Gosling", source: "https://en.wikipedia.org/wiki/Barbie_(film)" },
        { from: "Ryan Gosling", relation: "stars in", to: "La La Land", source: "https://en.wikipedia.org/wiki/La_La_Land" }
      ]}
    ]
  },
  {
    id: "office-minions", start: "The Office", end: "Despicable Me",
    routes: [
      { answer: "Steve Carell", aliases: ["carell"], count: 287, edges: [
        { from: "The Office", relation: "stars", to: "Steve Carell", source: "https://en.wikipedia.org/wiki/The_Office_(American_TV_series)" },
        { from: "Steve Carell", relation: "voices Gru in", to: "Despicable Me", source: "https://en.wikipedia.org/wiki/Despicable_Me_(film)" }
      ]}
    ]
  },
  {
    id: "iron-oppenheimer", start: "Iron Man", end: "Oppenheimer",
    routes: [
      { answer: "Robert Downey Jr.", aliases: ["robert downey jr", "rdj"], count: 251, edges: [
        { from: "Iron Man", relation: "stars", to: "Robert Downey Jr.", source: "https://en.wikipedia.org/wiki/Iron_Man_(2008_film)" },
        { from: "Robert Downey Jr.", relation: "appears in", to: "Oppenheimer", source: "https://en.wikipedia.org/wiki/Oppenheimer_(film)" }
      ]}
    ]
  },
  {
    id: "matrix-toy", start: "The Matrix", end: "Toy Story 4",
    routes: [
      { answer: "Keanu Reeves", aliases: ["keanu"], count: 119, edges: [
        { from: "The Matrix", relation: "stars", to: "Keanu Reeves", source: "https://en.wikipedia.org/wiki/The_Matrix" },
        { from: "Keanu Reeves", relation: "voices Duke Caboom in", to: "Toy Story 4", source: "https://en.wikipedia.org/wiki/Toy_Story_4" }
      ]}
    ]
  },
  {
    id: "wednesday-scream", start: "Wednesday", end: "Scream",
    routes: [
      { answer: "Jenna Ortega", aliases: ["ortega"], count: 203, edges: [
        { from: "Wednesday", relation: "stars", to: "Jenna Ortega", source: "https://en.wikipedia.org/wiki/Wednesday_(TV_series)" },
        { from: "Jenna Ortega", relation: "appears in", to: "Scream", source: "https://en.wikipedia.org/wiki/Scream_(2022_film)" }
      ]}
    ]
  }
];

const STORAGE_KEY = "rabbit-hole-progress-v1";
const SETTINGS_KEY = "rabbit-hole-settings-v1";
const todayKey = () => new Date().toISOString().slice(0, 10);
const dayIndex = () => Math.floor(Date.now() / 86400000) % CHALLENGES.length;
const normalize = value => value.toLowerCase().replace(/[.,'’]/g, "").replace(/\s+/g, " ").trim();

let state = loadProgress();
let settings = loadSettings();
let currentChallenge = CHALLENGES[dayIndex()];
let currentMode = "daily";
let startedAt = 0;
let timerInterval = null;
let soundContext = null;

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultProgress(); }
  catch { return defaultProgress(); }
}
function defaultProgress() { return { streak: 0, solved: 0, bestRarity: null, lastDaily: null, history: [], guestName: "" }; }
function loadSettings() {
  try { return { sound: true, crt: true, motion: false, adFree: false, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; }
  catch { return { sound: true, crt: true, motion: false, adFree: false }; }
}
function saveProgress() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); renderStats(); }
function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); applySettings(); }

function applySettings() {
  document.body.classList.toggle("no-crt", !settings.crt);
  document.body.classList.toggle("reduce-motion", settings.motion);
  $("#adSlot").classList.toggle("hidden", settings.adFree);
  $("#soundToggle").checked = settings.sound;
  $("#crtToggle").checked = settings.crt;
  $("#motionToggle").checked = settings.motion;
  $("#soundButton").textContent = settings.sound ? "♪" : "×";
}

function beep(frequency = 440, duration = .05, type = "square") {
  if (!settings.sound) return;
  try {
    soundContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = soundContext.createOscillator();
    const gain = soundContext.createGain();
    osc.type = type; osc.frequency.value = frequency;
    gain.gain.setValueAtTime(.035, soundContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001, soundContext.currentTime + duration);
    osc.connect(gain).connect(soundContext.destination); osc.start(); osc.stop(soundContext.currentTime + duration);
  } catch { /* audio is enhancement only */ }
}

function route(name) {
  $$(".screen").forEach(screen => screen.classList.toggle("active", screen.dataset.screen === name));
  closeDrawer();
  window.scrollTo({ top: 0, behavior: settings.motion ? "auto" : "smooth" });
  if (name === "archive") renderArchive();
  beep(330, .04);
}

function startGame(mode = "daily") {
  currentMode = mode;
  const alreadyPlayed = state.lastDaily === todayKey();
  if (mode === "daily") currentChallenge = CHALLENGES[dayIndex()];
  else currentChallenge = nextChallenge(currentChallenge.id);
  $("#gameModeLabel").textContent = mode === "daily" ? (alreadyPlayed ? "DAILY PRACTICE // SCORE LOCKED" : "DAILY DESCENT") : "ENDLESS TUNNELS";
  $("#puzzleNumber").textContent = `SIGNAL #${String(CHALLENGES.indexOf(currentChallenge) + 1).padStart(3,"0")}`;
  $("#startNode").textContent = currentChallenge.start.toUpperCase();
  $("#endNode").textContent = currentChallenge.end.toUpperCase();
  $("#linkInput").value = "";
  $("#consoleText").textContent = "Awaiting your connection.";
  $("#submitAnswer").disabled = false;
  $("#suggestions").classList.remove("open");
  route("game");
  startedAt = Date.now();
  clearInterval(timerInterval);
  timerInterval = setInterval(updateTimer, 1000);
  updateTimer();
  setTimeout(() => $("#linkInput").focus(), 300);
}

function nextChallenge(excludeId) {
  const options = CHALLENGES.filter(c => c.id !== excludeId);
  return options[Math.floor(Math.random() * options.length)];
}
function updateTimer() {
  const seconds = Math.floor((Date.now() - startedAt) / 1000);
  $("#timer").textContent = `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
}

function verifyAnswer() {
  const raw = $("#linkInput").value.trim();
  if (!raw) { setConsole("Type a person, place, title, company, or thing first.", true); return; }
  const answer = normalize(raw);
  const routeMatch = currentChallenge.routes.find(route => [route.answer, ...route.aliases].map(normalize).includes(answer));
  $("#submitAnswer").disabled = true;
  setConsole("Scanning the knowledge graph…");
  beep(230, .08);
  setTimeout(() => setConsole("Verifying both direct edges…"), 650);
  setTimeout(() => {
    if (routeMatch) showResult(routeMatch);
    else {
      setConsole(`No verified two-edge route found through “${raw}”. Try a more direct connection.`, true);
      $("#submitAnswer").disabled = false;
      beep(110, .18, "sawtooth");
    }
  }, 1450);
}

function setConsole(message, error = false) {
  $("#consoleText").textContent = message;
  $("#statusConsole").style.color = error ? "var(--danger)" : "#7389a6";
}

function showResult(routeMatch) {
  clearInterval(timerInterval);
  const seconds = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
  const rarity = Math.max(2, Math.min(42, Math.round(routeMatch.count / 18)));
  const speed = Math.max(0, 250 - seconds * 5);
  const originality = Math.max(50, 300 - routeMatch.count / 2);
  const score = Math.round(500 + speed + originality + (45 - rarity) * 9);
  $("#resultScore").textContent = score.toLocaleString();
  $("#rarityPercent").textContent = `TOP ${rarity}%`;
  $("#speedBonus").textContent = `+${Math.round(speed)}`;
  $("#originalBonus").textContent = `+${Math.round(originality)}`;
  $("#resultTitle").textContent = rarity <= 10 ? "You found a rare tunnel." : "The connection holds.";
  $("#receipt").innerHTML = routeMatch.edges.map(edge => `<div class="receipt-row"><div><b>${edge.from}</b></div><span>${edge.relation}</span><div><b>${edge.to}</b><a href="${edge.source}" target="_blank" rel="noreferrer">VIEW SOURCE</a></div></div>`).join("");

  const isScoredDaily = currentMode === "daily" && state.lastDaily !== todayKey();
  if (isScoredDaily) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0,10);
    state.streak = state.lastDaily === yesterday ? state.streak + 1 : 1;
    state.lastDaily = todayKey();
  }
  state.solved += 1;
  state.bestRarity = state.bestRarity == null ? rarity : Math.min(state.bestRarity, rarity);
  state.history.unshift({ date: todayKey(), challenge: `${currentChallenge.start} → ${currentChallenge.end}`, answer: routeMatch.answer, score, rarity, mode: currentMode });
  state.history = state.history.slice(0, 50);
  saveProgress();
  route("result");
  beep(660, .12); setTimeout(() => beep(880, .14), 130); setTimeout(() => beep(1100, .18), 280);
}

function renderStats() {
  $("#homeStreak").textContent = state.streak || 0;
  $("#homeSolved").textContent = state.solved || 0;
  $("#homeBest").textContent = state.bestRarity ? `${state.bestRarity}%` : "—";
}
function renderArchive() {
  $("#archiveStats").innerHTML = `
    <div class="stat-box"><strong>${state.solved || 0}</strong><span>CONNECTIONS</span></div>
    <div class="stat-box"><strong>${state.streak || 0}</strong><span>DAY STREAK</span></div>
    <div class="stat-box"><strong>${state.bestRarity ? `TOP ${state.bestRarity}%` : "—"}</strong><span>BEST RARITY</span></div>`;
  $("#historyList").innerHTML = state.history.length ? state.history.map(item => `
    <div class="history-row"><time>${item.date.slice(5)}</time><b>${item.challenge}<small> via ${item.answer}</small></b><small>${item.score} PTS</small></div>`).join("") : `<div class="history-empty">NO TUNNELS LOGGED YET.<br><br>Descend into today's puzzle to begin.</div>`;
}

function openDrawer() { $("#drawer").classList.add("open"); $("#drawerScrim").classList.add("open"); $("#drawer").setAttribute("aria-hidden","false"); beep(260,.04); }
function closeDrawer() { $("#drawer").classList.remove("open"); $("#drawerScrim").classList.remove("open"); $("#drawer").setAttribute("aria-hidden","true"); }
function openUpgrade() { closeDrawer(); $("#upgradeDialog").showModal(); }

function createLobby(joining = false) {
  const nameField = joining ? $("#joinName") : $("#hostName");
  const name = nameField.value.trim() || state.guestName || "Guest Rabbit";
  const code = joining ? $("#roomCodeInput").value.trim().toUpperCase() : `RBT${Math.floor(100 + Math.random()*900)}`;
  if (joining && code.length < 4) { nameField.focus(); return; }
  state.guestName = name; saveProgress();
  $("#lobbyCode").textContent = code;
  $("#lobby").classList.remove("hidden");
  const mockNames = joining ? [name,"PixelMole","DeepThink"] : [name,"Waiting…"];
  $("#playerGrid").innerHTML = Array.from({length:10},(_,i) => mockNames[i] ? `<div class="player"><span class="avatar">${i===0?"◖":"◆"}</span>${mockNames[i]}</div>` : `<div class="player empty"><span class="avatar">·</span>OPEN</div>`).join("");
  beep(550,.08);
  $("#lobby").scrollIntoView({behavior:settings.motion?"auto":"smooth"});
}

function initDust() {
  $("#dust").innerHTML = Array.from({length:34},(_,i)=>`<i style="--x:${(i*37)%100}%;--speed:${10+(i%9)}s;animation-delay:-${i*.7}s"></i>`).join("");
}

function bindEvents() {
  $("#menuButton").addEventListener("click", openDrawer);
  $("#closeDrawer").addEventListener("click", closeDrawer);
  $("#drawerScrim").addEventListener("click", closeDrawer);
  $$('[data-route]').forEach(button => button.addEventListener("click", event => { event.preventDefault(); route(button.dataset.route); }));
  $$('[data-action="daily"]').forEach(button => button.addEventListener("click", () => startGame("daily")));
  $$('[data-action="endless"]').forEach(button => button.addEventListener("click", () => startGame("endless")));
  $$('[data-action="party"]').forEach(button => button.addEventListener("click", () => route("party")));
  $("#submitAnswer").addEventListener("click", verifyAnswer);
  $("#linkInput").addEventListener("keydown", event => { if (event.key === "Enter") verifyAnswer(); });
  $("#linkInput").addEventListener("input", event => {
    const query = normalize(event.target.value);
    const answers = [...new Set(CHALLENGES.flatMap(c => c.routes.map(r => r.answer)))].filter(a => query.length > 1 && normalize(a).includes(query)).slice(0,5);
    $("#suggestions").innerHTML = answers.map(a => `<button type="button">${a}</button>`).join("");
    $("#suggestions").classList.toggle("open", answers.length > 0);
    $$("#suggestions button").forEach(button => button.addEventListener("click", () => { $("#linkInput").value = button.textContent; $("#suggestions").classList.remove("open"); }));
  });
  $("#skipPuzzle").addEventListener("click", () => startGame("endless"));
  $("#playAgain").addEventListener("click", () => startGame("endless"));
  $("#shareResult").addEventListener("click", async () => {
    const last = state.history[0];
    const text = `I connected ${last.challenge} through ${last.answer} in Rabbit Hole. ${last.score} points · top ${last.rarity}% rarity. 🕳️`;
    try { if (navigator.share) await navigator.share({title:"Rabbit Hole",text}); else { await navigator.clipboard.writeText(text); $("#shareResult").textContent="COPIED TO CLIPBOARD"; } } catch { /* cancelled */ }
  });
  $("#settingsButton").addEventListener("click", () => $("#settingsDialog").showModal());
  $("#soundButton").addEventListener("click", () => { settings.sound=!settings.sound;saveSettings();beep(440,.05); });
  $("#soundToggle").addEventListener("change", e => { settings.sound=e.target.checked;saveSettings(); });
  $("#crtToggle").addEventListener("change", e => { settings.crt=e.target.checked;saveSettings(); });
  $("#motionToggle").addEventListener("change", e => { settings.motion=e.target.checked;saveSettings(); });
  [$("#openUpgrade"),$("#adUpgrade")].forEach(button => button.addEventListener("click",openUpgrade));
  $("#checkoutButton").addEventListener("click", () => { $("#checkoutNote").textContent="Add your Stripe Payment Link to activate the one-time production checkout. No charge was made."; beep(170,.12); });
  $("#createRoom").addEventListener("click", () => createLobby(false));
  $("#joinRoom").addEventListener("click", () => createLobby(true));
  $("#copyRoom").addEventListener("click", async () => { await navigator.clipboard.writeText($("#lobbyCode").textContent); $("#copyRoom").textContent="COPIED"; });
  $("#startParty").addEventListener("click", () => { $("#startParty").textContent="WAITING FOR MORE PLAYERS…"; $("#startParty").disabled=true; });
  $("#syncButton").addEventListener("click", () => $("#syncDialog").showModal());
  [$("#googleSignIn"),$("#emailSignIn")].forEach(button => button.addEventListener("click", () => { $("#syncNote").textContent="Account sync UI is ready; connect the production auth provider to send sign-in requests."; }));
  document.addEventListener("keydown", event => { if(event.key === "Escape") closeDrawer(); });
}

initDust(); bindEvents(); applySettings(); renderStats(); renderArchive();
