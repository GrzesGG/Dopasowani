import React, { useEffect, useRef, useState } from "react";
import { ref, update, onValue, onDisconnect, serverTimestamp } from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";
import { Crown, Trophy, RotateCcw, LogOut, WifiOff, Eye, Flame, Share2, Download, Sparkles } from "lucide-react";
import { db, auth } from "../../firebase";
import {
  TEAMS_META,
  getTileInfo,
  getMapById,
  loadSavedTilesForMap,
  toArray,
  normalizePl,
  isWordForbidden,
  getAvatarEmoji,
  getTeamDisplayName,
  KLASYCZNA_1V1_TILES,
} from "../../gameData";
import {
  safeStorageGet,
  safeStorageSet,
  safeStorageRemove,
  toPlainUser,
  isUserAdmin,
  hasLocalBetaPro,
  hasRoomPro,
  getOrCreateDeviceSessionId,
  isPlayerCurrentlyOnline,
} from "../../utils/storage";
import { vibrate } from "../../utils/sound";
import {
  buildStartMatchPatch,
  buildApproveJudgePatch,
  buildApproveDuelPatch,
  buildApproveCoverShotPatch,
  buildApplyBattleResultsPatch,
  buildNextTurnPatch,
  buildReturnToLobbyPatch,
  buildPauseTogglePatch,
  getPlayerWordLimit,
  getClairvoyantLeader,
  computeEndgameAwards,
  canTeamUseLastChanceVaBanque,
  VA_BANQUE_TARGET,
} from "../../utils/gameEngine";
import { shareOrDownloadRecapCard } from "../../utils/recapCard";
import { trackTelemetry } from "../../utils/telemetry";
import {
  MobileStageBackdrop,
  BuildBadge,
  TeamPhotoMedallion,
  useVisualViewport,
  usePreloadPromptImage,
  useFirebaseConnected,
  ReactionSenderBar,
  GalaAwardsGrid,
} from "../CommonUI";
import AdminLoginModal from "../AdminLoginModal";
import ProModal from "../ProModal";
import PhoneJoinView from "./PhoneJoinView";
import PhoneLobbyView from "./PhoneLobbyView";
import PhoneInputView from "./PhoneInputView";
import PhoneJudgeView from "./PhoneJudgeView";

export default function PhoneController({ roomCode, onChangeRoomCode, onBackToStart }) {
  const [room, setRoom] = useState(null);
  const [roomStatus, setRoomStatus] = useState("loading");
  const [roomErrorMsg, setRoomErrorMsg] = useState("");
  const [slowConnect, setSlowConnect] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [altRoomInput, setAltRoomInput] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [betaProLocal, setBetaProLocal] = useState(() => hasLocalBetaPro());

  const mySessionIdRef = useRef(getOrCreateDeviceSessionId());
  const [sessionNotice, setSessionNotice] = useState("");
  const [playerId, setPlayerId] = useState(
    () => safeStorageGet("local", `dopasowani_pid_${roomCode}`) || ""
  );
  const [nick, setNick] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState("fox");
  const [selectedTeam, setSelectedTeam] = useState("blue");
  const [inputWord, setInputWord] = useState("");
  const [shotWord, setShotWord] = useState("");
  const [tabooCall, setTabooCall] = useState(false);
  const [inputError, setInputError] = useState("");
  const [judgeError, setJudgeError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [countdownNum, setCountdownNum] = useState(3);
  const [battleJudgeTeamId, setBattleJudgeTeamId] = useState("");
  const [reactionCooldown, setReactionCooldown] = useState(false);
  const [recapBusy, setRecapBusy] = useState(false);

  const inputRef = useRef(null);
  const wordListRef = useRef(null);
  const warnedAt5Ref = useRef(null);
  const meNameRef = useRef("");
  const phaseRef = useRef("");
  const activeLeaveRef = useRef(null);

  const isRealAdmin = isUserAdmin(authUser);
  // Osobisty status PRO (zweryfikowany Admin lub lokalny kod Beta PRO)
  const playerHasPro = isRealAdmin || betaProLocal;
  // Wspólny status PRO pokoju: wystarczy JEDNA osoba z PRO w pokoju (np. Admin), żeby wszyscy mieli Zamek + 6 pionków PRO!
  const roomHasPro = hasRoomPro(room, playerHasPro);
  const firebaseConnected = useFirebaseConnected();
  usePreloadPromptImage(room?.currentTurn?.prompt);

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

  const isDuel = room?.settings?.gameMode === "duel_1v1" || !!room?.currentTurn?.isDuel;
  const seriesWins = room?.seriesWins || {};
  const fallbackTiles = isDuel
    ? KLASYCZNA_1V1_TILES
    : getMapById(room?.settings?.selectedMapId || "klasyczna").defaultTiles;
  const boardTiles = isDuel
    ? KLASYCZNA_1V1_TILES
    : toArray(room?.boardTiles).length > 1
    ? toArray(room.boardTiles)
    : fallbackTiles;
  const playersObj = room?.players || {};
  const me = playerId ? playersObj[playerId] : null;
  const isSpectator = me?.role === "spectator";
  const currentTurn = room?.currentTurn || {};
  const myWordLimit = getPlayerWordLimit(room, playerId);
  const forbidden =
    currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];
  const isActivePlayer =
    !isSpectator &&
    (room?.phase === "ALL_BATTLE" ||
      room?.phase === "DUEL_INPUT" ||
      toArray(currentTurn.activePlayerIds).includes(playerId));
  const isJudge =
    currentTurn.judgePlayerId === playerId || (me?.isHost && !playersObj[currentTurn.judgePlayerId]);

  const isInputScreen =
    !!me &&
    isActivePlayer &&
    (room?.phase === "INPUT" || room?.phase === "ALL_BATTLE" || room?.phase === "DUEL_INPUT");
  const isActiveMatchPhase =
    !!me &&
    !isSpectator &&
    (room?.phase === "INPUT" ||
      room?.phase === "ALL_BATTLE" ||
      room?.phase === "DUEL_INPUT" ||
      room?.phase === "JUDGE" ||
      room?.phase === "DUEL_JUDGE" ||
      room?.phase === "BATTLE_RESULT");

  const vp = useVisualViewport(isInputScreen);
  meNameRef.current = me?.name || "Gracz";
  phaseRef.current = room?.phase || "";

  const myWords = toArray(me?.words);
  const clairvoyantLeader = getClairvoyantLeader(playersObj);
  const isClairvoyantVip = !!clairvoyantLeader && clairvoyantLeader.id === playerId;
  const canUseLastChanceVb = !isSpectator && canTeamUseLastChanceVaBanque(room, me?.team, boardTiles);
  const isVaBanqueTurn = currentTurn.tileType === "VA_BANQUE" || !!currentTurn.vaBanqueActive;
  const endgameAwards = room?.phase === "FINISHED" ? computeEndgameAwards(room) : null;
  const myGuess = currentTurn.guesses?.[playerId];
  const totalRoundSec =
    currentTurn.roundTimeOverride || (currentTurn.tileType === "FAST" ? 20 : room?.settings?.roundTimeSec || 40);

  useEffect(() => {
    setBattleJudgeTeamId("");
    if (room?.phase === "READY" || room?.phase === "LOBBY" || room?.phase === "MOVE") {
      setShotWord("");
      setTabooCall(false);
    }
  }, [room?.phase, room?.currentTurn?.prompt?.id]);

  // === REAL-TIME PRESENCE (onDisconnect + heartbeat) + BLOKADA PODWÓJNEJ SESJI ===
  useEffect(() => {
    if (!room || !playerId) return;
    const p = room.players?.[playerId];
    if (!p) return;

    const mySid = mySessionIdRef.current;

    // Jeśli profil należy do innego aktywnego urządzenia / innej karty — NIE przejmujemy go po cichu!
    if (p.sessionId && p.sessionId !== mySid && isPlayerCurrentlyOnline(p)) {
      safeStorageRemove("local", `dopasowani_pid_${roomCode}`);
      setPlayerId("");
      setSessionNotice(
        `Profil „${p.name}” jest już aktywny na innym urządzeniu lub karcie. Dołącz jako nowy gracz albo Widz.`
      );
      return;
    }

    if (!firebaseConnected) return;

    const pRef = ref(db, `rooms/${roomCode}/players/${playerId}`);
    const disc = onDisconnect(pRef);
    disc
      .update({
        online: false,
        lastSeen: serverTimestamp(),
      })
      .catch(() => {});

    update(pRef, {
      online: true,
      sessionId: mySid,
      lastSeen: Date.now(),
    }).catch(() => {});

    const hb = setInterval(() => {
      update(pRef, {
        online: true,
        lastSeen: Date.now(),
      }).catch(() => {});
    }, 10000);

    return () => {
      clearInterval(hb);
      disc.cancel().catch(() => {});
    };
  }, [roomCode, playerId, !!me, me?.sessionId, firebaseConnected]);



  // === AUTOMATYCZNE UDOSTĘPNIANIE PRO CAŁEMU POKOJOWI (gdy Admin lub gracz PRO jest w pokoju) ===
  useEffect(() => {
    if (!room || !playerId || !me) return;
    const desiredHasPro = !!playerHasPro;
    const desiredIsAdmin = !!isRealAdmin;
    const patch = {};
    if (!!me.hasPro !== desiredHasPro) patch.hasPro = desiredHasPro;
    if (!!me.isAdmin !== desiredIsAdmin) patch.isAdmin = desiredIsAdmin;
    if (Object.keys(patch).length > 0) {
      update(ref(db, `rooms/${roomCode}/players/${playerId}`), patch).catch(() => {});
    }
  }, [roomCode, playerId, !!me, me?.hasPro, me?.isAdmin, playerHasPro, isRealAdmin]);

  // Ochrona przed przypadkowym gestem „Wstecz” na telefonie w trakcie rundy
  useEffect(() => {
    if (!isActiveMatchPhase) return;
    try {
      window.history.pushState({ dopGuard: true }, "", window.location.href);
    } catch {
      // ignore
    }
    const onPopState = () => {
      try {
        window.history.pushState({ dopGuard: true }, "", window.location.href);
      } catch {
        // ignore
      }
      vibrate([30, 30, 30]);
    };
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [isActiveMatchPhase]);

  useEffect(() => {
    if (isInputScreen && wordListRef.current) {
      wordListRef.current.scrollTop = wordListRef.current.scrollHeight;
    }
  }, [myWords.length, isInputScreen]);

  useEffect(() => {
    const endsAt = room?.currentTurn?.countdownEndsAt;
    if (room?.phase !== "COUNTDOWN" || !endsAt) return;
    const t = setInterval(() => {
      const remMs = Math.max(0, endsAt - Date.now());
      setCountdownNum(Math.min(3, Math.ceil(remMs / 700)));
    }, 100);
    return () => clearInterval(t);
  }, [room?.phase, room?.currentTurn?.countdownEndsAt]);

  useEffect(() => {
    const endsAt = room?.currentTurn?.endsAt;
    if ((room?.phase !== "INPUT" && room?.phase !== "ALL_BATTLE" && room?.phase !== "DUEL_INPUT") || !endsAt) return;
    if (room?.paused) {
      setSecondsLeft(Math.max(0, Math.ceil((room.pausedRemainingMs || 0) / 1000)));
      return;
    }
    const t = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 5 && warnedAt5Ref.current !== endsAt && isActivePlayer) {
        warnedAt5Ref.current = endsAt;
        vibrate([40, 40, 40]);
      }
    }, 180);
    return () => clearInterval(t);
  }, [room?.phase, room?.currentTurn?.endsAt, room?.paused, room?.pausedRemainingMs, isActivePlayer]);

  // Anty-cheat (pomija widzów oraz czas Pauzy)
  useEffect(() => {
    if (!isInputScreen || !playerId || room?.paused) {
      activeLeaveRef.current = null;
      return;
    }

    const markAway = () => {
      if (phaseRef.current !== "INPUT" && phaseRef.current !== "ALL_BATTLE" && phaseRef.current !== "DUEL_INPUT") return;
      if (activeLeaveRef.current) return;
      const since = Date.now();
      const id = `${playerId}_${since}`;
      activeLeaveRef.current = { id, since };
      update(ref(db, `rooms/${roomCode}/currentTurn/away`), {
        [playerId]: { id, name: meNameRef.current, since },
      }).catch(() => {});
    };

    const markBack = () => {
      const pending = activeLeaveRef.current;
      if (!pending) return;
      const durationMs = Date.now() - pending.since;
      activeLeaveRef.current = null;
      update(ref(db, `rooms/${roomCode}/currentTurn/away`), { [playerId]: null }).catch(() => {});
      if (durationMs >= 2000) {
        update(ref(db, `rooms/${roomCode}/currentTurn/antiCheatReports/${pending.id}`), {
          playerId,
          name: meNameRef.current,
          since: pending.since,
          durationMs,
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

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      if (activeLeaveRef.current) {
        const pending = activeLeaveRef.current;
        const durationMs = Date.now() - pending.since;
        activeLeaveRef.current = null;
        update(ref(db, `rooms/${roomCode}/currentTurn/away`), { [playerId]: null }).catch(() => {});
        if (durationMs >= 2000) {
          update(ref(db, `rooms/${roomCode}/currentTurn/antiCheatReports/${pending.id}`), {
            playerId,
            name: meNameRef.current,
            since: pending.since,
            durationMs,
          }).catch(() => {});
        }
      }
    };
  }, [isInputScreen, playerId, roomCode, room?.paused]);

  async function joinGame(e) {
    e.preventDefault();
    if (!nick.trim() || !room) return;
    const existingPlayers = Object.values(room.players || {});
    const maxSlots = isDuel ? 1 : 3;
    const teamCount = existingPlayers.filter(
      (p) => p && p.role !== "spectator" && p.team === selectedTeam
    ).length;
    if (teamCount >= maxSlots) {
      alert(
        isDuel
          ? "To miejsce jest już zajęte! W trybie 1v1 wybierz drugi wolny kolor (Niebieski lub Czerwony)."
          : "Ta drużyna ma już komplet 3 graczy! Wybierz inny kolor albo wejdź jako Widz."
      );
      return;
    }
    vibrate(18);
    const newId = "p_" + Math.random().toString(36).slice(2, 8);
    const hasHost = existingPlayers.some((p) => p?.isHost);
    const isHost = !hasHost;
    const meta = TEAMS_META.find((t) => t.id === selectedTeam) || TEAMS_META[0];
    const existingTeam = room.teams?.[selectedTeam] || {};

    const updates = {
      [`players/${newId}`]: {
        name: nick.trim(),
        avatarId: selectedAvatar || "fox",
        role: "player",
        team: selectedTeam,
        isHost,
        ready: false,
        doneTyping: false,
        words: [],
        leftScreenCount: 0,
        online: true,
        sessionId: mySessionIdRef.current,
        lastSeen: Date.now(),
        hasPro: !!playerHasPro,
        isAdmin: !!isRealAdmin,
      },
      [`teams/${selectedTeam}`]: {
        name: existingTeam.name || meta.name,
        customName: existingTeam.customName || "",
        color: meta.hex,
        pawnId: existingTeam.pawnId || meta.defaultPawnId || "klasyczny",
        photo: existingTeam.photo || null,
        photoUpdatedAt: existingTeam.photoUpdatedAt || null,
        position: existingTeam.position || 0,
      },
    };
    if (room.phase === "WELCOME") updates.phase = "LOBBY";

    await update(ref(db, `rooms/${roomCode}`), updates);
    setSessionNotice("");
    safeStorageSet("local", `dopasowani_pid_${roomCode}`, newId);
    setPlayerId(newId);
  }

  async function joinAsSpectator(e) {
    e.preventDefault();
    if (!nick.trim() || !room) return;
    vibrate(16);
    const newId = "s_" + Math.random().toString(36).slice(2, 8);
    const updates = {
      [`players/${newId}`]: {
        name: nick.trim(),
        avatarId: selectedAvatar || "fox",
        role: "spectator",
        team: "spectator",
        isHost: false,
        ready: false,
        doneTyping: false,
        words: [],
        leftScreenCount: 0,
        online: true,
        sessionId: mySessionIdRef.current,
        lastSeen: Date.now(),
        hasPro: !!playerHasPro,
        isAdmin: !!isRealAdmin,
      },
    };
    if (room.phase === "WELCOME") updates.phase = "LOBBY";
    await update(ref(db, `rooms/${roomCode}`), updates);
    setSessionNotice("");
    safeStorageSet("local", `dopasowani_pid_${roomCode}`, newId);
    setPlayerId(newId);
  }

  async function takeOverPlayer(targetPid) {
    const target = playersObj[targetPid];
    if (!target) return;
    if (isPlayerCurrentlyOnline(target)) {
      setSessionNotice(`Gracz „${target.name}” jest obecnie online i gra na swoim telefonie!`);
      return;
    }
    setSessionNotice("");
    await update(ref(db, `rooms/${roomCode}/players/${targetPid}`), {
      online: true,
      sessionId: mySessionIdRef.current,
      lastSeen: Date.now(),
    });
    safeStorageSet("local", `dopasowani_pid_${roomCode}`, targetPid);
    setPlayerId(targetPid);
  }

  async function kickPlayerAsHost(targetPid) {
    if (!room || !me?.isHost || targetPid === playerId) return;
    const target = playersObj[targetPid];
    if (!target) return;
    if (!window.confirm(`Wyrzucić gracza „${target.name}” z Lobby?`)) return;

    vibrate(15);
    const updates = { [`players/${targetPid}`]: null };
    const remaining = Object.entries(playersObj).filter(([id]) => id !== targetPid);
    if (target.role !== "spectator" && target.team) {
      const leftInTeam = remaining.filter(
        ([, p]) => p.role !== "spectator" && p.team === target.team
      );
      if (leftInTeam.length === 0) {
        updates[`teams/${target.team}`] = null;
      }
    }
    await update(ref(db, `rooms/${roomCode}`), updates);
  }

  async function leaveRoomAsPlayer() {
    if (!room || !me) return;
    const isLobby = room.phase === "LOBBY" || room.phase === "WELCOME";
    const msg = isLobby ? "Opuścić lobby i wrócić do wyboru drużyny?" : "Opuścić trwającą grę?";
    if (!window.confirm(msg)) return;

    activeLeaveRef.current = null;
    const updates = { [`players/${playerId}`]: null };
    const remainingEntries = Object.entries(playersObj).filter(([pid]) => pid !== playerId);
    if (me.isHost && remainingEntries.length > 0) {
      const nextHost = remainingEntries.find(([, p]) => p.role !== "spectator") || remainingEntries[0];
      updates[`players/${nextHost[0]}/isHost`] = true;
    }
    if (!isSpectator && me.team) {
      const teammatesLeft = remainingEntries.filter(
        ([, p]) => p.role !== "spectator" && p.team === me.team
      );
      if (teammatesLeft.length === 0 && isLobby) {
        updates[`teams/${me.team}`] = null;
      }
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
    update(ref(db, `rooms/${roomCode}`), buildReturnToLobbyPatch(room));
  }


  function changeGameModeAsHost(nextMode) {
    if (me && !me.isHost && !isRealAdmin) return;
    if (nextMode !== "teams" && nextMode !== "duel_1v1") return;
    vibrate(16);
    const nextTiles =
      nextMode === "duel_1v1"
        ? KLASYCZNA_1V1_TILES
        : loadSavedTilesForMap(room?.settings?.selectedMapId || "klasyczna");
    const patch = {
      "settings/gameMode": nextMode,
      boardTiles: nextTiles,
      seriesWins: {},
    };
    if (nextMode === "duel_1v1") {
      // W 1v1 zresetuj nadmiarowych graczy w drużynie lub przenieś drugiego gracza na czerwony, jeśli obaj byli w niebieskim!
      const playingEntries = Object.entries(playersObj).filter(([, p]) => p && p.role !== "spectator");
      if (playingEntries.length === 2 && playingEntries[0][1].team === playingEntries[1][1].team) {
        const secondPid = playingEntries[1][0];
        const targetTeam = playingEntries[0][1].team === "blue" ? "red" : "blue";
        const meta = TEAMS_META.find((t) => t.id === targetTeam) || TEAMS_META[1];
        patch[`players/${secondPid}/team`] = targetTeam;
        const existingTarget = room?.teams?.[targetTeam] || {};
        patch[`teams/${targetTeam}`] = {
          name: existingTarget.name || meta.name,
          customName: existingTarget.customName || "",
          color: meta.hex,
          pawnId: existingTarget.pawnId || meta.defaultPawnId || "odkrywca",
          photo: existingTarget.photo || null,
          photoUpdatedAt: existingTarget.photoUpdatedAt || null,
          position: 0,
        };
      }
      patch["settings/selectedMapId"] = "klasyczna";
      patch["settings/selectedMap"] = "Klasyczna 1v1";
    }
    update(ref(db, `rooms/${roomCode}`), patch).catch(() => {});
  }

  function resetSeriesAsHost() {
    if (!me?.isHost && !isRealAdmin) return;
    vibrate(14);
    update(ref(db, `rooms/${roomCode}`), { seriesWins: {} }).catch(() => {});
  }

  function toggleDuelReject(pIdx, wIdx) {
    const key = `${pIdx}_${wIdx}`;
    const curRej = currentTurn.duelState?.rejected?.[key];
    update(ref(db, `rooms/${roomCode}/currentTurn/duelState/rejected`), {
      [key]: curRej ? null : true,
    }).catch(() => {});
  }

  function linkDuelCollision(a, b) {
    const curCols = [...toArray(currentTurn.duelState?.collisions)];
    const filtered = curCols.filter((p) => {
      const mem = toArray(p.members);
      return !mem.some(
        (m) => (m.pIdx === a.pIdx && m.wIdx === a.wIdx) || (m.pIdx === b.pIdx && m.wIdx === b.wIdx)
      );
    });
    const sorted = [a, b].sort((x, y) => x.pIdx - y.pIdx);
    filtered.push({
      id: `dcol_${sorted[0].wIdx}_${sorted[1].wIdx}_${Date.now()}`,
      wordA: sorted[0].word,
      wordB: sorted[1].word,
      label:
        sorted[0].word === sorted[1].word
          ? sorted[0].word
          : `${sorted[0].word} = ${sorted[1].word}`,
      members: sorted,
      auto: false,
    });
    update(ref(db, `rooms/${roomCode}/currentTurn/duelState`), { collisions: filtered }).catch(() => {});
  }

  function removeDuelCollision(index) {
    const curCols = [...toArray(currentTurn.duelState?.collisions)];
    curCols.splice(index, 1);
    update(ref(db, `rooms/${roomCode}/currentTurn/duelState`), { collisions: curCols }).catch(() => {});
  }

  function toggleCoverReject(wIdx) {
    const key = `0_${wIdx}`;
    const cur = currentTurn.coverShotState?.rejected?.[key];
    update(ref(db, `rooms/${roomCode}/currentTurn/coverShotState/rejected`), {
      [key]: cur ? null : true,
    }).catch(() => {});
  }

  function setCoverForceResult(mode) {
    update(ref(db, `rooms/${roomCode}/currentTurn/coverShotState`), {
      forceHit: mode === "hit",
      forceMiss: mode === "miss",
    }).catch(() => {});
  }

  function submitCoverShot() {
    if (!playerId || !room || room.paused) return;
    vibrate([18, 20, 18]);
    update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
      shotWord: shotWord.trim(),
      tabooCall: !!tabooCall,
      doneTyping: true,
    }).catch(() => {});
  }

  function unlockCoverShot() {
    if (!playerId || !room || room.paused) return;
    vibrate(12);
    update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
      doneTyping: false,
    }).catch(() => {});
  }

  function approveDuelAndMove() {
    const isCover = currentTurn?.duelVariant === "cover_shot" && !!currentTurn?.coverShotState;
    const patch = isCover
      ? buildApproveCoverShotPatch(room, KLASYCZNA_1V1_TILES)
      : buildApproveDuelPatch(room, KLASYCZNA_1V1_TILES);
    if (!patch) return;
    vibrate([20, 20, 20]);
    update(ref(db, `rooms/${roomCode}`), patch).catch(() => {});
  }

  function changeMapAsHost(nextMapId) {
    if (!me?.isHost && !isRealAdmin) return;
    const def = getMapById(nextMapId);
    if (def.premium && !roomHasPro) {
      setShowProModal(true);
      return;
    }
    const nextTiles = loadSavedTilesForMap(def.id);
    vibrate(15);
    update(ref(db, `rooms/${roomCode}`), {
      "settings/selectedMapId": def.id,
      "settings/selectedMap": def.name,
      boardTiles: nextTiles,
      boardState: { bridgeMode: "shortcut", bridgeFlippedAt: null },
    }).catch(() => {});
  }

  function toggleBetaProAsHost(enabled) {
    if (!isRealAdmin) return;
    vibrate(14);
    update(ref(db, `rooms/${roomCode}/settings`), { betaProDemo: !!enabled }).catch(() => {});
  }

  function startMatchAsHost() {
    if (!room) return;
    const allowSolo = isRealAdmin && !!room.settings?.testSoloMode;
    const patch = buildStartMatchPatch(room, boardTiles, allowSolo);
    if (!patch) {
      alert(
        allowSolo
          ? "Musi dołączyć przynajmniej 1 gracz (nie Widz)!"
          : isDuel
          ? "W trybie 1v1 potrzebujesz 1 gracza w Niebieskich i 1 gracza w Czerwonych!"
          : "Potrzebujesz min. jednej drużyny z 2 lub 3 graczami, żeby zacząć!"
      );
      return;
    }
    vibrate([25, 25, 25]);
    trackTelemetry("matchesStarted");
    update(ref(db, `rooms/${roomCode}`), patch);
  }

  function submitWord(e) {
    e.preventDefault();
    const clean = inputWord.trim();
    if (!clean || !me || room?.paused || me.doneTyping) return;
    const cur = toArray(me.words);
    if (cur.length >= myWordLimit) return;

    const normNew = normalizePl(clean);
    if (cur.some((existing) => normalizePl(existing) === normNew)) {
      vibrate([50, 40, 50]);
      setInputError("Już wpisałeś to słowo!");
      setTimeout(() => setInputError(""), 1800);
      return;
    }

    vibrate(14);
    setInputError("");
    update(ref(db, `rooms/${roomCode}/players/${playerId}`), { words: [...cur, clean] });
    setInputWord("");
    setTimeout(() => inputRef.current?.focus(), 20);
  }

  function removeWord(idxToRemove) {
    if (!me || secondsLeft <= 0 || room?.paused || me.doneTyping) return;
    vibrate(12);
    const cur = toArray(me.words);
    update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
      words: cur.filter((_, i) => i !== idxToRemove),
    });
    setTimeout(() => inputRef.current?.focus(), 20);
  }

  function toggleDoneTyping() {
    if (!me || room?.paused) return;
    vibrate([16, 20, 16]);
    update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
      doneTyping: !me.doneTyping,
    }).catch(() => {});
  }

  function togglePauseAsHost() {
    const patch = buildPauseTogglePatch(room);
    if (patch) {
      vibrate(20);
      update(ref(db, `rooms/${roomCode}`), patch);
    }
  }

  function forceEndRoundAsHost() {
    update(ref(db, `rooms/${roomCode}`), {
      paused: false,
      pausedRemainingMs: null,
      "currentTurn/endsAt": Date.now() - 50,
    });
  }

  function linkTwoWords(a, b) {
    if (isWordForbidden(a.word, forbidden) || isWordForbidden(b.word, forbidden)) {
      vibrate([50, 40, 50]);
      setJudgeError("Nie można połączyć zakazanego słowa (Tabu)!");
      setTimeout(() => setJudgeError(""), 2200);
      return;
    }
    vibrate(14);
    setJudgeError("");
    const pairs = [...toArray(currentTurn.matchedPairs)];
    const filtered = pairs.filter((p) => {
      const mem = toArray(p.members);
      if (mem.length > 0) {
        return !mem.some(
          (m) =>
            (m.pIdx === a.pIdx && m.wIdx === a.wIdx) ||
            (m.pIdx === b.pIdx && m.wIdx === b.wIdx)
        );
      }
      return true;
    });
    const sorted = [a, b].sort((x, y) => x.pIdx - y.pIdx);
    filtered.push({
      id: `man_${sorted[0].pIdx}_${sorted[0].wIdx}_${sorted[1].pIdx}_${sorted[1].wIdx}_${Date.now()}`,
      idxA: sorted[0].pIdx === 0 ? sorted[0].wIdx : undefined,
      idxB: sorted[1].pIdx === 1 ? sorted[1].wIdx : undefined,
      wordA: sorted[0].word,
      wordB: sorted[1].word,
      label:
        sorted[0].word === sorted[1].word
          ? sorted[0].word
          : `${sorted[0].word} = ${sorted[1].word}`,
      members: sorted,
      isTrio: false,
      auto: false,
    });
    update(ref(db, `rooms/${roomCode}/currentTurn`), { matchedPairs: filtered });
  }

  function attachWordToPair(pairIndex, item) {
    if (isWordForbidden(item.word, forbidden)) {
      vibrate([50, 40, 50]);
      setJudgeError("Nie można dopiąć zakazanego słowa (Tabu)!");
      setTimeout(() => setJudgeError(""), 2200);
      return;
    }
    vibrate(14);
    const pairs = [...toArray(currentTurn.matchedPairs)];
    const target = pairs[pairIndex];
    if (!target) return;
    const prevMembers = toArray(target.members);
    if (prevMembers.some((m) => m.pIdx === item.pIdx)) return;
    const nextMembers = [...prevMembers, item].sort((x, y) => x.pIdx - y.pIdx);
    const unique = Array.from(new Set(nextMembers.map((m) => String(m.word).trim())));
    pairs[pairIndex] = {
      ...target,
      members: nextMembers,
      label: unique.join(" = "),
      isTrio: nextMembers.length >= 3,
      auto: false,
    };
    update(ref(db, `rooms/${roomCode}/currentTurn`), { matchedPairs: pairs });
  }

  function removePair(index) {
    vibrate(12);
    const pairs = [...toArray(currentTurn.matchedPairs)];
    pairs.splice(index, 1);
    update(ref(db, `rooms/${roomCode}/currentTurn`), { matchedPairs: pairs });
  }

  function linkBattleWords(tid, a, b) {
    vibrate(14);
    const curPairs = [...toArray(currentTurn.battleResults?.[tid]?.matchedPairs)];
    const filtered = curPairs.filter((p) => {
      const mem = toArray(p.members);
      if (mem.length > 0) {
        return !mem.some(
          (m) =>
            (m.pIdx === a.pIdx && m.wIdx === a.wIdx) ||
            (m.pIdx === b.pIdx && m.wIdx === b.wIdx)
        );
      }
      return true;
    });
    const sorted = [a, b].sort((x, y) => x.pIdx - y.pIdx);
    filtered.push({
      id: `bman_${sorted[0].pIdx}_${sorted[0].wIdx}_${sorted[1].pIdx}_${sorted[1].wIdx}_${Date.now()}`,
      idxA: sorted[0].pIdx === 0 ? sorted[0].wIdx : undefined,
      idxB: sorted[1].pIdx === 1 ? sorted[1].wIdx : undefined,
      wordA: sorted[0].word,
      wordB: sorted[1].word,
      label:
        sorted[0].word === sorted[1].word
          ? sorted[0].word
          : `${sorted[0].word} = ${sorted[1].word}`,
      members: sorted,
      isTrio: false,
      auto: false,
    });
    update(ref(db, `rooms/${roomCode}/currentTurn/battleResults/${tid}`), {
      matchedPairs: filtered,
    });
  }

  function attachBattleWordToPair(tid, pairIndex, item) {
    vibrate(14);
    const pairs = [...toArray(currentTurn.battleResults?.[tid]?.matchedPairs)];
    const target = pairs[pairIndex];
    if (!target) return;
    const prevMembers = toArray(target.members);
    if (prevMembers.some((m) => m.pIdx === item.pIdx)) return;
    const nextMembers = [...prevMembers, item].sort((x, y) => x.pIdx - y.pIdx);
    const unique = Array.from(new Set(nextMembers.map((m) => String(m.word).trim())));
    pairs[pairIndex] = {
      ...target,
      members: nextMembers,
      label: unique.join(" = "),
      isTrio: nextMembers.length >= 3,
      auto: false,
    };
    update(ref(db, `rooms/${roomCode}/currentTurn/battleResults/${tid}`), {
      matchedPairs: pairs,
    });
  }

  function removeBattlePair(tid, index) {
    vibrate(12);
    const curPairs = [...toArray(currentTurn.battleResults?.[tid]?.matchedPairs)];
    curPairs.splice(index, 1);
    update(ref(db, `rooms/${roomCode}/currentTurn/battleResults/${tid}`), {
      matchedPairs: curPairs,
    });
  }

  function judgeApproveAndMove() {
    const patch = buildApproveJudgePatch(room, boardTiles);
    if (!patch) return;
    vibrate([20, 20, 20]);
    update(ref(db, `rooms/${roomCode}`), patch);
  }

  function applyBattleResultsAsJudge() {
    const patch = buildApplyBattleResultsPatch(room, boardTiles);
    if (!patch) return;
    vibrate([20, 20, 20]);
    update(ref(db, `rooms/${roomCode}`), patch);
  }


  function sendReaction(emoji) {
    if (!me || reactionCooldown) return;
    vibrate(14);
    setReactionCooldown(true);
    setTimeout(() => setReactionCooldown(false), 700);
    const rid = `rx_${playerId}_${Date.now()}`;
    update(ref(db, `rooms/${roomCode}/reactions`), {
      [rid]: {
        emoji,
        senderId: playerId,
        senderName: me.name,
        isVip: isClairvoyantVip,
        at: Date.now(),
      },
    }).catch(() => {});
  }

  function toggleLastChanceVaBanque() {
    if (!canUseLastChanceVb) return;
    const nextActive = !currentTurn.vaBanqueLastChance;
    vibrate(nextActive ? [35, 30, 35] : 14);
    update(ref(db, `rooms/${roomCode}/currentTurn`), {
      vaBanqueActive: nextActive,
      vaBanqueLastChance: nextActive,
      vaBanqueTarget: nextActive ? VA_BANQUE_TARGET : null,
    }).catch(() => {});
  }

  async function handleRecapCard(preferShare) {
    if (!room || recapBusy) return;
    setRecapBusy(true);
    try {
      vibrate(18);
      await shareOrDownloadRecapCard(room, Math.max(1, boardTiles.length - 1), preferShare);
    } finally {
      setRecapBusy(false);
    }
  }

  function nextTurnAsHost() {
    const patch = buildNextTurnPatch(room, boardTiles);
    if (!patch) return;
    vibrate(15);
    update(ref(db, `rooms/${roomCode}`), patch);
  }

  if (!room) {
    return (
      <MobileStageBackdrop className="min-h-screen justify-center p-5 text-center">
        <div className="game-card-3d rounded-3xl p-6 max-w-sm w-full mx-auto space-y-4">
          <h1 className="text-3xl font-display font-bold">Dopasowani</h1>

          {roomStatus === "loading" && (
            <div className="space-y-2">
              <p className="font-black text-base">Łączę z pokojem {roomCode}…</p>
              {slowConnect && (
                <p className="text-xs font-bold text-amber-800 bg-amber-100 border border-amber-300 rounded-xl p-2.5">
                  Łączenie trwa dłużej niż zwykle. Jeśli skanowałeś aparatem na Androidzie, kliknij
                  menu (⋮) i wybierz <b>„Otwórz w Chrome”</b>.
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
        <BuildBadge />
    </MobileStageBackdrop>
    );
  }

  if (!me) {
    return (
      <>
        <PhoneJoinView
          roomCode={roomCode}
          room={room}
          playersObj={playersObj}
          nick={nick}
          setNick={setNick}
          selectedAvatar={selectedAvatar}
          setSelectedAvatar={setSelectedAvatar}
          selectedTeam={selectedTeam}
          setSelectedTeam={setSelectedTeam}
          sessionNotice={sessionNotice}
          authUser={authUser}
          isRealAdmin={isRealAdmin}
          onOpenAuth={() => setShowAuthModal(true)}
          onJoin={joinGame}
          onJoinSpectator={joinAsSpectator}
          onTakeOverPlayer={takeOverPlayer}
          onChangeGameMode={changeGameModeAsHost}
          onBackToStart={onBackToStart}
        />
        {showAuthModal && (
          <AdminLoginModal
            authUser={authUser}
            isAdmin={isRealAdmin}
            onRefresh={(u) => setAuthUser(toPlainUser(u))}
            onClose={() => setShowAuthModal(false)}
          />
        )}
      </>
    );
  }

  const myTeamMeta = isSpectator
    ? null
    : TEAMS_META.find((t) => t.id === me.team) || TEAMS_META[0];
  const myTeamData = isSpectator ? null : room.teams?.[me.team];
  const myTeamPawnId = myTeamData?.pawnId || myTeamMeta?.defaultPawnId || "klasyczny";
  const headerBg = isSpectator ? "#0369A1" : myTeamMeta.hex;
  const headerSubtitle = isSpectator
    ? "Widz"
    : getTeamDisplayName(me.team, myTeamData, playersObj);
  const isLobbyPhase = room.phase === "LOBBY" || room.phase === "WELCOME";

  return (
    <MobileStageBackdrop
      dimForTyping={isInputScreen}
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
      className={isInputScreen ? "" : "min-h-screen"}
    >
      {/* Smukła pigułka statusu gracza / widza */}
      <div className={`shrink-0 ${isInputScreen ? "px-2 pt-1.5" : "px-3 pt-2.5"}`}>
        <header
          className={`rounded-2xl border-[2.5px] border-amber-950 shadow-[0_3px_0_#78350F] flex items-center justify-between text-white font-display font-bold ${
            isInputScreen ? "px-2.5 py-1 text-xs" : "px-3 py-2 text-base"
          }`}
          style={{ backgroundColor: headerBg }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isSpectator ? (
              <span className="w-7 h-7 rounded-full bg-white/25 flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </span>
            ) : (
              <TeamPhotoMedallion
                photo={myTeamData?.photo}
                pawnId={myTeamPawnId}
                teamId={me.team}
                color={myTeamMeta.hex}
                size="xs"
              />
            )}
            <span className="text-base leading-none shrink-0">{getAvatarEmoji(me.avatarId)}</span>
            {me.isHost && (
              <Crown
                className={
                  isInputScreen
                    ? "w-3.5 h-3.5 text-amber-300 shrink-0"
                    : "w-4 h-4 text-amber-300 shrink-0"
                }
              />
            )}
            <span className="truncate">
              {isClairvoyantVip ? "🔮 " : ""}{me.name} · {headerSubtitle}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 font-sans">
            {isRealAdmin && !isInputScreen && (
              <span className="text-[10px] bg-amber-300 text-amber-950 px-1.5 py-0.5 rounded-full font-black">
                ADMIN
              </span>
            )}
            <span className="text-[11px] bg-black/25 px-2 py-0.5 rounded-full font-black">
              {roomCode}
            </span>
            {!isInputScreen && (
              <button
                type="button"
                onClick={leaveRoomAsPlayer}
                className="p-1 rounded-lg bg-black/25 hover:bg-black/40"
                title={isLobbyPhase ? "Opuść lobby" : "Opuść grę"}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </header>

        {!firebaseConnected && (
          <div className="mt-1.5 px-3 py-1 rounded-xl bg-red-600 text-white border-2 border-amber-950 text-[11px] font-black flex items-center justify-center gap-1.5 animate-pulse">
            <WifiOff className="w-3.5 h-3.5" /> Brak zasięgu — ponowne łączenie z grą…
          </div>
        )}
      </div>

      <main
        className={`flex-1 min-h-0 flex flex-col ${
          isInputScreen ? "p-2 gap-1.5 overflow-hidden" : "p-3.5 justify-between gap-3"
        }`}
      >
        {isLobbyPhase && (
          <PhoneLobbyView
            room={room}
            roomCode={roomCode}
            playerId={playerId}
            playersObj={playersObj}
            me={me}
            myTeamMeta={myTeamMeta}
            myTeamData={myTeamData}
            isRealAdmin={isRealAdmin}
            roomHasPro={roomHasPro}
            playerHasPro={playerHasPro}
            authUser={authUser}
            isDuel={isDuel}
            seriesWins={seriesWins}
            onResetSeries={resetSeriesAsHost}
            onChangeGameMode={changeGameModeAsHost}
            onChangeMap={changeMapAsHost}
            onToggleBetaPro={toggleBetaProAsHost}
            onOpenPro={() => setShowProModal(true)}
            onStartMatch={startMatchAsHost}
            onKickPlayer={kickPlayerAsHost}
            onLeaveRoom={leaveRoomAsPlayer}
            onOpenAuth={() => setShowAuthModal(true)}
          />
        )}

        {room.phase === "READY" && (
          <div className="game-card-3d rounded-3xl p-5 text-center space-y-4 my-auto">
            {isActivePlayer ? (
              <>
                <div className="text-xs font-black uppercase tracking-wider text-amber-800">
                  {currentTurn.isWarmup
                    ? "RUNDA NA ROZGRZEWKĘ (bez ruchu!)"
                    : isDuel
                    ? currentTurn.senderTeamId === me.team
                      ? "🛡️ Twoja rola: NADAWCA"
                      : "🎯 Twoja rola: STRZELEC"
                    : currentTurn.tileType === "BATTLE"
                    ? "Grają wszyscy naraz!"
                    : "Wasza kolej!"}
                </div>
                <h2 className="text-3xl font-display font-bold">
                  {currentTurn.tileType === "NORMAL"
                    ? `${myWordLimit} słów`
                    : getTileInfo(currentTurn.tileType, isDuel)?.label}
                </h2>
                <div className="inline-block px-3 py-1 rounded-xl bg-blue-100 border-2 border-blue-800 text-blue-950 font-black text-xs">
                  Limit: {myWordLimit} słów ·{" "}
                  {currentTurn.tileType === "TABOO"
                    ? "Zakazane słowa (Słowo / Obrazek)"
                    : isDuel
                    ? currentTurn.senderTeamId === me.team
                      ? "Wpisz skojarzenia (blefuj przed Strzelcem!)"
                      : "Wpisz 1 pewniaka, którego użyje Nadawca!"
                    : "Bęben: Słowo / Obrazek"}
                </div>
                {Number(myTeamData?.hotStreak || 0) >= 2 && (
                  <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-black">
                    <Flame className="w-3.5 h-3.5" /> JESTEŚCIE W GAZIE! (seria {myTeamData.hotStreak})
                  </div>
                )}

                <p className="text-sm font-bold text-amber-900">
                  {getTileInfo(currentTurn.tileType, isDuel)?.desc}
                </p>

                {/* VA BANQUE OSTATNIEJ SZANSY (1x na grę dla ostatniej drużyny!) */}
                {canUseLastChanceVb && (
                  <div className="rounded-2xl border-[3px] border-amber-950 bg-gradient-to-b from-yellow-200 to-amber-300 p-3 space-y-2 vabanque-glow text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase text-amber-950 flex items-center gap-1">
                        <Sparkles className="w-4 h-4 text-amber-800 shrink-0" /> VA BANQUE OSTATNIEJ SZANSY
                      </span>
                      <span className="text-[10px] font-black bg-amber-950 text-amber-200 px-2 py-0.5 rounded-full">
                        1x NA GRĘ
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-amber-950/90 leading-snug">
                      Jesteście z tyłu — możecie zagrać Va Banque! Trafcie <b>min. 4 słowa = BONUS +2 pola</b>.
                      Porażka = <b>0 pkt i -1 pole</b>.
                    </p>
                    <button
                      type="button"
                      disabled={me.ready}
                      onClick={toggleLastChanceVaBanque}
                      className={`w-full py-2 rounded-xl border-2 border-amber-950 font-black text-xs transition ${
                        currentTurn.vaBanqueLastChance
                          ? "bg-amber-950 text-amber-200"
                          : "bg-white text-amber-950"
                      }`}
                    >
                      {currentTurn.vaBanqueLastChance
                        ? "✓ AKTYWNE VA BANQUE (kliknij, by anulować)"
                        : "ODPAL VA BANQUE OSTATNIEJ SZANSY!"}
                    </button>
                  </div>
                )}

                {/* BRAMA SCHODÓW (#40) */}
                {currentTurn.tileType === "STAIRS_GATE" && (
                  <div className="rounded-2xl border-[3px] border-amber-950 bg-yellow-200 p-3 space-y-1 vabanque-glow">
                    <div className="text-sm font-display font-bold uppercase text-amber-950">
                      🪜 BRAMA SCHODÓW! Cel: min. 5 trafień
                    </div>
                    <div className="text-xs font-bold text-amber-900">
                      5+ trafień = <b>wbiegacie schodami pod Koronę!</b> · 0–4 = idziecie dalej pętlą w stronę Mostu.
                    </div>
                  </div>
                )}

                {/* ZWROTNICA MOSTU (#26) */}
                {currentTurn.tileType === "TURNTABLE" && (
                  <div className="rounded-2xl border-[3px] border-cyan-950 bg-cyan-100 p-3 space-y-1">
                    <div className="text-sm font-display font-bold uppercase text-cyan-950">
                      🧭 RUNDA O MOST!
                    </div>
                    <div className="text-xs font-bold text-cyan-900">
                      <b>4+ trafienia</b> = 100% Skrót do Korony · <b>2–3</b> = Ruletka 50/50 · <b>1</b> = Pętla Lochów!
                    </div>
                  </div>
                )}

                {/* GLOBALNE EFEKTY CHAOSU NA TĘ RUNDĘ */}
                {(currentTurn.roundTimeOverride === 20 || currentTurn.doubleTaboo || currentTurn.globalDoublePoints) && (
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {currentTurn.roundTimeOverride === 20 && (
                      <span className="px-2.5 py-1 rounded-xl bg-red-600 text-white text-xs font-black">
                        ⏱️ SABOTAŻ 20s (wszyscy!)
                      </span>
                    )}
                    {currentTurn.doubleTaboo && (
                      <span className="px-2.5 py-1 rounded-xl bg-orange-600 text-white text-xs font-black">
                        🚫 KLĄTWA 4× TABU!
                      </span>
                    )}
                    {currentTurn.globalDoublePoints && (
                      <span className="px-2.5 py-1 rounded-xl bg-yellow-300 border-2 border-amber-950 text-amber-950 text-xs font-black">
                        🔥 STAWKA ×2!
                      </span>
                    )}
                  </div>
                )}

                {myTeamData?.dungeonExitReady && (
                  <div className="inline-block px-3 py-1 rounded-xl bg-indigo-100 border-2 border-indigo-900 text-indigo-950 text-xs font-black">
                    ⇄ Powrót z Lochów — ruszacie prosto na Zwrotnicę Mostu!
                  </div>
                )}

                {/* ZASADA VA BANQUE (STAŁY PRÓG: MIN. 4 TRAFIENIA) */}
                {isVaBanqueTurn && (
                  <div className="rounded-2xl border-[3px] border-amber-950 bg-yellow-200 p-3 space-y-1 vabanque-glow">
                    <div className="text-sm font-display font-bold uppercase text-amber-950">
                      {isDuel ? "VA BANQUE (Gospodarz pola)" : "VA BANQUE! Cel: min. 4 trafienia"}
                    </div>
                    <div className="text-xs font-bold text-amber-900">
                      {isDuel
                        ? <>Wygrana runda = <b>+2 pola bonus</b> · Przegrana = <b>-1 pole</b> (rywal idzie normalnie)</>
                        : <>4+ trafienia = <b>trafienia + 2 bonus</b> · Mniej niż 4 = <b>0 pkt i -1 pole</b></>}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={me.ready}
                  onClick={() => {
                    vibrate([18, 20, 18]);
                    const readyPatch = { [`players/${playerId}/ready`]: true };
                    if (isVaBanqueTurn && !currentTurn.vaBanqueTarget) {
                      readyPatch["currentTurn/vaBanqueTarget"] = VA_BANQUE_TARGET;
                    }
                    update(ref(db, `rooms/${roomCode}`), readyPatch);
                  }}
                  className={`w-full py-4 rounded-2xl btn-3d font-display font-bold text-2xl ${
                    me.ready ? "bg-emerald-300 opacity-85" : "bg-amber-400"
                  }`}
                >
                  {me.ready
                    ? isDuel
                      ? "CZEKAM NA RYWALA ✓"
                      : currentTurn.tileType === "BATTLE"
                      ? "CZEKAM NA POZOSTAŁYCH ✓"
                      : "CZEKAM NA DRUŻYNĘ ✓"
                    : "JESTEM GOTOWY!"}
                </button>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-display font-bold">Patrz na ekran TV</h2>
                <p className="text-sm font-bold text-amber-800">
                  Teraz grają:{" "}
                  <b>
                    {getTeamDisplayName(
                      currentTurn.teamId,
                      room.teams?.[currentTurn.teamId],
                      playersObj
                    )}
                  </b>{" "}
                  ({currentTurn.wordLimit || 5} słów)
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
                type="button"
                onClick={returnToLobbyAsHost}
                className="w-full pt-1 text-xs font-bold text-amber-800 underline flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Wróć do Lobby
              </button>
            )}
          </div>
        )}

        {room.phase === "ROLLING" && (
          <div className="game-card-3d rounded-3xl p-8 text-center space-y-3 my-auto">
            <h2 className="text-2xl font-display font-bold">Bęben kręci się na TV!</h2>
            <p className="text-sm font-bold text-amber-800">Słowo czy Obrazek? Szykuj kciuki…</p>
            {me.isHost && (
              <button
                type="button"
                onClick={returnToLobbyAsHost}
                className="pt-2 text-xs font-bold text-amber-800 underline"
              >
                Wróć do Lobby
              </button>
            )}
          </div>
        )}

        {room.phase === "COUNTDOWN" && (
          <div className="game-card-3d rounded-3xl p-8 text-center space-y-3 my-auto">
            <div className="text-sm font-black uppercase text-amber-800">Start za…</div>
            <div key={countdownNum} className="countdown-pop text-8xl font-display font-bold">
              {countdownNum > 0 ? countdownNum : "!"}
            </div>
            {me.isHost && (
              <button
                type="button"
                onClick={returnToLobbyAsHost}
                className="pt-2 text-xs font-bold text-amber-800 underline"
              >
                Wróć do Lobby
              </button>
            )}
          </div>
        )}

        {(room.phase === "INPUT" || room.phase === "ALL_BATTLE" || room.phase === "DUEL_INPUT") && (
          <PhoneInputView
            room={room}
            roomCode={roomCode}
            playerId={playerId}
            me={me}
            currentTurn={currentTurn}
            isActivePlayer={isActivePlayer}
            wordLimit={myWordLimit}
            forbidden={forbidden}
            myWords={myWords}
            myGuess={myGuess}
            secondsLeft={secondsLeft}
            totalRoundSec={totalRoundSec}
            inputWord={inputWord}
            setInputWord={setInputWord}
            shotWord={shotWord}
            setShotWord={(val) => {
              setShotWord(val);
              if (playerId) {
                update(ref(db, `rooms/${roomCode}/players/${playerId}`), { shotWord: val }).catch(() => {});
              }
            }}
            tabooCall={tabooCall}
            onToggleTabooCall={() => {
              const next = !tabooCall;
              setTabooCall(next);
              if (playerId) {
                update(ref(db, `rooms/${roomCode}/players/${playerId}`), { tabooCall: next }).catch(() => {});
              }
            }}
            inputError={inputError}
            inputRef={inputRef}
            wordListRef={wordListRef}
            isClairvoyantVip={isClairvoyantVip}
            reactionCooldown={reactionCooldown}
            onSendReaction={sendReaction}
            onSubmitWord={submitWord}
            onRemoveWord={removeWord}
            onToggleDoneTyping={toggleDoneTyping}
            onSubmitShot={submitCoverShot}
            onUnlockShot={unlockCoverShot}
            onTogglePause={togglePauseAsHost}
            onForceEndRound={forceEndRoundAsHost}
            onReturnToLobby={returnToLobbyAsHost}
          />
        )}

        {(room.phase === "BATTLE_RESULT" || room.phase === "JUDGE" || room.phase === "DUEL_JUDGE") && (
          <PhoneJudgeView
            mode={room.phase}
            roomCode={roomCode}
            playersObj={playersObj}
            me={me}
            currentTurn={currentTurn}
            isJudge={isJudge}
            forbidden={forbidden}
            judgeError={judgeError}
            battleJudgeTeamId={battleJudgeTeamId}
            setBattleJudgeTeamId={setBattleJudgeTeamId}
            onLinkTwoWords={linkTwoWords}
            onAttachWordToPair={attachWordToPair}
            onRemovePair={removePair}
            onLinkBattleWords={linkBattleWords}
            onAttachBattleWordToPair={attachBattleWordToPair}
            onRemoveBattlePair={removeBattlePair}
            onApproveJudge={judgeApproveAndMove}
            onToggleDuelReject={toggleDuelReject}
            onLinkDuelCollision={linkDuelCollision}
            onRemoveDuelCollision={removeDuelCollision}
            onApproveDuel={approveDuelAndMove}
            onToggleCoverReject={toggleCoverReject}
            onSetCoverForceResult={setCoverForceResult}
            onApplyBattleResults={applyBattleResultsAsJudge}
            isClairvoyantVip={isClairvoyantVip}
            reactionCooldown={reactionCooldown}
            onSendReaction={sendReaction}
            onReturnToLobby={returnToLobbyAsHost}
          />
        )}

        {room.phase === "MOVE" && (
          <div className="game-card-3d rounded-3xl p-6 text-center space-y-4 my-auto">
            <h2 className="text-xl font-display font-bold">{room.lastMoveText}</h2>
            {room.lastMoveCommentary && (
              <p className="text-xs font-black text-amber-800 italic">
                „{room.lastMoveCommentary}”
              </p>
            )}
            {((seriesWins.blue || 0) > 0 || (seriesWins.red || 0) > 0 || isDuel) && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-amber-100 border-2 border-amber-950 font-black text-xs">
                <span>🏆 Seria:</span>
                <span className="text-blue-700">{seriesWins.blue || 0}</span>
                <span>:</span>
                <span className="text-red-700">{seriesWins.red || 0}</span>
              </div>
            )}
            {me.isHost ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={nextTurnAsHost}
                  className="w-full py-4 rounded-2xl bg-amber-400 btn-3d font-display font-bold text-2xl"
                >
                  {room.pendingWinnerTeamId ? "🏆 POKAŻ PODIUM →" : "NASTĘPNA TURA →"}
                </button>
                <button
                  type="button"
                  onClick={returnToLobbyAsHost}
                  className="w-full py-2.5 rounded-2xl bg-white btn-3d-sm font-black text-sm flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" /> Wróć do Lobby
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-bold text-amber-800">
                  Czekamy aż Host przejdzie do kolejnej tury…
                </p>
                <ReactionSenderBar
                  onSend={sendReaction}
                  isVip={isClairvoyantVip}
                  cooldown={reactionCooldown}
                />
              </div>
            )}
          </div>
        )}

        {room.phase === "FINISHED" && (
          <div className="game-card-3d rounded-3xl p-6 text-center space-y-4 my-auto">
            <Trophy className="w-14 h-14 mx-auto text-amber-500" />
            <h2 className="text-2xl font-display font-bold">
              Wygrywają{" "}
              {getTeamDisplayName(
                room.winnerTeamId,
                room.teams?.[room.winnerTeamId],
                playersObj
              )}
              !
            </h2>
            {room.lastMoveCommentary && (
              <p className="text-xs font-black text-amber-800 italic">
                „{room.lastMoveCommentary}”
              </p>
            )}

            {((seriesWins.blue || 0) > 0 || (seriesWins.red || 0) > 0 || isDuel) && (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-gradient-to-r from-blue-100 via-amber-100 to-red-100 border-2 border-amber-950 font-black text-sm">
                <span>🏆 Wynik serii:</span>
                <span className="text-blue-700">
                  {getTeamDisplayName("blue", room.teams?.blue, playersObj)}: {seriesWins.blue || 0}
                </span>
                <span>:</span>
                <span className="text-red-700">
                  {getTeamDisplayName("red", room.teams?.red, playersObj)}: {seriesWins.red || 0}
                </span>
              </div>
            )}

            <GalaAwardsGrid awards={endgameAwards} compact />

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={recapBusy}
                onClick={() => handleRecapCard(true)}
                className="py-3 px-2 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-400 btn-3d-sm font-display font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Share2 className="w-4 h-4 shrink-0" /> {recapBusy ? "…" : "Udostępnij"}
              </button>
              <button
                type="button"
                disabled={recapBusy}
                onClick={() => handleRecapCard(false)}
                className="py-3 px-2 rounded-2xl bg-white btn-3d-sm font-display font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-4 h-4 shrink-0" /> Pobierz PNG
              </button>
            </div>

            {me.isHost && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={startMatchAsHost}
                  className="w-full py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-xl flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" /> ZAGRAJ PONOWNIE
                </button>
                <button
                  type="button"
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

      {showProModal && (
        <ProModal
          isRealAdmin={isRealAdmin}
          playerHasPro={playerHasPro}
          roomHasPro={roomHasPro}
          onBetaChanged={(on) => setBetaProLocal(!!on)}
          onClose={() => setShowProModal(false)}
        />
      )}

      {showAuthModal && (
        <AdminLoginModal
          authUser={authUser}
          isAdmin={isRealAdmin}
          onRefresh={(u) => setAuthUser(toPlainUser(u))}
          onClose={() => setShowAuthModal(false)}
        />
      )}
      <BuildBadge />
    </MobileStageBackdrop>
  );
}
