# Struktura projektu Dopasowani — Zamek Tajemnic 2.0 + Pojedynek 1v1

## Najważniejsze funkcje
- **Tryb Drużynowy (4+ os., 2–3 os. w drużynie):**
  - `Klasyczna 2.5D` (28 pól) oraz `Zamek Tajemnic 2.0` (51 pól: Zwrotnica Mostu `🧭` #26, dwukierunkowa Brama Mostu `⇄` #34, 3 natychmiastowe Zapadnie `▼` #39/#44/#47, Brama Schodów `🪜5+` #40, przedostatnie pole `-2` #32 na czerwonym dywanie).
  - Jeden stały Sędzia: gracz z drużyny **Niebieskiej** (`blue`; gdy Niebiescy akurat grają — pierwszy gracz spoza aktywnej drużyny).
  - Globalna promocja `FREE_PRO_PROMO = true` w `src/utils/storage.js` (zmień na `false`, gdy podepniesz płatności).
- **Tryb Pojedynek 1v1 — Unikat (`duel_1v1`, 2 os.):**
  - Osobna mapa `KLASYCZNA_1V1_TILES` (28 pól bez `BATTLE` i `REVERSE`, limity 4–6 słów) — zwykła `KLASYCZNA_TILES` pozostaje bez zmian.
  - Wspólne słowo / synonim = `💥 Zderzenie (0 pkt)`. Każdy gracz idzie dokładnie o liczbę swoich unikatów (z odbiciem przy nadmiarze na Mecie).
  - Sędzia w 1v1: zawsze gracz **Niebieski** (`blue`) — na telefonie odrzuca sporne słowa lub łączy synonimy po ustaleniu na głos.
  - Licznik serii gier (`seriesWins`) widoczny na planszy, w Lobby i na ekranie zwycięzcy (zachowany przy rewanżu).
- **Baza haseł (`src/gameData.js`):** 400 słów w 10 kategoriach, 40 Tabu, 96 obrazków.
- **Czytelniejszy interfejs:**
  - Wolniejsza i dłuższa ruletka **Skrzyni Chaosu** (`ChaosRouletteModal.jsx`: ~2,8 s losowania, wynik 6,5 s z paskiem czasu i przyciskiem ręcznego zamknięcia).
  - Banery akcji na planszy oraz **Zwrotnica Mostu** przeniesione pod górną krawędź, żeby nie zasłaniały pionków ani mostu.
  - Animacja wejścia pionka na Metę (Koronę) przed przejściem na podium (`pendingWinnerTeamId`).
