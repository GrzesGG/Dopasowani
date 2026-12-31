import React, { useState } from "react";
import { Crown, X, Check, Sparkles, Lock, Wand2, KeyRound } from "lucide-react";
import { hasLocalBetaPro, setLocalBetaPro, FREE_PRO_PROMO } from "../utils/storage";
import { vibrate } from "../utils/sound";

const BETA_CODES = new Set(["DOPASOWANI-BETA", "ZAMEK-PRO", "TEST-PRO"]);

export default function ProModal({ isRealAdmin, playerHasPro, roomHasPro, onBetaChanged, onClose }) {
  const [betaOn, setBetaOn] = useState(() => hasLocalBetaPro());
  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState("");

  function handleActivateCode(e) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    if (BETA_CODES.has(clean)) {
      setLocalBetaPro(true);
      setBetaOn(true);
      vibrate([20, 30, 20]);
      setFeedback("Odblokowano testowy dostęp Beta PRO na tym urządzeniu!");
      onBetaChanged?.(true);
    } else {
      vibrate([40, 30, 40]);
      setFeedback("Nieprawidłowy kod. Wersja testowa działa z kodem: DOPASOWANI-BETA");
    }
  }

  function handleDisableBeta() {
    setLocalBetaPro(false);
    setBetaOn(false);
    setFeedback("Wyłączono testowy tryb Beta PRO na tym urządzeniu.");
    onBetaChanged?.(false);
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[92] bg-amber-950/70 backdrop-blur-sm flex items-center justify-center p-3.5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="game-card-3d rounded-3xl p-5 max-w-lg w-full space-y-4 my-auto text-amber-950"
      >
        <div className="flex items-start justify-between gap-2 border-b-2 border-amber-200 pb-2.5">
          <div>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-300 border border-amber-950 text-[10px] font-black uppercase tracking-wider">
              <Crown className="w-3 h-3" /> Dopasowani PRO
            </div>
            <h3 className="text-2xl font-display font-bold leading-tight mt-1">
              Odblokuj pełne show na imprezę!
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-amber-100 border-2 border-amber-950 hover:bg-amber-200 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {FREE_PRO_PROMO && (
          <div className="bg-gradient-to-r from-emerald-200 via-yellow-100 to-emerald-200 border-[3px] border-emerald-800 rounded-2xl p-3 text-center space-y-1 shadow-[0_3px_0_#065F46]">
            <div className="text-sm font-display font-bold text-emerald-950">
              🎉 PROMOCJA: Wersja PRO jest tymczasowo DARMOWA!
            </div>
            <p className="text-[11px] font-bold text-emerald-900 leading-snug">
              Wszyscy gracze mogą teraz bez opłat grać na <b>Zamku Tajemnic</b> i wybierać wszystkie{" "}
              <b>6 pionków PRO</b>. Poniżej widzisz docelowy cennik po zakończeniu otwartych testów.
            </p>
          </div>
        )}

        {/* Zasada współdzielenia pokoju */}
        <div className="bg-purple-100 border-2 border-purple-800 rounded-2xl p-3 text-xs font-bold text-purple-950 leading-snug">
          <b>Wspólna zabawa:</b> wystarczy, że <b>choć jedna osoba w pokoju</b> ma PRO, a wszyscy
          znajomi automatycznie grają razem na <b>Zamku Tajemnic</b>, wybierają <b>6 pionków PRO</b>{" "}
          i korzystają z nowych paczek haseł! Jedynie <b>własny pionek AI ze zdjęcia</b> (oraz
          prywatne pionki konta) zostają przypisane wyłącznie do konta właściciela.
        </div>

        {/* Dwa modele płatności */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-2xl border-[3px] border-amber-950 bg-white p-3.5 space-y-2 shadow-[0_4px_0_#78350F]">
            <div className="text-[11px] font-black uppercase text-amber-700">Na jedną domówkę</div>
            <div className="flex items-baseline gap-1">
              <span className="font-display font-bold text-3xl">9 zł</span>
              <span className="text-xs font-bold text-amber-800">/ 48 godz.</span>
            </div>
            <div className="text-[11px] font-bold text-amber-900/90 space-y-1">
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Bilet na Imprezę (BLIK)</div>
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Zamek Tajemnic + chaos</div>
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Paczki haseł PRO (Paczka 2)</div>
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> 6 pionków PRO dla całego stołu</div>
            </div>
          </div>

          <div className="rounded-2xl border-[3px] border-amber-950 bg-gradient-to-b from-amber-200 to-yellow-300 p-3.5 space-y-2 shadow-[0_4px_0_#78350F] relative">
            <span className="absolute -top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-purple-700 text-white text-[9px] font-black uppercase border border-amber-950">
              Najlepszy wybór
            </span>
            <div className="text-[11px] font-black uppercase text-amber-900">Jednorazowo</div>
            <div className="flex items-baseline gap-1">
              <span className="font-display font-bold text-3xl">34 zł</span>
              <span className="text-xs font-bold text-amber-900">na zawsze</span>
            </div>
            <div className="text-[11px] font-bold text-amber-950 space-y-1">
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-800 shrink-0" /> Zamek + 3 przyszłe mapy PRO</div>
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-800 shrink-0" /> Wszystkie paczki haseł + własne</div>
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-800 shrink-0" /> 6 pionków PRO dla stołu</div>
              <div className="flex items-center gap-1.5"><Wand2 className="w-3.5 h-3.5 text-purple-800 shrink-0" /> <b>3 próby pionka AI</b> (wkrótce!)</div>
            </div>
          </div>
        </div>

        <div className="bg-amber-50 border-2 border-amber-900/40 rounded-2xl p-2.5 text-[11px] font-bold text-amber-900 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <b>Generator Pionków AI ze zdjęcia</b> (wkrótce): w pakiecie PRO 3 próby z zapisem na
            stałe do konta, kolejne 3 próby za <b>5 zł</b>. Bramka płatności BLIK/Stripe dojdzie w
            kolejnej aktualizacji przed startem reklam.
          </span>
        </div>

        {/* Status PRO pokoju (gdy odblokował je inny gracz) */}
        {!FREE_PRO_PROMO && roomHasPro && !playerHasPro && !isRealAdmin && !betaOn && (
          <div className="bg-emerald-100 border-2 border-emerald-700 rounded-2xl p-2.5 text-center text-xs font-black text-emerald-950">
            ✓ Ktoś w tym pokoju ma PRO — Zamek Tajemnic i 6 pionków PRO są już odblokowane dla wszystkich!
          </div>
        )}

        {/* Status / Kod Beta */}
        {FREE_PRO_PROMO ? (
          <div className="bg-emerald-100 border-2 border-emerald-700 rounded-2xl p-3 text-center text-xs font-black text-emerald-950">
            ✓ Nie potrzebujesz żadnego kodu — przywileje PRO są obecnie włączone za darmo dla wszystkich graczy!
          </div>
        ) : isRealAdmin ? (
          <div className="bg-emerald-100 border-2 border-emerald-700 rounded-2xl p-3 text-center text-xs font-black text-emerald-950">
            ✓ Jesteś zalogowany jako Admin — automatycznie odblokowujesz Zamek i 6 pionków PRO dla całego pokoju (+ Twoje 2 prywatne pionki)!
          </div>
        ) : betaOn ? (
          <div className="bg-emerald-100 border-2 border-emerald-700 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs font-black text-emerald-950">
            <span>✓ Aktywny testowy dostęp Beta PRO (odblokowuje cały pokój!)</span>
            <button
              type="button"
              onClick={handleDisableBeta}
              className="px-2.5 py-1 rounded-lg bg-white border border-emerald-900 text-[11px]"
            >
              Wyłącz
            </button>
          </div>
        ) : (
          <form onSubmit={handleActivateCode} className="space-y-1.5">
            <div className="text-[11px] font-black uppercase text-amber-900 flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" /> Masz kod dostępu Beta (testy / demo)?
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="np. DOPASOWANI-BETA"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-amber-950 font-bold text-xs uppercase outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-amber-400 btn-3d-sm font-black text-xs shrink-0"
              >
                Aktywuj
              </button>
            </div>
          </form>
        )}

        {feedback && (
          <div className="text-xs font-black text-center px-3 py-1.5 rounded-xl bg-amber-200 border border-amber-900">
            {feedback}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[10px] font-bold text-amber-800 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Płatności online w przygotowaniu (Paczka 3)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-amber-950 text-white font-black text-xs"
          >
            Zamknij
          </button>
        </div>
      </div>
    </div>
  );
}
