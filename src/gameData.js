export const TEAMS_META = [
  { id: "blue", name: "Niebiescy", hex: "#2563EB", light: "#DBEAFE", filter: "hue-rotate(0deg)" },
  { id: "red", name: "Czerwoni", hex: "#DC2626", light: "#FEE2E2", filter: "hue-rotate(140deg) saturate(1.2)" },
  { id: "green", name: "Zieloni", hex: "#16A34A", light: "#DCFCE7", filter: "hue-rotate(-95deg) saturate(1.1)" },
  { id: "yellow", name: "Żółci", hex: "#CA8A04", light: "#FEF9C3", filter: "hue-rotate(-165deg) brightness(1.15)" },
  { id: "purple", name: "Fioletowi", hex: "#9333EA", light: "#F3E8FF", filter: "hue-rotate(55deg)" },
  { id: "orange", name: "Pomarańczowi", hex: "#EA580C", light: "#FFEDD5", filter: "hue-rotate(175deg) saturate(1.3)" },
];

export const PAWNS_CATALOG = [
  {
    id: "klasyczny",
    name: "Klasyczny",
    subtitle: "Standardowy pionek planszowy",
    assetBase: "/assets/pionek_klasyczny",
    useFilter: true,
    premium: false,
  },
  {
    id: "odkrywca",
    name: "Odkrywca",
    subtitle: "Pionek przygodowy",
    assetBase: "/assets/pionek",
    useFilter: true,
    premium: false,
  },
  {
    id: "astronauta",
    name: "Astronauta",
    subtitle: "Premium (wkrótce)",
    assetBase: "/assets/pionek_astronauta",
    useFilter: true,
    premium: true,
  },
];

export function getPawnById(pawnId) {
  return PAWNS_CATALOG.find((p) => p.id === pawnId) || PAWNS_CATALOG[0];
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
  FINISH:   { label: "Meta",             short: "META",  color: "#B45309", bg: "#FCD34D", desc: "Koniec trasy! Wygrana wymaga min. 2 wspólnych słów." },
};

export function toArray(val) {
  if (Array.isArray(val)) return val.filter((item) => item !== undefined && item !== null);
  if (val && typeof val === "object") return Object.values(val).filter((item) => item !== undefined && item !== null);
  return [];
}

export function getTileBadge(tile) {
  if (!tile) return { text: "5", sub: null, bg: "#DBEAFE", color: "#1D4ED8" };
  const wl = tile.wordLimit || 5;
  if (tile.type === "NORMAL") {
    const st = WORD_COUNT_STYLES[wl] || WORD_COUNT_STYLES[5];
    return { text: String(wl), sub: null, bg: st.bg, color: st.color };
  }
  const info = TILE_INFO[tile.type] || TILE_INFO.NORMAL;
  const compactShort =
    tile.type === "START" ? "S" : tile.type === "FINISH" ? "★" : tile.type === "TABOO" ? "X" : info.short;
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
    } else if (idx === Math.round(n * 0.26) || idx === Math.round(n * 0.6)) {
      type = "SHORTCUT";
      wordLimit = 6;
    } else if (idx === Math.round(n * 0.38) || idx === Math.round(n * 0.78)) {
      type = "BATTLE";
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

// Zapisany układ 25 pól planszy Klasycznej 2.5D (wartości zgodne z Twoim zrzutem;
// x, y odczytane orientacyjnie — przy pierwszym uruchomieniu automatycznie wczyta też Twoje dokładne zapisy z przeglądarki).
// Dokładne, zapisane na stałe współrzędne 25 pól dla planszy Klasycznej 2.5D
export const KLASYCZNA_TILES = [
  { id: 0,  x: 15.7, y: 69.3, type: "START",  wordLimit: 5 },
  { id: 1,  x: 27.3, y: 67.1, type: "NORMAL", wordLimit: 6 },
  { id: 2,  x: 36.8, y: 66.6, type: "NORMAL", wordLimit: 7 },
  { id: 3,  x: 46.5, y: 68.4, type: "NORMAL", wordLimit: 5 },
  { id: 4,  x: 56.1, y: 70.4, type: "NORMAL", wordLimit: 8 },
  { id: 5,  x: 65.8, y: 71.6, type: "NORMAL", wordLimit: 6 },
  { id: 6,  x: 75.4, y: 70.8, type: "NORMAL", wordLimit: 5 },
  { id: 7,  x: 83.2, y: 63.3, type: "NORMAL", wordLimit: 6 },
  { id: 8,  x: 83.2, y: 49.6, type: "NORMAL", wordLimit: 7 },
  { id: 9,  x: 75.8, y: 41.4, type: "NORMAL", wordLimit: 5 },
  { id: 10, x: 67.0, y: 41.2, type: "NORMAL", wordLimit: 8 },
  { id: 11, x: 58.5, y: 43.0, type: "NORMAL", wordLimit: 6 },
  { id: 12, x: 49.9, y: 45.8, type: "NORMAL", wordLimit: 5 },
  { id: 13, x: 41.3, y: 48.7, type: "NORMAL", wordLimit: 6 },
  { id: 14, x: 32.5, y: 50.7, type: "NORMAL", wordLimit: 7 },
  { id: 15, x: 23.5, y: 49.9, type: "NORMAL", wordLimit: 5 },
  { id: 16, x: 17.0, y: 41.7, type: "NORMAL", wordLimit: 8 },
  { id: 17, x: 18.4, y: 29.1, type: "NORMAL", wordLimit: 6 },
  { id: 18, x: 26.4, y: 22.3, type: "NORMAL", wordLimit: 5 },
  { id: 19, x: 35.2, y: 21.6, type: "NORMAL", wordLimit: 6 },
  { id: 20, x: 44.3, y: 22.9, type: "NORMAL", wordLimit: 7 },
  { id: 21, x: 53.0, y: 24.8, type: "NORMAL", wordLimit: 5 },
  { id: 22, x: 62.0, y: 26.1, type: "NORMAL", wordLimit: 8 },
  { id: 23, x: 71.1, y: 25.8, type: "NORMAL", wordLimit: 6 },
  { id: 24, x: 81.7, y: 23.1, type: "FINISH", wordLimit: 6 },
];;

export const MAPS_CATALOG = [
  {
    id: "klasyczna",
    name: "Klasyczna",
    subtitle: "25 dużych, wypukłych pól 2.5D",
    assetBase: "/assets/klasyczna",
    bgFill: "#F2E3B6",
    badgeWidthPct: 5.5,
    pawnWidthPct: 6.2,
    premium: false,
    defaultTiles: KLASYCZNA_TILES,
  },
  {
    id: "nowa_wkrotce",
    name: "Nowa mapa (wkrótce)",
    subtitle: "Planowana kolejna plansza z dużymi polami",
    assetBase: "/assets/klasyczna",
    bgFill: "#F2E3B6",
    badgeWidthPct: 5.5,
    pawnWidthPct: 6.2,
    premium: true,
    defaultTiles: KLASYCZNA_TILES,
  },
];

export function getMapById(mapId) {
  return MAPS_CATALOG.find((m) => m.id === mapId) || MAPS_CATALOG[0];
}

export function loadSavedTilesForMap(mapId) {
  const mapDef = getMapById(mapId);
  try {
    const rawV3 = localStorage.getItem(`dopasowani_map_${mapDef.id}_v3`);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      if (Array.isArray(parsed) && parsed.length >= 2) return parsed;
    }

    // Przenieś automatycznie Twoją dokładną kalibrację 25 pól z poprzedniej wersji edytora
    if (mapDef.id === "klasyczna") {
      const legacy = localStorage.getItem("dopasowani_map_klasyczna");
      if (legacy) {
        const parsedLegacy = JSON.parse(legacy);
        if (Array.isArray(parsedLegacy) && parsedLegacy.length === 25) {
          localStorage.setItem("dopasowani_map_klasyczna_v3", JSON.stringify(parsedLegacy));
          return parsedLegacy;
        }
      }
    }
  } catch {
    // fallback do domyślnych
  }
  return mapDef.defaultTiles;
}

export const DEFAULT_TILES = KLASYCZNA_TILES;

// --- 300 SŁÓW PODZIELONYCH NA 10 KATEGORII ---
export const WORD_BY_CATEGORY = {
  dom: [
    "REMONT", "KUCHNIA", "PRACA", "BIURO", "KOMINEK", "PIŻAMA", "SEN", "BUDZIK", "WEEKEND",
    "ŁAZIENKA", "SYPIALNIA", "BALKON", "STRYCH", "PIWNICA", "GARAŻ", "OGRÓD", "PRZEPROWADZKA", "SPRZĄTANIE", "PRANIE",
    "FRYZJER", "PRZEZIĘBIENIE", "SĄSIEDZI", "KŁÓTNIA", "RANDKA", "NIEMOWLĘ", "NOC", "EMERYTURA", "NASTOLATEK", "WYPŁATA",
  ],
  miejsca: [
    "WAKACJE", "SZKOŁA", "ZOO", "SZPITAL", "RESTAURACJA", "LOTNISKO", "WARSZAWA", "BAŁTYK", "BIWAK", "PODRÓŻ",
    "BIBLIOTEKA", "STUDIA", "EGZAMIN", "URLOP", "SUPERMARKET", "GALERIA HANDLOWA", "JARMARK", "TARG", "PIEKARNIA", "LODZIARNIA", "SKLEP",
    "HOTEL", "WIEŚ", "APTEKA", "BANK", "POCZTA", "KOŚCIÓŁ", "CMENTARZ", "WIĘZIENIE", "SĄD", "POLICJA",
    "STRAŻ POŻARNA", "STACJA BENZYNOWA", "WARSZTAT", "PLAC ZABAW", "PARK", "STADION", "KRAKÓW", "ZAKOPANE", "PARYŻ", "EGIPT",
  ],
  jedzenie: [
    "PIZZA", "KAWA", "ŚNIADANIE", "GRILL", "OGNISKO", "OBIAD", "DESER", "CZEKOLADA", "BURGER", "SUSHI", "HERBATA",
    "PIEROGI", "SCHABOWY", "ROSÓŁ", "KEBAB", "FRYTKI", "NALEŚNIKI", "SPAGHETTI", "POPCORN", "SER", "BIGOS",
    "JABŁKO", "BANAN", "TRUSKAWKA", "CYTRYNA", "CZOSNEK", "CEBULA", "WINO", "PIWO", "KOLACJA", "PIKNIK",
  ],
  natura: [
    "LAS", "GÓRY", "PLAŻA", "WIOSNA", "JESIEŃ", "PIES", "KOT", "KOŃ", "DŻUNGLA", "SAHARA",
    "OCEAN", "WYSPA", "KSIĘŻYC", "MARS", "SŁOŃCE", "BURZA", "TĘCZA", "ZIMA",
    "LATO", "REKIN", "LEW", "NIEDŹWIEDŹ", "WILK", "SŁOŃ", "PINGWIN", "DELFIN", "WĄŻ", "PAJĄK",
    "KOMAR", "PSZCZOŁA", "KROWA", "KURA", "KACZKA", "WULKAN", "JASKINIA", "RZEKA", "JEZIORO", "TORNADO",
  ],
  rozrywka: [
    "SIŁOWNIA", "KINO", "PIŁKA NOŻNA", "CYRK", "BASEN", "AQUAPARK", "SAUNA", "TEATR", "KONCERT", "FESTIWAL",
    "MUZEUM", "NARTY", "SNOWBOARD", "ŁYŻWY", "BAŁWAN", "GRY WIDEO", "MUZYKA", "TANIEC", "ZDJĘCIE",
    "KOSZYKÓWKA", "SIATKÓWKA", "TENIS", "SZACHY", "BIEGANIE", "JOGA", "WĘDKARSTWO", "KAJAK", "JACHT", "KRĘGLE",
    "BILARD", "KARAOKE", "PLANSZÓWKI", "LEGO", "RYSOWANIE", "PUZZLE", "SZYCIE", "KSIĄŻKA", "KASYNO", "WESOŁE MIASTECZKO",
  ],
  popkultura: [
    "KOSMOS", "PIRACI",
    "WAMPIR", "ZOMBIE", "DUCH", "CZARODZIEJ", "SMOK", "RYCERZ", "KSIĘŻNICZKA", "SUPERBOHATER", "KOSMITA", "ROBOT",
    "DINOZAUR", "MUMIA", "WIKING", "NINJA", "KOWBOJ", "DETEKTYW", "SZPIEG", "ZŁODZIEJ", "BAJKA", "HORROR",
  ],
  swieta: [
    "WESELE", "BOŻE NARODZENIE", "IMPREZA", "WESELNE POPRAWINY", "DZIEŃ DZIECKA", "HALLOWEEN", "SYLWESTER", "DOMÓWKA", "PREZENT", "URODZINY",
    "WIELKANOC", "WALENTYNKI", "DZIEŃ KOBIET", "TŁUSTY CZWARTEK", "ANDRZEJKI", "MAJÓWKA", "PRIMA APRILIS", "DZIEŃ MATKI", "DZIEŃ BABCI", "STUDNIÓWKA",
    "MATURA", "KARNAWAŁ", "PARAPETÓWKA", "BABY SHOWER", "WIECZÓR KAWALERSKI", "ROCZNICA", "BLACK FRIDAY", "WYCIECZKA SZKOLNA", "KOLONIE", "CHRZCINY",
  ],
  technologia: [
    "SAMOCHÓD", "KOMPUTER", "POCIĄG", "ROWER", "STATEK", "SAMOLOT", "RAKIETA", "TELEFON", "TELEWIZOR",
    "MOTOCYKL", "HULAJNOGA", "AUTOBUS", "TRAMWAJ", "METRO", "TAKSÓWKA", "HELIKOPTER", "ŁÓDŹ PODWODNA", "BALON", "DRON",
    "LODÓWKA", "ODKURZACZ", "MIKROFALÓWKA", "ŻELAZKO", "PARASOL", "LUSTRO", "OKULARY", "ZEGAREK", "SŁUCHAWKI", "INTERNET",
  ],
  emocje: [
    "DENTYSTA", "INFLUENCER", "POLITYK", "SZTUCZNA INTELIGENCJA", "MIŁOŚĆ", "ZDRADA", "SEKRET", "PLOTKA", "SZCZĘŚCIE", "PECH",
    "MARZENIE", "NUDA", "STRES", "LENISTWO", "ZAZDROŚĆ", "KŁAMSTWO", "ZEMSTA", "MODA", "PIENIĄDZE", "SŁAWA",
  ],
  dwuznaczne: [
    "MAGAZYN",
    "ZAMEK", "KLUCZ", "PILOT", "MYSZ", "POKÓJ", "FALA", "MANDAT", "KORONA", "PĄCZEK", "BATERIA",
    "KARTA", "ŻURAW", "BLOK", "KOREK", "BOKS", "PŁYTA", "BAL", "SZPILKA", "ŁAWKA", "DYSK",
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

// --- BAZA HASEŁ: 300 SŁÓW (10 KATEGORII), 30 TABU, 12 OBRAZKÓW ---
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
  lastWordCategory = null
) {
  const used = toArray(usedIds);
  const usedCats = toArray(usedWordCategories);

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
  return false;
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
