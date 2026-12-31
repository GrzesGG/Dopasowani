# Struktura projektu Dopasowani — Zamek Tajemnic 2.0 + 1v1 Zasłona i Strzał (v3.4)

## Najważniejsze funkcje
- **Tryb Drużynowy (4+ os., 2–3 os. w drużynie):**
  - `Klasyczna 2.5D` (28 pól) oraz `Zamek Tajemnic 2.0` (51 pól: Zwrotnica Mostu `🧭` #26, dwukierunkowa Brama Mostu `⇄` #34, 3 natychmiastowe Zapadnie `▼` #39/#44/#47, Brama Schodów `🪜5+` #40, przedostatnie pole `-2` #32).
  - Jeden stały Sędzia: zawsze gracz z drużyny **Niebieskiej** (`blue`).
  - Promocja `FREE_PRO_PROMO = true` w `src/utils/storage.js` (zmień na `false`, gdy podepniesz płatności).
- **Tryb Pojedynek 1v1 — Zasłona i Strzał (`duel_1v1`, 2 os.):**
  - Osobna mapa `KLASYCZNA_1V1_TILES` (28 pól bez `BATTLE` i `REVERSE`, limity 4–6 słów) — zwykła `KLASYCZNA_TILES` pozostaje bez zmian.
  - Asymetryczne role na zmianę: **🛡️ Nadawca** wpisuje skojarzenia do hasła; **🎯 Strzelec** zgaduje 1 „pewniaka” (na polu Tabu może też obstawić użycie słowa zakazanego).
  - Trafiony strzał = przechwyt (`+2` dla Strzelca, `+1` ekstra za zakład Tabu; Nadawca dostaje za pozostałe ważne słowa). Pudło = zasłona utrzymana (`validCount + 2` bonus za blef dla Nadawcy przy min. 1 ważnym słowie; Strzelec `0` lub `+2` za zakład Tabu). Na `FAST` punkty `×2`.
  - Modyfikatory Gospodarza pola (`SHORTCUT` +2, `TRAP` -2, `VA_BANQUE` +2/-1).
  - Sędzia: zawsze gracz **Niebieski** (`blue`).
  - Znacznik wersji `APP_VERSION` (`v3.4-imports-fix`) widoczny w prawym dolnym rogu na ekranach TV, telefonu, dołączania i startowym.
