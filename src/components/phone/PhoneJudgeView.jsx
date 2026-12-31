import React, { useState } from "react";
import { ref, update } from "firebase/database";
import { Unlink, RotateCcw, Link2, Sparkles, Check } from "lucide-react";
import { db } from "../../firebase";
import { toArray, isWordForbidden, findNearMatches } from "../../gameData";
import { getMatchedIndexSets, getPairDisplayLabel, computeDuelBreakdown, computeCoverShotBreakdown } from "../../utils/gameEngine";
import { vibrate } from "../../utils/sound";
import { PromptMiniCard, ReactionSenderBar } from "../CommonUI";

export default function PhoneJudgeView({
  mode, // "JUDGE" | "BATTLE_RESULT"
  roomCode,
  playersObj,
  me,
  currentTurn,
  isJudge,
  forbidden,
  judgeError,
  battleJudgeTeamId,
  setBattleJudgeTeamId,
  onLinkTwoWords,
  onAttachWordToPair,
  onRemovePair,
  onLinkBattleWords,
  onAttachBattleWordToPair,
  onRemoveBattlePair,
  onApproveJudge,
  onToggleDuelReject,
  onLinkDuelCollision,
  onRemoveDuelCollision,
  onApproveDuel,
  onToggleCoverReject,
  onSetCoverForceResult,
  onApplyBattleResults,
  isClairvoyantVip,
  reactionCooldown,
  onSendReaction,
  onReturnToLobby,
}) {
  // Uniwersalny wybór słowa: { pIdx, wIdx, word } (działa dla 2 oraz 3 graczy!)
  const [selected, setSelected] = useState(null);
  const [duelTool, setDuelTool] = useState("reject"); // "reject" | "collide"

  function renderColumnsGrid(cols, pairs, onLink, onAttach, onRemove, checkTaboo) {
    const matchedSets = getMatchedIndexSets(pairs, cols.length);
    const isThree = cols.length >= 3;
    const nearMatches = findNearMatches(
      cols.map((c) => toArray(c.words)),
      pairs,
      checkTaboo ? forbidden : []
    );
    const nearSets = Array.from({ length: cols.length }, () => new Set());
    nearMatches.forEach((nm) => {
      nearSets[nm.a.pIdx]?.add(nm.a.wIdx);
      nearSets[nm.b.pIdx]?.add(nm.b.wIdx);
    });

    function handleWordTap(pIdx, wIdx, word) {
      if (!selected) {
        vibrate(10);
        setSelected({ pIdx, wIdx, word });
        return;
      }
      if (selected.pIdx === pIdx && selected.wIdx === wIdx) {
        setSelected(null);
        return;
      }
      if (selected.pIdx === pIdx) {
        vibrate(10);
        setSelected({ pIdx, wIdx, word });
        return;
      }
      // Wybrano dwa słowa z różnych kolumn -> łączymy!
      onLink(selected, { pIdx, wIdx, word });
      setSelected(null);
    }

    return (
      <>
        {pairs.length > 0 && (
          <div className="space-y-1.5 max-h-28 overflow-y-auto">
            {pairs.map((pair, idx) => {
              const members = toArray(pair.members);
              const canAttachThird =
                isThree &&
                selected &&
                members.length === 2 &&
                !members.some((m) => m.pIdx === selected.pIdx);

              return (
                <div
                  key={pair.id || idx}
                  className="flex items-center justify-between gap-2 bg-emerald-200 border-2 border-emerald-800 px-3 py-1.5 rounded-xl text-xs font-black"
                >
                  <span className="truncate">
                    {getPairDisplayLabel(pair)}
                    {pair.isTrio ? " (3/3)" : ""}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {canAttachThird && (
                      <button
                        type="button"
                        onClick={() => {
                          onAttach(idx, selected);
                          setSelected(null);
                        }}
                        className="px-2 py-0.5 bg-amber-300 rounded-lg border border-amber-950 text-[10px] font-black flex items-center gap-0.5"
                        title="Dopnij 3. słowo do tej grupy (nadal 1 pkt)"
                      >
                        <Link2 className="w-3 h-3" /> +3/3
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemove(idx)}
                      className="p-1 bg-white rounded-lg border border-emerald-900"
                    >
                      <Unlink className="w-3.5 h-3.5 text-red-600" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {nearMatches.length > 0 && (
          <div className="bg-yellow-100 border-2 border-amber-600 rounded-2xl p-2 space-y-1.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-700" /> Prawie trafienie — połącz 1 kliknięciem:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {nearMatches.map((nm) => (
                <button
                  key={nm.id}
                  type="button"
                  onClick={() => {
                    onLink(nm.a, nm.b);
                    setSelected(null);
                  }}
                  className="px-2.5 py-1 rounded-xl bg-amber-300 border-2 border-amber-950 text-[11px] font-black text-amber-950 shadow-[0_2px_0_#78350F] flex items-center gap-1 active:translate-y-0.5"
                >
                  <span>{nm.label}</span>
                  <span className="px-1 py-0.2 rounded bg-emerald-400 border border-amber-950 text-[10px] flex items-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`grid gap-1.5 max-h-52 overflow-y-auto ${isThree ? "grid-cols-3" : "grid-cols-2"}`}>
          {cols.map((col, pIdx) => {
            const mSet = matchedSets[pIdx] || new Set();
            return (
              <div key={pIdx} className="space-y-1.5 min-w-0">
                <div className="text-[11px] font-black text-center truncate">{col.name}</div>
                {toArray(col.words).map((w, i) => {
                  const isForb = checkTaboo && isWordForbidden(w, forbidden);
                  const isMatched = mSet.has(i);
                  const isPicked = selected && selected.pIdx === pIdx && selected.wIdx === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={isMatched || isForb}
                      onClick={() => handleWordTap(pIdx, i, w)}
                      className={`w-full py-2 px-1.5 rounded-xl border-2 text-xs font-bold truncate ${
                        isForb
                          ? "bg-red-200 border-red-700 line-through opacity-75"
                          : isMatched
                          ? "bg-emerald-100 opacity-40"
                          : isPicked
                          ? "bg-amber-400 border-amber-950 shadow-[0_2px_0_#78350F]"
                          : nearSets[pIdx]?.has(i)
                          ? "bg-yellow-100 border-amber-600"
                          : "bg-white border-amber-900"
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </>
    );
  }



  if (mode === "DUEL_JUDGE" && currentTurn?.duelVariant === "cover_shot" && currentTurn?.coverShotState) {
    const cs = currentTurn.coverShotState;
    const hostTid = currentTurn.hostTeamId || currentTurn.teamId || "blue";
    const bd = computeCoverShotBreakdown(cs, forbidden, currentTurn.tileType, hostTid);
    const judgeName = playersObj[currentTurn.judgePlayerId]?.name || "Niebieski";

    return (
      <div className="game-card-3d rounded-3xl p-4 space-y-3 my-auto">
        <div className="flex justify-center">
          <PromptMiniCard prompt={currentTurn.prompt} tileType={currentTurn.tileType} compact />
        </div>

        <div className="text-center space-y-1">
          <div className="inline-block px-2.5 py-0.5 rounded-full bg-blue-200 border border-blue-900 text-blue-950 text-[10px] font-black">
            {isJudge ? "⚖ Jesteś Sędzią (Niebieski)" : `⚖ Sędzia (Niebieski): ${judgeName}`}
          </div>
          <div className="text-xs font-black uppercase text-amber-900">
            🛡️ Zasłona i Strzał — wynik rundy
          </div>
          <div className="text-sm font-bold text-amber-950">
            Strzał <b>{bd.shooter.name}</b>: „{bd.shotWord || "—"}” →{" "}
            <span className={bd.hit ? "text-rose-700 font-black" : "text-emerald-700 font-black"}>
              {bd.hit ? "TRAFIONY! 🎯" : bd.validCount > 0 ? "CHYBIONY (Zasłona) 🛡️" : "Brak ważnych słów"}
            </span>
          </div>
          {currentTurn.tileType === "TABOO" && bd.shooter.tabooCall && (
            <div className={`inline-block px-2.5 py-0.5 rounded-lg border text-[11px] font-black ${
              bd.tabooCallCorrect ? "bg-orange-200 border-orange-800 text-orange-950" : "bg-slate-100 border-slate-400 text-slate-700"
            }`}>
              {bd.tabooCallCorrect ? "🚫 Zakład Tabu: trafiony!" : "🚫 Zakład Tabu: pudło"}
            </div>
          )}
        </div>

        {(bd.bonusNoteSender || bd.bonusNoteShooter) && (
          <div className="flex flex-wrap justify-center gap-1.5 text-[11px] font-black">
            {bd.bonusNoteSender && (
              <span className="px-2 py-0.5 rounded-lg bg-amber-300 border border-amber-950">
                {bd.sender.name}: {bd.bonusNoteSender}
              </span>
            )}
            {bd.bonusNoteShooter && (
              <span className="px-2 py-0.5 rounded-lg bg-amber-300 border border-amber-950">
                {bd.shooter.name}: {bd.bonusNoteShooter}
              </span>
            )}
          </div>
        )}

        {isJudge ? (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => { vibrate(12); onSetCoverForceResult?.("auto"); }}
                className={`py-2 rounded-xl border-2 border-amber-950 text-[11px] font-black ${
                  bd.overrideMode === "auto" ? "bg-amber-300 text-amber-950" : "bg-white text-amber-900"
                }`}
              >
                Auto
              </button>
              <button
                type="button"
                onClick={() => { vibrate(12); onSetCoverForceResult?.("hit"); }}
                className={`py-2 rounded-xl border-2 border-amber-950 text-[11px] font-black ${
                  bd.overrideMode === "hit" ? "bg-rose-500 text-white" : "bg-white text-amber-950"
                }`}
              >
                🎯 Trafił
              </button>
              <button
                type="button"
                onClick={() => { vibrate(12); onSetCoverForceResult?.("miss"); }}
                className={`py-2 rounded-xl border-2 border-amber-950 text-[11px] font-black ${
                  bd.overrideMode === "miss" ? "bg-emerald-400 text-amber-950" : "bg-white text-amber-950"
                }`}
              >
                🛡️ Pudło
              </button>
            </div>

            <div className="text-[10px] font-bold text-center text-amber-800">
              Kliknij słowo Nadawcy, aby odrzucić bzdurę / przywrócić:
            </div>

            <div className="space-y-1 max-h-44 overflow-y-auto">
              {bd.senderWords.length === 0 ? (
                <div className="text-xs font-bold text-amber-800/60 italic py-3 text-center">
                  Brak wpisanych słów Nadawcy
                </div>
              ) : (
                bd.senderWords.map((w, idx) => {
                  const st = bd.statuses[idx];
                  const isHitWord = bd.hit && bd.hitWordIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={st === "taboo"}
                      onClick={() => { vibrate(12); onToggleCoverReject?.(idx); }}
                      className={`w-full px-3 py-1.5 rounded-xl border-2 text-xs font-bold flex justify-between items-center gap-2 ${
                        isHitWord
                          ? "bg-rose-200 border-rose-700 text-rose-950"
                          : st === "rejected"
                          ? "bg-slate-200 border-slate-500 text-slate-600 line-through"
                          : st === "taboo"
                          ? "bg-orange-200 border-orange-700 text-orange-950 line-through opacity-80"
                          : "bg-emerald-100 border-emerald-700 text-emerald-950"
                      }`}
                    >
                      <span className="truncate">{idx + 1}. {w}</span>
                      <span className="shrink-0 no-underline text-[10px] font-black">
                        {isHitWord ? "🎯 TRAF" : st === "rejected" ? "✗ 0" : st === "taboo" ? "TABU" : "✓"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <button
              type="button"
              onClick={onApproveDuel}
              className="w-full py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-base leading-tight"
            >
              ZATWIERDŹ ({bd.sender.name}: {bd.senderDelta >= 0 ? `+${bd.senderDelta}` : bd.senderDelta} · {bd.shooter.name}: {bd.shooterDelta >= 0 ? `+${bd.shooterDelta}` : bd.shooterDelta}) →
            </button>
          </>
        ) : (
          <div className="text-center py-3 space-y-2">
            <p className="text-xs font-bold text-amber-800 leading-snug">
              Spójrzcie na ekran TV i ustalcie razem na głos. <b>{judgeName} (Niebieski ⚖)</b> zatwierdza wynik i rusza pionki!
            </p>
            <div className="flex justify-center gap-2 text-xs font-black">
              <span className="px-3 py-1 rounded-xl bg-blue-100 border border-blue-700 text-blue-950">
                {bd.sender.name}: {bd.senderDelta >= 0 ? `+${bd.senderDelta}` : bd.senderDelta}
              </span>
              <span className="px-3 py-1 rounded-xl bg-rose-100 border border-rose-700 text-rose-950">
                {bd.shooter.name}: {bd.shooterDelta >= 0 ? `+${bd.shooterDelta}` : bd.shooterDelta}
              </span>
            </div>
          </div>
        )}

        {me.isHost && (
          <button
            type="button"
            onClick={onReturnToLobby}
            className="w-full text-xs font-bold text-amber-800 underline flex items-center justify-center gap-1 pt-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Wróć do Lobby
          </button>
        )}
      </div>
    );
  }

  if (mode === "DUEL_JUDGE") {
    const ds = currentTurn.duelState || {};
    const hostTid = currentTurn.hostTeamId || currentTurn.teamId || "blue";
    const bd = computeDuelBreakdown(ds, forbidden, currentTurn.tileType, hostTid);
    const { playerA, playerB, statA, statB, deltaA, deltaB, bonusNoteA, bonusNoteB } = bd;
    const cols = [playerA, playerB];
    const collisions = toArray(ds.collisions);
    const nearMatches = findNearMatches(
      [toArray(playerA.words), toArray(playerB.words)],
      collisions,
      forbidden
    );
    const judgeName = playersObj[currentTurn.judgePlayerId]?.name || playerA.name || "Niebieski";

    function handleDuelTap(pIdx, wIdx, word, st) {
      if (st === "taboo") return;
      if (duelTool === "reject") {
        if (st === "collision") return;
        vibrate(14);
        onToggleDuelReject?.(pIdx, wIdx);
        return;
      }
      // Tryb "collide": połącz 2 słowa z różnych kolumn jako synonim (zderzenie = 0 pkt)
      if (st === "rejected") return;
      if (!selected) {
        vibrate(10);
        setSelected({ pIdx, wIdx, word });
        return;
      }
      if (selected.pIdx === pIdx && selected.wIdx === wIdx) {
        setSelected(null);
        return;
      }
      if (selected.pIdx === pIdx) {
        setSelected({ pIdx, wIdx, word });
        return;
      }
      vibrate(18);
      onLinkDuelCollision?.(selected, { pIdx, wIdx, word });
      setSelected(null);
    }

    return (
      <div className="game-card-3d rounded-3xl p-4 space-y-3 my-auto">
        <div className="flex justify-center">
          <PromptMiniCard prompt={currentTurn.prompt} tileType={currentTurn.tileType} compact />
        </div>

        {/* Prosta legenda kolorów */}
        <div className="flex flex-wrap justify-center gap-1 text-[10px] font-black">
          <span className="px-2 py-0.5 rounded-full bg-emerald-200 border border-emerald-800 text-emerald-950">🟩 +1 Unikat</span>
          <span className="px-2 py-0.5 rounded-full bg-red-200 border border-red-800 text-red-950">🟥 Zderzenie 0</span>
          <span className="px-2 py-0.5 rounded-full bg-slate-200 border border-slate-500 text-slate-800">⬜ Odrzucone 0</span>
        </div>

        {isJudge ? (
          <>
            <div className="text-center space-y-0.5">
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-blue-200 border border-blue-900 text-blue-950 text-[10px] font-black">
                ⚖ Jesteś Sędzią (Niebieski)
              </div>
              <p className="text-[11px] font-bold text-amber-800 leading-snug">
                Ustalcie razem na głos: zielone = <b>zaliczone</b>. Kliknij tylko błędne słowa lub połącz synonimy!
              </p>
            </div>

            {/* Przełącznik 1 klik: Odrzuć bzdurę vs Połącz zderzenie */}
            <div className="grid grid-cols-2 gap-1.5 bg-amber-100 p-1 rounded-2xl border-2 border-amber-900/40">
              <button
                type="button"
                onClick={() => {
                  setDuelTool("reject");
                  setSelected(null);
                  vibrate(10);
                }}
                className={`py-1.5 rounded-xl text-[11px] font-black transition ${
                  duelTool === "reject"
                    ? "bg-slate-700 text-white border-2 border-amber-950"
                    : "text-amber-900"
                }`}
              >
                ✗ Odrzuć / Przywróć
              </button>
              <button
                type="button"
                onClick={() => {
                  setDuelTool("collide");
                  setSelected(null);
                  vibrate(10);
                }}
                className={`py-1.5 rounded-xl text-[11px] font-black transition ${
                  duelTool === "collide"
                    ? "bg-red-500 text-white border-2 border-amber-950"
                    : "text-amber-900"
                }`}
              >
                💥 Połącz zderzenie
              </button>
            </div>

            {/* Ręczne / wykryte zderzenia — można odpiąć jeśli automat się pomylił */}
            {collisions.length > 0 && (
              <div className="space-y-1 max-h-20 overflow-y-auto">
                {collisions.map((pair, idx) => (
                  <div
                    key={pair.id || idx}
                    className="flex items-center justify-between gap-2 bg-red-100 border-2 border-red-700 px-2.5 py-1 rounded-xl text-[11px] font-black text-red-950"
                  >
                    <span className="truncate">💥 {getPairDisplayLabel(pair)}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveDuelCollision?.(idx)}
                      className="p-0.5 bg-white rounded border border-red-800"
                      title="Cofnij zderzenie (zwróć punkty)"
                    >
                      <Unlink className="w-3 h-3 text-red-700" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Podpowiedzi prawie identycznych słów */}
            {nearMatches.length > 0 && (
              <div className="bg-yellow-100 border-2 border-amber-600 rounded-2xl p-2 space-y-1">
                <div className="text-[10px] font-black uppercase text-amber-900">
                  Prawie takie same — oznacz jako zderzenie:
                </div>
                <div className="flex flex-wrap gap-1">
                  {nearMatches.map((nm) => (
                    <button
                      key={nm.id}
                      type="button"
                      onClick={() => onLinkDuelCollision?.(nm.a, nm.b)}
                      className="px-2 py-0.5 rounded-lg bg-red-200 border border-red-800 text-[10px] font-black text-red-950"
                    >
                      💥 {nm.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 2 kolumny słów */}
            <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto">
              {[0, 1].map((pIdx) => {
                const col = cols[pIdx];
                const stat = pIdx === 0 ? statA : statB;
                const d = pIdx === 0 ? deltaA : deltaB;
                const note = pIdx === 0 ? bonusNoteA : bonusNoteB;
                return (
                  <div key={pIdx} className="space-y-1 min-w-0">
                    <div
                      className={`text-[11px] font-black text-center px-1.5 py-0.5 rounded-lg border truncate ${
                        pIdx === 0
                          ? "bg-blue-100 border-blue-700 text-blue-950"
                          : "bg-red-100 border-red-700 text-red-950"
                      }`}
                    >
                      {col.name}: {d >= 0 ? `+${d}` : d} {note ? `(${note})` : ""}
                    </div>
                    {toArray(col.words).map((w, wIdx) => {
                      const st = stat.statuses[wIdx];
                      const isPicked = selected && selected.pIdx === pIdx && selected.wIdx === wIdx;
                      const cls = isPicked
                        ? "bg-amber-400 border-amber-950 text-amber-950"
                        : st === "unique"
                        ? "bg-emerald-200 border-emerald-700 text-emerald-950"
                        : st === "collision"
                        ? "bg-red-200 border-red-700 text-red-950 line-through opacity-80"
                        : st === "taboo"
                        ? "bg-orange-200 border-orange-700 text-orange-950 line-through opacity-75"
                        : "bg-slate-200 border-slate-500 text-slate-600 line-through";
                      return (
                        <button
                          key={wIdx}
                          type="button"
                          onClick={() => handleDuelTap(pIdx, wIdx, w, st)}
                          className={`w-full py-2 px-1.5 rounded-xl border-2 text-xs font-bold flex items-center justify-between gap-1 ${cls}`}
                        >
                          <span className="truncate">{w}</span>
                          <span className="text-[10px] font-black shrink-0 no-underline">
                            {st === "unique" ? "+1" : st === "collision" ? "💥" : st === "taboo" ? "T" : "✗"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onApproveDuel}
              className="w-full py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-base leading-tight"
            >
              ZATWIERDŹ ({deltaA >= 0 ? `+${deltaA}` : deltaA} : {deltaB >= 0 ? `+${deltaB}` : deltaB}) → RUSZ PIONKI
            </button>
          </>
        ) : (
          <div className="text-center py-4 space-y-2.5">
            <h2 className="text-xl font-display font-bold">Ustalcie wynik razem!</h2>
            <p className="text-sm font-bold text-amber-800">
              Spójrzcie na ekran TV. <b>{judgeName} (Niebieski ⚖)</b> może odrzucić bezsensowne słowa i zatwierdza ruch obu pionków!
            </p>
            <div className="flex justify-center gap-2 text-xs font-black">
              <span className="px-3 py-1 rounded-xl bg-blue-100 border border-blue-700 text-blue-950">
                {playerA.name}: {deltaA >= 0 ? `+${deltaA}` : deltaA}
              </span>
              <span className="px-3 py-1 rounded-xl bg-red-100 border border-red-700 text-red-950">
                {playerB.name}: {deltaB >= 0 ? `+${deltaB}` : deltaB}
              </span>
            </div>
          </div>
        )}

        {me.isHost && (
          <button
            type="button"
            onClick={onReturnToLobby}
            className="w-full text-xs font-bold text-amber-800 underline flex items-center justify-center gap-1 pt-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Wróć do Lobby
          </button>
        )}
      </div>
    );
  }

  if (mode === "BATTLE_RESULT") {
    const results = currentTurn.battleResults || {};
    const teamIds = Object.keys(results);
    const activeTid =
      battleJudgeTeamId && results[battleJudgeTeamId]
        ? battleJudgeTeamId
        : currentTurn.activeBattleTeamId && results[currentTurn.activeBattleTeamId]
        ? currentTurn.activeBattleTeamId
        : teamIds[0];
    const curRes = activeTid ? results[activeTid] : null;
    const cols = curRes
      ? toArray(curRes.players).length > 0
        ? toArray(curRes.players)
        : [
            { name: curRes.playerAName, words: toArray(curRes.wordsA) },
            { name: curRes.playerBName, words: toArray(curRes.wordsB) },
          ]
      : [];
    const pairs = toArray(curRes?.matchedPairs);

    function selectBattleTeam(tid) {
      vibrate(14);
      setBattleJudgeTeamId(tid);
      setSelected(null);
      update(ref(db, `rooms/${roomCode}/currentTurn`), { activeBattleTeamId: tid }).catch(() => {});
    }

    return (
      <div className="game-card-3d rounded-3xl p-4 space-y-3 my-auto">
        <div className="flex justify-center">
          <PromptMiniCard prompt={currentTurn.prompt} tileType={currentTurn.tileType} compact />
        </div>

        {isJudge ? (
          <>
            <div className="text-center">
              <h2 className="text-xl font-display font-bold">Sędziowanie Bitwy</h2>
              <p className="text-xs font-bold text-amber-800">
                Wybierz drużynę (podświetli się na TV!) i zepnij ewentualne synonimy.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 justify-center">
              {teamIds.map((tid) => {
                const r = results[tid];
                const cnt = toArray(r.matchedPairs).length;
                const isSel = tid === activeTid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => selectBattleTeam(tid)}
                    style={{
                      backgroundColor: isSel ? r.color : "#FEF3C7",
                      color: isSel ? "#FFFFFF" : "#451A03",
                    }}
                    className={`px-3 py-1.5 rounded-xl border-2 border-amber-950 font-black text-xs transition ${
                      isSel ? "shadow-[0_3px_0_#78350F] -translate-y-0.5" : ""
                    }`}
                  >
                    {r.name} ({cnt})
                  </button>
                );
              })}
            </div>

            {curRes &&
              renderColumnsGrid(
                cols,
                pairs,
                (a, b) => onLinkBattleWords(activeTid, a, b),
                (pIdx, item) => onAttachBattleWordToPair(activeTid, pIdx, item),
                (idx) => onRemoveBattlePair(activeTid, idx),
                false
              )}

            <button
              type="button"
              onClick={onApplyBattleResults}
              className="w-full py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-lg"
            >
              ZATWIERDŹ WYNIKI BITWY →
            </button>
          </>
        ) : (
          <div className="text-center py-4 space-y-2">
            <h2 className="text-xl font-display font-bold">Weryfikacja Bitwy Wszystkich…</h2>
            <p className="text-sm font-bold text-amber-800">
              Sędzia ({playersObj[currentTurn.judgePlayerId]?.name || "Host"}) sprawdza wspólne
              słowa wszystkich drużyn. Patrz na TV!
            </p>
            <div className="pt-2">
              <ReactionSenderBar
                onSend={onSendReaction}
                isVip={isClairvoyantVip}
                cooldown={reactionCooldown}
              />
            </div>
          </div>
        )}

        {me.isHost && (
          <div className="pt-2 border-t border-amber-300 space-y-2 text-xs">
            {Object.keys(playersObj).length > 1 && (
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-900">Zmień Sędziego:</span>
                <select
                  value={currentTurn.judgePlayerId || ""}
                  onChange={(e) =>
                    update(ref(db, `rooms/${roomCode}/currentTurn`), {
                      judgePlayerId: e.target.value,
                    })
                  }
                  className="bg-white border-2 border-amber-900 rounded-lg px-2 py-1 font-bold"
                >
                  {Object.entries(playersObj).map(([pid, p]) => (
                    <option key={pid} value={pid}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button
              type="button"
              onClick={onReturnToLobby}
              className="w-full text-xs font-bold text-amber-800 underline flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Wróć do Lobby
            </button>
          </div>
        )}
      </div>
    );
  }

  // Standard JUDGE view (2 lub 3 graczy)
  const activeIds = toArray(currentTurn.activePlayerIds);
  const cols =
    activeIds.length <= 1
      ? [
          {
            name: playersObj[activeIds[0]]?.name || "Gracz 1",
            words: toArray(playersObj[activeIds[0]]?.words),
          },
          { name: "Bot", words: toArray(currentTurn.soloMockWordsB) },
        ]
      : activeIds.map((pid) => ({
          name: playersObj[pid]?.name || "Gracz",
          words: toArray(playersObj[pid]?.words),
        }));
  const pairs = toArray(currentTurn.matchedPairs);

  return (
    <div className="game-card-3d rounded-3xl p-4 space-y-3 my-auto">
      <div className="flex justify-center">
        <PromptMiniCard prompt={currentTurn.prompt} tileType={currentTurn.tileType} compact />
      </div>

      {isJudge ? (
        <>
          <div className="text-center">
            <h2 className="text-xl font-display font-bold">⚖ Panel Sędziego</h2>
            <p className="text-xs font-bold text-amber-800">
              Kliknij dwa pasujące słowa z różnych kolumn, aby je spiąć.
            </p>
          </div>

          {judgeError && (
            <div className="bg-red-200 border-2 border-red-700 text-red-950 text-xs font-black p-2 rounded-xl text-center">
              {judgeError}
            </div>
          )}

          {renderColumnsGrid(
            cols,
            pairs,
            onLinkTwoWords,
            onAttachWordToPair,
            onRemovePair,
            true
          )}

          <button
            type="button"
            onClick={onApproveJudge}
            className="w-full py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-xl"
          >
            {currentTurn.isWarmup
              ? "ZAKOŃCZ ROZGRZEWKĘ →"
              : currentTurn.tileType === "STAIRS_GATE"
              ? pairs.length >= (currentTurn.stairsGateTarget || 5)
                ? "🪜 ZATWIERDŹ: WBIJ NA SCHODY! →"
                : `ZATWIERDŹ (${pairs.length * (currentTurn.globalDoublePoints ? 2 : 1)} PKT — PĘTLA) →`
              : currentTurn.tileType === "VA_BANQUE" || currentTurn.vaBanqueActive
              ? pairs.length >= (currentTurn.vaBanqueTarget || 4)
                ? `ZATWIERDŹ VA BANQUE (+${pairs.length + 2} PKT!) →`
                : "ZATWIERDŹ VA BANQUE (-1 POLE) →"
              : `ZATWIERDŹ (${pairs.length * (currentTurn.tileType === "FAST" || currentTurn.globalDoublePoints ? 2 : 1)} PKT) →`}
          </button>
        </>
      ) : (
        <div className="text-center py-4 space-y-2">
          <h2 className="text-xl font-display font-bold">Trwa weryfikacja…</h2>
          <p className="text-sm font-bold text-amber-800">
            Sędzia ({playersObj[currentTurn.judgePlayerId]?.name}) sprawdza wspólne słowa. Patrz na
            TV!
          </p>
          <div className="pt-2">
            <ReactionSenderBar
              onSend={onSendReaction}
              isVip={isClairvoyantVip}
              cooldown={reactionCooldown}
            />
          </div>
        </div>
      )}

      {me.isHost && (
        <div className="pt-2 border-t border-amber-300 space-y-2 text-xs">
          {Object.keys(playersObj).length > 1 && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-amber-900">Zmień Sędziego:</span>
              <select
                value={currentTurn.judgePlayerId || ""}
                onChange={(e) =>
                  update(ref(db, `rooms/${roomCode}/currentTurn`), {
                    judgePlayerId: e.target.value,
                  })
                }
                className="bg-white border-2 border-amber-900 rounded-lg px-2 py-1 font-bold"
              >
                {Object.entries(playersObj).map(([pid, p]) => (
                  <option key={pid} value={pid}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="button"
            onClick={onReturnToLobby}
            className="w-full text-xs font-bold text-amber-800 underline flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Wróć do Lobby
          </button>
        </div>
      )}
    </div>
  );
}
