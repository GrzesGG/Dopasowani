import React from "react";
import { ref, update } from "firebase/database";
import { X, Send, AlertTriangle, FastForward, Pause, Play, CheckCircle2, Unlock } from "lucide-react";
import { db } from "../../firebase";
import { isWordForbidden, getTeamDisplayName } from "../../gameData";
import { vibrate } from "../../utils/sound";
import { PromptMiniCard, ReactionSenderBar } from "../CommonUI";

export default function PhoneInputView({
  room,
  roomCode,
  playerId,
  me,
  currentTurn,
  isActivePlayer,
  wordLimit,
  forbidden,
  myWords,
  myGuess,
  secondsLeft,
  totalRoundSec,
  inputWord,
  setInputWord,
  shotWord = "",
  setShotWord,
  tabooCall = false,
  onToggleTabooCall,
  onSubmitShot,
  onUnlockShot,
  inputError,
  inputRef,
  wordListRef,
  isClairvoyantVip,
  reactionCooldown,
  onSendReaction,
  onSubmitWord,
  onRemoveWord,
  onToggleDoneTyping,
  onTogglePause,
  onForceEndRound,
  onReturnToLobby,
}) {
  const timerPct =
    totalRoundSec > 0 ? Math.max(0, Math.min(100, (secondsLeft / totalRoundSec) * 100)) : 0;
  const timerCritical = !room.paused && secondsLeft <= 5 && secondsLeft > 0;
  const timerUrgent = !room.paused && secondsLeft <= 10 && secondsLeft > 0;
  const barColor = timerCritical
    ? "bg-red-500"
    : timerUrgent
    ? "bg-orange-500"
    : "bg-emerald-500";

  const showPromptHere = !!room.settings?.showPromptOnPhones && !!currentTurn.prompt;
  const isLocked = !!me.doneTyping || myWords.length >= wordLimit;
  const isVaBanque = currentTurn.tileType === "VA_BANQUE" || !!currentTurn.vaBanqueActive;
  const activeTeamName = currentTurn.teamId
    ? getTeamDisplayName(currentTurn.teamId, room.teams?.[currentTurn.teamId], room.players)
    : "";

  if (!isActivePlayer) {
    return (
      <div className="game-card-3d rounded-3xl p-4 text-center my-auto space-y-3.5">
        <div className="space-y-1">
          <div className="text-5xl font-display font-bold">
            {room.paused ? "PAUZA" : `0:${String(secondsLeft).padStart(2, "0")}`}
          </div>
          <div className="w-full h-2.5 rounded-full bg-amber-950/15 border border-amber-950 overflow-hidden">
            <div style={{ width: `${timerPct}%` }} className={`h-full transition-all duration-300 ${barColor}`} />
          </div>
        </div>

        <p className="font-bold text-sm">
          {room.phase === "ALL_BATTLE" ? (
            <>Trwa <b>BITWA WSZYSTKICH</b> — wszystkie drużyny wpisują skojarzenia!</>
          ) : (
            <>
              Drużyna <b>{activeTeamName}</b> wpisuje {wordLimit} skojarzeń…
            </>
          )}
        </p>

        {isVaBanque && (
          <div className="inline-block px-3 py-1 rounded-xl bg-yellow-300 border-2 border-amber-950 text-xs font-black">
            VA BANQUE! Cel: min. {currentTurn.vaBanqueTarget || 4} trafienia (+2 / -1)
          </div>
        )}

        {showPromptHere && (
          <div className="flex justify-center">
            <PromptMiniCard
              prompt={currentTurn.prompt}
              tileType={currentTurn.tileType}
              compact
              hideImageLabel
            />
          </div>
        )}

        {room.phase !== "ALL_BATTLE" && !currentTurn.isWarmup && (
          <div className="bg-amber-50 border-2 border-amber-900 rounded-2xl p-3 space-y-2">
            <div className="text-xs font-black uppercase text-amber-800">
              🔮 Jasnowidz — ile trafią?
            </div>
            <div className="grid grid-cols-3 gap-2">
              {["0-1", "2-3", "4+"].map((bucket) => (
                <button
                  key={bucket}
                  type="button"
                  onClick={() => {
                    vibrate(14);
                    update(ref(db, `rooms/${roomCode}/currentTurn/guesses`), { [playerId]: bucket });
                  }}
                  className={`py-2.5 rounded-xl btn-3d-sm font-black text-sm ${
                    myGuess === bucket ? "bg-emerald-400" : "bg-white"
                  }`}
                >
                  {bucket}
                </button>
              ))}
            </div>
          </div>
        )}

        <ReactionSenderBar
          onSend={onSendReaction}
          isVip={isClairvoyantVip}
          cooldown={reactionCooldown}
        />

        {me.isHost && (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="py-2.5 rounded-xl bg-amber-200 btn-3d-sm font-black text-xs flex items-center justify-center gap-1"
              >
                {room.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {room.paused ? "Wznów" : "Pauza"}
              </button>
              <button
                type="button"
                onClick={onForceEndRound}
                className="py-2.5 rounded-xl bg-orange-200 btn-3d-sm font-black text-xs flex items-center justify-center gap-1"
              >
                <FastForward className="w-3.5 h-3.5" /> Koniec czasu
              </button>
            </div>
            <button
              type="button"
              onClick={onReturnToLobby}
              className="w-full pt-0.5 text-xs font-bold text-amber-800 underline"
            >
              Wróć do Lobby
            </button>
          </div>
        )}
      </div>
    );
  }

  // === DEDYKOWANY EKRAN STRZELCA (1v1 „Zasłona i Strzał”) ===
  const isCoverShotShooter =
    room.phase === "DUEL_INPUT" &&
    currentTurn.duelVariant === "cover_shot" &&
    currentTurn.senderTeamId !== me.team;

  if (isCoverShotShooter) {
    const shotLocked = !!me.doneTyping;
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto py-1">
        <div className="game-card-3d rounded-3xl p-4 space-y-3 my-auto border-[3px] border-amber-950 bg-rose-50/95">
          <div className="space-y-1 text-center">
            <div className="inline-block px-3 py-0.5 rounded-full bg-rose-600 text-white border-2 border-amber-950 text-[11px] font-black uppercase">
              🎯 Twoja rola: STRZELEC
            </div>
            <div className="text-4xl font-display font-bold leading-none pt-1">
              {room.paused ? "PAUZA" : `0:${String(secondsLeft).padStart(2, "0")}`}
            </div>
            <div className="w-full h-2.5 rounded-full bg-amber-950/15 border border-amber-950 overflow-hidden">
              <div style={{ width: `${timerPct}%` }} className={`h-full transition-all duration-300 ${barColor}`} />
            </div>
          </div>

          {showPromptHere ? (
            <div className="flex justify-center">
              <PromptMiniCard
                prompt={currentTurn.prompt}
                tileType={currentTurn.tileType}
                compact
                hideImageLabel
              />
            </div>
          ) : (
            <div className="text-center text-xs font-bold text-amber-900 bg-white/80 border border-amber-900/30 rounded-xl py-1.5 px-2">
              Spójrz na hasło na ekranie TV!
            </div>
          )}

          {forbidden.length > 0 && !showPromptHere && (
            <div className="px-2.5 py-1 rounded-lg bg-red-100 border-2 border-red-600 text-red-950 text-[11px] font-black flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">ZAKAZANE: {forbidden.join(" · ")}</span>
            </div>
          )}

          <p className="text-xs font-bold text-amber-950 text-center leading-snug">
            Wpisz <b>1 „pewniaka”</b>, którego Twoim zdaniem wpisze rywal. Trafienie = <b>kradniesz +2 pkt!</b>
          </p>

          <input
            type="text"
            autoFocus={!shotLocked}
            disabled={room.paused || shotLocked}
            value={shotWord}
            onChange={(e) => setShotWord?.(e.target.value)}
            placeholder="Np. jedno oczywiste skojarzenie…"
            className="w-full px-3.5 py-3 rounded-2xl bg-white border-[3px] border-amber-950 font-bold text-base text-center disabled:opacity-70 focus:outline-none focus:bg-amber-50"
          />

          {currentTurn.tileType === "TABOO" && (
            <button
              type="button"
              disabled={room.paused || shotLocked}
              onClick={() => onToggleTabooCall?.()}
              className={`w-full py-2.5 px-3 rounded-xl border-2 border-amber-950 text-xs font-black transition disabled:opacity-60 ${
                tabooCall ? "bg-orange-500 text-white shadow-[0_2px_0_#78350F]" : "bg-white text-amber-950"
              }`}
            >
              {tabooCall ? "🚫 Zakład Tabu: WŁ. (+bonus jeśli rywal wpadnie!)" : "🚫 Obstaw: Nadawca użyje słowa Tabu (+bonus)"}
            </button>
          )}

          {shotLocked ? (
            <div className="space-y-2">
              <div className="px-3 py-2.5 rounded-2xl bg-emerald-200 border-2 border-emerald-800 text-center text-xs font-black text-emerald-950">
                ✓ Strzał oddany: „{shotWord || "—"}” — czekam na Nadawcę…
              </div>
              {secondsLeft > 0 && !room.paused && (
                <button
                  type="button"
                  onClick={() => onUnlockShot?.()}
                  className="w-full py-2 rounded-xl bg-white border-2 border-amber-950 text-xs font-black flex items-center justify-center gap-1"
                >
                  <Unlock className="w-3.5 h-3.5" /> Zmień strzał
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={room.paused || !shotWord.trim()}
              onClick={() => onSubmitShot?.()}
              className="w-full py-3.5 rounded-2xl bg-rose-500 text-white btn-3d font-display font-bold text-lg disabled:opacity-45"
            >
              🎯 ODDAJ STRZAŁ (Gotowe) ✓
            </button>
          )}

          {me.isHost && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onTogglePause}
                className="py-2 rounded-xl bg-amber-200 btn-3d-sm font-black text-xs flex items-center justify-center gap-1"
              >
                {room.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {room.paused ? "Wznów" : "Pauza"}
              </button>
              <button
                type="button"
                onClick={onForceEndRound}
                className="py-2 rounded-xl bg-orange-200 btn-3d-sm font-black text-xs flex items-center justify-center gap-1"
              >
                <FastForward className="w-3.5 h-3.5" /> Koniec czasu
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
      <div className="flex-1 min-h-0 game-panel rounded-2xl p-2.5 flex flex-col gap-1.5 overflow-hidden">
        {/* Górny pasek: Licznik słów + przycisk „Gotowe” (przeniesiony tu z dołu!) + Host + Czas */}
        <div className="shrink-0 space-y-1">
          <div className="flex justify-between items-center gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-black text-xs uppercase tracking-wide text-amber-900 shrink-0">
                Słowa {myWords.length}/{wordLimit}
              </span>
              {!room.paused && myWords.length < wordLimit && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onToggleDoneTyping}
                  className={`px-2 py-0.5 rounded-lg border-2 border-amber-950 font-black text-[11px] flex items-center gap-1 shrink-0 transition ${
                    me.doneTyping ? "bg-amber-200 text-amber-950" : "bg-emerald-300 text-emerald-950"
                  }`}
                  title={me.doneTyping ? "Odblokuj listę" : "Zablokuj swoją listę przed końcem czasu"}
                >
                  {me.doneTyping ? (
                    <>
                      <Unlock className="w-3 h-3" /> Odblokuj
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3 h-3" /> Gotowe
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {me.isHost && (
                <>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onTogglePause}
                    className="p-1 rounded-lg bg-amber-200 border border-amber-900"
                    title="Pauza / Wznów"
                  >
                    {room.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onForceEndRound}
                    className="p-1 rounded-lg bg-orange-200 border border-amber-900"
                    title="Zakończ czas (Host)"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <span
                className={`px-2.5 py-0.5 rounded-lg border-2 border-amber-950 font-display font-bold text-base leading-tight ${
                  room.paused
                    ? "bg-amber-300 text-amber-950"
                    : timerCritical
                    ? "bg-red-500 text-white animate-pulse"
                    : timerUrgent
                    ? "bg-orange-400 text-amber-950"
                    : "bg-amber-100"
                }`}
              >
                {room.paused ? "PAUZA" : `0:${String(secondsLeft).padStart(2, "0")}`}
              </span>
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-amber-950/15 border border-amber-950 overflow-hidden">
            <div
              style={{ width: `${timerPct}%` }}
              className={`h-full transition-all duration-300 ease-linear ${barColor}`}
            />
          </div>
        </div>

        {/* Podgląd hasła na telefonie — dla OBRAZKA bez podpisu tekstowego (hideImageLabel)! */}
        {showPromptHere && (
          <div className="shrink-0 flex justify-center">
            <PromptMiniCard
              prompt={currentTurn.prompt}
              tileType={currentTurn.tileType}
              compact
              hideImageLabel
            />
          </div>
        )}

        {room.phase === "DUEL_INPUT" && currentTurn.duelVariant === "cover_shot" && (
          <div className="shrink-0 px-2.5 py-1.5 rounded-xl bg-blue-900 text-amber-100 border-2 border-amber-300 text-[11px] font-black text-center">
            🛡️ NADAWCA: wpisz skojarzenia — unikaj oczywistego pewniaka, w który celuje rywal!
          </div>
        )}
        {currentTurn.roundTimeOverride === 20 && (
          <div className="shrink-0 px-2 py-0.5 rounded-lg bg-red-600 text-white border border-amber-950 text-[11px] font-black text-center animate-pulse">
            ⏱ SABOTAŻ ZEGARA (WSZYSCY)! Tylko 20 sekund!
          </div>
        )}
        {currentTurn.globalDoublePoints && (
          <div className="shrink-0 px-2 py-0.5 rounded-lg bg-yellow-300 text-amber-950 border border-amber-950 text-[11px] font-black text-center">
            🔥 PODWÓJNA STAWKA ×2 DLA WSZYSTKICH!
          </div>
        )}
        {currentTurn.tileType === "STAIRS_GATE" && (
          <div className="shrink-0 px-2 py-0.5 rounded-lg bg-amber-300 text-amber-950 border border-amber-950 text-[11px] font-black text-center">
            🪜 BRAMA SCHODÓW · Cel: min. 5 trafień → taras pod Koroną!
          </div>
        )}
        {currentTurn.tileType === "TURNTABLE" && (
          <div className="shrink-0 px-2 py-0.5 rounded-lg bg-cyan-200 text-cyan-950 border border-cyan-900 text-[11px] font-black text-center">
            🧭 O MOST · 4+ = Korona · 2–3 = 50/50 · 1 = Lochy
          </div>
        )}
        {currentTurn.doubleTaboo && (
          <div className="shrink-0 px-2 py-0.5 rounded-lg bg-orange-600 text-white border border-amber-950 text-[11px] font-black text-center">
            🚫 PODWÓJNE TABU! Uważaj na 4 zakazane słowa!
          </div>
        )}
        {isVaBanque && (
          <div className="shrink-0 px-2 py-0.5 rounded-lg bg-yellow-200 border border-amber-900 text-amber-950 text-[11px] font-black text-center">
            VA BANQUE · Cel: min. {currentTurn.vaBanqueTarget || 4} trafienia (+2 / -1)
          </div>
        )}

        {room.paused && (
          <div className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-300 border-2 border-amber-950 text-center text-xs font-black">
            Gra wstrzymana przez Hosta — poczekaj na wznowienie!
          </div>
        )}

        {forbidden.length > 0 && !showPromptHere && (
          <div className="shrink-0 px-2 py-1 rounded-lg bg-red-100 border-2 border-red-600 text-red-950 text-[11px] font-black flex items-center gap-1 leading-tight">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">ZAKAZANE: {forbidden.join(" · ")}</span>
          </div>
        )}

        {/* Siatka slotów słów */}
        <div
          ref={wordListRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid grid-cols-2 gap-1.5 content-start pr-0.5"
        >
          {Array.from({ length: wordLimit }).map((_, idx) => {
            const w = myWords[idx];
            const isForb = w && isWordForbidden(w, forbidden);
            return (
              <div
                key={idx}
                className={`px-2 py-1.5 rounded-xl border-2 font-bold text-[13px] leading-tight flex items-center justify-between gap-1 ${
                  isForb
                    ? "bg-red-200 border-red-700 text-red-950"
                    : w
                    ? "bg-emerald-100 border-emerald-700 text-amber-950 shadow-[0_2px_0_rgba(21,128,61,0.3)]"
                    : "bg-amber-50/90 border-amber-900/35 text-amber-900/45"
                }`}
              >
                <span className="truncate">
                  {idx + 1}. {w || "…"}
                </span>
                {w && secondsLeft > 0 && !room.paused && !me.doneTyping && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onRemoveWord(idx)}
                    className="p-0.5 rounded bg-white/90 hover:bg-red-300 shrink-0 text-amber-950"
                    title="Usuń słowo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Czysty pasek wpisywania — tylko pole tekstowe i Wyślij (zero przypadkowego kliknięcia „Gotowe”!) */}
      <div className="shrink-0 space-y-1">
        {inputError && (
          <div className="text-center text-[11px] font-black text-red-900 bg-red-100 border border-red-500 rounded-lg py-0.5">
            {inputError}
          </div>
        )}

        {me.doneTyping ? (
          <div className="flex items-center justify-between gap-2 bg-emerald-200 border-2 border-emerald-800 rounded-2xl px-3 py-2">
            <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> Lista zablokowana! Czekam na resztę…
            </span>
            <button
              type="button"
              onClick={onToggleDoneTyping}
              className="px-2.5 py-1 rounded-xl bg-white border-2 border-emerald-900 text-[11px] font-black flex items-center gap-1 shrink-0"
            >
              <Unlock className="w-3 h-3" /> Odblokuj
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmitWord} className="flex gap-1.5">
            <input
              ref={inputRef}
              type="text"
              autoFocus
              enterKeyHint="send"
              disabled={room.paused || isLocked}
              value={inputWord}
              onChange={(e) => setInputWord(e.target.value)}
              placeholder={
                room.paused
                  ? "Gra wstrzymana…"
                  : myWords.length >= wordLimit
                  ? `Komplet ${wordLimit} słów!`
                  : "Wpisz skojarzenie…"
              }
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl bg-white border-[3px] border-amber-950 font-bold text-base focus:outline-none focus:bg-amber-50"
            />
            <button
              type="submit"
              onMouseDown={(e) => e.preventDefault()}
              disabled={room.paused || isLocked || !inputWord.trim()}
              className="px-4 rounded-2xl bg-amber-400 btn-3d-sm font-black disabled:opacity-40 shrink-0"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
