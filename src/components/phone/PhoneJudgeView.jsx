import React, { useState } from "react";
import { ref, update } from "firebase/database";
import { Unlink, RotateCcw, Link2, Sparkles, Check } from "lucide-react";
import { db } from "../../firebase";
import { toArray, isWordForbidden, findNearMatches } from "../../gameData";
import { getMatchedIndexSets, getPairDisplayLabel } from "../../utils/gameEngine";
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
  onApplyBattleResults,
  isClairvoyantVip,
  reactionCooldown,
  onSendReaction,
  onReturnToLobby,
}) {
  // Uniwersalny wybór słowa: { pIdx, wIdx, word } (działa dla 2 oraz 3 graczy!)
  const [selected, setSelected] = useState(null);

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
            <h2 className="text-xl font-display font-bold">Panel Sędziego</h2>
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
