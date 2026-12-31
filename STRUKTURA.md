# Struktura projektu Dopasowani — Zamek Tajemnic 2.0

## Nowości w Zamek Tajemnic 2.0
- `public/assets/zamek_tajemnic.jpg` — zaktualizowana plansza z wydłużonym stałym lewym pomostem, przedostatnim kamieniem na schodkach czerwonego dywanu i pełnym marginesem po prawej stronie Pętli Lochów.
- `src/components/TurntableRouletteModal.jsx` — animowana **Zwrotnica Mostu (`🧭`)**:
  - wejście z lewego pomostu zawsze otwarte;
  - `4+` trafienia = **100% Skrót do Korony**, `2–3` trafienia = **Ruletka 50/50** z fizycznym huśtaniem się mostu na planszy, `1` trafienie = **Pętla Lochów** (zatrzymanie dokładnie na `#26` daje w kolejnej turze rundę „O Most”).
- **Pętla Lochów (51 pól na całej planszy):**
  - dwukierunkowa **Brama Mostu (`⇄`, `#34`)** — wejście z mostu w Pętlę Lochów, a po obejściu kraty powrót prosto na Zwrotnicę `#26`;
  - **3 natychmiastowe Zapadnie (`▼`, `#39`, `#44`, `#47`)** — zatrzymanie się na dowolnej z nich od razu otwiera kratę i wrzuca zjeżdżalnią na pole `#2` (chroni tylko Złota Tarcza);
  - **Brama Schodów (`🪜5+`, `#40`)** — jedyne przejście schodami na górny taras pod Koronę (limit 8 słów, próg min. 5 trafień → awans na `#49`, 4 kroki od Korony; 0–4 trafień → dalszy ruch pętlą na Most).
- **Globalna Skrzynia Chaosu (`?`):** Sabotaż 20 s, Klątwa 4× Tabu oraz Podwójna Stawka ×2 działają na **wszystkie drużyny przez pełną kolejkę** z widocznym licznikiem na TV.
- **Przedostatnie pole na czerwonym dywanie (`#32`, `-2`)** — wyraźnie wyróżnione złoto-czerwoną poświatą + subtelne strzałki kierunkowe na mapie.
