export const TEAMS_META = [
  {
    id: "blue",
    name: "Niebiescy",
    hex: "#2563EB",
    light: "#DBEAFE",
    defaultPawnId: "klasyczny",
    filter: "hue-rotate(0deg)",
  },
  {
    id: "red",
    name: "Czerwoni",
    hex: "#DC2626",
    light: "#FEE2E2",
    defaultPawnId: "odkrywca",
    filter: "hue-rotate(138deg) saturate(1.25) brightness(1.02)",
  },
  {
    id: "green",
    name: "Zieloni",
    hex: "#16A34A",
    light: "#DCFCE7",
    defaultPawnId: "kot",
    filter: "hue-rotate(-96deg) saturate(1.12) brightness(1.04)",
  },
  {
    id: "yellow",
    name: "Żółci",
    hex: "#CA8A04",
    light: "#FEF9C3",
    defaultPawnId: "astronauta",
    filter: "hue-rotate(-172deg) saturate(1.35) brightness(1.28)",
  },
  {
    id: "purple",
    name: "Fioletowi",
    hex: "#9333EA",
    light: "#F3E8FF",
    defaultPawnId: "czarodziej",
    filter: "hue-rotate(56deg) saturate(1.08)",
  },
  {
    id: "orange",
    name: "Pomarańczowi",
    hex: "#EA580C",
    light: "#FFEDD5",
    defaultPawnId: "robot",
    filter: "hue-rotate(168deg) saturate(1.35) brightness(1.12)",
  },
];

export const PAWNS_CATALOG = [
  // === 6 DARMOWYCH PIONKÓW (barwione pod kolor drużyny) ===
  {
    id: "klasyczny",
    name: "Klasyczny",
    subtitle: "Lakierowany klasyk",
    assetBase: "/assets/pionek_klasyczny",
    useFilter: true,
    premium: false,
  },
  {
    id: "odkrywca",
    name: "Odkrywca",
    subtitle: "W kapeluszu i z plecakiem",
    assetBase: "/assets/pionek_odkrywca",
    useFilter: true,
    premium: false,
  },
  {
    id: "astronauta",
    name: "Astronauta",
    subtitle: "Kosmiczny podróżnik",
    assetBase: "/assets/pionek_astronauta",
    useFilter: true,
    premium: false,
  },
  {
    id: "robot",
    name: "Robot",
    subtitle: "Retro cyborg",
    assetBase: "/assets/pionek_robot",
    useFilter: true,
    premium: false,
  },
  {
    id: "kot",
    name: "Kot",
    subtitle: "Mruczący strateg",
    assetBase: "/assets/pionek_kot",
    useFilter: true,
    premium: false,
  },
  {
    id: "czarodziej",
    name: "Czarodziej",
    subtitle: "Mistrz telepatii",
    assetBase: "/assets/pionek_czarodziej",
    useFilter: true,
    premium: false,
  },

  // === 6 EKSKLUZYWNYCH PIONKÓW PRO (pełny kolor + neutralna podstawka!) ===
  {
    id: "smok",
    name: "Smok",
    subtitle: "Strażnik Zamku PRO",
    assetBase: "/assets/pionek_smok",
    useFilter: false,
    premium: true,
    fx: "glow_green",
  },
  {
    id: "duch",
    name: "Duch",
    subtitle: "Lewituje nad planszą!",
    assetBase: "/assets/pionek_duch",
    useFilter: false,
    premium: true,
    fx: "float",
  },
  {
    id: "rycerz",
    name: "Rycerz",
    subtitle: "W lśniącej zbroi PRO",
    assetBase: "/assets/pionek_rycerz",
    useFilter: false,
    premium: true,
  },
  {
    id: "mozg",
    name: "Mózg 3D",
    subtitle: "Telepatia wysokich napięć",
    assetBase: "/assets/pionek_mozg",
    useFilter: false,
    premium: true,
    fx: "pulse",
  },
  {
    id: "pirat",
    name: "Pirat",
    subtitle: "Kapitan Wulkanu PRO",
    assetBase: "/assets/pionek_pirat",
    useFilter: false,
    premium: true,
  },
  {
    id: "korona",
    name: "Korona",
    subtitle: "Królewski pionek PRO",
    assetBase: "/assets/pionek_korona",
    useFilter: false,
    premium: true,
    fx: "glow_gold",
  },

  // === 2 PRYWATNE PIONKI (przypisane WYŁĄCZNIE do konta właściciela!) ===
  {
    id: "sharpei",
    name: "Shar-Pei",
    subtitle: "Twój prywatny pionek",
    assetBase: "/assets/pionek_sharpei",
    useFilter: false,
    premium: false,
    privateOwnerOnly: true,
    fx: "glow_gold",
  },
  {
    id: "duet",
    name: "Nasz Duet",
    subtitle: "Twój prywatny pionek",
    assetBase: "/assets/pionek_duet",
    useFilter: false,
    premium: false,
    privateOwnerOnly: true,
    fx: "glow_gold",
  },
];

export function getPawnById(pawnId) {
  return PAWNS_CATALOG.find((p) => p.id === pawnId) || PAWNS_CATALOG[0];
}

export function getTeamMeta(teamId) {
  return TEAMS_META.find((t) => t.id === teamId) || TEAMS_META[0];
}

export const AVATARS_CATALOG = [
  { id: "fox",     emoji: "🦊", label: "Lis" },
  { id: "cat",     emoji: "🐱", label: "Kot" },
  { id: "panda",   emoji: "🐼", label: "Panda" },
  { id: "lion",    emoji: "🦁", label: "Lew" },
  { id: "alien",   emoji: "👽", label: "Kosmita" },
  { id: "robot",   emoji: "🤖", label: "Robot" },
  { id: "ghost",   emoji: "👻", label: "Duch" },
  { id: "unicorn", emoji: "🦄", label: "Jednorożec" },
  { id: "frog",    emoji: "🐸", label: "Żaba" },
  { id: "owl",     emoji: "🦉", label: "Sowa" },
  { id: "dino",    emoji: "🦖", label: "Dino" },
  { id: "penguin", emoji: "🐧", label: "Pingwin" },
  { id: "octo",    emoji: "🐙", label: "Ośmiornica" },
  { id: "bee",     emoji: "🐝", label: "Pszczoła" },
  { id: "wizard",  emoji: "🧙", label: "Mag" },
  { id: "fire",    emoji: "🔥", label: "Ogień" },
];

export function getAvatarEmoji(avatarId) {
  return AVATARS_CATALOG.find((a) => a.id === avatarId)?.emoji || "🦊";
}

export function getTeamDisplayName(teamId, teamData, playersObj = {}) {
  const custom = teamData?.customName?.trim();
  if (custom) return custom;
  const members = Object.values(playersObj || {}).filter(
    (p) => p && p.role !== "spectator" && p.team === teamId
  );
  if (members.length > 0) {
    const names = members.map((m) => m.name).filter(Boolean);
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} & ${names[1]}`;
    return `${names[0]}, ${names[1]} & ${names[2]}`;
  }
  return teamData?.name || getTeamMeta(teamId).name;
}


export const WORD_COUNT_STYLES = {
  5: { bg: "#DBEAFE", color: "#1D4ED8" },
  6: { bg: "#CCFBF1", color: "#0F766E" },
  7: { bg: "#E0E7FF", color: "#4338CA" },
  8: { bg: "#EDE9FE", color: "#6D28D9" },
};

export const TILE_INFO = {
  START:    { label: "Start",            short: "START", color: "#92400E", bg: "#FEF3C7", desc: "Punkt startowy gry." },
  NORMAL:   { label: "Zwykłe pole",      short: "5–8",   color: "#1D4ED8", bg: "#DBEAFE", desc: "Cyfra = limit słów. Losowo Słowo lub Obrazek." },
  TABOO:    { label: "Zakazane (Tabu)",  short: "TABU",  color: "#C2410C", bg: "#FFEDD5", desc: "2 oczywiste słowa są zakazane (0 pkt za użycie)." },
  FAST:     { label: "Szybka piłka",     short: "x2",    color: "#A16207", bg: "#FEF08A", desc: "Tylko 20 sekund, ale każde trafienie liczy się x2!" },
  SHORTCUT: { label: "Skrót (Most)",     short: "MOST",  color: "#7E22CE", bg: "#F3E8FF", desc: "Trafcie min. 3 wspólne słowa, by przeskoczyć +5 pól!" },
  TRAP:     { label: "Czarna dziura",    short: "-2",    color: "#B91C1C", bg: "#FEE2E2", desc: "Trafienie 0 lub 1 słowa cofa pionek o 2 pola!" },
  REVERSE:  { label: "Cofanie ruchu",    short: "←",     color: "#BE123C", bg: "#FFE4E6", desc: "Wejście tutaj cofa pionek o tyle pól, ile właśnie zdobyłeś pkt!" },
  BATTLE:   { label: "Bitwa Wszystkich", short: "BITWA", color: "#B45309", bg: "#FDE68A", desc: "W kolejnej turze tej drużyny grają wszyscy naraz! Każda drużyna rusza się za swoje trafienia." },
  VA_BANQUE:{ label: "Va Banque",        short: "VA B.", color: "#78350F", bg: "#FDE047", desc: "Wszystko albo nic! Trafcie min. 4 wspólne słowa = BONUS +2 pola! Mniej niż 4 = 0 pkt i cofnięcie o 1 pole!" },
  CHAOS:       { label: "Skrzynia Chaosu",  short: "?",     color: "#7E22CE", bg: "#F5D0FE", desc: "Ruletka 6 zdarzeń: Sabotaż 20s (wszyscy!), 4× Tabu (wszyscy!), Podwójna Stawka ×2 (wszyscy!), Złota Tarcza, Zamiana z liderem lub Podmuch +2!" },
  TURNTABLE:   { label: "Zwrotnica Mostu",  short: "🧭",    color: "#0E7490", bg: "#CFFAFE", desc: "4+ trafienia = 100% Skrót do Korony! 2–3 trafienia = Ruletka 50/50! 1 trafienie = Pętla Lochów!" },
  BRIDGE_GATE: { label: "Brama Mostu",      short: "⇄",     color: "#4338CA", bg: "#E0E7FF", desc: "Wejście z mostu do Pętli Lochów — a po pełnym okrążeniu kraty tędy wracasz z powrotem na Zwrotnicę!" },
  STAIRS_GATE: { label: "Brama Schodów",    short: "🪜5+",  color: "#92400E", bg: "#FEF08A", desc: "Jedyne wyjście schodami pod Koronę! Limit 8 słów: traf min. 5 wspólnych haseł → wbiegasz na górny taras (0–4 = idziesz dalej pętlą do mostu)!" },
  TRAPDOOR:    { label: "Zapadnia Lochów",  short: "▼",     color: "#991B1B", bg: "#FECACA", desc: "Zatrzymanie tutaj NATYCHMIAST otwiera kratę i wrzuca zjeżdżalnią na pole #2! Chroni tylko Złota Tarcza." },
  FINISH:      { label: "Meta",             short: "META",  color: "#B45309", bg: "#FCD34D", desc: "Koniec trasy! Na Metę trzeba wejść z dokładną liczbą punktów (nadmiar odbija w tył)." },
};

export function toArray(val) {
  if (Array.isArray(val)) return val.filter((item) => item !== undefined && item !== null);
  if (val && typeof val === "object") return Object.values(val).filter((item) => item !== undefined && item !== null);
  return [];
}

export function getTileBadge(tile, isDuel = false) {
  if (!tile) return { text: "5", sub: null, bg: "#DBEAFE", color: "#1D4ED8" };
  const wl = tile.wordLimit || 5;
  if (tile.type === "NORMAL") {
    const st = WORD_COUNT_STYLES[wl] || WORD_COUNT_STYLES[5];
    return { text: String(wl), sub: null, bg: st.bg, color: st.color };
  }
  const info = getTileInfo(tile.type, isDuel);
  const compactShort =
    tile.type === "START"
      ? "S"
      : tile.type === "FINISH"
      ? "★"
      : tile.type === "TABOO"
      ? "X"
      : tile.type === "CHAOS"
      ? "?"
      : tile.type === "TURNTABLE"
      ? "🧭"
      : tile.type === "BRIDGE_GATE"
      ? "⇄"
      : tile.type === "STAIRS_GATE"
      ? "5+"
      : tile.type === "TRAPDOOR"
      ? "▼"
      : tile.type === "BATTLE"
      ? "⚔"
      : info.short;
  return {
    text: compactShort,
    sub: tile.type === "START" || tile.type === "FINISH" ? null : `${wl} sł.`,
    bg: info.bg,
    color: info.color,
  };
}

export function applyBalancedBoardLayout(rawTiles) {
  const n = rawTiles.length;
  if (n === 0) return [];
  const wordCycle = [5, 6, 7, 5, 8, 6, 7, 5, 6, 8];

  return rawTiles.map((t, idx) => {
    if (idx === 0) return { ...t, id: 0, type: "START", wordLimit: 5 };
    if (idx === n - 1) return { ...t, id: idx, type: "FINISH", wordLimit: 6 };

    let type = "NORMAL";
    let wordLimit = wordCycle[idx % wordCycle.length];

    if (idx === n - 2) {
      type = "TRAP";
      wordLimit = 5;
    } else if (idx === Math.round(n * 0.25) || idx === Math.round(n * 0.6)) {
      type = "SHORTCUT";
      wordLimit = 6;
    } else if (idx === Math.round(n * 0.39) || idx === Math.round(n * 0.78)) {
      type = "BATTLE";
      wordLimit = 6;
    } else if (idx === Math.round(n * 0.33) || idx === Math.round(n * 0.73)) {
      type = "VA_BANQUE";
      wordLimit = 6;
    } else if (idx === Math.round(n * 0.7)) {
      type = "REVERSE";
      wordLimit = 6;
    } else if (idx % 9 === 3) {
      type = "TABOO";
      wordLimit = 6;
    } else if (idx % 9 === 5) {
      type = "FAST";
      wordLimit = 5;
    } else if (idx === Math.round(n * 0.48)) {
      type = "TRAP";
      wordLimit = 5;
    }

    return { ...t, id: idx, type, wordLimit };
  });
}

// Dokładne, wymierzone współrzędne 28 kamiennych pól na odświeżonej planszy Klasycznej 2.5D
export const KLASYCZNA_TILES = [
  { id: 0,  x: 17.2, y: 77.5, type: "START",    wordLimit: 5 },
  { id: 1,  x: 25.0, y: 72.6, type: "NORMAL",   wordLimit: 6 },
  { id: 2,  x: 33.3, y: 71.5, type: "NORMAL",   wordLimit: 7 },
  { id: 3,  x: 41.4, y: 73.5, type: "TABOO",    wordLimit: 6 },
  { id: 4,  x: 49.7, y: 76.9, type: "NORMAL",   wordLimit: 5 },
  { id: 5,  x: 58.1, y: 79.6, type: "FAST",     wordLimit: 5 },
  { id: 6,  x: 66.6, y: 80.4, type: "NORMAL",   wordLimit: 7 },
  { id: 7,  x: 74.5, y: 77.2, type: "SHORTCUT", wordLimit: 6 },
  { id: 8,  x: 81.0, y: 70.5, type: "NORMAL",   wordLimit: 5 },
  { id: 9,  x: 82.5, y: 60.8, type: "VA_BANQUE",wordLimit: 6 },
  { id: 10, x: 79.6, y: 51.9, type: "BATTLE",   wordLimit: 6 },
  { id: 11, x: 73.1, y: 46.4, type: "NORMAL",   wordLimit: 6 },
  { id: 12, x: 65.5, y: 45.4, type: "TABOO",    wordLimit: 6 },
  { id: 13, x: 58.3, y: 47.9, type: "TRAP",     wordLimit: 5 },
  { id: 14, x: 42.1, y: 57.6, type: "FAST",     wordLimit: 5 },
  { id: 15, x: 34.2, y: 59.5, type: "NORMAL",   wordLimit: 7 },
  { id: 16, x: 26.2, y: 58.1, type: "SHORTCUT", wordLimit: 6 },
  { id: 17, x: 19.2, y: 52.6, type: "NORMAL",   wordLimit: 5 },
  { id: 18, x: 16.8, y: 43.6, type: "NORMAL",   wordLimit: 8 },
  { id: 19, x: 19.1, y: 34.7, type: "REVERSE",  wordLimit: 6 },
  { id: 20, x: 24.7, y: 28.0, type: "VA_BANQUE",wordLimit: 6 },
  { id: 21, x: 32.2, y: 24.5, type: "TABOO",    wordLimit: 6 },
  { id: 22, x: 39.7, y: 25.0, type: "BATTLE",   wordLimit: 6 },
  { id: 23, x: 47.2, y: 27.5, type: "FAST",     wordLimit: 5 },
  { id: 24, x: 54.7, y: 30.7, type: "NORMAL",   wordLimit: 7 },
  { id: 25, x: 62.4, y: 32.8, type: "NORMAL",   wordLimit: 5 },
  { id: 26, x: 70.4, y: 32.3, type: "TRAP",     wordLimit: 5 },
  { id: 27, x: 77.5, y: 28.1, type: "FINISH",   wordLimit: 6 },
];


// Dedykowana wersja Klasycznej 2.5D WYŁĄCZNIE dla trybu Pojedynek 1v1 ("Zasłona i Strzał"):
// - ZERO pól BITWA (BATTLE) i COFANIE (REVERSE) — każda runda to pojedynek obu graczy!
// - Limity 5–6 słów (4–5 na Szybkiej Piłce), żeby tempo było szybkie i przyjemne do wspólnej oceny.
// - Zwykła mapa KLASYCZNA_TILES powyżej pozostaje w 100% NIETKNIĘTA dla trybu drużynowego!
export const KLASYCZNA_1V1_TILES = [
  { id: 0,  x: 17.2, y: 77.5, type: "START",     wordLimit: 5 },
  { id: 1,  x: 25.0, y: 72.6, type: "NORMAL",    wordLimit: 5 },
  { id: 2,  x: 33.3, y: 71.5, type: "NORMAL",    wordLimit: 6 },
  { id: 3,  x: 41.4, y: 73.5, type: "TABOO",     wordLimit: 5 },
  { id: 4,  x: 49.7, y: 76.9, type: "NORMAL",    wordLimit: 5 },
  { id: 5,  x: 58.1, y: 79.6, type: "FAST",      wordLimit: 4 },
  { id: 6,  x: 66.6, y: 80.4, type: "NORMAL",    wordLimit: 6 },
  { id: 7,  x: 74.5, y: 77.2, type: "SHORTCUT",  wordLimit: 5 },
  { id: 8,  x: 81.0, y: 70.5, type: "NORMAL",    wordLimit: 5 },
  { id: 9,  x: 82.5, y: 60.8, type: "VA_BANQUE", wordLimit: 6 },
  { id: 10, x: 79.6, y: 51.9, type: "NORMAL",    wordLimit: 6 },
  { id: 11, x: 73.1, y: 46.4, type: "NORMAL",    wordLimit: 5 },
  { id: 12, x: 65.5, y: 45.4, type: "TABOO",     wordLimit: 5 },
  { id: 13, x: 58.3, y: 47.9, type: "TRAP",      wordLimit: 5 },
  { id: 14, x: 42.1, y: 57.6, type: "FAST",      wordLimit: 4 },
  { id: 15, x: 34.2, y: 59.5, type: "NORMAL",    wordLimit: 6 },
  { id: 16, x: 26.2, y: 58.1, type: "SHORTCUT",  wordLimit: 5 },
  { id: 17, x: 19.2, y: 52.6, type: "NORMAL",    wordLimit: 5 },
  { id: 18, x: 16.8, y: 43.6, type: "NORMAL",    wordLimit: 6 },
  { id: 19, x: 19.1, y: 34.7, type: "NORMAL",    wordLimit: 6 },
  { id: 20, x: 24.7, y: 28.0, type: "VA_BANQUE", wordLimit: 6 },
  { id: 21, x: 32.2, y: 24.5, type: "TABOO",     wordLimit: 5 },
  { id: 22, x: 39.7, y: 25.0, type: "TABOO",     wordLimit: 5 },
  { id: 23, x: 47.2, y: 27.5, type: "NORMAL",    wordLimit: 5 },
  { id: 24, x: 54.7, y: 30.7, type: "NORMAL",    wordLimit: 6 },
  { id: 25, x: 62.4, y: 32.8, type: "NORMAL",    wordLimit: 5 },
  { id: 26, x: 70.4, y: 32.3, type: "TRAP",      wordLimit: 5 },
  { id: 27, x: 77.5, y: 28.1, type: "FINISH",    wordLimit: 5 },
];

export const TILE_INFO_1V1 = {
  START:     { label: "Start",            short: "START", color: "#92400E", bg: "#FEF3C7", desc: "Start pojedynku 1v1: Zasłona i Strzał." },
  NORMAL:    { label: "Zasłona i Strzał", short: "5–6",   color: "#1D4ED8", bg: "#DBEAFE", desc: "Nadawca wpisuje skojarzenia. Strzelec celuje w 1 pewniaka! Trafienie = przechwyt +2, pudło = bonus +2 za blef." },
  TABOO:     { label: "Zakazane (Tabu)",  short: "TABU",  color: "#C2410C", bg: "#FFEDD5", desc: "2 słowa zakazane (0 pkt). Strzelec może obstawić, że Nadawca wpadnie w Tabu (+1 bonus)!" },
  FAST:      { label: "Szybka piłka",     short: "x2",    color: "#A16207", bg: "#FEF08A", desc: "Tylko 20 sek. (4 słowa), ale punkty z rundy liczą się ×2!" },
  SHORTCUT:  { label: "Skrót (Bonus +2)", short: "+2",    color: "#7E22CE", bg: "#F3E8FF", desc: "Gospodarz pola: wygra rundę (utrzyma zasłonę lub trafi strzał) = bonus +2 pola!" },
  TRAP:      { label: "Czarna dziura",    short: "-2",    color: "#B91C1C", bg: "#FEE2E2", desc: "Gospodarz pola: przegra rundę = cofka o 2 pola (rywal idzie normalnie)." },
  VA_BANQUE: { label: "Va Banque",        short: "VA B.", color: "#78350F", bg: "#FDE047", desc: "Gospodarz pola: wygra rundę = +2 bonus! Przegra = -1 pole." },
  FINISH:    { label: "Meta",             short: "META",  color: "#B45309", bg: "#FCD34D", desc: "Dokładna liczba punktów na Metę (nadmiar odbija w tył)!" },
};

export function getTileInfo(tileType, isDuel = false) {
  if (isDuel && TILE_INFO_1V1[tileType]) return TILE_INFO_1V1[tileType];
  return TILE_INFO[tileType] || TILE_INFO.NORMAL;
}

export function getMapTilesForMode(mapId, gameMode = "teams") {
  if (gameMode === "duel_1v1") return KLASYCZNA_1V1_TILES;
  return loadSavedTilesForMap(mapId);
}

// === ZAMEK TAJEMNIC 2.0 (51 kamiennych pól: Zwrotnica Losu, Pętla Lochów z 3 Zapadniami, Brama Schodów 5+, Przedpole Tronu!) ===
export const ZAMEK_BRIDGE_CONFIG = {
  centerX: 50.6,
  centerY: 51.8,
  widthPct: 26.8,
  angleShortcut: -42, // CSS rotate() — góra-prawo (Skrót do Korony)
  angleDungeon: 32,   // CSS rotate() — dół-prawo (Pętla Lochów)
};

export const ZAMEK_TRAPDOOR_CONFIG = {
  x: 81.36,
  y: 76.25,
  widthPct: 12.5,
  closedTransform: "translate(-50%, -50%) matrix(1.064, 0.687, -1.025, 0.661, 0, 0)",
};

// Subtelne strzałki kierunkowe pokazujące kierunek obiegu Pętli Lochów i wejście na czerwony dywan
export const ZAMEK_ARROWS = [
  { x: 83.0, y: 26.0, rot: -52, color: "#FDE047" }, // Węzeł -> Przedostatnie pole na czerwonym dywanie
  { x: 92.8, y: 52.0, rot: -78, color: "#FDE047" }, // Schody z Lochów -> Górny taras
  { x: 75.5, y: 64.4, rot: -34, color: "#D8B4FE" }, // Górny łuk Lochów -> zgodnie ze wskazówkami
  { x: 92.6, y: 82.8, rot: 122, color: "#D8B4FE" }, // Prawa strona -> w dół pętli
  { x: 78.2, y: 88.2, rot: 198, color: "#D8B4FE" }, // Dół pętli -> powrót w lewo
  { x: 66.5, y: 71.2, rot: -115, color: "#93C5FD" }, // Powrót #48 -> #34 -> Most!
];

// Krzywa zsuwni z komnaty lochów pod bramę startową (pole #2)
export const ZAMEK_CHUTE_PATH = [
  { x: 77.0, y: 74.0 },
  { x: 69.0, y: 86.0 },
  { x: 61.5, y: 92.2 },
  { x: 52.5, y: 88.5 },
  { x: 44.0, y: 81.5 },
  { x: 35.5, y: 80.2 },
  { x: 28.6, y: 76.2 },
];

// Gorące punkty migoczących pochodni i świec na Zamku Tajemnic
export const ZAMEK_TORCHES = [
  { x: 4.9,  y: 16.5, size: 32, delay: "0s" },
  { x: 19.6, y: 12.6, size: 28, delay: "0.4s" },
  { x: 35.8, y: 17.5, size: 34, delay: "0.9s" },
  { x: 44.8, y: 12.8, size: 32, delay: "1.3s" },
  { x: 55.2, y: 12.8, size: 32, delay: "0.2s" },
  { x: 64.4, y: 17.8, size: 34, delay: "1.1s" },
  { x: 85.4, y: 8.5,  size: 28, delay: "0.6s" },
  { x: 94.6, y: 16.0, size: 30, delay: "1.5s" },
  { x: 3.8,  y: 82.0, size: 34, delay: "0.7s" },
  { x: 14.3, y: 92.2, size: 32, delay: "1.2s" },
  { x: 79.8, y: 49.0, size: 28, delay: "0.5s" },
];

export const ZAMEK_TILES = [
  // Dziedziniec + Biblioteka + Stały Lewy Pomost (0..25 -> 26 Zwrotnica!)
  { id: 0,  x: 21.7, y: 84.0, type: "START",       wordLimit: 5, next: 1,  prev: 0 },
  { id: 1,  x: 25.3, y: 80.0, type: "NORMAL",      wordLimit: 6, next: 2,  prev: 0 },
  { id: 2,  x: 28.6, y: 76.2, type: "NORMAL",      wordLimit: 6, next: 3,  prev: 1 },
  { id: 3,  x: 26.2, y: 71.1, type: "FAST",        wordLimit: 5, next: 4,  prev: 2 },
  { id: 4,  x: 21.1, y: 69.6, type: "NORMAL",      wordLimit: 7, next: 5,  prev: 3 },
  { id: 5,  x: 16.0, y: 68.8, type: "CHAOS",       wordLimit: 6, next: 6,  prev: 4 },
  { id: 6,  x: 12.0, y: 65.0, type: "NORMAL",      wordLimit: 6, next: 7,  prev: 5 },
  { id: 7,  x: 10.3, y: 59.4, type: "TABOO",       wordLimit: 6, next: 8,  prev: 6 },
  { id: 8,  x: 11.6, y: 53.4, type: "NORMAL",      wordLimit: 7, next: 9,  prev: 7 },
  { id: 9,  x: 11.3, y: 47.5, type: "VA_BANQUE",   wordLimit: 6, next: 10, prev: 8 },
  { id: 10, x: 9.0,  y: 42.4, type: "NORMAL",      wordLimit: 6, next: 11, prev: 9 },
  { id: 11, x: 6.5,  y: 37.8, type: "BATTLE",      wordLimit: 6, next: 12, prev: 10 },
  { id: 12, x: 6.1,  y: 32.1, type: "NORMAL",      wordLimit: 7, next: 13, prev: 11 },
  { id: 13, x: 8.3,  y: 26.8, type: "SHORTCUT",    wordLimit: 6, next: 14, prev: 12 },
  { id: 14, x: 11.3, y: 23.6, type: "NORMAL",      wordLimit: 6, next: 15, prev: 13 },
  { id: 15, x: 15.6, y: 20.6, type: "CHAOS",       wordLimit: 6, next: 16, prev: 14 },
  { id: 16, x: 20.0, y: 18.7, type: "NORMAL",      wordLimit: 8, next: 17, prev: 15 },
  { id: 17, x: 25.5, y: 21.2, type: "FAST",        wordLimit: 5, next: 18, prev: 16 },
  { id: 18, x: 28.3, y: 26.5, type: "NORMAL",      wordLimit: 6, next: 19, prev: 17 },
  { id: 19, x: 27.4, y: 32.4, type: "TABOO",       wordLimit: 6, next: 20, prev: 18 },
  { id: 20, x: 23.9, y: 37.1, type: "NORMAL",      wordLimit: 7, next: 21, prev: 19 },
  { id: 21, x: 21.6, y: 42.4, type: "CHAOS",       wordLimit: 6, next: 22, prev: 20 },
  { id: 22, x: 23.9, y: 48.4, type: "NORMAL",      wordLimit: 6, next: 23, prev: 21 },
  { id: 23, x: 29.7, y: 49.5, type: "NORMAL",      wordLimit: 7, next: 24, prev: 22 },
  { id: 24, x: 35.9, y: 49.6, type: "VA_BANQUE",   wordLimit: 6, next: 25, prev: 23 },
  { id: 25, x: 41.5, y: 49.4, type: "NORMAL",      wordLimit: 6, next: 26, prev: 24 },

  // Centralna ZWROTNICA LOSU (26) — wejście z lewej zawsze otwarte, obrót tylko między Koroną (#27) a Lochami (#34)!
  {
    id: 26,
    x: 50.6,
    y: 51.8,
    type: "TURNTABLE",
    wordLimit: 6,
    branchOnBridge: true,
    nextShortcut: 27,
    nextDungeon: 34,
    prev: 25,
  },

  // Górny SKRÓT KRÓLEWSKI (27..30 -> 31 Węzeł Dywanu -> 32 Przedostatnie -> 33 Korona!)
  { id: 27, x: 64.2, y: 34.2, type: "FAST",        wordLimit: 5, next: 28, prev: 26 },
  { id: 28, x: 67.9, y: 30.2, type: "TABOO",       wordLimit: 6, next: 29, prev: 27 },
  { id: 29, x: 72.0, y: 27.0, type: "REVERSE",     wordLimit: 6, next: 30, prev: 28 },
  { id: 30, x: 76.7, y: 26.3, type: "NORMAL",      wordLimit: 6, next: 31, prev: 29 },
  { id: 31, x: 80.8, y: 30.0, type: "CHAOS",       wordLimit: 6, next: 32, prev: 30 },
  { id: 32, x: 85.2, y: 21.9, type: "TRAP",        wordLimit: 5, next: 33, prev: 31, penultimate: true },
  { id: 33, x: 88.8, y: 17.5, type: "FINISH",      wordLimit: 6, next: 33, prev: 32 },

  // PĘTLA LOCHÓW (zgodnie ze wskazówkami zegara: 34 Brama Mostu -> 35..39 -> 40 Brama Schodów 5+ -> 41..48 -> 34 -> 26 Most!)
  {
    id: 34,
    x: 64.8,
    y: 65.5,
    type: "BRIDGE_GATE",
    wordLimit: 6,
    next: 35,
    nextReturn: 26, // powrót z #48 kieruje prosto na Zwrotnicę Mostu!
    prev: 26,
  },
  { id: 35, x: 69.4, y: 70.3, type: "NORMAL",      wordLimit: 6, next: 36, prev: 34 },
  { id: 36, x: 73.5, y: 66.5, type: "CHAOS",       wordLimit: 6, next: 37, prev: 35 },
  { id: 37, x: 77.5, y: 62.6, type: "FAST",        wordLimit: 5, next: 38, prev: 36 },
  { id: 38, x: 82.7, y: 62.5, type: "TABOO",       wordLimit: 6, next: 39, prev: 37 },
  { id: 39, x: 87.0, y: 66.2, type: "TRAPDOOR",    wordLimit: 6, next: 40, prev: 38, trapdoorDropTo: 2 },
  { id: 40, x: 91.1, y: 70.2, type: "STAIRS_GATE", wordLimit: 8, next: 41, prev: 39, stairsExitTo: 49 },
  { id: 41, x: 94.5, y: 75.3, type: "NORMAL",      wordLimit: 6, next: 42, prev: 40 },
  { id: 42, x: 93.1, y: 80.8, type: "BATTLE",      wordLimit: 6, next: 43, prev: 41 },
  { id: 43, x: 89.5, y: 84.6, type: "FAST",        wordLimit: 5, next: 44, prev: 42 },
  { id: 44, x: 85.6, y: 88.4, type: "TRAPDOOR",    wordLimit: 6, next: 45, prev: 43, trapdoorDropTo: 2 },
  { id: 45, x: 80.6, y: 89.9, type: "VA_BANQUE",   wordLimit: 6, next: 46, prev: 44 },
  { id: 46, x: 75.9, y: 86.0, type: "NORMAL",      wordLimit: 7, next: 47, prev: 45 },
  { id: 47, x: 71.8, y: 81.6, type: "TRAPDOOR",    wordLimit: 6, next: 48, prev: 46, trapdoorDropTo: 2 },
  { id: 48, x: 68.3, y: 76.6, type: "CHAOS",       wordLimit: 6, next: 34, prev: 47, entersBridgeReturn: true },

  // Górny taras po zdobyciu Bramy Schodów (49 -> 50 -> 31 Węzeł Dywanu -> 32 -> 33 Korona!)
  { id: 49, x: 88.5, y: 37.2, type: "NORMAL",      wordLimit: 6, next: 50, prev: 40 },
  { id: 50, x: 84.9, y: 33.8, type: "TABOO",       wordLimit: 5, next: 31, prev: 49 },
];

export const CHAOS_EVENTS = [
  { id: "swap_leader",    icon: "🔄", title: "Zamiana miejsc!",          short: "ZAMIANA",   color: "#9333EA", bg: "#F3E8FF", desc: "Zamieniacie się pionkiem z liderem!" },
  { id: "golden_shield",  icon: "🛡️", title: "Złota Tarcza!",            short: "TARCZA",    color: "#B45309", bg: "#FEF08A", desc: "Chroni przed następną Zapadnią, pułapką lub odbiciem!" },
  { id: "sabotage_timer", icon: "⏱️", title: "Sabotaż 20s (WSZYSCY!)",   short: "20s ALL!",  color: "#DC2626", bg: "#FEE2E2", desc: "Wszystkie drużyny w pełnej kolejce mają tylko 20 sekund!" },
  { id: "double_taboo",   icon: "🚫", title: "Klątwa 4× Tabu (WSZYSCY!)",short: "4× TABU!",  color: "#C2410C", bg: "#FFEDD5", desc: "Wszystkie drużyny przez pełną kolejkę dostają 4 zakazane słowa!" },
  { id: "tailwind",       icon: "💨", title: "Podmuch wiatru +2!",       short: "+2 ALL",    color: "#0F766E", bg: "#CCFBF1", desc: "Wszystkie drużyny lecą +2 pola do przodu!" },
  { id: "double_points",  icon: "🔥", title: "Podwójna Stawka ×2!",      short: "×2 ALL!",   color: "#B45309", bg: "#FDE68A", desc: "Wszystkie drużyny przez pełną kolejkę liczą punkty ×2!" },
];

export const PROMPT_PACKS_CATALOG = [
  { id: "klasyczna",   name: "Klasyczna",        subtitle: "400 słów · 40 Tabu · 96 obrazków", premium: false, ready: true },
  { id: "domowka",     name: "Polska Domówka",   subtitle: "Wkrótce w Paczce 2 (grille, wesela, memy)", premium: true, ready: false },
  { id: "bez_cenzury", name: "Bez Cenzury 18+",  subtitle: "Wkrótce w Paczce 2 (ostre hasła na imprezę)", premium: true, ready: false },
];

export const MAPS_CATALOG = [
  {
    id: "klasyczna",
    firebaseKey: "klasyczna_v2",
    name: "Klasyczna 2.5D",
    subtitle: "28 kamiennych pól w słonecznej dolinie",
    assetBase: "/assets/klasyczna",
    bgFill: "#7C4A1E",
    badgeWidthPct: 4.8,
    pawnWidthPct: 6.2,
    premium: false,
    playable: true,
    hasBridge: false,
    defaultTiles: KLASYCZNA_TILES,
  },
  {
    id: "zamek_tajemnic",
    firebaseKey: "zamek_tajemnic_v4",
    name: "Zamek Tajemnic",
    subtitle: "Zwrotnica Losu, Pętla Lochów z 3 Zapadniami i Brama Schodów!",
    assetBase: "/assets/zamek_tajemnic",
    bgFill: "#2A1B3D",
    badgeWidthPct: 3.3,
    pawnWidthPct: 5.2,
    premium: true,
    playable: true,
    hasBridge: true,
    defaultTiles: ZAMEK_TILES,
  },
  {
    id: "wulkan_piratow",
    firebaseKey: "wulkan_piratow",
    name: "Wulkan Piratów",
    subtitle: "Zwodzony most nad lawą (wkrótce w PRO)",
    assetBase: "/assets/zamek_tajemnic",
    bgFill: "#3B1711",
    badgeWidthPct: 4.2,
    pawnWidthPct: 5.4,
    premium: true,
    playable: false,
    hasBridge: false,
    defaultTiles: KLASYCZNA_TILES,
  },
  {
    id: "laboratorium_chaosu",
    firebaseKey: "laboratorium_chaosu",
    name: "Laboratorium Chaosu",
    subtitle: "Steampunkowa machina telepatii (wkrótce w PRO)",
    assetBase: "/assets/zamek_tajemnic",
    bgFill: "#1E293B",
    badgeWidthPct: 4.2,
    pawnWidthPct: 5.4,
    premium: true,
    playable: false,
    hasBridge: false,
    defaultTiles: KLASYCZNA_TILES,
  },
  {
    id: "kosmiczna_stacja",
    firebaseKey: "kosmiczna_stacja",
    name: "Kosmiczna Stacja",
    subtitle: "Zero grawitacji i śluzy (wkrótce w PRO)",
    assetBase: "/assets/zamek_tajemnic",
    bgFill: "#0F172A",
    badgeWidthPct: 4.2,
    pawnWidthPct: 5.4,
    premium: true,
    playable: false,
    hasBridge: false,
    defaultTiles: KLASYCZNA_TILES,
  },
];

export function getMapById(mapId) {
  return MAPS_CATALOG.find((m) => m.id === mapId && m.playable !== false) || MAPS_CATALOG[0];
}

export function isValidTilesForMap(mapDef, arr) {
  if (!Array.isArray(arr) || arr.length < 2) return false;
  if (mapDef?.hasBridge) {
    return arr.length >= 50 && arr.some((t) => t && t.type === "TURNTABLE");
  }
  return true;
}

export function loadSavedTilesForMap(mapId) {
  const mapDef = getMapById(mapId);
  try {
    const storageKey = mapDef.hasBridge
      ? `dopasowani_map_${mapDef.id}_v7`
      : `dopasowani_map_${mapDef.id}_v4`;
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidTilesForMap(mapDef, parsed)) return parsed;
    }
  } catch {
    // fallback do domyślnych
  }
  return mapDef.defaultTiles;
}

export const DEFAULT_TILES = KLASYCZNA_TILES;

// === FUNKCJE GRAFU PLANSZY (liniowe + rozwidlone z ruchomym mostem!) ===
export function getTileById(tiles = [], id = 0) {
  if (!Array.isArray(tiles) || tiles.length === 0) return { id: 0, x: 50, y: 50, type: "START", wordLimit: 5 };
  return tiles.find((t) => t.id === id) || tiles[Math.min(Math.max(0, Number(id) || 0), tiles.length - 1)] || tiles[0];
}

export function getFinishTileId(tiles = []) {
  const fin = (tiles || []).find((t) => t.type === "FINISH");
  return fin ? fin.id : Math.max(0, (tiles || []).length - 1);
}

export function getNextTileId(tiles = [], currentId = 0, bridgeMode = "shortcut", returningFromDungeon = false) {
  const t = getTileById(tiles, currentId);
  if (!t) return currentId;
  if (t.branchOnBridge) {
    return bridgeMode === "dungeon" ? t.nextDungeon : t.nextShortcut;
  }
  if (t.type === "BRIDGE_GATE" && returningFromDungeon && t.nextReturn !== undefined) {
    return t.nextReturn;
  }
  if (t.next !== undefined && t.next !== null) return t.next;
  const maxId = Math.max(0, tiles.length - 1);
  return currentId < maxId ? currentId + 1 : currentId;
}

export function getPrevTileId(tiles = [], currentId = 0) {
  const t = getTileById(tiles, currentId);
  if (!t) return 0;
  if (t.prev !== undefined && t.prev !== null) return t.prev;
  return currentId > 0 ? currentId - 1 : 0;
}

// Najkrótsza możliwa liczba kroków do Mety (BFS — działa bezbłędnie również w Pętli Lochów!)
export function getDistanceToFinish(tiles = [], fromId = 0, bridgeMode = "shortcut") {
  const finishId = getFinishTileId(tiles);
  if (fromId === finishId) return 0;
  const visited = new Set([fromId]);
  const queue = [[fromId, 0]];
  while (queue.length > 0) {
    const [cur, dist] = queue.shift();
    if (dist > 65) continue;
    const t = getTileById(tiles, cur);
    if (!t) continue;
    const neighbors = [];
    if (t.branchOnBridge) {
      neighbors.push(t.nextShortcut);
      if (bridgeMode === "dungeon") neighbors.push(t.nextDungeon);
    } else {
      if (t.next !== undefined && t.next !== null) neighbors.push(t.next);
      if (t.nextReturn !== undefined && t.nextReturn !== null) neighbors.push(t.nextReturn);
      if (t.stairsExitTo !== undefined && t.stairsExitTo !== null) neighbors.push(t.stairsExitTo);
      if (neighbors.length === 0 && cur < tiles.length - 1) neighbors.push(cur + 1);
    }
    for (const nxt of neighbors) {
      if (nxt === finishId) return dist + 1;
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push([nxt, dist + 1]);
      }
    }
  }
  return 99;
}

export function pickExtraTabooWords(prompt, targetCount = 4) {
  const base = toArray(prompt?.forbidden);
  const fillers = ["DOM", "PRACA", "DZIEŃ", "NOC", "WODA", "CZAS", "LUDZIE", "ŚWIAT", "RĘKA", "MIASTO", "ROK", "MIEJSCE"];
  const titleNorm = normalizePl(prompt?.text || prompt?.label || "");
  const out = [...base];
  for (const f of fillers) {
    if (out.length >= targetCount) break;
    const fn = normalizePl(f);
    if (fn !== titleNorm && !out.some((x) => normalizePl(x) === fn)) {
      out.push(f);
    }
  }
  return out.slice(0, targetCount);
}

// --- 400 SŁÓW PODZIELONYCH NA 10 KATEGORII ---
export const WORD_BY_CATEGORY = {
  dom: [
    "REMONT", "KUCHNIA", "PRACA", "BIURO", "KOMINEK", "PIŻAMA", "SEN",
    "BUDZIK", "WEEKEND", "ŁAZIENKA", "SYPIALNIA", "BALKON", "STRYCH", "PIWNICA",
    "GARAŻ", "OGRÓD", "PRZEPROWADZKA", "SPRZĄTANIE", "PRANIE", "FRYZJER", "PRZEZIĘBIENIE",
    "SĄSIEDZI", "KŁÓTNIA", "RANDKA", "NIEMOWLĘ", "NOC", "EMERYTURA", "NASTOLATEK",
    "WYPŁATA", "PRALKA", "ZMYWARKA", "POŚCIEL", "KOŁDRA", "PODUSZKA", "DYWAN",
    "FIRANKA", "TARAS", "SZAFKA", "WANNA", "PRYSZNIC",
  ],
  miejsca: [
    "WAKACJE", "SZKOŁA", "ZOO", "SZPITAL", "RESTAURACJA", "LOTNISKO", "WARSZAWA",
    "BAŁTYK", "BIWAK", "PODRÓŻ", "BIBLIOTEKA", "STUDIA", "EGZAMIN", "URLOP",
    "SUPERMARKET", "GALERIA HANDLOWA", "JARMARK", "TARG", "PIEKARNIA", "LODZIARNIA", "SKLEP",
    "HOTEL", "WIEŚ", "APTEKA", "BANK", "POCZTA", "KOŚCIÓŁ", "CMENTARZ",
    "WIĘZIENIE", "SĄD", "POLICJA", "STRAŻ POŻARNA", "STACJA BENZYNOWA", "WARSZTAT", "PLAC ZABAW",
    "PARK", "STADION", "KRAKÓW", "ZAKOPANE", "PARYŻ", "EGIPT", "BOISKO",
    "PORT", "GDAŃSK", "WROCŁAW", "WENECJA", "LONDYN", "PRAGA", "BERLIN",
    "RZYM",
  ],
  jedzenie: [
    "PIZZA", "KAWA", "ŚNIADANIE", "GRILL", "OGNISKO", "OBIAD", "DESER",
    "CZEKOLADA", "BURGER", "SUSHI", "HERBATA", "PIEROGI", "SCHABOWY", "ROSÓŁ",
    "KEBAB", "FRYTKI", "NALEŚNIKI", "SPAGHETTI", "POPCORN", "SER", "BIGOS",
    "JABŁKO", "BANAN", "TRUSKAWKA", "CYTRYNA", "CZOSNEK", "CEBULA", "WINO",
    "PIWO", "KOLACJA", "PIKNIK", "LODY", "SERNIK", "SZARLOTKA", "GOFRY",
    "ZAPIEKANKA", "OMLET", "JAJECZNICA", "SAŁATKA", "OGÓREK", "POMIDOR", "MALINA",
  ],
  natura: [
    "LAS", "GÓRY", "PLAŻA", "WIOSNA", "JESIEŃ", "PIES", "KOT",
    "KOŃ", "DŻUNGLA", "SAHARA", "OCEAN", "WYSPA", "KSIĘŻYC", "MARS",
    "SŁOŃCE", "BURZA", "TĘCZA", "ZIMA", "LATO", "REKIN", "LEW",
    "NIEDŹWIEDŹ", "WILK", "SŁOŃ", "PINGWIN", "DELFIN", "WĄŻ", "PAJĄK",
    "KOMAR", "PSZCZOŁA", "KROWA", "KURA", "KACZKA", "WULKAN", "JASKINIA",
    "RZEKA", "JEZIORO", "TORNADO", "WODOSPAD", "PUSTYNIA", "GRAD", "WIATR",
    "LIS", "JELEŃ", "BOCIAN", "FOKA", "MOTYL",
  ],
  rozrywka: [
    "SIŁOWNIA", "KINO", "PIŁKA NOŻNA", "CYRK", "BASEN", "AQUAPARK", "SAUNA",
    "TEATR", "KONCERT", "FESTIWAL", "MUZEUM", "NARTY", "SNOWBOARD", "ŁYŻWY",
    "BAŁWAN", "GRY WIDEO", "MUZYKA", "TANIEC", "ZDJĘCIE", "KOSZYKÓWKA", "SIATKÓWKA",
    "TENIS", "SZACHY", "BIEGANIE", "JOGA", "WĘDKARSTWO", "KAJAK", "JACHT",
    "KRĘGLE", "BILARD", "KARAOKE", "PLANSZÓWKI", "LEGO", "RYSOWANIE", "PUZZLE",
    "SZYCIE", "KSIĄŻKA", "KASYNO", "WESOŁE MIASTECZKO", "MARATON", "SQUASH", "PAINTBALL",
    "ESCAPE ROOM", "RZUTKI", "POKER", "SNOOKER", "STAND-UP", "WSPINACZKA",
  ],
  popkultura: [
    "KOSMOS", "PIRACI", "WAMPIR", "ZOMBIE", "DUCH", "CZARODZIEJ", "SMOK",
    "RYCERZ", "KSIĘŻNICZKA", "SUPERBOHATER", "KOSMITA", "ROBOT", "DINOZAUR", "MUMIA",
    "WIKING", "NINJA", "KOWBOJ", "DETEKTYW", "SZPIEG", "ZŁODZIEJ", "BAJKA",
    "HORROR", "HARRY POTTER", "WIEDŹMIN", "BATMAN", "SPIDER-MAN", "STAR WARS", "MATRIX",
    "SHREK", "SYRENA", "TROLL", "CYKLOP", "JEDNOROŻEC", "GLADIATOR",
  ],
  swieta: [
    "WESELE", "BOŻE NARODZENIE", "IMPREZA", "WESELNE POPRAWINY", "DZIEŃ DZIECKA", "HALLOWEEN", "SYLWESTER",
    "DOMÓWKA", "PREZENT", "URODZINY", "WIELKANOC", "WALENTYNKI", "DZIEŃ KOBIET", "TŁUSTY CZWARTEK",
    "ANDRZEJKI", "MAJÓWKA", "PRIMA APRILIS", "DZIEŃ MATKI", "DZIEŃ BABCI", "STUDNIÓWKA", "MATURA",
    "KARNAWAŁ", "PARAPETÓWKA", "BABY SHOWER", "WIECZÓR KAWALERSKI", "ROCZNICA", "BLACK FRIDAY", "WYCIECZKA SZKOLNA",
    "KOLONIE", "CHRZCINY", "MIKOŁAJKI", "DZIEŃ OJCA", "DZIEŃ DZIADKA", "BAL MASKOWY", "PIŻAMA PARTY",
    "OPŁATEK", "KOLACJA PRZY ŚWIECACH", "OSKAR", "JUWENALIA", "KULIG",
  ],
  technologia: [
    "SAMOCHÓD", "KOMPUTER", "POCIĄG", "ROWER", "STATEK", "SAMOLOT", "RAKIETA",
    "TELEFON", "TELEWIZOR", "MOTOCYKL", "HULAJNOGA", "AUTOBUS", "TRAMWAJ", "METRO",
    "TAKSÓWKA", "HELIKOPTER", "ŁÓDŹ PODWODNA", "BALON", "DRON", "LODÓWKA", "ODKURZACZ",
    "MIKROFALÓWKA", "ŻELAZKO", "PARASOL", "LUSTRO", "OKULARY", "ZEGAREK", "SŁUCHAWKI",
    "INTERNET", "KLAWIATURA", "MONITOR", "TABLET", "POWERBANK", "ŁADOWARKA", "ROUTER",
    "KONSOLA", "PENDRIVE", "KAMERA", "MIKROFON", "DRUKARKA",
  ],
  emocje: [
    "DENTYSTA", "INFLUENCER", "POLITYK", "SZTUCZNA INTELIGENCJA", "MIŁOŚĆ", "ZDRADA", "SEKRET",
    "PLOTKA", "SZCZĘŚCIE", "PECH", "MARZENIE", "NUDA", "STRES", "LENISTWO",
    "ZAZDROŚĆ", "KŁAMSTWO", "ZEMSTA", "MODA", "PIENIĄDZE", "SŁAWA", "WSTYD",
    "ULGA", "SMUTEK", "GNIEW", "RADOŚĆ", "SZOK", "DUMA", "TĘSKNOTA",
    "NADZIEJA", "PANIKA",
  ],
  dwuznaczne: [
    "MAGAZYN", "ZAMEK", "KLUCZ", "PILOT", "MYSZ", "POKÓJ", "FALA",
    "MANDAT", "KORONA", "PĄCZEK", "BATERIA", "KARTA", "ŻURAW", "BLOK",
    "KOREK", "BOKS", "PŁYTA", "BAL", "SZPILKA", "ŁAWKA", "DYSK",
    "LIST", "PASEK", "KOSTKA", "GRZYB", "BĄK", "MOST", "TUSZ",
    "OBCAS",
  ],
};

export const WORD_CATEGORIES = Object.keys(WORD_BY_CATEGORY);

const BUILT_WORDS = [];
WORD_CATEGORIES.forEach((category) => {
  WORD_BY_CATEGORY[category].forEach((text) => {
    BUILT_WORDS.push({
      id: `w${BUILT_WORDS.length + 1}`,
      text,
      category,
    });
  });
});

// --- BAZA HASEŁ: 400 SŁÓW (10 KATEGORII), 40 TABU, 96 OBRAZKÓW ---
export const PROMPTS = {
  WORD: BUILT_WORDS,

  TABOO: [
    { text: "PLAŻA", forbidden: ["MORZE", "PIASEK"] },
    { text: "ZIMA", forbidden: ["ŚNIEG", "MRÓZ"] },
    { text: "KROWA", forbidden: ["MLEKO", "ŁATY"] },
    { text: "TELEFON", forbidden: ["EKRAN", "ROZMOWA"] },
    { text: "KAWIARNIA", forbidden: ["KAWA", "CIASTO"] },
    { text: "LOTNISKO", forbidden: ["SAMOLOT", "BAGAŻ"] },
    { text: "OGNISKO", forbidden: ["OGIEŃ", "KIEŁBASA"] },
    { text: "DENTYSTA", forbidden: ["ZĄB", "BÓL"] },
    { text: "PIZZA", forbidden: ["SER", "WŁOCHY"] },
    { text: "WESELE", forbidden: ["PANI MŁODA", "ŚLUB"] },
    { text: "SIŁOWNIA", forbidden: ["TRENING", "CIĘŻARY"] },
    { text: "KINO", forbidden: ["FILM", "POPCORN"] },
    { text: "LAS", forbidden: ["DRZEWO", "GRZYBY"] },
    { text: "SAMOCHÓD", forbidden: ["KIEROWNICA", "KOŁO"] },
    { text: "BOŻE NARODZENIE", forbidden: ["CHOINKA", "PREZENT"] },
    { text: "SZKOŁA", forbidden: ["NAUCZYCIEL", "LEKCJA"] },
    { text: "PIŁKA NOŻNA", forbidden: ["GOL", "BRAMKA"] },
    { text: "PIES", forbidden: ["SZCZEKAĆ", "SMYCZ"] },
    { text: "KOT", forbidden: ["MIAU", "MYSZ"] },
    { text: "BASEN", forbidden: ["WODA", "PŁYWANIE"] },
    { text: "GÓRY", forbidden: ["SZCZYT", "SZLAK"] },
    { text: "SZPITAL", forbidden: ["LEKARZ", "CHOROBA"] },
    { text: "KOSMOS", forbidden: ["GWIAZDA", "PLANETA"] },
    { text: "SYLWESTER", forbidden: ["FAJERWERKI", "SZAMPAN"] },
    { text: "REMONT", forbidden: ["FARBA", "WIERTARKA"] },
    { text: "ROWER", forbidden: ["PEDAŁY", "KASK"] },
    { text: "KOMPUTER", forbidden: ["MYSZKA", "KLAWIATURA"] },
    { text: "FRYZJER", forbidden: ["WŁOSY", "NOŻYCZKI"] },
    { text: "BANK", forbidden: ["PIENIĄDZE", "KREDYT"] },
    { text: "PRZEDSZKOLE", forbidden: ["DZIECKO", "ZABAWKA"] },
    { text: "PIEKARNIA", forbidden: ["CHLEB", "BUŁKA"] },
    { text: "CYRK", forbidden: ["KLAUN", "NAMIOT"] },
    { text: "MUZEUM", forbidden: ["OBRAZ", "WYSTAWA"] },
    { text: "APTEKA", forbidden: ["LEK", "RECEPTA"] },
    { text: "TEATR", forbidden: ["SCENA", "AKTOR"] },
    { text: "STADION", forbidden: ["MECZ", "KIBIC"] },
    { text: "PIKNIK", forbidden: ["KOC", "KOSZYK"] },
    { text: "SAUNA", forbidden: ["GORĄCO", "PARA"] },
    { text: "BIWAK", forbidden: ["NAMIOT", "LAS"] },
    { text: "AQUAPARK", forbidden: ["ZJEŻDŻALNIA", "WODA"] },
  ].map((item, i) => ({ id: `t${i + 1}`, ...item })),

  IMAGE: [
    { id: "i1",  slug: "agrafka",        label: "Agrafka",         forbidden: ["IGŁA", "SPINACZ"] },
    { id: "i2",  slug: "aparat",         label: "Aparat",          forbidden: ["ZDJĘCIE", "FOTOGRAF"] },
    { id: "i3",  slug: "autobus",        label: "Autobus",         forbidden: ["PRZYSTANEK", "BILET"] },
    { id: "i4",  slug: "bateria",        label: "Bateria",         forbidden: ["PRĄD", "ENERGIA"] },
    { id: "i5",  slug: "chmura",         label: "Chmura",          forbidden: ["DESZCZ", "NIEBO"] },
    { id: "i6",  slug: "choinka",        label: "Choinka",         forbidden: ["ŚWIĘTA", "BOMBKA"] },
    { id: "i7",  slug: "czajnik",        label: "Czajnik",         forbidden: ["WODA", "HERBATA"] },
    { id: "i8",  slug: "czaszka",        label: "Czaszka",         forbidden: ["KOŚCI", "ŚMIERĆ"] },
    { id: "i9",  slug: "diament",        label: "Diament",         forbidden: ["PIERŚCIONEK", "DROGI"] },
    { id: "i10", slug: "dinozaur",       label: "Dinozaur",        forbidden: ["KOŚCI", "T-REX"] },
    { id: "i11", slug: "drabina",        label: "Drabina",         forbidden: ["WYSOKO", "SZCZEBEL"] },
    { id: "i12", slug: "dron",           label: "Dron",            forbidden: ["LATANIE", "KAMERA"] },
    { id: "i13", slug: "duch",           label: "Duch",            forbidden: ["STRACH", "HALLOWEEN"] },
    { id: "i14", slug: "dynia",          label: "Dynia",           forbidden: ["HALLOWEEN", "JESIEŃ"] },
    { id: "i15", slug: "fala",           label: "Fala",            forbidden: ["MORZE", "WODA"] },
    { id: "i16", slug: "gniazdo",        label: "Gniazdo",         forbidden: ["PTAK", "JAJKO"] },
    { id: "i17", slug: "grajek",         label: "Grajek",          forbidden: ["MUZYKA", "GITARA"] },
    { id: "i18", slug: "gwizdek",        label: "Gwizdek",         forbidden: ["SĘDZIA", "MECZ"] },
    { id: "i19", slug: "hantel",         label: "Hantel",          forbidden: ["SIŁOWNIA", "MIĘŚNIE"] },
    { id: "i20", slug: "helikopter",     label: "Helikopter",      forbidden: ["ŚMIGŁO", "LOT"] },
    { id: "i21", slug: "hulajnoga",      label: "Hulajnoga",       forbidden: ["KÓŁKA", "JAZDA"] },
    { id: "i22", slug: "kaktus",         label: "Kaktus",          forbidden: ["PUSTYNIA", "KOLCE"] },
    { id: "i23", slug: "karta",          label: "Karta",           forbidden: ["POKER", "AS"] },
    { id: "i24", slug: "kieliszek",      label: "Kieliszek",       forbidden: ["WINO", "SZAMPAN"] },
    { id: "i25", slug: "kino",           label: "Kino",            forbidden: ["FILM", "POPCORN"] },
    { id: "i26", slug: "klepsydra",      label: "Klepsydra",       forbidden: ["CZAS", "PIASEK"] },
    { id: "i27", slug: "klodka",         label: "Kłódka",          forbidden: ["KLUCZ", "ZAMEK"] },
    { id: "i28", slug: "klucz",          label: "Klucz",           forbidden: ["ZAMEK", "DRZWI"] },
    { id: "i29", slug: "konewka",        label: "Konewka",         forbidden: ["WODA", "KWIATY"] },
    { id: "i30", slug: "koperta",        label: "Koperta",         forbidden: ["LIST", "POCZTA"] },
    { id: "i31", slug: "korkodwina",     label: "Korek od wina",   forbidden: ["WINO", "BUTELKA"] },
    { id: "i32", slug: "korkociag",      label: "Korkociąg",       forbidden: ["WINO", "KOREK"] },
    { id: "i33", slug: "kosa",           label: "Kosa",            forbidden: ["ŚMIERĆ", "TRAWA"] },
    { id: "i34", slug: "kostka",         label: "Kostka",          forbidden: ["GRA", "SZÓSTKA"] },
    { id: "i35", slug: "kotwica",        label: "Kotwica",         forbidden: ["STATEK", "MORZE"] },
    { id: "i36", slug: "kregiel",        label: "Kręgiel",         forbidden: ["KULA", "TOR"] },
    { id: "i37", slug: "kubek",          label: "Kubek",           forbidden: ["KAWA", "HERBATA"] },
    { id: "i38", slug: "kura",           label: "Kura",            forbidden: ["JAJKO", "WIEŚ"] },
    { id: "i39", slug: "lampa",          label: "Lampa",           forbidden: ["ŚWIATŁO", "ŻARÓWKA"] },
    { id: "i40", slug: "latarnia",       label: "Latarnia",        forbidden: ["MORZE", "ŚWIATŁO"] },
    { id: "i41", slug: "latawiec",       label: "Latawiec",        forbidden: ["WIATR", "NIEBO"] },
    { id: "i42", slug: "lawka",          label: "Ławka",           forbidden: ["PARK", "SIEDZIEĆ"] },
    { id: "i43", slug: "lejek",          label: "Lejek",           forbidden: ["WLEWAĆ", "BUTELKA"] },
    { id: "i44", slug: "lod",            label: "Lód",             forbidden: ["ZIMNO", "WODA"] },
    { id: "i45", slug: "lozko",          label: "Łóżko",           forbidden: ["SEN", "PODUSZKA"] },
    { id: "i46", slug: "luk",            label: "Łuk",             forbidden: ["STRZAŁA", "ROBIN HOOD"] },
    { id: "i47", slug: "lupa",           label: "Lupa",            forbidden: ["DETEKTYW", "SZKŁO"] },
    { id: "i48", slug: "lyzwy",          label: "Łyżwy",           forbidden: ["LÓD", "ZIMA"] },
    { id: "i49", slug: "miecz",          label: "Miecz",           forbidden: ["RYCERZ", "WALKA"] },
    { id: "i50", slug: "muszla",         label: "Muszla",          forbidden: ["PLAŻA", "MORZE"] },
    { id: "i51", slug: "mysz",           label: "Mysz",            forbidden: ["SER", "KOT"] },
    { id: "i52", slug: "namiot",         label: "Namiot",          forbidden: ["BIWAK", "LAS"] },
    { id: "i53", slug: "nietoperz",      label: "Nietoperz",       forbidden: ["NOC", "BATMAN"] },
    { id: "i54", slug: "nuta",           label: "Nuta",            forbidden: ["MUZYKA", "PIOSENKA"] },
    { id: "i55", slug: "olowek",         label: "Ołówek",          forbidden: ["RYSOWAĆ", "GUMKA"] },
    { id: "i56", slug: "orzech",         label: "Orzech",          forbidden: ["WIEWIÓRKA", "SKORUPKA"] },
    { id: "i57", slug: "pajak",          label: "Pająk",           forbidden: ["SIEĆ", "PAJĘCZYNA"] },
    { id: "i58", slug: "palma",          label: "Palma",           forbidden: ["PLAŻA", "WAKACJE"] },
    { id: "i59", slug: "patelnia",       label: "Patelnia",        forbidden: ["SMAŻYĆ", "KUCHNIA"] },
    { id: "i60", slug: "pierscionek",    label: "Pierścionek",     forbidden: ["ŚLUB", "ZARĘCZYNY"] },
    { id: "i61", slug: "pila",           label: "Piła",            forbidden: ["DREWNO", "CIĄĆ"] },
    { id: "i62", slug: "pilka",          label: "Piłka",           forbidden: ["GOL", "BOISKO"] },
    { id: "i63", slug: "pilot",          label: "Pilot",           forbidden: ["TELEWIZOR", "KANAŁ"] },
    { id: "i64", slug: "pioro",          label: "Pióro",           forbidden: ["PTAK", "PISAĆ"] },
    { id: "i65", slug: "piwo",           label: "Piwo",            forbidden: ["PIANA", "ALKOHOL"] },
    { id: "i66", slug: "planeta",        label: "Planeta",         forbidden: ["KOSMOS", "ZIEMIA"] },
    { id: "i67", slug: "plyta",          label: "Płyta",           forbidden: ["MUZYKA", "WINYL"] },
    { id: "i68", slug: "podkowa",        label: "Podkowa",         forbidden: ["KOŃ", "SZCZĘŚCIE"] },
    { id: "i69", slug: "polnoc",         label: "Północ",          forbidden: ["KOMPAS", "KIERUNEK"] },
    { id: "i70", slug: "puchar",         label: "Puchar",          forbidden: ["WYGRANA", "ZŁOTO"] },
    { id: "i71", slug: "puszka",         label: "Puszka",          forbidden: ["NAPÓJ", "COLA"] },
    { id: "i72", slug: "puzel",          label: "Puzel",           forbidden: ["UKŁADANKA", "ELEMENT"] },
    { id: "i73", slug: "rakietka",       label: "Rakietka",        forbidden: ["TENIS", "PIŁKA"] },
    { id: "i74", slug: "rekawiczki",     label: "Rękawiczki",      forbidden: ["ZIMA", "RĘCE"] },
    { id: "i75", slug: "robot",          label: "Robot",           forbidden: ["MASZYNA", "PRZYSZŁOŚĆ"] },
    { id: "i76", slug: "rogal",          label: "Rogal",           forbidden: ["PIEKARNIA", "ŚNIADANIE"] },
    { id: "i77", slug: "ryba",           label: "Ryba",            forbidden: ["WODA", "WĘDKA"] },
    { id: "i78", slug: "ser",            label: "Ser",             forbidden: ["MYSZ", "ŻÓŁTY"] },
    { id: "i79", slug: "slimak",         label: "Ślimak",          forbidden: ["WOLNY", "SKORUPA"] },
    { id: "i80", slug: "sluchawki",      label: "Słuchawki",       forbidden: ["MUZYKA", "USZY"] },
    { id: "i81", slug: "slupek",         label: "Słupek",          forbidden: ["DROGA", "REMONT"] },
    { id: "i82", slug: "snieg",          label: "Śnieg",           forbidden: ["ZIMA", "BAŁWAN"] },
    { id: "i83", slug: "sowa",           label: "Sowa",            forbidden: ["NOC", "MĄDROŚĆ"] },
    { id: "i84", slug: "statekpodwodny", label: "Statek podwodny", forbidden: ["OCEAN", "GŁĘBIA"] },
    { id: "i85", slug: "statyw",         label: "Statyw",          forbidden: ["APARAT", "ZDJĘCIE"] },
    { id: "i86", slug: "strzykawka",     label: "Strzykawka",      forbidden: ["SZCZEPIONKA", "IGŁA"] },
    { id: "i87", slug: "swieca",         label: "Świeca",          forbidden: ["OGIEŃ", "WOSK"] },
    { id: "i88", slug: "torba",          label: "Torba",           forbidden: ["ZAKUPY", "SKLEP"] },
    { id: "i89", slug: "tort",           label: "Tort",            forbidden: ["URODZINY", "ŚWIECZKI"] },
    { id: "i90", slug: "toster",         label: "Toster",          forbidden: ["CHLEB", "GRZANKA"] },
    { id: "i91", slug: "waz",            label: "Wąż",             forbidden: ["JAD", "SYCZEĆ"] },
    { id: "i92", slug: "wedka",          label: "Wędka",           forbidden: ["RYBA", "JEZIORO"] },
    { id: "i93", slug: "wiatrak",        label: "Wiatrak",         forbidden: ["WIATR", "PRĄD"] },
    { id: "i94", slug: "zab",            label: "Ząb",             forbidden: ["DENTYSTA", "SZCZOTECZKA"] },
    { id: "i95", slug: "zarowka",        label: "Żarówka",         forbidden: ["ŚWIATŁO", "POMYSŁ"] },
    { id: "i96", slug: "zelazko",        label: "Żelazko",         forbidden: ["PRASOWAĆ", "GORĄCE"] },
  ],
};

// Inteligentne losowanie: bez powtórek kategorii w jednej grze (do wyczerpania 10 kategorii),
// a na polu TABU losuje 50/50 Słowo (TABOO) lub Obrazek z zakazanymi słowami.
export function pickSmartPrompt(
  tileType,
  usedIds = [],
  usedWordCategories = [],
  lastWordCategory = null,
  customPrompts = []
) {
  const used = toArray(usedIds);
  const usedCats = toArray(usedWordCategories);

  // Własne hasła graczy (istnieją tylko w tym jednym pokoju!)
  const unusedCustom = toArray(customPrompts).filter(
    (cp) => cp && cp.id && cp.text && !used.includes(cp.id)
  );
  if (tileType !== "TABOO" && unusedCustom.length > 0 && Math.random() < 0.45) {
    const picked = unusedCustom[Math.floor(Math.random() * unusedCustom.length)];
    return {
      prompt: {
        id: picked.id,
        text: String(picked.text).trim().toUpperCase(),
        isCustom: true,
        authorName: picked.authorName || "",
      },
      promptKind: "WORD",
      nextUsedWordCategories: usedCats,
      nextLastWordCategory: lastWordCategory,
    };
  }

  if (tileType === "TABOO") {
    const isImage = Math.random() < 0.5;
    const pool = isImage ? PROMPTS.IMAGE : PROMPTS.TABOO;
    let available = pool.filter((p) => !used.includes(p.id));
    if (available.length === 0) available = pool;
    const prompt = available[Math.floor(Math.random() * available.length)];
    return {
      prompt,
      promptKind: isImage ? "IMAGE" : "WORD",
      nextUsedWordCategories: usedCats,
      nextLastWordCategory: lastWordCategory,
    };
  }

  const promptKind = Math.random() < 0.5 ? "WORD" : "IMAGE";

  if (promptKind === "IMAGE") {
    const pool = PROMPTS.IMAGE;
    let available = pool.filter((p) => !used.includes(p.id));
    if (available.length === 0) available = pool;
    const picked = available[Math.floor(Math.random() * available.length)];
    const { forbidden: _ignored, ...cleanPrompt } = picked;
    return {
      prompt: cleanPrompt,
      promptKind: "IMAGE",
      nextUsedWordCategories: usedCats,
      nextLastWordCategory: lastWordCategory,
    };
  }

  const pool = PROMPTS.WORD;
  let availableWords = pool.filter((p) => !used.includes(p.id));
  if (availableWords.length === 0) availableWords = pool;

  const catsWithWords = WORD_CATEGORIES.filter((cat) =>
    availableWords.some((w) => w.category === cat)
  );

  let eligibleCats = catsWithWords.filter((cat) => !usedCats.includes(cat));
  if (eligibleCats.length > 0) {
    const chosenCat = eligibleCats[Math.floor(Math.random() * eligibleCats.length)];
    const catWords = availableWords.filter((w) => w.category === chosenCat);
    const prompt = catWords[Math.floor(Math.random() * catWords.length)];
    return {
      prompt,
      promptKind: "WORD",
      nextUsedWordCategories: [...usedCats, chosenCat],
      nextLastWordCategory: chosenCat,
    };
  }

  eligibleCats = catsWithWords.filter((cat) => cat !== lastWordCategory);
  if (eligibleCats.length === 0) eligibleCats = catsWithWords;

  const chosenCat = eligibleCats[Math.floor(Math.random() * eligibleCats.length)];
  const catWords = availableWords.filter((w) => w.category === chosenCat);
  const prompt = catWords[Math.floor(Math.random() * catWords.length)];
  return {
    prompt,
    promptKind: "WORD",
    nextUsedWordCategories: [chosenCat],
    nextLastWordCategory: chosenCat,
  };
}

// --- POLSKI SILNIK DOPASOWYWANIA SŁÓW ---
export function normalizePl(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/ą/g, "a")
    .replace(/ć/g, "c")
    .replace(/ę/g, "e")
    .replace(/ł/g, "l")
    .replace(/ń/g, "n")
    .replace(/ó/g, "o")
    .replace(/ś/g, "s")
    .replace(/[źż]/g, "z")
    .replace(/[^a-z0-9]/g, "");
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function isWordForbidden(word, forbiddenList = []) {
  const nw = normalizePl(word);
  if (!nw) return false;
  return toArray(forbiddenList).some((f) => {
    const nf = normalizePl(f);
    return nf && (nw === nf || (nw.length >= 4 && nf.length >= 4 && levenshtein(nw, nf) <= 1));
  });
}

export function wordsMatch(w1, w2) {
  const a = normalizePl(w1);
  const b = normalizePl(w2);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && levenshtein(a, b) <= 1) return true;
  if (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5)) return true;
  if (arePolishSynonyms(a, b)) return true;
  return false;
}

export const REACTIONS_CATALOG = ["🔥", "😂", "💀", "👏", "👀"];

// Lokalny słownik polskich synonimów (0 zł kosztów API!)
export const POLISH_SYNONYMS = [
  ["auto", "samochod", "woz", "bryka", "fura", "pojazd"],
  ["pies", "psiak", "piesek", "kundel", "czworonog", "szczeniak"],
  ["kot", "kotek", "kocur", "kociak", "mruczek", "kicia"],
  ["dom", "domek", "chata", "mieszkanie", "lokum", "budynek", "chalupa"],
  ["pieniadze", "kasa", "hajs", "gotowka", "banknot", "banknoty", "monety", "flota", "szmal", "waluta"],
  ["praca", "robota", "etat", "zajecie", "zawod", "firma"],
  ["telefon", "komorka", "smartfon", "komorkowy", "fon", "iphone"],
  ["komputer", "laptop", "pecet", "pc", "komp"],
  ["jedzenie", "zarcie", "posilek", "szama", "pokarm", "danie"],
  ["impreza", "balanga", "biba", "domowka", "party", "melanz", "zabawa"],
  ["alkohol", "procenty", "wodka", "flaszka", "trunki"],
  ["piwo", "browar", "browarek", "piwko", "chmiel"],
  ["kawa", "kawka", "espresso", "latte", "kofeina"],
  ["herbata", "herbatka", "napar"],
  ["rower", "rowerek", "kolarka", "jednoslad"],
  ["morze", "baltyk", "ocean", "wybrzeze"],
  ["plaza", "piasek", "wybrzeze"],
  ["slonce", "sloneczko", "upal", "skwar", "promienie"],
  ["deszcz", "ulewa", "mzawka", "kapusniaczek", "opady"],
  ["snieg", "puch", "zaspa", "sniezynka", "zamiec"],
  ["mroz", "zimno", "chlod", "zima"],
  ["ogien", "plomien", "zar", "pozar", "iskra"],
  ["woda", "kranowka", "plyn", "h2o"],
  ["las", "bor", "puszcza", "drzewa", "kniej"],
  ["drzewo", "drzewko", "dab", "sosna", "brzoza"],
  ["gory", "tatry", "szczyt", "szczyty", "alpy", "wierzcholek"],
  ["szkola", "podstawowka", "liceum", "budynek", "klasa", "nauka"],
  ["nauczyciel", "belfer", "profesor", "pedagog", "wykladowca"],
  ["uczen", "uczennica", "student", "studentka"],
  ["lekarz", "doktor", "medyk", "chirurg"],
  ["szpital", "klinika", "sor", "przychodnia", "pogotowie"],
  ["policja", "policjant", "gliny", "mundurowi", "radiowoz"],
  ["zlodziej", "wlamywacz", "bandyta", "przestepca", "rabus"],
  ["film", "kino", "seans", "produkcja", "ekranizacja"],
  ["muzyka", "piosenka", "utwor", "melodia", "dzwiek", "nuty"],
  ["taniec", "tanczenie", "plasy", "parkiet"],
  ["ksiazka", "lektura", "powiesc", "tom"],
  ["buty", "obuwie", "adidasy", "trampki", "tenisowki", "kozaki"],
  ["ubranie", "ubrania", "ciuchy", "odziez", "stroj", "szmata"],
  ["spodnie", "dzinsy", "jeansy", "portki"],
  ["kurtka", "plaszcz", "okrycie"],
  ["czapka", "kapelusz", "nakrycie", "bejsbolowka"],
  ["okulary", "brylki", "oprawki", "szkla"],
  ["lozko", "wyro", "tapczan", "kanapa", "sofa", "wersalka", "materac"],
  ["sen", "spanie", "drzemka", "marzenie", "koszmar"],
  ["milosc", "kochanie", "uczucie", "romans", "zwiazek", "serce"],
  ["slub", "wesele", "malzenstwo", "ceremonia", "zareczyny"],
  ["dziecko", "maluch", "bobas", "niemowle", "brzdac", "dzieciak", "szkrab"],
  ["mama", "matka", "mamusia", "rodzicielka"],
  ["tata", "ojciec", "tatus"],
  ["babcia", "babunia", "babusia"],
  ["dziadek", "dziadzio", "dziadzius"],
  ["przyjaciel", "kolega", "kumpel", "ziomek", "znajomy", "przyjaciolka"],
  ["pociag", "kolej", "pkp", "ciuchcia", "lokomotywa", "pendolino"],
  ["samolot", "odrzutowiec", "maszyna", "lot"],
  ["statek", "okret", "lodz", "lodka", "jacht", "prom"],
  ["autobus", "bus", "autokar", "mpk"],
  ["taksowka", "taxi", "uber", "bolt", "taryfa"],
  ["sklep", "market", "supermarket", "biedronka", "lidl", "zabka", "galeria"],
  ["prezent", "upominek", "podarunek", "niespodzianka"],
  ["urodziny", "imieniny", "swieto", "rocznica"],
  ["swieta", "gwiazdka", "wigilia", "bozenarodzenie"],
  ["strach", "lek", "panika", "groza", "przerazenie", "bojazn"],
  ["smiech", "chichot", "beka", "radosc", "wesolosc", "zart", "dowcip"],
  ["smutek", "zal", "placz", "lzy", "rozpacz", "depresja"],
  ["zlosc", "gniew", "furia", "wscieklosc", "nerwy"],
  ["szczescie", "fart", "fuks", "radosc", "pomyslnosc"],
  ["pech", "nieszczescie", "porazka", "wpadka"],
  ["sekret", "tajemnica", "zagadka"],
  ["klotnia", "awantura", "sprzeczka", "spor", "konflikt"],
  ["plotka", "plotki", "pogloska", "obgadywanie"],
  ["wakacje", "urlop", "wczasy", "wyjazd", "ferie", "podroz", "wycieczka"],
  ["zdjecie", "fotka", "fota", "fotografia", "selfie"],
  ["aparat", "lustrzanka", "kamera"],
  ["pilka", "futbol", "football", "mecz", "gala"],
  ["gol", "bramka", "trafienie"],
  ["silownia", "silka", "trening", "cwiczenia", "fitness"],
  ["miesnie", "biceps", "klata", "sila", "pakowanie"],
  ["basen", "plywalnia", "aquapark", "kapielisko"],
  ["rowerzysta", "kolarz"],
  ["kuchnia", "gotowanie", "gastronomia"],
  ["sniadanie", "poranek", "jajecznica", "kanapka"],
  ["obiad", "danie", "zupa", "drugie"],
  ["deser", "slodycze", "ciasto", "ciastko", "lody", "tort"],
  ["czekolada", "kakao", "baton", "batonik", "pralinka"],
  ["ziemniaki", "kartofle", "pyry", "frytki"],
  ["kielbasa", "kielbaska", "parowka", "kabanos"],
  ["chleb", "pieczywo", "bulka", "bochenek", "tost"],
  ["ser", "serek", "twarog", "zoltyser"],
  ["wies", "wioska", "pola", "gospodarstwo", "farma", "rolnik"],
  ["miasto", "metropolia", "centrum", "stolica"],
  ["ulica", "droga", "szosa", "aleja", "autostrada", "jezdnia"],
  ["korek", "zator", "korki", "tlok"],
  ["zamek", "palac", "twierdza", "warownia", "forteca"],
  ["duch", "zjawa", "upior", "widmo", "straszydlo"],
  ["czarodziej", "mag", "magik", "czarownik", "wrozka", "wiedzma"],
  ["kosmita", "ufoludek", "obcy", "ufo", "marsjanin"],
  ["kosmos", "wszechswiat", "galaktyka", "orbita"],
  ["gwiazda", "gwiazdy", "gwiazdka", "konstelacja"],
  ["ksiezyc", "pelnia", "srebrnyglob"],
  ["noc", "ciemno", "ciemnosc", "mrok", "wieczor", "polnoc"],
  ["dzien", "poludnie", "swit", "poranek", "rano"],
  ["swiatlo", "blask", "jasnosc", "zarowka", "lampa", "latarka"],
  ["czas", "zegar", "zegarek", "godzina", "sekunda", "minuta", "klepsydra"],
  ["klucz", "kluczyk", "klucze", "wytrych"],
  ["drzwi", "brama", "wejscie", "furtka"],
  ["okno", "szyba", "parapet", "witryna"],
  ["kwiat", "kwiaty", "kwiatek", "bukiet", "roza", "tulipan"],
  ["ptak", "ptaszek", "wrobel", "golebie", "orzel", "mewa"],
  ["ryba", "rybka", "karp", "dorsz", "sledz", "losos"],
  ["owad", "robal", "robak", "insekt", "mucha", "komar"],
  ["szybki", "szybko", "ekspres", "blyskawica", "ped", "predkosc"],
  ["wolny", "wolno", "powoli", "slimak", "zolw"],
  ["duzy", "wielki", "ogromny", "gigant", "olbrzym"],
  ["maly", "malutki", "drobny", "mini", "mikro", "karzel"],
  ["cieplo", "goraco", "upal", "zar"],
  ["ladny", "piekny", "sliczny", "uroczy", "cudny"],
  ["brzydki", "szkaradny", "paskudny", "ochydny"],
  ["bogaty", "milioner", "bogacz", "luksus", "fortuna"],
  ["biedny", "ubogi", "bieda", "bankrut"],
  ["wygrana", "zwyciestwo", "triumf", "sukces", "puchar", "medal", "nagroda"],
  ["przegrana", "porazka", "kleska"],
  ["gra", "gierka", "planszowka", "rozgrywka", "zabawa"],
  ["internet", "siec", "wifi", "online", "web"],
  ["telewizor", "tv", "telewizja", "ekran", "pilot"],
  ["remont", "budowa", "malowanie", "wykonczenie", "ekipa"],
  ["narzedzia", "mlotek", "wiertarka", "srubokret", "klucz"],
  ["fryzjer", "barber", "strzyzenie", "wlosy", "fryzura"],
  ["dentysta", "stomatolog", "ortodonta", "borowanie"],
  ["zab", "zeby", "zabek", "uzebienie", "szcena"],
  ["biuro", "korpo", "korporacja", "biurko", "open space", "openspace"],
  ["kawa", "ekspres", "kubek"],
];

const SYNONYM_LOOKUP = (() => {
  const map = new Map();
  POLISH_SYNONYMS.forEach((group, gIdx) => {
    group.forEach((raw) => {
      const norm = normalizePl(raw);
      if (!norm) return;
      if (!map.has(norm)) map.set(norm, new Set());
      map.get(norm).add(gIdx);
    });
  });
  return map;
})();

export function arePolishSynonyms(w1, w2) {
  const a = normalizePl(w1);
  const b = normalizePl(w2);
  if (!a || !b) return false;
  const setA = SYNONYM_LOOKUP.get(a);
  const setB = SYNONYM_LOOKUP.get(b);
  if (!setA || !setB) return false;
  for (const g of setA) {
    if (setB.has(g)) return true;
  }
  return false;
}

export function wordsNearMatch(w1, w2) {
  const a = normalizePl(w1);
  const b = normalizePl(w2);
  if (!a || !b || a.length < 3 || b.length < 3) return false;
  if (wordsMatch(w1, w2)) return false;
  const minLen = Math.min(a.length, b.length);
  if (minLen >= 4 && a.slice(0, 4) === b.slice(0, 4)) return true;
  if (minLen >= 4 && (a.includes(b) || b.includes(a))) return true;
  if (minLen >= 5 && levenshtein(a, b) <= 2) return true;
  return false;
}

// Szuka żółtych podpowiedzi „prawie trafienie” dla Sędziego (1-klik połączenie!)
export function findNearMatches(listsByPlayer = [], matchedPairs = [], forbidden = []) {
  const cleanLists = listsByPlayer.map((arr) => toArray(arr));
  const forbArr = toArray(forbidden);
  const n = cleanLists.length;
  if (n < 2) return [];

  const matchedUsed = Array.from({ length: n }, () => new Set());
  toArray(matchedPairs).forEach((pair) => {
    const members = toArray(pair?.members);
    if (members.length > 0) {
      members.forEach((m) => {
        if (matchedUsed[m.pIdx]) matchedUsed[m.pIdx].add(m.wIdx);
      });
    } else {
      if (pair?.idxA !== undefined) matchedUsed[0].add(pair.idxA);
      if (pair?.idxB !== undefined) matchedUsed[1].add(pair.idxB);
    }
  });

  const suggestions = [];
  const seenKeys = new Set();

  for (let pA = 0; pA < n; pA++) {
    for (let pB = pA + 1; pB < n; pB++) {
      cleanLists[pA].forEach((wordA, wIdxA) => {
        if (!wordA || matchedUsed[pA].has(wIdxA) || isWordForbidden(wordA, forbArr)) return;
        cleanLists[pB].forEach((wordB, wIdxB) => {
          if (!wordB || matchedUsed[pB].has(wIdxB) || isWordForbidden(wordB, forbArr)) return;
          if (wordsNearMatch(wordA, wordB)) {
            const key = `${pA}_${wIdxA}_${pB}_${wIdxB}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              suggestions.push({
                id: `near_${key}`,
                a: { pIdx: pA, wIdx: wIdxA, word: wordA },
                b: { pIdx: pB, wIdx: wIdxB, word: wordB },
                label: `${wordA} ≈ ${wordB}`,
              });
            }
          }
        });
      });
    }
  }

  return suggestions.slice(0, 6);
}


export function autoMatchLists(listA = [], listB = [], forbidden = []) {
  const aArr = toArray(listA);
  const bArr = toArray(listB);
  const forbArr = toArray(forbidden);
  const pairs = [];
  const usedB = new Set();

  aArr.forEach((wordA, idxA) => {
    if (!wordA || isWordForbidden(wordA, forbArr)) return;
    for (let idxB = 0; idxB < bArr.length; idxB++) {
      if (usedB.has(idxB)) continue;
      const wordB = bArr[idxB];
      if (!wordB || isWordForbidden(wordB, forbArr)) continue;
      if (wordsMatch(wordA, wordB)) {
        usedB.add(idxB);
        pairs.push({ idxA, idxB, wordA, wordB, auto: true });
        break;
      }
    }
  });
  return pairs;
}


// Uniwersalne dopasowywanie dla drużyn 2- oraz 3-osobowych.
// ZASADA BALANSU: w 3-osobowej drużynie punkt (zawsze 1 pkt!) wpada za słowo wpisane przez min. 2 osoby (2/3 lub 3/3).
export function autoMatchTeamLists(listsByPlayer = [], forbidden = []) {
  const cleanLists = listsByPlayer.map((arr) => toArray(arr));
  const forbArr = toArray(forbidden);
  const n = cleanLists.length;
  if (n < 2) return [];

  // Klasyczna para 2-osobowa — zwracamy spójny obiekt z `members` + `idxA`/`idxB`
  if (n === 2) {
    const raw = autoMatchLists(cleanLists[0], cleanLists[1], forbArr);
    return raw.map((p, k) => ({
      id: `m_${p.idxA}_${p.idxB}_${k}`,
      idxA: p.idxA,
      idxB: p.idxB,
      wordA: p.wordA,
      wordB: p.wordB,
      label: p.wordA === p.wordB ? p.wordA : `${p.wordA} = ${p.wordB}`,
      members: [
        { pIdx: 0, wIdx: p.idxA, word: p.wordA },
        { pIdx: 1, wIdx: p.idxB, word: p.wordB },
      ],
      isTrio: false,
      auto: true,
    }));
  }

  // Drużyna 3-osobowa: najpierw pełne trafienia 3/3 (nadal 1 pkt!), potem pozostałe pary 2/3
  const used = cleanLists.map(() => new Set());
  const matches = [];
  let seq = 0;

  // Krok 1: wspólne dla całej trójki (A + B + C)
  cleanLists[0].forEach((w0, i0) => {
    if (!w0 || used[0].has(i0) || isWordForbidden(w0, forbArr)) return;
    let i1Found = -1;
    for (let i1 = 0; i1 < cleanLists[1].length; i1++) {
      if (used[1].has(i1)) continue;
      const w1 = cleanLists[1][i1];
      if (w1 && !isWordForbidden(w1, forbArr) && wordsMatch(w0, w1)) {
        i1Found = i1;
        break;
      }
    }
    if (i1Found === -1) return;

    let i2Found = -1;
    for (let i2 = 0; i2 < cleanLists[2].length; i2++) {
      if (used[2].has(i2)) continue;
      const w2 = cleanLists[2][i2];
      if (
        w2 &&
        !isWordForbidden(w2, forbArr) &&
        (wordsMatch(w0, w2) || wordsMatch(cleanLists[1][i1Found], w2))
      ) {
        i2Found = i2;
        break;
      }
    }
    if (i2Found !== -1) {
      used[0].add(i0);
      used[1].add(i1Found);
      used[2].add(i2Found);
      const w1 = cleanLists[1][i1Found];
      const w2 = cleanLists[2][i2Found];
      const unique = Array.from(new Set([w0, w1, w2].map((s) => s.trim())));
      matches.push({
        id: `trio_${i0}_${i1Found}_${i2Found}_${seq++}`,
        label: unique.join(" = "),
        wordA: w0,
        wordB: w1,
        members: [
          { pIdx: 0, wIdx: i0, word: w0 },
          { pIdx: 1, wIdx: i1Found, word: w1 },
          { pIdx: 2, wIdx: i2Found, word: w2 },
        ],
        isTrio: true,
        auto: true,
      });
    }
  });

  // Krok 2: pozostałe pary (0-1, 0-2, 1-2)
  const playerPairs = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];
  for (const [pA, pB] of playerPairs) {
    cleanLists[pA].forEach((wA, iA) => {
      if (!wA || used[pA].has(iA) || isWordForbidden(wA, forbArr)) return;
      for (let iB = 0; iB < cleanLists[pB].length; iB++) {
        if (used[pB].has(iB)) continue;
        const wB = cleanLists[pB][iB];
        if (!wB || isWordForbidden(wB, forbArr)) continue;
        if (wordsMatch(wA, wB)) {
          used[pA].add(iA);
          used[pB].add(iB);
          matches.push({
            id: `pair_${pA}_${iA}_${pB}_${iB}_${seq++}`,
            label: wA === wB ? wA : `${wA} = ${wB}`,
            wordA: wA,
            wordB: wB,
            members: [
              { pIdx: pA, wIdx: iA, word: wA },
              { pIdx: pB, wIdx: iB, word: wB },
            ],
            isTrio: false,
            auto: true,
          });
          break;
        }
      }
    });
  }

  return matches;
}

export function buildSoloMockWords(wordsA = [], wordLimit = 5) {
  const arr = toArray(wordsA);
  const mock = [];
  if (arr[0]) mock.push(arr[0]);
  if (arr[1]) mock.push(arr[1]);
  const fillers = ["Słońce", "Auto", "Okno", "Drzewo", "Kawa", "Muzyka"];
  for (let i = 0; mock.length < Math.min(wordLimit, Math.max(3, arr.length)); i++) {
    mock.push(fillers[i % fillers.length]);
  }
  return mock.slice(0, wordLimit);
}

export function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

let audioCtx = null;
export function playTone(type, muted = false) {
  if (muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;

    if (type === "win") {
      [523, 659, 784, 1046].forEach((freq, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = "triangle";
        o.connect(g);
        g.connect(audioCtx.destination);
        o.frequency.setValueAtTime(freq, now + i * 0.12);
        g.gain.setValueAtTime(0.12, now + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.35);
        o.start(now + i * 0.12);
        o.stop(now + i * 0.12 + 0.37);
      });
      return;
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "tick") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === "go") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(1046, now + 0.06);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.27);
    } else if (type === "hop") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (type === "trap") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.35);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === "match") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(784, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === "alarm") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(880, now + 0.18);
      osc.frequency.linearRampToValueAtTime(440, now + 0.36);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.42);
    }
  } catch {
    // przeglądarka zablokowała audio przed pierwszą interakcją
  }
}
