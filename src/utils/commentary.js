const LINES = {
  zero: [
    "Czy wy się w ogóle znacie?!",
    "Każdy w swoją stronę… totalny rozjazd!",
    "Telepatia wyłączona. Proszę włożyć monetę.",
    "Pustka na łączach — zero wspólnych fal!",
  ],
  one: [
    "Jedno trafienie… skromnie, ale do przodu!",
    "Przynajmniej w jednym się zgadzacie!",
    "Mały krok dla drużyny, może większy następnym razem.",
  ],
  solid: [
    "Ładna synchronizacja! Widać, że nadajecie na tych samych falach.",
    "Solidne punkty — rywale zaczynają się pocić!",
    "Dobra robota! Prawie jak czytanie w myślach.",
  ],
  telepathy: [
    "Jeden mózg na spółkę! Ktoś tu założył podsłuch!",
    "Czysta telepatia! Sprawdźcie, czy nie piszą pod stołem!",
    "Absolutna miazga — idealne zgranie!",
  ],
  overshoot: [
    "Za mocno! Odbicie od samej mety!",
    "Przelecieli metę z rozpędu — trzeba wyhamować!",
    "Nadgorliwość nie popłaca! Dokładna liczba punktów, proszę!",
  ],
  trap: [
    "Auć! To bolało cały stół!",
    "Wpadli po uszy — rywale zacierają ręce!",
    "Krok w tył, dwa kroki w przód… może za chwilę!",
  ],
  shortcut: [
    "Ekspresowy skok! Kto ich teraz dogoni?!",
    "Most zdobyty! Zostawili rywali w kurzu!",
  ],
  battle: [
    "Wszyscy na ringu! Nikt nie bierze jeńców!",
    "Bitwa rozstrzygnięta — teraz zaczyna się prawdziwy wyścig!",
  ],
  warmup: [
    "Rozgrzewka zaliczona! Teraz gramy już na serio!",
    "Próba generalna za nami — od następnej tury ruszają pionki!",
  ],
  finalRound: [
    "Ktoś już stoi na Mecie! Pozostałe drużyny mają ostatnią szansę!",
    "Ostatnia kolejka — teraz liczy się każde skojarzenie!",
  ],
  vabanque_win: [
    "Nerwy ze stali! Va Banque dowiezione — stół bije brawo!",
    "Ryzyko się opłaciło! Potężny bonus wpada na konto!",
    "Kto nie ryzykuje, ten nie wygrywa — czyste złoto!",
  ],
  vabanque_fail: [
    "Wszystko albo nic… tym razem wyszło nic! Krok w tył!",
    "Va Banque nie pykło! Rywale właśnie otwierają szampana!",
    "Przeliczyli się! Cofka o jedno pole za brawurę!",
  ],
  trapdoor: [
    "KLAPA OTWARTA! Zjeżdżają prosto do lochów!",
    "Cofanie nie popłaca — zamek właśnie wciągnął kolejną ofiarę!",
    "Ktoś tu źle postawił krok do tyłu… zsuwnia nie bierze jeńców!",
  ],
  lever: [
    "Zgrzyt zębatek! Ktoś właśnie namieszał w planach całego stołu!",
    "Most przekręcony! Szlaki właśnie zmieniły bieg!",
  ],
  chaos: [
    "Skrzynia Chaosu przemówiła! Teraz wszystko się może zdarzyć!",
    "Czyste szaleństwo w zamku — tabela właśnie wywróciła się do góry nogami!",
  ],
  stairs_win: [
    "NIESAMOWITE! 5+ trafień na Bramie Schodów — wbiegają prosto pod Koronę!",
    "Królewski awans z Lochów! Cały stół w szoku!",
  ],
  turntable_shortcut: [
    "Zwrotnica otwiera drogę do Korony! Teraz już z górki!",
    "Most przekręcony na Skrót — rywale łapią się za głowy!",
  ],
  turntable_dungeon: [
    "Most zsuwa się w stronę Lochów! Uważajcie na czerwone zapadnie!",
    "Kierunek: Kratownica! Teraz liczą się stalowe nerwy!",
  ],
  duel_win: [
    "Czyste unikaty! Przeciwnik nie zgadł Twoich myśli!",
    "Sprytnie zagrane — zero litości w pojedynku 1v1!",
  ],
  duel_tie: [
    "Idziecie łeb w łeb! Prawie identyczne tempo!",
    "Zderzenie umysłów — pełny remis na mecie i dogrywka!",
  ],
  duel_collision: [
    "Zderzenie myśli! Obaj straciliście oczywiste skojarzenia!",
    "Za podobnie myślicie — punkty wyparowały w zderzeniach!",
  ],
  shield: [
    "Złota Tarcza uratowała im skórę! Ale fart!",
    "Pułapka odbija się od tarczy — dziś mają anielską ochronę!",
  ],
  win: [
    "Mistrzowie Telepatii wieczoru! Czapki z głów!",
    "Idealne wejście na Metę! Zgrany zespół nie do zatrzymania!",
  ],
};

function pick(arr, seed = 0) {
  if (!arr || arr.length === 0) return "";
  const idx = Math.abs(Math.floor(seed)) % arr.length;
  return arr[idx];
}

export function getRoundCommentary({ count = 0, moveType = "normal", seed = 0 }) {
  if (moveType === "warmup") return pick(LINES.warmup, seed);
  if (moveType === "finalRound") return pick(LINES.finalRound, seed);
  if (moveType === "overshoot") return pick(LINES.overshoot, seed);
  if (moveType === "trap") return pick(LINES.trap, seed);
  if (moveType === "shortcut") return pick(LINES.shortcut, seed);
  if (moveType === "battle") return pick(LINES.battle, seed);
  if (moveType === "vabanque_win") return pick(LINES.vabanque_win, seed);
  if (moveType === "vabanque_fail") return pick(LINES.vabanque_fail, seed);
  if (moveType === "trapdoor") return pick(LINES.trapdoor, seed);
  if (moveType === "lever") return pick(LINES.lever, seed);
  if (moveType === "chaos") return pick(LINES.chaos, seed);
  if (moveType === "stairs_win") return pick(LINES.stairs_win, seed);
  if (moveType === "turntable_shortcut") return pick(LINES.turntable_shortcut, seed);
  if (moveType === "turntable_dungeon") return pick(LINES.turntable_dungeon, seed);
  if (moveType === "duel_win") return pick(LINES.duel_win, seed);
  if (moveType === "duel_tie") return pick(LINES.duel_tie, seed);
  if (moveType === "duel_collision") return pick(LINES.duel_collision, seed);
  if (moveType === "shield") return pick(LINES.shield, seed);
  if (moveType === "win") return pick(LINES.win, seed);
  if (count <= 0) return pick(LINES.zero, seed);
  if (count === 1) return pick(LINES.one, seed);
  if (count >= 4) return pick(LINES.telepathy, seed);
  return pick(LINES.solid, seed);
}
