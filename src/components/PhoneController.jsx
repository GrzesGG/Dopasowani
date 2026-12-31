import React, { useEffect, useRef, useState } from "react";
import { ref, update, onValue } from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";
import {
  Crown,
  X,
  Trophy,
  RotateCcw,
  Unlink,
  Lock,
  Send,
  Play,
  LogOut,
  AlertTriangle,
  FastForward,
} from "lucide-react";
import { db, auth } from "../firebase";
import {
  TEAMS_META,
  PAWNS_CATALOG,
  TILE_INFO,
  getMapById,
  toArray,
  normalizePl,
  isWordForbidden,
  pickSmartPrompt,
} from "../gameData";
import {
  safeStorageGet,
  safeStorageSet,
  safeStorageRemove,
  toPlainUser,
  isUserAdmin,
  createEmptyStats,
} from "../utils/storage";
import { vibrate } from "../utils/sound";
import { useVisualViewport } from "./CommonUI";
import AdminLoginModal from "./AdminLoginModal";

export default function PhoneController({ roomCode, onChangeRoomCode, onBackToStart }) {
  const [room, setRoom] = useState(null);
  const [roomStatus, setRoomStatus] = useState("loading"); // "loading" | "found" | "not_found" | "error"
  const [roomErrorMsg, setRoomErrorMsg] = useState("");
  const [slowConnect, setSlowConnect] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [altRoomInput, setAltRoomInput] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [playerId, setPlayerId] = useState(
    () => safeStorageGet("local", `dopasowani_pid_${roomCode}`) || ""
  );
  const [nick, setNick] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("blue");
  const [inputWord, setInputWord] = useState("");
  const [inputError, setInputError] = useState("");
  const [judgeError, setJudgeError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [countdownNum, setCountdownNum] = useState(3);
  const [pickA, setPickA] = useState(null);
  const [pickB, setPickB] = useState(null);
  const [battleJudgeTeamId, setBattleJudgeTeamId] = useState("");

  const leaveTimerRef = useRef(null);
  const inputRef = useRef(null);
  const wordListRef = useRef(null);
  const warnedAt5Ref = useRef(null);

  const meNameRef = useRef("");
  const phaseRef = useRef("");
  const activeLeaveRef = useRef(null);

  const isRealAdmin = isUserAdmin(authUser);

  useEffect(() => {
    setPlayerId(safeStorageGet("local", `dopasowani_pid_${roomCode}`) || "");
  }, [roomCode]);

  useEffect(() => {
    try {
      const unsub = onAuthStateChanged(auth, (u) => setAuthUser(toPlainUser(u)));
      return () => unsub();
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    setRoom(null);
    setRoomStatus("loading");
    setRoomErrorMsg("");
    setSlowConnect(false);

    const slowTimer = setTimeout(() => setSlowConnect(true), 5000);
    let unsub = null;

    try {
      const roomRefDb = ref(db, `rooms/${roomCode}`);
      unsub = onValue(
        roomRefDb,
        (snap) => {
          clearTimeout(slowTimer);
          if (snap.exists()) {
            setRoom(snap.val());
            setRoomStatus("found");
            setRoomErrorMsg("");
          } else {
            setRoom(null);
            setRoomStatus("not_found");
          }
        },
        (err) => {
          clearTimeout(slowTimer);
          setRoomStatus("error");
          setRoomErrorMsg(err?.message || err?.code || "Błąd połączenia z bazą danych.");
        }
      );
    } catch (err) {
      clearTimeout(slowTimer);
      setRoomStatus("error");
      setRoomErrorMsg(err?.message || "Nie udało się uruchomić połączenia z grą.");
    }

    return () => {
      clearTimeout(slowTimer);
      if (typeof unsub === "function") unsub();
    };
  }, [roomCode, retryTick]);

  const fallbackTiles = getMapById(room?.settings?.selectedMapId || "klasyczna").defaultTiles;
  const boardTiles = toArray(room?.boardTiles).length > 1 ? toArray(room.boardTiles) : fallbackTiles;
  const playersObj = room?.players || {};
  const me = playerId ? playersObj[playerId] : null;
  const currentTurn = room?.currentTurn || {};
  const wordLimit = currentTurn.wordLimit || 5;
  const forbidden =
    currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];
  const isActivePlayer =
    room?.phase === "ALL_BATTLE" || toArray(currentTurn.activePlayerIds).includes(playerId);
  const isJudge =
    currentTurn.judgePlayerId === playerId || (me?.isHost && !playersObj[currentTurn.judgePlayerId]);

  const isInputScreen =
    !!me && isActivePlayer && (room?.phase === "INPUT" || room?.phase === "ALL_BATTLE");
  const vp = useVisualViewport(isInputScreen);

  meNameRef.current = me?.name || "Gracz";
  phaseRef.current = room?.phase || "";

  const myWords = toArray(me?.words);
  const myGuess = currentTurn.guesses?.[playerId];

  useEffect(() => {
    setPickA(null);
    setPickB(null);
    setBattleJudgeTeamId("");
  }, [room?.phase]);

  // Auto-przewijanie siatki słów do najnowszego wpisu na bardzo małych ekranach
  useEffect(() => {
    if (isInputScreen && wordListRef.current) {
      wordListRef.current.scrollTop = wordListRef.current.scrollHeight;
    }
  }, [myWords.length, isInputScreen]);

  useEffect(() => {
    const endsAt = room?.currentTurn?.countdownEndsAt;
    if (room?.phase !== "COUNTDOWN" || !endsAt) return;
    const t = setInterval(() => {
      setCountdownNum(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    }, 150);
    return () => clearInterval(t);
  }, [room?.phase, room?.currentTurn?.countdownEndsAt]);

  useEffect(() => {
    const endsAt = room?.currentTurn?.endsAt;
    if ((room?.phase !== "INPUT" && room?.phase !== "ALL_BATTLE") || !endsAt) return;
    const t = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 5 && warnedAt5Ref.current !== endsAt && isActivePlayer) {
        warnedAt5Ref.current = endsAt;
        vibrate("warn");
      }
    }, 200);
    return () => clearInterval(t);
  }, [room?.phase, room?.currentTurn?.endsAt, isActivePlayer]);

  // Anty-cheat (dwutorowy)
  useEffect(() => {
    if (!isInputScreen || !playerId) {
      activeLeaveRef.current = null;
      return;
    }

    const markAway = () => {
      if (phaseRef.current !== "INPUT" && phaseRef.current !== "ALL_BATTLE") return;
      if (activeLeaveRef.current) return;

      const leaveId = `${playerId}_${Date.now()}`;
      const now = Date.now();
      activeLeaveRef.current = { id: leaveId, at: now };

      update(ref(db, `rooms/${roomCode}/currentTurn/away`), {
        [playerId]: { id: leaveId, name: meNameRef.current, at: now },
      }).catch(() => {});
    };

    const markBack = () => {
      const pending = activeLeaveRef.current;
      if (!pending) return;

      const awayMs = Date.now() - pending.at;
      activeLeaveRef.current = null;

      update(ref(db, `rooms/${roomCode}/currentTurn/away`), {
        [playerId]: null,
      }).catch(() => {});

      if (awayMs >= 1500) {
        update(ref(db, `rooms/${roomCode}/currentTurn/antiCheatReports/${pending.id}`), {
          playerId,
          playerName: meNameRef.current,
          at: Date.now(),
          awayMs,
        }).catch(() => {});
      }
    };

    const onVisibility = () => {
      if (document.hidden || document.visibilityState === "hidden") markAway();
      else markBack();
    };
    const onPageHide = () => markAway();
    const onPageShow = () => {
      if (!document.hidden) markBack();
    };
    const onBlur = () => markAway();
    const onFocus = () => {
      if (!document.hidden) markBack();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);

    if (document.hidden) markAway();

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);

      if (activeLeaveRef.current) {
        const pending = activeLeaveRef.current;
        const awayMs = Date.now() - pending.at;
        activeLeaveRef.current = null;

        update(ref(db, `rooms/${roomCode}/currentTurn/away`), {
          [playerId]: null,
        }).catch(() => {});

        if (
          awayMs >= 1500 &&
          (phaseRef.current === "INPUT" ||
            phaseRef.current === "ALL_BATTLE" ||
            phaseRef.current === "JUDGE" ||
            phaseRef.current === "BATTLE_RESULT")
        ) {
          update(ref(db, `rooms/${roomCode}/currentTurn/antiCheatReports/${pending.id}`), {
            playerId,
            playerName: meNameRef.current,
            at: Date.now(),
            awayMs,
          }).catch(() => {});
        }
      }
    };
  }, [isInputScreen, playerId, roomCode]);

  async function joinGame(e) {
    e.preventDefault();
    if (!nick.trim() || !room) return;
    const existingPlayers = Object.values(room.players || {});
    if (existingPlayers.filter((p) => p.team === selectedTeam).length >= 2) {
      alert("Ta drużyna jest już pełna! Wybierz inny kolor.");
      return;
    }
    vibrate("tap");
    const newId = "p_" + Math.random().toString(36).slice(2, 8);
    const isHost = existingPlayers.length === 0;
    const meta = TEAMS_META.find((t) => t.id === selectedTeam);

    const updates = {
      [`players/${newId}`]: {
        name: nick.trim(),
        team: selectedTeam,
        isHost,
        ready: false,
        words: [],
        leftScreenCount: 0,
      },
      [`teams/${selectedTeam}`]: {
        name: meta.name,
        color: meta.hex,
        position: room.teams?.[selectedTeam]?.position || 0,
      },
    };
    if (room.phase === "WELCOME") updates.phase = "LOBBY";

    await update(ref(db, `rooms/${roomCode}`), updates);
    safeStorageSet("local", `dopasowani_pid_${roomCode}`, newId);
    setPlayerId(newId);
  }

  async function leaveRoomAsPlayer() {
    if (!room || !me) return;
    const isLobby = room.phase === "LOBBY" || room.phase === "WELCOME";
    const msg = isLobby
      ? "Opuścić lobby i wrócić do wyboru drużyny?"
      : "Opuścić trwającą grę?";
    if (!window.confirm(msg)) return;

    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    activeLeaveRef.current = null;

    const updates = {
      [`players/${playerId}`]: null,
    };

    const remainingEntries = Object.entries(playersObj).filter(([pid]) => pid !== playerId);
    if (me.isHost && remainingEntries.length > 0) {
      updates[`players/${remainingEntries[0][0]}/isHost`] = true;
    }

    const teammatesLeft = remainingEntries.filter(([, p]) => p.team === me.team);
    if (teammatesLeft.length === 0 && isLobby) {
      updates[`teams/${me.team}`] = null;
    }

    const activeIds = toArray(currentTurn.activePlayerIds);
    if (activeIds.includes(playerId) && !isLobby) {
      updates["currentTurn/activePlayerIds"] = activeIds.filter((id) => id !== playerId);
    }

    await update(ref(db, `rooms/${roomCode}`), updates);
    safeStorageRemove("local", `dopasowani_pid_${roomCode}`);
    setPlayerId("");
    setInputWord("");
  }

  function returnToLobbyAsHost() {
    if (!room || !me?.isHost) return;
    if (
      room.phase !== "FINISHED" &&
      !window.confirm("Wrócić wszystkich graczy do Lobby i przerwać bieżącą rundę?")
    ) {
      return;
    }
    const playerResets = {};
    Object.keys(playersObj).forEach((pid) => {
      playerResets[`players/${pid}/ready`] = false;
      playerResets[`players/${pid}/words`] = [];
    });
    update(ref(db, `rooms/${roomCode}`), {
      ...playerResets,
      phase: "LOBBY",
      currentTurn: null,
      lastMoveBounce: null,
      lastMoveText: "",
    });
  }

  function startMatchAsHost() {
    if (!room) return;
    const allowSolo = isRealAdmin && !!room.settings?.testSoloMode;
    const teamsWithPlayers = TEAMS_META.map((m) => m.id).filter((tid) => {
      const count = Object.values(playersObj).filter((p) => p.team === tid).length;
      return allowSolo ? count >= 1 : count === 2;
    });

    if (teamsWithPlayers.length === 0) {
      alert(
        allowSolo
          ? "Musi dołączyć przynajmniej 1 gracz!"
          : "Potrzebujesz min. jednej pełnej 2-osobowej drużyny, żeby zacząć!"
      );
      return;
    }

    vibrate("send");
    const firstTeamId = teamsWithPlayers[0];
    const activeIds = Object.keys(playersObj).filter((pid) => playersObj[pid].team === firstTeamId);
    const otherIds = Object.keys(playersObj).filter((pid) => playersObj[pid].team !== firstTeamId);
    const startTile = boardTiles[0] || { type: "START", wordLimit: 5 };
    const { prompt, promptKind, nextUsedWordCategories, nextLastWordCategory } =
      pickSmartPrompt("NORMAL", [], [], null);

    const resetUpdates = {};
    teamsWithPlayers.forEach((tid) => {
      resetUpdates[`teams/${tid}/position`] = 0;
    });
    Object.keys(playersObj).forEach((pid) => {
      resetUpdates[`players/${pid}/ready`] = false;
      resetUpdates[`players/${pid}/words`] = [];
      resetUpdates[`players/${pid}/leftScreenCount`] = 0;
    });

    update(ref(db, `rooms/${roomCode}`), {
      ...resetUpdates,
      phase: "READY",
      turnOrder: teamsWithPlayers,
      turnIndex: 0,
      usedPromptIds: [prompt.id],
      usedWordCategories: nextUsedWordCategories,
      lastWordCategory: nextLastWordCategory,
      stats: createEmptyStats(),
      winnerTeamId: null,
      lastMoveText: "",
      lastMoveType: "normal",
      lastMoveBounce: null,
      currentTurn: {
        teamId: firstTeamId,
        activePlayerIds: activeIds,
        judgePlayerId: otherIds[0] || activeIds[0],
        tileType: "NORMAL",
        wordLimit: startTile.wordLimit || 5,
        tileId: 0,
        prompt,
        promptKind,
        endsAt: null,
        countdownEndsAt: null,
        matchedPairs: [],
        guesses: {},
        antiCheatAlert: null,
      },
    });
  }

  function submitWord(e) {
    e.preventDefault();
    const clean = inputWord.trim();
    if (!clean || !me) return;
    const cur = toArray(me.words);
    if (cur.length >= wordLimit) return;

    const normNew = normalizePl(clean);
    if (cur.some((existing) => normalizePl(existing) === normNew)) {
      vibrate("alert");
      setInputError("Już wpisałeś to słowo!");
      setTimeout(() => setInputError(""), 1800);
      return;
    }

    vibrate("tap");
    setInputError("");
    update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
      words: [...cur, clean],
    });
    setInputWord("");
    setTimeout(() => inputRef.current?.focus(), 20);
  }

  function removeWord(idxToRemove) {
    if (!me || secondsLeft <= 0) return;
    vibrate("tap");
    const cur = toArray(me.words);
    const next = cur.filter((_, i) => i !== idxToRemove);
    update(ref(db, `rooms/${roomCode}/players/${playerId}`), { words: next });
    setTimeout(() => inputRef.current?.focus(), 20);
  }

  function forceEndRoundAsHost() {
    update(ref(db, `rooms/${roomCode}/currentTurn`), { endsAt: Date.now() - 50 });
  }

  function toggleManualLink(idxA, idxB, wordA, wordB) {
    if (isWordForbidden(wordA, forbidden) || isWordForbidden(wordB, forbidden)) {
      vibrate("alert");
      setJudgeError("Nie można połączyć zakazanego słowa (Tabu)!");
      setTimeout(() => setJudgeError(""), 2200);
      setPickA(null);
      setPickB(null);
      return;
    }
    vibrate("tap");
    setJudgeError("");
    const pairs = [...toArray(currentTurn.matchedPairs)];
    const filtered = pairs.filter((p) => p.idxA !== idxA && p.idxB !== idxB);
    filtered.push({ idxA, idxB, wordA, wordB, auto: false });
    update(ref(db, `rooms/${roomCode}/currentTurn`), { matchedPairs: filtered });
    setPickA(null);
    setPickB(null);
  }

  function removePair(index) {
    vibrate("tap");
    const pairs = [...toArray(currentTurn.matchedPairs)];
    pairs.splice(index, 1);
    update(ref(db, `rooms/${roomCode}/currentTurn`), { matchedPairs: pairs });
  }

  function toggleBattleManualLink(tid, idxA, idxB, wordA, wordB) {
    vibrate("tap");
    const curPairs = [...toArray(currentTurn.battleResults?.[tid]?.matchedPairs)];
    const filtered = curPairs.filter((p) => p.idxA !== idxA && p.idxB !== idxB);
    filtered.push({ idxA, idxB, wordA, wordB, auto: false });
    update(ref(db, `rooms/${roomCode}/currentTurn/battleResults/${tid}`), {
      matchedPairs: filtered,
    });
    setPickA(null);
    setPickB(null);
  }

  function removeBattlePair(tid, index) {
    vibrate("tap");
    const curPairs = [...toArray(currentTurn.battleResults?.[tid]?.matchedPairs)];
    curPairs.splice(index, 1);
    update(ref(db, `rooms/${roomCode}/currentTurn/battleResults/${tid}`), {
      matchedPairs: curPairs,
    });
  }

  function judgeApproveAndMove() {
    if (!room || !currentTurn) return;
    vibrate("send");
    const validPairs = toArray(currentTurn.matchedPairs).filter(
      (p) => !isWordForbidden(p.wordA, forbidden) && !isWordForbidden(p.wordB, forbidden)
    );
    const rawCount = validPairs.length;
    const tid = currentTurn.teamId;
    const team = room.teams[tid];
    const oldPos = team.position || 0;
    const tileType = currentTurn.tileType;
    const lastIdx = boardTiles.length - 1;
    const mult = tileType === "FAST" ? 2 : 1;
    const steps = rawCount * mult;

    let newPos = oldPos + steps;
    let msg = `${team.name}: +${steps} pkt (${rawCount} wspólnych słów).`;
    let moveType = "normal";
    let lastMoveBounce = null;

    if (tileType === "SHORTCUT" && rawCount >= 3) {
      newPos = Math.min(lastIdx, oldPos + 5);
      msg = `${team.name} trafiają ${rawCount} słowa i przeskakują MOSTEM na pole ${newPos}!`;
      moveType = "shortcut";
    } else if (tileType === "TRAP" && rawCount <= 1) {
      newPos = Math.max(0, oldPos - 2);
      msg = `Czarna dziura! ${team.name} (${rawCount} trafień) cofają się na pole ${newPos}.`;
      moveType = "trap";
    }

    const prevStats = room.stats || createEmptyStats();
    const promptLabel = currentTurn.prompt?.label || currentTurn.prompt?.text || "";
    const bestPrev = prevStats.bestRoundScore || { teamName: "", points: 0, promptLabel: "" };
    const nextStats = {
      roundsPlayed: (prevStats.roundsPlayed || 0) + 1,
      totalMatches: (prevStats.totalMatches || 0) + rawCount,
      bestRoundScore:
        steps > (bestPrev.points || 0)
          ? { teamName: team.name, points: steps, promptLabel }
          : bestPrev,
    };

    if (newPos >= lastIdx) {
      if (rawCount >= 2) {
        update(ref(db, `rooms/${roomCode}`), {
          [`teams/${tid}/position`]: lastIdx,
          stats: nextStats,
          phase: "FINISHED",
          winnerTeamId: tid,
          lastMoveBounce: null,
        });
        return;
      } else {
        newPos = lastIdx - 1;
        msg = `${team.name} pod samą metą! Do wygranej potrzeba min. 2 wspólnych słów.`;
      }
    }

    let landedTile = boardTiles[Math.min(newPos, lastIdx)];
    if (steps > 0 && newPos !== oldPos && landedTile?.type === "REVERSE") {
      const bounceFrom = newPos;
      newPos = Math.max(0, bounceFrom - steps);
      landedTile = boardTiles[Math.min(newPos, lastIdx)];
      moveType = "trap";
      lastMoveBounce = {
        teamId: tid,
        from: oldPos,
        peak: bounceFrom,
        to: newPos,
        at: Date.now(),
      };
      msg = `Cofanie ruchu (←)! ${team.name} weszli na pole ${bounceFrom} i cofają się o ${steps} pkt → na pole ${newPos}.`;
    }

    if (landedTile?.type === "BATTLE" && newPos !== oldPos) {
      msg += " Weszli na pole BITWA WSZYSTKICH — w ich kolejnej turze zagrają wszyscy!";
    }

    update(ref(db, `rooms/${roomCode}`), {
      [`teams/${tid}/position`]: newPos,
      stats: nextStats,
      phase: "MOVE",
      lastMoveText: msg,
      lastMoveType: moveType,
      lastMoveBounce,
    });
  }

  function applyBattleResultsAsJudge() {
    if (!room) return;
    vibrate("send");
    const results = currentTurn.battleResults || {};
    const lastIdx = boardTiles.length - 1;
    const updates = {};
    const movedParts = [];
    const finishers = [];
    let totalBattleMatches = 0;

    const prevStats = room.stats || createEmptyStats();
    const promptLabel = currentTurn.prompt?.label || currentTurn.prompt?.text || "";
    let bestRoundScore = prevStats.bestRoundScore || { teamName: "", points: 0, promptLabel: "" };

    Object.entries(results).forEach(([tid, r]) => {
      const score = toArray(r.matchedPairs).length;
      totalBattleMatches += score;
      if (score > (bestRoundScore.points || 0)) {
        bestRoundScore = { teamName: r.name, points: score, promptLabel };
      }
      if (score <= 0) return;

      const curPos = room.teams[tid]?.position || 0;
      const rawPos = curPos + score;
      let newPos = rawPos;

      if (rawPos >= lastIdx) {
        if (score >= 2) {
          newPos = lastIdx;
          finishers.push({ tid, rawPos, score });
        } else {
          newPos = lastIdx - 1;
        }
      }

      updates[`teams/${tid}/position`] = newPos;
      movedParts.push(`${r.name} +${score}`);
    });

    updates.stats = {
      ...prevStats,
      roundsPlayed: (prevStats.roundsPlayed || 0) + 1,
      totalMatches: (prevStats.totalMatches || 0) + totalBattleMatches,
      bestRoundScore,
    };

    if (finishers.length > 0) {
      finishers.sort((a, b) => {
        if (b.rawPos !== a.rawPos) return b.rawPos - a.rawPos;
        if (b.score !== a.score) return b.score - a.score;
        if (a.tid === currentTurn.teamId) return -1;
        if (b.tid === currentTurn.teamId) return 1;
        return 0;
      });
      update(ref(db, `rooms/${roomCode}`), {
        ...updates,
        phase: "FINISHED",
        winnerTeamId: finishers[0].tid,
        lastMoveBounce: null,
      });
      return;
    }

    update(ref(db, `rooms/${roomCode}`), {
      ...updates,
      phase: "MOVE",
      lastMoveBounce: null,
      lastMoveType: movedParts.length > 0 ? "shortcut" : "normal",
      lastMoveText:
        movedParts.length > 0
          ? `Bitwa Wszystkich! Ruchy: ${movedParts.join(" · ")}`
          : "Bitwa Wszystkich bez wspólnych trafień — nikt się nie rusza!",
    });
  }

  function nextTurnAsHost() {
    if (!room) return;
    vibrate("tap");
    const order =
      toArray(room.turnOrder).length > 0 ? toArray(room.turnOrder) : Object.keys(room.teams || {});
    const usedIds = toArray(room.usedPromptIds);
    const usedWordCategories = toArray(room.usedWordCategories);
    const lastWordCategory = room.lastWordCategory || null;

    const playerResets = {};
    Object.keys(playersObj).forEach((pid) => {
      playerResets[`players/${pid}/ready`] = false;
      playerResets[`players/${pid}/words`] = [];
    });

    const nextIdx = ((room.turnIndex || 0) + 1) % order.length;
    const nextTeamId = order[nextIdx];
    const pos = room.teams[nextTeamId]?.position || 0;
    const tile = boardTiles[Math.min(pos, boardTiles.length - 1)] || boardTiles[0];
    const effectiveType =
      tile.type === "START" || tile.type === "FINISH" || tile.type === "REVERSE"
        ? "NORMAL"
        : tile.type;
    const isBattleTurn = effectiveType === "BATTLE";

    const { prompt, promptKind, nextUsedWordCategories, nextLastWordCategory } = pickSmartPrompt(
      effectiveType,
      usedIds,
      usedWordCategories,
      lastWordCategory
    );

    const allPlayerIds = Object.keys(playersObj);
    const activeIds = isBattleTurn
      ? allPlayerIds
      : allPlayerIds.filter((pid) => playersObj[pid].team === nextTeamId);
    const otherIds = allPlayerIds.filter((pid) => playersObj[pid].team !== nextTeamId);
    const hostId = allPlayerIds.find((pid) => playersObj[pid].isHost) || activeIds[0];

    update(ref(db, `rooms/${roomCode}`), {
      ...playerResets,
      phase: "READY",
      turnIndex: nextIdx,
      usedPromptIds: [...usedIds, prompt.id],
      usedWordCategories: nextUsedWordCategories,
      lastWordCategory: nextLastWordCategory,
      lastMoveBounce: null,
      currentTurn: {
        teamId: nextTeamId,
        activePlayerIds: activeIds,
        judgePlayerId: isBattleTurn ? hostId : otherIds[0] || activeIds[0],
        tileType: effectiveType,
        wordLimit: tile.wordLimit || (isBattleTurn ? 6 : 5),
        tileId: pos,
        prompt,
        promptKind,
        endsAt: null,
        countdownEndsAt: null,
        matchedPairs: [],
        battleResults: null,
        guesses: {},
        antiCheatAlert: null,
      },
    });
  }

  if (!room) {
    return (
      <div className="min-h-screen stage-bg flex items-center justify-center p-5 text-center text-amber-950 font-sans">
        <div className="relative z-10 game-panel rounded-3xl p-6 max-w-sm w-full space-y-4 animate-pop-in">
          <h1 className="text-3xl font-display font-bold">Dopasowani</h1>

          {roomStatus === "loading" && (
            <div className="space-y-2">
              <p className="font-black text-base">Łączę z pokojem {roomCode}…</p>
              {slowConnect && (
                <p className="text-xs font-bold text-amber-800 bg-amber-100 border border-amber-300 rounded-xl p-2.5">
                  Łączenie trwa dłużej niż zwykle. Jeśli skanowałeś aparatem na Androidzie, kliknij menu (⋮) i wybierz <b>„Otwórz w Chrome”</b>.
                </p>
              )}
            </div>
          )}

          {roomStatus === "not_found" && (
            <div className="space-y-2">
              <p className="font-black text-base text-red-800">Nie znaleziono pokoju {roomCode}</p>
              <p className="text-xs font-bold text-amber-800">
                Sprawdź aktualny 4-znakowy kod na ekranie TV lub zeskanuj nowy kod QR.
              </p>
            </div>
          )}

          {roomStatus === "error" && (
            <div className="space-y-2">
              <p className="font-black text-base text-red-800">Problem z połączeniem</p>
              <p className="text-xs font-bold text-red-900 bg-red-100 border border-red-400 rounded-xl p-2 break-words">
                {roomErrorMsg}
              </p>
              <p className="text-xs font-bold text-amber-800">
                Spróbuj otworzyć link bezpośrednio w przeglądarce Chrome (menu ⋮ → Otwórz w Chrome).
              </p>
            </div>
          )}

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setRetryTick((n) => n + 1)}
              className="w-full py-2.5 rounded-2xl bg-amber-400 btn-3d font-display font-bold text-base"
            >
              Spróbuj ponownie
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (altRoomInput.trim()) onChangeRoomCode?.(altRoomInput);
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                maxLength={6}
                value={altRoomInput}
                onChange={(e) => setAltRoomInput(e.target.value.toUpperCase())}
                placeholder="Wpisz inny kod…"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-amber-950 font-black text-sm uppercase text-center"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-emerald-400 btn-3d-sm font-black text-xs"
              >
                Wejdź
              </button>
            </form>

            {onBackToStart && (
              <button
                type="button"
                onClick={onBackToStart}
                className="w-full text-xs font-bold text-amber-800 underline pt-1"
              >
                Wróć na ekran główny
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="min-h-screen stage-bg p-5 flex flex-col justify-center max-w-md mx-auto text-amber-950">
        <form
          onSubmit={joinGame}
          className="relative z-10 game-panel rounded-3xl p-6 space-y-5 animate-pop-in"
        >
          <div className="text-center">
            <h1 className="text-4xl font-display font-bold">Dopasowani</h1>
            <p className="text-sm font-bold text-amber-800">Pokój: {roomCode}</p>
          </div>
          <div>
            <label className="block text-xs font-black uppercase mb-1">Twoje imię / nick</label>
            <input
              type="text"
              maxLength={14}
              required
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              placeholder="np. Grzesiek"
              className="w-full px-4 py-3 rounded-2xl bg-white border-[3px] border-amber-950 font-bold text-base focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-black uppercase mb-2">Wybierz drużynę</label>
            <div className="grid grid-cols-2 gap-2.5">
              {TEAMS_META.map((t) => {
                const cnt = Object.values(playersObj).filter((p) => p.team === t.id).length;
                const full = cnt >= 2;
                return (
                  <button
                    type="button"
                    key={t.id}
                    disabled={full}
                    onClick={() => {
                      vibrate("tap");
                      setSelectedTeam(t.id);
                    }}
                    style={{ backgroundColor: selectedTeam === t.id ? t.hex : t.light }}
                    className={`p-3 rounded-2xl border-[3px] border-amber-950 font-display font-bold text-base flex justify-between items-center transition ${
                      selectedTeam === t.id
                        ? "text-white shadow-[0_4px_0_#78350F] -translate-y-0.5"
                        : "text-amber-950"
                    } ${full ? "opacity-40" : ""}`}
                  >
                    <span>{t.name}</span>
                    <span className="font-sans text-xs font-black">{cnt}/2</span>
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-amber-400 btn-3d font-display font-bold text-xl"
          >
            DOŁĄCZ DO GRY
          </button>
        </form>
      </div>
    );
  }

  const myTeamMeta = TEAMS_META.find((t) => t.id === me.team) || TEAMS_META[0];
  const isLobbyPhase = room.phase === "LOBBY" || room.phase === "WELCOME";

  return (
    <div
      style={
        isInputScreen && vp.height > 0
          ? {
              position: "fixed",
              top: `${vp.offsetTop}px`,
              left: 0,
              right: 0,
              height: `${vp.height}px`,
              overflow: "hidden",
            }
          : undefined
      }
      className={`stage-bg text-amber-950 flex flex-col max-w-md mx-auto w-full overscroll-none ${
        isInputScreen ? "" : "min-h-screen"
      }`}
    >
      <header
        className={`relative z-20 border-b-[3px] border-amber-950 flex items-center justify-between text-white font-display font-bold shrink-0 ${
          isInputScreen ? "px-3 py-1.5 text-sm" : "px-4 py-3 text-lg"
        }`}
        style={{ backgroundColor: myTeamMeta.hex }}
      >
        <div className="flex items-center gap-1.5 truncate">
          {me.isHost && (
            <Crown
              className={
                isInputScreen
                  ? "w-3.5 h-3.5 text-amber-300 shrink-0"
                  : "w-5 h-5 text-amber-300 shrink-0"
              }
            />
          )}
          <span className="truncate">
            {me.name} ({myTeamMeta.name})
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 font-sans">
          {isRealAdmin && !isInputScreen && (
            <span className="text-[10px] bg-amber-400 text-amber-950 px-2 py-0.5 rounded-full font-black">
              ADMIN
            </span>
          )}
          <span className="text-[11px] bg-black/25 px-2 py-0.5 rounded-full font-black">{roomCode}</span>
          {!isInputScreen && (
            <button
              onClick={leaveRoomAsPlayer}
              className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40"
              title={isLobbyPhase ? "Opuść lobby" : "Opuść grę"}
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      <main
        className={`relative z-10 flex-1 min-h-0 flex flex-col ${
          isInputScreen ? "p-2 gap-1.5 overflow-hidden" : "p-4 justify-between gap-3"
        }`}
      >
        {isLobbyPhase && (
          <div className="game-panel rounded-3xl p-5 space-y-4 my-auto animate-pop-in">
            <div className="text-center">
              <h2 className="text-2xl font-display font-bold">Jesteś w Lobby!</h2>
              <p className="text-sm font-bold text-amber-800 mt-1">
                {me.isHost
                  ? "Masz koronę Hosta — ustaw parametry i zacznij grę."
                  : "Czekamy aż Host uruchomi grę…"}
              </p>
            </div>

            {me.isHost && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-black uppercase mb-1.5">Czas na rundę</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[30, 40, 50].map((sec) => (
                      <button
                        key={sec}
                        onClick={() => {
                          vibrate("tap");
                          update(ref(db, `rooms/${roomCode}/settings`), { roundTimeSec: sec });
                        }}
                        className={`py-2.5 rounded-xl btn-3d-sm font-black ${
                          (room.settings?.roundTimeSec || 40) === sec ? "bg-amber-400" : "bg-white"
                        }`}
                      >
                        {sec} sek
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-black uppercase mb-1.5">Pionki</div>
                  <div className="grid grid-cols-2 gap-2">
                    {PAWNS_CATALOG.filter((p) => !p.premium).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          vibrate("tap");
                          update(ref(db, `rooms/${roomCode}/settings`), { selectedPawnId: p.id });
                        }}
                        className={`py-2 rounded-xl btn-3d-sm font-black text-sm ${
                          (room.settings?.selectedPawnId || "klasyczny") === p.id
                            ? "bg-amber-400"
                            : "bg-white"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                {isRealAdmin && (
                  <label className="flex items-center gap-3 bg-amber-100 p-3 rounded-2xl border-2 border-amber-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!room.settings?.testSoloMode}
                      onChange={(e) =>
                        update(ref(db, `rooms/${roomCode}/settings`), { testSoloMode: e.target.checked })
                      }
                      className="w-5 h-5 accent-amber-600"
                    />
                    <span className="text-xs font-black">Tryb testowy Admina (1 os. w drużynie)</span>
                  </label>
                )}

                <button
                  onClick={startMatchAsHost}
                  className="w-full py-4 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-2xl flex items-center justify-center gap-2"
                >
                  <Play className="w-6 h-6" /> START GRY
                </button>
              </div>
            )}

            <button
              onClick={leaveRoomAsPlayer}
              className="w-full py-2.5 rounded-2xl bg-red-100 border-2 border-red-700 text-red-900 font-black text-sm flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Opuść lobby (zmień nick / drużynę)
            </button>

            <button
              onClick={() => setShowAuthModal(true)}
              className="w-full pt-1 text-[11px] font-bold text-amber-800/80 flex items-center justify-center gap-1 underline"
            >
              <Lock className="w-3 h-3" />
              {isRealAdmin
                ? "Konto Admina (zalogowano)"
                : authUser
                ? `Konto: ${authUser.email}`
                : "Zaloguj / Zarejestruj"}
            </button>
          </div>
        )}

        {room.phase === "READY" && (
          <div className="game-panel rounded-3xl p-6 text-center space-y-4 my-auto animate-pop-in">
            {isActivePlayer ? (
              <>
                <div className="text-xs font-black uppercase text-amber-800">
                  {currentTurn.tileType === "BATTLE" ? "Grają wszyscy naraz!" : "Wasza kolej!"}
                </div>
                <h2 className="text-3xl font-display font-bold">
                  {currentTurn.tileType === "NORMAL"
                    ? `${wordLimit} słów`
                    : TILE_INFO[currentTurn.tileType]?.label}
                </h2>
                <div className="inline-block px-3 py-1 rounded-xl bg-blue-100 border-2 border-blue-800 text-blue-950 font-black text-sm">
                  Limit: {wordLimit} słów ·{" "}
                  {currentTurn.tileType === "TABOO"
                    ? "Zakazane słowa (Słowo / Obrazek)"
                    : "Losowanie: Słowo / Obrazek"}
                </div>
                <p className="text-sm font-bold">{TILE_INFO[currentTurn.tileType]?.desc}</p>
                <button
                  disabled={me.ready}
                  onClick={() => {
                    vibrate("send");
                    update(ref(db, `rooms/${roomCode}/players/${playerId}`), { ready: true });
                  }}
                  className={`w-full py-4 rounded-2xl btn-3d font-display font-bold text-2xl ${
                    me.ready ? "bg-emerald-300 opacity-85" : "bg-amber-400"
                  }`}
                >
                  {me.ready
                    ? currentTurn.tileType === "BATTLE"
                      ? "CZEKAM NA POZOSTAŁYCH ✓"
                      : "CZEKAM NA PARTNERA ✓"
                    : "JESTEM GOTOWY!"}
                </button>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-display font-bold">Patrz na ekran TV</h2>
                <p className="text-sm font-bold text-amber-800">
                  Teraz grają: <b>{room.teams?.[currentTurn.teamId]?.name}</b> ({wordLimit} słów)
                </p>
                {isJudge && (
                  <div className="bg-amber-200 border-2 border-amber-950 p-3 rounded-xl font-black text-sm">
                    Po rundzie będziesz Sędzią!
                  </div>
                )}
              </>
            )}

            {me.isHost && (
              <button
                onClick={returnToLobbyAsHost}
                className="w-full pt-1 text-xs font-bold text-amber-800 underline flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Wróć do Lobby
              </button>
            )}
          </div>
        )}

        {room.phase === "ROLLING" && (
          <div className="game-panel rounded-3xl p-8 text-center space-y-3 my-auto animate-pop-in">
            <h2 className="text-2xl font-display font-bold">Losowanie na TV!</h2>
            <p className="text-sm font-bold text-amber-800">Słowo czy Obrazek? Szykuj kciuki…</p>
            {me.isHost && (
              <button
                onClick={returnToLobbyAsHost}
                className="pt-2 text-xs font-bold text-amber-800 underline"
              >
                Wróć do Lobby
              </button>
            )}
          </div>
        )}

        {room.phase === "COUNTDOWN" && (
          <div className="game-panel rounded-3xl p-8 text-center space-y-3 my-auto animate-pop-in">
            <div className="text-sm font-black uppercase text-amber-800">Start za…</div>
            <div className="text-8xl font-display font-bold">{countdownNum > 0 ? countdownNum : "!"}</div>
            {me.isHost && (
              <button
                onClick={returnToLobbyAsHost}
                className="pt-2 text-xs font-bold text-amber-800 underline"
              >
                Wróć do Lobby
              </button>
            )}
          </div>
        )}

        {/* === EKRAN WPISYWANIA === */}
        {(room.phase === "INPUT" || room.phase === "ALL_BATTLE") &&
          (isActivePlayer ? (
            <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
              <div className="flex-1 min-h-0 game-panel rounded-2xl p-2.5 flex flex-col gap-1.5 overflow-hidden">
                <div className="flex justify-between items-center shrink-0">
                  <span className="font-black text-xs uppercase">
                    Słowa ({myWords.length}/{wordLimit})
                  </span>
                  <div className="flex items-center gap-1.5">
                    {me.isHost && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={forceEndRoundAsHost}
                        className="p-1 rounded-lg bg-amber-200 border border-amber-900"
                        title="Zakończ czas (Host)"
                      >
                        <FastForward className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-lg border-2 border-amber-950 font-display font-bold text-base leading-tight ${
                        secondsLeft <= 5 ? "bg-red-500 text-white" : "bg-amber-100"
                      }`}
                    >
                      0:{String(secondsLeft).padStart(2, "0")}
                    </span>
                  </div>
                </div>

                {forbidden.length > 0 && (
                  <div className="shrink-0 px-2 py-1 rounded-lg bg-red-100 border-2 border-red-600 text-red-950 text-[11px] font-black flex items-center gap-1 leading-tight">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">ZAKAZANE: {forbidden.join(" · ")}</span>
                  </div>
                )}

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
                            ? "bg-emerald-100 border-emerald-700 text-amber-950"
                            : "bg-amber-50 border-amber-900/40 text-amber-900/50"
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {w || "…"}
                        </span>
                        {w && secondsLeft > 0 && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => removeWord(idx)}
                            className="p-0.5 rounded bg-white/85 hover:bg-red-300 shrink-0 text-amber-950"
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

              <div className="shrink-0 space-y-1">
                {inputError && (
                  <div className="text-center text-[11px] font-black text-red-700 leading-none">
                    {inputError}
                  </div>
                )}
                <form onSubmit={submitWord} className="flex gap-1.5">
                  <input
                    ref={inputRef}
                    type="text"
                    autoFocus
                    enterKeyHint="send"
                    disabled={myWords.length >= wordLimit}
                    value={inputWord}
                    onChange={(e) => setInputWord(e.target.value)}
                    placeholder={
                      myWords.length >= wordLimit ? `Komplet ${wordLimit} słów!` : "Wpisz słowo…"
                    }
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl bg-white border-[3px] border-amber-950 font-bold text-base focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    onMouseDown={(e) => e.preventDefault()}
                    disabled={myWords.length >= wordLimit || !inputWord.trim()}
                    className="px-4 rounded-2xl bg-amber-400 btn-3d-sm font-black disabled:opacity-40 shrink-0"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="game-panel rounded-3xl p-6 text-center my-auto space-y-4">
              <div className="text-5xl font-display font-bold">
                0:{String(secondsLeft).padStart(2, "0")}
              </div>
              <p className="font-bold">
                Drużyna {room.teams?.[currentTurn.teamId]?.name} wpisuje {wordLimit} skojarzeń…
              </p>

              <div className="bg-amber-50 border-2 border-amber-900 rounded-2xl p-3 space-y-2">
                <div className="text-xs font-black uppercase text-amber-800">
                  Ile trafią? (typ dla zabawy)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {["0-1", "2-3", "4+"].map((bucket) => (
                    <button
                      key={bucket}
                      onClick={() => {
                        vibrate("tap");
                        update(ref(db, `rooms/${roomCode}/currentTurn/guesses`), { [playerId]: bucket });
                      }}
                      className={`py-2 rounded-xl btn-3d-sm font-black text-sm ${
                        myGuess === bucket ? "bg-emerald-400" : "bg-white"
                      }`}
                    >
                      {bucket}
                    </button>
                  ))}
                </div>
              </div>

              {me.isHost && (
                <div className="space-y-2">
                  <button
                    onClick={forceEndRoundAsHost}
                    className="w-full py-2.5 rounded-xl bg-amber-200 btn-3d-sm font-black text-xs"
                  >
                    Zakończ czas wcześniej (Host)
                  </button>
                  <button
                    onClick={returnToLobbyAsHost}
                    className="w-full pt-1 text-xs font-bold text-amber-800 underline"
                  >
                    Wróć do Lobby
                  </button>
                </div>
              )}
            </div>
          ))}

        {room.phase === "BATTLE_RESULT" && (
          <div className="game-panel rounded-3xl p-4 space-y-3 my-auto">
            {isJudge ? (
              (() => {
                const results = currentTurn.battleResults || {};
                const teamIds = Object.keys(results);
                const activeTid =
                  battleJudgeTeamId && results[battleJudgeTeamId] ? battleJudgeTeamId : teamIds[0];
                const curRes = activeTid ? results[activeTid] : null;
                const wordsA = toArray(curRes?.wordsA);
                const wordsB = toArray(curRes?.wordsB);
                const pairs = toArray(curRes?.matchedPairs);
                const matchedA = new Set(pairs.map((p) => p.idxA));
                const matchedB = new Set(pairs.map((p) => p.idxB));

                return (
                  <>
                    <div className="text-center">
                      <h2 className="text-xl font-display font-bold">Sędziowanie Bitwy</h2>
                      <p className="text-xs font-bold text-amber-800">
                        Wybierz drużynę i kliknij słowa z lewej i prawej, by spiąć lub rozpiąć pary.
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
                            onClick={() => {
                              vibrate("tap");
                              setBattleJudgeTeamId(tid);
                              setPickA(null);
                              setPickB(null);
                            }}
                            style={{
                              backgroundColor: isSel ? r.color : "#FEF3C7",
                              color: isSel ? "#FFFFFF" : "#451A03",
                            }}
                            className="px-3 py-1.5 rounded-xl border-2 border-amber-950 font-black text-xs"
                          >
                            {r.name} ({cnt})
                          </button>
                        );
                      })}
                    </div>

                    {curRes && (
                      <>
                        {pairs.length > 0 && (
                          <div className="space-y-1.5 max-h-28 overflow-y-auto">
                            {pairs.map((pair, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between bg-emerald-200 border-2 border-emerald-800 px-3 py-1.5 rounded-xl text-xs font-black"
                              >
                                <span>
                                  {pair.wordA} = {pair.wordB}
                                </span>
                                <button
                                  onClick={() => removeBattlePair(activeTid, idx)}
                                  className="p-1 bg-white rounded-lg border border-emerald-900"
                                >
                                  <Unlink className="w-3.5 h-3.5 text-red-600" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto">
                          <div className="space-y-1.5">
                            <div className="text-xs font-black text-center truncate">
                              {curRes.playerAName}
                            </div>
                            {wordsA.map((w, i) => (
                              <button
                                key={i}
                                disabled={matchedA.has(i)}
                                onClick={() => {
                                  if (pickB !== null) {
                                    toggleBattleManualLink(activeTid, i, pickB, w, wordsB[pickB]);
                                  } else {
                                    setPickA(pickA === i ? null : i);
                                  }
                                }}
                                className={`w-full py-2 px-2 rounded-xl border-2 text-xs font-bold truncate ${
                                  matchedA.has(i)
                                    ? "bg-emerald-100 opacity-40"
                                    : pickA === i
                                    ? "bg-amber-400 border-amber-950"
                                    : "bg-white border-amber-900"
                                }`}
                              >
                                {w}
                              </button>
                            ))}
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-xs font-black text-center truncate">
                              {curRes.playerBName}
                            </div>
                            {wordsB.map((w, i) => (
                              <button
                                key={i}
                                disabled={matchedB.has(i)}
                                onClick={() => {
                                  if (pickA !== null) {
                                    toggleBattleManualLink(activeTid, pickA, i, wordsA[pickA], w);
                                  } else {
                                    setPickB(pickB === i ? null : i);
                                  }
                                }}
                                className={`w-full py-2 px-2 rounded-xl border-2 text-xs font-bold truncate ${
                                  matchedB.has(i)
                                    ? "bg-emerald-100 opacity-40"
                                    : pickB === i
                                    ? "bg-amber-400 border-amber-950"
                                    : "bg-white border-amber-900"
                                }`}
                              >
                                {w}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    <button
                      onClick={applyBattleResultsAsJudge}
                      className="w-full py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-lg"
                    >
                      ZATWIERDŹ WYNIKI BITWY →
                    </button>
                  </>
                );
              })()
            ) : (
              <div className="text-center py-5 space-y-2">
                <h2 className="text-xl font-display font-bold">Weryfikacja Bitwy Wszystkich…</h2>
                <p className="text-sm font-bold text-amber-800">
                  Sędzia ({playersObj[currentTurn.judgePlayerId]?.name || "Host"}) sprawdza wspólne słowa wszystkich drużyn. Patrz na TV!
                </p>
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
                        update(ref(db, `rooms/${roomCode}/currentTurn`), { judgePlayerId: e.target.value })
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
                  onClick={returnToLobbyAsHost}
                  className="w-full text-xs font-bold text-amber-800 underline flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Wróć do Lobby
                </button>
              </div>
            )}
          </div>
        )}

        {room.phase === "JUDGE" && (
          <div className="game-panel rounded-3xl p-4 space-y-3 my-auto">
            {isJudge ? (
              (() => {
                const activeIds = toArray(currentTurn.activePlayerIds);
                const pA = playersObj[activeIds[0]];
                const pB = activeIds[1]
                  ? playersObj[activeIds[1]]
                  : { name: "Bot", words: toArray(currentTurn.soloMockWordsB) };
                const wordsA = toArray(pA?.words);
                const wordsB = toArray(pB?.words);
                const pairs = toArray(currentTurn.matchedPairs);
                const matchedA = new Set(pairs.map((p) => p.idxA));
                const matchedB = new Set(pairs.map((p) => p.idxB));

                return (
                  <>
                    <div className="text-center">
                      <h2 className="text-xl font-display font-bold">Panel Sędziego</h2>
                      <p className="text-xs font-bold text-amber-800">
                        Kliknij słowo z lewej i z prawej, aby spiąć synonimy.
                      </p>
                    </div>

                    {judgeError && (
                      <div className="bg-red-200 border-2 border-red-700 text-red-950 text-xs font-black p-2 rounded-xl text-center">
                        {judgeError}
                      </div>
                    )}

                    {pairs.length > 0 && (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto">
                        {pairs.map((pair, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between bg-emerald-200 border-2 border-emerald-800 px-3 py-1.5 rounded-xl text-sm font-black"
                          >
                            <span>
                              {pair.wordA} = {pair.wordB}
                            </span>
                            <button
                              onClick={() => removePair(idx)}
                              className="p-1 bg-white rounded-lg border border-emerald-900"
                            >
                              <Unlink className="w-4 h-4 text-red-600" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto">
                      <div className="space-y-1.5">
                        <div className="text-xs font-black text-center">{pA?.name}</div>
                        {wordsA.map((w, i) => {
                          const isForb = isWordForbidden(w, forbidden);
                          return (
                            <button
                              key={i}
                              disabled={matchedA.has(i) || isForb}
                              onClick={() => {
                                if (pickB !== null) toggleManualLink(i, pickB, w, wordsB[pickB]);
                                else setPickA(pickA === i ? null : i);
                              }}
                              className={`w-full py-2 px-2 rounded-xl border-2 text-xs font-bold truncate ${
                                isForb
                                  ? "bg-red-200 border-red-700 line-through opacity-75"
                                  : matchedA.has(i)
                                  ? "bg-emerald-100 opacity-40"
                                  : pickA === i
                                  ? "bg-amber-400 border-amber-950"
                                  : "bg-white border-amber-900"
                              }`}
                            >
                              {w}
                            </button>
                          );
                        })}
                      </div>
                      <div className="space-y-1.5">
                        <div className="text-xs font-black text-center">{pB?.name}</div>
                        {wordsB.map((w, i) => {
                          const isForb = isWordForbidden(w, forbidden);
                          return (
                            <button
                              key={i}
                              disabled={matchedB.has(i) || isForb}
                              onClick={() => {
                                if (pickA !== null) toggleManualLink(pickA, i, wordsA[pickA], w);
                                else setPickB(pickB === i ? null : i);
                              }}
                              className={`w-full py-2 px-2 rounded-xl border-2 text-xs font-bold truncate ${
                                isForb
                                  ? "bg-red-200 border-red-700 line-through opacity-75"
                                  : matchedB.has(i)
                                  ? "bg-emerald-100 opacity-40"
                                  : pickB === i
                                  ? "bg-amber-400 border-amber-950"
                                  : "bg-white border-amber-900"
                              }`}
                            >
                              {w}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      onClick={judgeApproveAndMove}
                      className="w-full py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-xl"
                    >
                      ZATWIERDŹ ({pairs.length * (currentTurn.tileType === "FAST" ? 2 : 1)} PKT) →
                    </button>
                  </>
                );
              })()
            ) : (
              <div className="text-center py-5 space-y-2">
                <h2 className="text-xl font-display font-bold">Trwa weryfikacja…</h2>
                <p className="text-sm font-bold text-amber-800">
                  Sędzia ({playersObj[currentTurn.judgePlayerId]?.name}) sprawdza wspólne słowa. Patrz na TV!
                </p>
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
                        update(ref(db, `rooms/${roomCode}/currentTurn`), { judgePlayerId: e.target.value })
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
                  onClick={returnToLobbyAsHost}
                  className="w-full text-xs font-bold text-amber-800 underline flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Wróć do Lobby
                </button>
              </div>
            )}
          </div>
        )}

        {room.phase === "MOVE" && (
          <div className="game-panel rounded-3xl p-6 text-center space-y-4 my-auto animate-pop-in">
            <h2 className="text-xl font-display font-bold">{room.lastMoveText}</h2>
            {me.isHost ? (
              <div className="space-y-2.5">
                <button
                  onClick={nextTurnAsHost}
                  className="w-full py-4 rounded-2xl bg-amber-400 btn-3d font-display font-bold text-2xl"
                >
                  NASTĘPNA TURA →
                </button>
                <button
                  onClick={returnToLobbyAsHost}
                  className="w-full py-2.5 rounded-2xl bg-white btn-3d-sm font-black text-sm flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" /> Wróć do Lobby
                </button>
              </div>
            ) : (
              <p className="text-sm font-bold text-amber-800">Czekamy aż Host przejdzie do kolejnej tury…</p>
            )}
          </div>
        )}

        {room.phase === "FINISHED" && (
          <div className="game-panel rounded-3xl p-6 text-center space-y-4 my-auto animate-pop-in">
            <Trophy className="w-12 h-12 mx-auto text-amber-500" />
            <h2 className="text-2xl font-display font-bold">
              Wygrywają {room.teams?.[room.winnerTeamId]?.name}!
            </h2>
            {me.isHost && (
              <div className="space-y-2.5">
                <button
                  onClick={startMatchAsHost}
                  className="w-full py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-xl flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" /> ZAGRAJ PONOWNIE
                </button>
                <button
                  onClick={returnToLobbyAsHost}
                  className="w-full py-3 rounded-2xl bg-white btn-3d-sm font-display font-bold text-lg"
                >
                  WRÓĆ DO LOBBY
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {showAuthModal && (
        <AdminLoginModal
          authUser={authUser}
          isAdmin={isRealAdmin}
          onRefresh={(u) => setAuthUser(toPlainUser(u))}
          onClose={() => setShowAuthModal(false)}
        />
      )}
    </div>
  );
}
