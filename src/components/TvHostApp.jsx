import React, { useEffect, useRef, useState } from "react";
import { ref, set, update, onValue, get, increment } from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";
import { db, auth } from "../firebase";
import {
  getMapById,
  loadSavedTilesForMap,
  isValidTilesForMap,
  toArray,
  generateRoomCode,
  getTeamDisplayName,
  getTileById,
  ZAMEK_CHUTE_PATH,
  KLASYCZNA_1V1_TILES,
  TEAMS_META,
} from "../gameData";
import {
  safeStorageGet,
  safeStorageSet,
  toPlainUser,
  isUserAdmin,
  hasRoomPro,
  createEmptyStats,
} from "../utils/storage";
import {
  playSfx,
  playVoiceover,
  syncRoundMusic,
  stopRoundMusic,
  unlockAudio,
} from "../utils/sound";
import {
  buildFinishInputPatch,
  buildFinishCoverShotPatch,
  buildFinishBattlePatch,
  buildNextTurnPatch,
  buildReturnToLobbyPatch,
  buildPauseTogglePatch,
  getAllPlayingPlayerIds,
  getPlayerWordLimit,
  isRoomInFinalLap,
} from "../utils/gameEngine";
import { fireConfetti } from "../utils/confetti";
import { trackTelemetry } from "../utils/telemetry";
import { usePreloadPromptImage } from "./CommonUI";
import TvBoardView from "./TvBoardView";
import TvGameScreens from "./TvGameScreens";

export default function TvHostApp({ onManualJoin, onExitToLanding }) {
  const [roomCode, setRoomCode] = useState(() => {
    const saved = safeStorageGet("session", "dopasowani_tv_room");
    if (saved) return saved;
    const fresh = generateRoomCode();
    safeStorageSet("session", "dopasowani_tv_room", fresh);
    return fresh;
  });

  // Firebase Auth
  const [authUser, setAuthUser] = useState(null);
  const [previewAsGuest, setPreviewAsGuest] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [adminToast, setAdminToast] = useState("");
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const [room, setRoom] = useState(null);
  const roomRef = useRef(null);
  roomRef.current = room;

  const isRealAdmin = isUserAdmin(authUser);
  const effectiveAdmin = isRealAdmin && !previewAsGuest;
  const isPremium = effectiveAdmin;
  const roomHasPro = hasRoomPro(room, effectiveAdmin);

  // Osobne sterowanie SFX i Muzyką
  const [sfxMuted, setSfxMuted] = useState(
    () => safeStorageGet("local", "dopasowani_sfx_muted") === "1"
  );
  const [musicMuted, setMusicMuted] = useState(
    () => safeStorageGet("local", "dopasowani_music_muted") === "1"
  );
  const sfxMutedRef = useRef(sfxMuted);
  sfxMutedRef.current = sfxMuted;

  useEffect(() => {
    safeStorageSet("local", "dopasowani_sfx_muted", sfxMuted ? "1" : "0");
  }, [sfxMuted]);

  useEffect(() => {
    safeStorageSet("local", "dopasowani_music_muted", musicMuted ? "1" : "0");
  }, [musicMuted]);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [devOpen, setDevOpen] = useState(false);

  const isDuel = room?.settings?.gameMode === "duel_1v1" || !!room?.currentTurn?.isDuel;
  const selectedMapId = isDuel ? "klasyczna" : room?.settings?.selectedMapId || "klasyczna";
  const currentMap = getMapById(selectedMapId);
  const [tiles, setTiles] = useState(() => loadSavedTilesForMap("klasyczna"));
  const effectiveTiles = isDuel ? KLASYCZNA_1V1_TILES : tiles;

  // Edytor pól (tylko Admin)
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState("edit");
  const [editingTileIdx, setEditingTileIdx] = useState(null);
  const [movingTileIdx, setMovingTileIdx] = useState(null);

  // Modal Eksport / Import JSON (tylko Admin)
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonMode, setJsonMode] = useState("export");
  const [jsonText, setJsonText] = useState("");
  const [jsonFeedback, setJsonFeedback] = useState("");
  const jsonTextareaRef = useRef(null);

  // Animacje pionków, banerów, fotobudki i reaktywność planszy
  const [displayPositions, setDisplayPositions] = useState({});
  const [hoppingTeamId, setHoppingTeamId] = useState(null);
  const [hoppingTeamIds, setHoppingTeamIds] = useState({});
  const [boardShake, setBoardShake] = useState(false);
  const [boardShakeHard, setBoardShakeHard] = useState(false);
  const [activeBanner, setActiveBanner] = useState(null);
  const [activeChaosEvent, setActiveChaosEvent] = useState(null);
  const [activeTurntableEvent, setActiveTurntableEvent] = useState(null);
  const [previewBridgeAngle, setPreviewBridgeAngle] = useState(null);
  const [trapdoorOpen, setTrapdoorOpen] = useState(false);
  const [overridePawnPos, setOverridePawnPos] = useState(null);
  const handledBridgeFlipRef = useRef(null);
  const handledChaosAtRef = useRef(null);
  const handledTrapdoorAtRef = useRef(null);
  const handledTurntableAtRef = useRef(null);
  const handledPathAtRef = useRef(null);
  const handledPathsByTeamAtRef = useRef(null);
  const handledBouncesByTeamAtRef = useRef(null);
  const pathQueueRef = useRef({});
  const pendingTurntableRef = useRef(null);
  const pendingTrapdoorRef = useRef(null);
  const lastHeartbeatRef = useRef(0);
  const [photoboothEvent, setPhotoboothEvent] = useState(null);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const seenReactionsRef = useRef(new Set());
  const [revealedPairCount, setRevealedPairCount] = useState(99);
  const judgeRevealKeyRef = useRef("");
  const [bounceTick, setBounceTick] = useState(0);
  const bounceQueueRef = useRef({});
  const handledBounceAtRef = useRef(null);
  const handledBannerAtRef = useRef(null);
  const seenPhotoTimestampsRef = useRef({});
  const photosInitializedRef = useRef(false);

  // Timery i bęben losujący
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [countdownNum, setCountdownNum] = useState(3);
  const [rollPreview, setRollPreview] = useState("WORD");
  const [rollStep, setRollStep] = useState(0);
  const [rollLocked, setRollLocked] = useState(false);
  const endedEndsAtRef = useRef(null);

  // Anty-cheat kolejka i baner TV
  const [activeAlert, setActiveAlert] = useState(null);
  const seenAwayRef = useRef({});
  const handledLeaveIdsRef = useRef(new Set());
  const alertHideTimerRef = useRef(null);
  const lastWinPhaseRef = useRef(false);
  const lastConfettiJudgeRef = useRef(null);

  const boardBoxRef = useRef(null);
  usePreloadPromptImage(room?.currentTurn?.prompt);
  const maxTileIdx = Math.max(0, effectiveTiles.length - 1);

  const joinUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
  const isLocalhost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(toPlainUser(u));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    return () => {
      stopRoundMusic();
    };
  }, []);

  useEffect(() => {
    if (!adminToast) return;
    const t = setTimeout(() => setAdminToast(""), 3200);
    return () => clearTimeout(t);
  }, [adminToast]);

  // Efekt „Fotobudki” w Lobby, gdy drużyna prześle nowe selfie z aparatu!
  useEffect(() => {
    const teamsObj = room?.teams || {};
    if (!photosInitializedRef.current) {
      if (room) {
        Object.entries(teamsObj).forEach(([tid, t]) => {
          if (t?.photoUpdatedAt) seenPhotoTimestampsRef.current[tid] = t.photoUpdatedAt;
        });
        photosInitializedRef.current = true;
      }
      return;
    }

    let newest = null;
    Object.entries(teamsObj).forEach(([tid, t]) => {
      if (t?.photo && t?.photoUpdatedAt && seenPhotoTimestampsRef.current[tid] !== t.photoUpdatedAt) {
        seenPhotoTimestampsRef.current[tid] = t.photoUpdatedAt;
        newest = {
          teamId: tid,
          teamName: getTeamDisplayName(tid, t, room?.players),
          photo: t.photo,
          color: t.color,
          at: t.photoUpdatedAt,
        };
      }
    });

    if (newest) {
      playSfx("shutter", sfxMutedRef.current);
      setPhotoboothEvent(newest);
      const t = setTimeout(() => setPhotoboothEvent(null), 1900);
      return () => clearTimeout(t);
    }
  }, [room?.teams]);


  // Latające reakcje emoji na żywo na TV (VIP Złote Reakcje dla lidera Jasnowidza)
  useEffect(() => {
    const raw = room?.reactions;
    if (!raw || typeof raw !== "object") return;
    const now = Date.now();
    const fresh = [];

    Object.entries(raw).forEach(([rid, r]) => {
      if (!r || !r.emoji || seenReactionsRef.current.has(rid)) return;
      seenReactionsRef.current.add(rid);
      if (now - Number(r.at || 0) > 6000) return;
      const onLeft = Math.random() < 0.5;
      const leftPct = onLeft ? 5 + Math.random() * 11 : 83 + Math.random() * 11;
      fresh.push({
        id: rid,
        emoji: r.emoji,
        senderName: r.senderName || "",
        isVip: !!r.isVip,
        leftPct: Number(leftPct.toFixed(1)),
        at: now,
      });
    });

    if (fresh.length === 0) return;
    setFloatingReactions((prev) => [...prev.slice(-14), ...fresh]);
    const timers = fresh.map((item) =>
      setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((x) => x.id !== item.id));
      }, 2900)
    );
    return () => timers.forEach(clearTimeout);
  }, [room?.reactions]);

  // Stopniowe odsłanianie trafień na TV w fazie JUDGE z rosnącym dźwiękiem combo!
  useEffect(() => {
    if (room?.phase !== "JUDGE") {
      judgeRevealKeyRef.current = "";
      setRevealedPairCount(99);
      return;
    }
    const pairs = toArray(room?.currentTurn?.matchedPairs);
    const turnKey = `${room?.currentTurn?.endsAt || ""}_${room?.currentTurn?.prompt?.id || ""}`;

    if (judgeRevealKeyRef.current !== turnKey) {
      judgeRevealKeyRef.current = turnKey;
      if (pairs.length === 0) {
        setRevealedPairCount(0);
        return;
      }
      setRevealedPairCount(0);
      const timers = [];
      for (let i = 1; i <= pairs.length; i++) {
        timers.push(
          setTimeout(() => {
            setRevealedPairCount(i);
            playSfx("match", sfxMutedRef.current, { combo: i });
          }, i * 380)
        );
      }
      return () => timers.forEach(clearTimeout);
    } else {
      // Jeśli Sędzia ręcznie dopiął lub odpiął parę po wstępnym odsłonięciu — pokaż od razu!
      setRevealedPairCount((prev) => (prev < pairs.length ? pairs.length : prev));
    }
  }, [room?.phase, room?.currentTurn?.endsAt, room?.currentTurn?.prompt?.id, room?.currentTurn?.matchedPairs]);

  // Synchronizacja muzyki w tle (wycisza się podczas Pauzy)
  const isFinalLap = isRoomInFinalLap(room, effectiveTiles);
  const isTypingPhase =
    room?.phase === "INPUT" || room?.phase === "ALL_BATTLE" || room?.phase === "DUEL_INPUT";
  useEffect(() => {
    const urgent = isTypingPhase && secondsLeft > 0 && secondsLeft <= 10;
    syncRoundMusic(isTypingPhase && !room?.paused, musicMuted, urgent, isFinalLap, selectedMapId);
  }, [isTypingPhase, room?.paused, musicMuted, secondsLeft, isFinalLap, selectedMapId]);

  // Synchronizacja pól aktywnej mapy (lokalne domyślne + globalne z Firebase + auto-naprawa starych boardTiles!)
  useEffect(() => {
    const localDefault = loadSavedTilesForMap(selectedMapId);
    setTiles(localDefault);
    if (isDuel) return undefined;
    if (roomRef.current) {
      const existingBoard = toArray(roomRef.current.boardTiles);
      if (!isValidTilesForMap(currentMap, existingBoard) || existingBoard.length !== localDefault.length) {
        update(ref(db, `rooms/${roomCode}`), { boardTiles: localDefault }).catch(() => {});
      }
    }

    const mapRef = ref(db, `maps/${currentMap.firebaseKey}/tiles`);
    const unsub = onValue(mapRef, (snap) => {
      if (snap.exists()) {
        const arr = toArray(snap.val());
        if (isValidTilesForMap(currentMap, arr)) {
          setTiles(arr);
          if (roomRef.current) {
            update(ref(db, `rooms/${roomCode}`), { boardTiles: arr }).catch(() => {});
          }
        }
      }
    });
    return () => unsub();
  }, [selectedMapId, currentMap.firebaseKey, roomCode, isDuel]);

  function saveTilesForCurrentMap(nextTiles) {
    if (!effectiveAdmin) return;
    const indexed = nextTiles.map((t, idx) => ({ ...t, id: currentMap.hasBridge ? (t.id ?? idx) : idx }));
    setTiles(indexed);
    const skey = currentMap.hasBridge ? `dopasowani_map_${selectedMapId}_v7` : `dopasowani_map_${selectedMapId}_v4`;
    safeStorageSet("local", skey, JSON.stringify(indexed));
    update(ref(db, `rooms/${roomCode}`), { boardTiles: indexed }).catch(() => {});
    if (isRealAdmin) {
      set(ref(db, `maps/${currentMap.firebaseKey}/tiles`), indexed)
        .then(() => setAdminToast("Zapisano mapę globalnie dla wszystkich graczy!"))
        .catch(() => setAdminToast("Zapisano lokalnie (brak uprawnień zapisu do /maps w Firebase)."));
    }
  }

  // Sprzątanie starych pokoi (>24h) w panelu Admina
  async function cleanupOldRooms() {
    if (!effectiveAdmin) return;
    setDevOpen(false);
    try {
      const snap = await get(ref(db, "rooms"));
      if (!snap.exists()) {
        setAdminToast("Brak pokoi do wyczyszczenia.");
        return;
      }
      const allRooms = snap.val() || {};
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      const deletions = {};
      let count = 0;

      Object.entries(allRooms).forEach(([code, data]) => {
        if (code === roomCode) return;
        const created = Number(data?.createdAt || 0);
        if (!created || created < cutoff) {
          deletions[code] = null;
          count++;
        }
      });

      if (count === 0) {
        setAdminToast("Baza czysta — brak pokoi starszych niż 24h.");
        return;
      }

      await update(ref(db, "rooms"), deletions);
      setAdminToast(`Usunięto ${count} starych pokoi (>24h).`);
    } catch (err) {
      setAdminToast(`Błąd czyszczenia pokoi: ${err?.message || "brak uprawnień"}`);
    }
  }

  // Wyrzucenie gracza w Lobby przez Admina na TV
  async function kickPlayerFromTv(pid) {
    if (!effectiveAdmin || !roomRef.current) return;
    const playersObj = roomRef.current.players || {};
    const target = playersObj[pid];
    if (!target) return;
    if (!window.confirm(`Wyrzucić gracza ${target.name} z Lobby?`)) return;

    const updates = { [`players/${pid}`]: null };
    const remaining = Object.entries(playersObj).filter(([id]) => id !== pid);
    if (target.isHost && remaining.length > 0) {
      const nextHost = remaining.find(([, p]) => p.role !== "spectator") || remaining[0];
      updates[`players/${nextHost[0]}/isHost`] = true;
    }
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

  function openJsonModal(mode = "export") {
    if (!effectiveAdmin) return;
    setJsonMode(mode);
    setJsonFeedback("");
    setJsonText(mode === "export" ? JSON.stringify(tiles, null, 2) : "");
    setJsonModalOpen(true);
  }

  function handleCopyJson() {
    const text = jsonText || JSON.stringify(tiles, null, 2);
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(text)
        .then(() => setJsonFeedback("Skopiowano JSON do schowka!"))
        .catch(() => fallbackCopy());
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      try {
        if (jsonTextareaRef.current) {
          jsonTextareaRef.current.focus();
          jsonTextareaRef.current.select();
          const ok = document.execCommand("copy");
          setJsonFeedback(
            ok
              ? "Skopiowano JSON do schowka!"
              : "Zaznacz tekst w polu powyżej i naciśnij Ctrl+C."
          );
        }
      } catch {
        setJsonFeedback("Zaznacz tekst w polu powyżej i naciśnij Ctrl+C.");
      }
    }
  }

  function handleDownloadJson() {
    try {
      const blob = new Blob([JSON.stringify(tiles, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dopasowani-mapa-${selectedMapId}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setJsonFeedback("Pobrano plik JSON!");
    } catch {
      setJsonFeedback("Nie udało się pobrać pliku — użyj kopiowania tekstu.");
    }
  }

  function handleImportJson() {
    try {
      const parsed = JSON.parse(jsonText);
      if (!Array.isArray(parsed) || parsed.length < 2) {
        setJsonFeedback("Błąd: JSON musi być tablicą z minimum 2 polami.");
        return;
      }
      const cleaned = parsed.map((t, i) => ({
        id: i,
        x: Math.max(0, Math.min(100, Number(t.x) || 50)),
        y: Math.max(0, Math.min(100, Number(t.y) || 50)),
        type: t.type || (i === 0 ? "START" : i === parsed.length - 1 ? "FINISH" : "NORMAL"),
        wordLimit: Math.max(3, Math.min(8, Number(t.wordLimit) || 5)),
      }));
      saveTilesForCurrentMap(cleaned);
      setEditingTileIdx(null);
      setMovingTileIdx(null);
      setJsonFeedback(`Zaimportowano ${cleaned.length} pól i zapisano!`);
    } catch (e) {
      setJsonFeedback(`Błąd składni JSON: ${e.message}`);
    }
  }

  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // Utwórz pokój w Firebase (uruchamia się WYŁĄCZNIE dla nowego roomCode — nie nadpisuje wybranej mapy!)
  useEffect(() => {
    photosInitializedRef.current = false;
    seenPhotoTimestampsRef.current = {};
    const roomRefDb = ref(db, `rooms/${roomCode}`);

    async function initRoom() {
      const snap = await get(roomRefDb);
      if (!snap.exists()) {
        const defaultDef = getMapById("klasyczna");
        let officialTiles = loadSavedTilesForMap(defaultDef.id);
        try {
          const mapSnap = await get(ref(db, `maps/${defaultDef.firebaseKey}/tiles`));
          if (mapSnap.exists() && isValidTilesForMap(defaultDef, toArray(mapSnap.val()))) {
            officialTiles = toArray(mapSnap.val());
          }
        } catch {
          // użyj domyślnych lokalnie
        }
        setTiles(officialTiles);
        trackTelemetry("roomsCreated");
        set(roomRefDb, {
          roomCode,
          phase: "LOBBY",
          paused: false,
          pausedRemainingMs: null,
          finalRound: null,
          createdAt: Date.now(),
          boardTiles: officialTiles,
          seriesWins: {},
          settings: {
            gameMode: "teams",
            roundTimeSec: 40,
            testSoloMode: false,
            warmupRound: false,
            showPromptOnPhones: false,
            betaProDemo: false,
            selectedMapId: "klasyczna",
            selectedMap: "Klasyczna",
            selectedPawnId: "klasyczny",
          },
          customPrompts: {},
          stats: createEmptyStats(),
          teams: {},
          players: {},
          turnOrder: [],
          turnIndex: 0,
          usedPromptIds: [],
          usedWordCategories: [],
          lastWordCategory: null,
          currentTurn: null,
          lastMoveText: "",
          lastMoveCommentary: "",
          lastMoveType: "normal",
          lastMovePoints: 0,
          lastMoveBanner: null,
          lastMoveBounce: null,
          winnerTeamId: null,
        });
      } else {
        const existing = snap.val();
        const existingMapId = existing?.settings?.selectedMapId || "klasyczna";
        const existingDef = getMapById(existingMapId);
        let officialTiles = loadSavedTilesForMap(existingDef.id);
        try {
          const mapSnap = await get(ref(db, `maps/${existingDef.firebaseKey}/tiles`));
          if (mapSnap.exists() && isValidTilesForMap(existingDef, toArray(mapSnap.val()))) {
            officialTiles = toArray(mapSnap.val());
          }
        } catch {
          // użyj domyślnych lokalnie
        }
        setTiles(officialTiles);
        const patch = { boardTiles: officialTiles };
        if (!existing?.settings?.selectedMapId) {
          patch["settings/selectedMapId"] = existingDef.id;
          patch["settings/selectedMap"] = existingDef.name;
        }
        if (existing?.phase === "WELCOME") {
          patch.phase = "LOBBY";
        }
        update(roomRefDb, patch);
      }
    }

    initRoom();
    const unsub = onValue(roomRefDb, (snap) => {
      if (snap.exists()) setRoom(snap.val());
    });
    return () => unsub();
  }, [roomCode]);

  // Fanfary i konfetti przy wygranej
  useEffect(() => {
    if (room?.phase === "FINISHED" && !lastWinPhaseRef.current) {
      lastWinPhaseRef.current = true;
      trackTelemetry("matchesFinished");
      playSfx("win", sfxMutedRef.current);
      playVoiceover("win", sfxMutedRef.current);
      fireConfetti({ intense: true });
    } else if (room?.phase !== "FINISHED") {
      lastWinPhaseRef.current = false;
    }
  }, [room?.phase]);

  // Konfetti przy 4+ trafieniach w fazie JUDGE
  useEffect(() => {
    if (room?.phase !== "JUDGE") return;
    const pairs = toArray(room?.currentTurn?.matchedPairs);
    const key = `${room?.currentTurn?.endsAt}_${pairs.length}`;
    if (pairs.length >= 4 && lastConfettiJudgeRef.current !== key) {
      lastConfettiJudgeRef.current = key;
      fireConfetti({ intense: false });
    }
  }, [room?.phase, room?.currentTurn?.matchedPairs, room?.currentTurn?.endsAt]);


  // Dźwięk obracanego mostu (dla ręcznego testu Admina)
  useEffect(() => {
    const flippedAt = room?.boardState?.bridgeFlippedAt;
    if (!flippedAt) return;
    if (handledBridgeFlipRef.current === null) {
      handledBridgeFlipRef.current = flippedAt;
      return;
    }
    if (handledBridgeFlipRef.current === flippedAt) return;
    handledBridgeFlipRef.current = flippedAt;
    if (!room?.lastTurntableEvent) {
      playSfx("bridge_turn", sfxMutedRef.current);
      setBoardShake(true);
      const t = setTimeout(() => setBoardShake(false), 620);
      return () => clearTimeout(t);
    }
  }, [room?.boardState?.bridgeFlippedAt, room?.lastTurntableEvent]);

  // Ruletka Skrzyni Chaosu w fazie MOVE
  useEffect(() => {
    if (room?.phase !== "MOVE") {
      setActiveChaosEvent(null);
      return;
    }
    const ev = room?.lastChaosEvent;
    if (ev && ev.at && handledChaosAtRef.current !== ev.at) {
      handledChaosAtRef.current = ev.at;
      setActiveChaosEvent(ev);
    }
  }, [room?.phase, room?.lastChaosEvent]);

  // Reset efektów Zwrotnicy i Zapadni przy wyjściu z fazy MOVE
  useEffect(() => {
    if (room?.phase !== "MOVE") {
      setActiveTurntableEvent(null);
      setPreviewBridgeAngle(null);
      setTrapdoorOpen(false);
      setOverridePawnPos(null);
      pendingTurntableRef.current = null;
      pendingTrapdoorRef.current = null;
    }
  }, [room?.phase]);

  // Uruchom zjazd zjeżdżalnią Zapadni (dokładnie w chwili, gdy pionek doskoczy na pole ▼!)
  function triggerTrapdoorSlide(td) {
    if (!td) return;
    playSfx("trapdoor", sfxMutedRef.current);
    setTrapdoorOpen(true);
    setBoardShakeHard(true);
    setTimeout(() => setBoardShakeHard(false), 760);

    ZAMEK_CHUTE_PATH.forEach((pt, idx) => {
      setTimeout(() => {
        setOverridePawnPos({ teamId: td.teamId, x: pt.x, y: pt.y });
        if (idx === ZAMEK_CHUTE_PATH.length - 1) {
          setDisplayPositions((prev) => ({ ...prev, [td.teamId]: td.toTileId }));
        }
      }, 280 + idx * 175);
    });

    setTimeout(() => {
      setOverridePawnPos(null);
      setTrapdoorOpen(false);
    }, 280 + ZAMEK_CHUTE_PATH.length * 175 + 450);
  }

  // Po zakończeniu animacji Zwrotnicy Mostu — wznów skoki pionka po wybranej odnodze (Skrót albo Lochy)!
  function handleTurntableDone() {
    const ev = activeTurntableEvent;
    setActiveTurntableEvent(null);
    setPreviewBridgeAngle(null);
    if (ev && ev.teamId) {
      const post = toArray(ev.postSteps);
      if (post.length > 0) {
        pathQueueRef.current[ev.teamId] = { steps: post, idx: 0 };
      }
      setBounceTick((x) => x + 1);
    }
  }

  // Wielkie banery Mario Party + efekty planszy przy ruchu
  useEffect(() => {
    if (room?.phase !== "MOVE") {
      setActiveBanner(null);
      return;
    }
    const b = room.lastMoveBanner;
    if (b && b.at && handledBannerAtRef.current !== b.at) {
      handledBannerAtRef.current = b.at;
      setActiveBanner(b);
      if (b.kind === "trap") {
        playSfx("trap", sfxMutedRef.current);
        setBoardShake(true);
        setTimeout(() => setBoardShake(false), 540);
      } else if (b.title && b.title.includes("TARCZA")) {
        playSfx("shield_break", sfxMutedRef.current);
      } else {
        playSfx("banner", sfxMutedRef.current);
        if (b.kind === "shortcut" || b.kind === "telepathy" || b.kind === "vabanque_win") {
          fireConfetti({ intense: false });
        }
      }
      const hideT = setTimeout(() => setActiveBanner(null), 2400);
      return () => clearTimeout(hideT);
    } else if (room.lastMoveType === "trap" && !room.lastMoveBounce && !room.lastTrapdoorEvent) {
      playSfx("trap", sfxMutedRef.current);
      setBoardShake(true);
      const t = setTimeout(() => setBoardShake(false), 520);
      return () => clearTimeout(t);
    }
  }, [room?.phase, room?.lastMoveBanner, room?.lastMoveType, room?.lastMoveBounce, room?.lastTrapdoorEvent]);

  // Sekwencyjne skakanie pionków po grafie pól (z kolejkowaną Zwrotnicą Mostu, odbiciami i zsuwnią Zapadni!)
  useEffect(() => {
    const teamsObj = room?.teams || {};
    const teamIds = Object.keys(teamsObj);
    if (teamIds.length === 0) return;

    if (room?.phase === "LOBBY") {
      bounceQueueRef.current = {};
      pathQueueRef.current = {};
      pendingTurntableRef.current = null;
      pendingTrapdoorRef.current = null;
      const nextMap = {};
      let changed = false;
      for (const tid of teamIds) {
        const t = teamsObj[tid]?.position || 0;
        nextMap[tid] = t;
        if (displayPositions[tid] !== t) changed = true;
      }
      if (changed) setDisplayPositions(nextMap);
      return;
    }

    if (activeTurntableEvent || overridePawnPos || activeChaosEvent) return;

    const tt = room?.phase === "MOVE" ? room?.lastTurntableEvent : null;
    if (tt && tt.teamId && handledTurntableAtRef.current !== tt.at) {
      handledTurntableAtRef.current = tt.at;
      const pre = toArray(tt.preSteps);
      if (pre.length > 0) {
        pathQueueRef.current[tt.teamId] = { steps: pre, idx: 0 };
        pendingTurntableRef.current = tt;
      } else {
        setActiveTurntableEvent(tt);
        return;
      }
    }

    const td = room?.phase === "MOVE" ? room?.lastTrapdoorEvent : null;
    if (td && td.teamId && handledTrapdoorAtRef.current !== td.at) {
      handledTrapdoorAtRef.current = td.at;
      pendingTrapdoorRef.current = td;
    }

    const bounce = room?.phase === "MOVE" ? room?.lastMoveBounce : null;
    if (bounce && bounce.teamId && handledBounceAtRef.current !== bounce.at) {
      handledBounceAtRef.current = bounce.at;
      const fwd = toArray(bounce.forwardPath);
      const bck = toArray(bounce.bouncePath);
      bounceQueueRef.current[bounce.teamId] = {
        steps: [...fwd, { pause: true }, ...bck],
        idx: 0,
      };
    }

    const mvPath = room?.phase === "MOVE" ? room?.lastMovePath : null;
    if (
      mvPath &&
      mvPath.teamId &&
      handledPathAtRef.current !== mvPath.at &&
      toArray(mvPath.steps).length > 0 &&
      !pendingTurntableRef.current
    ) {
      handledPathAtRef.current = mvPath.at;
      pathQueueRef.current[mvPath.teamId] = {
        steps: toArray(mvPath.steps),
        idx: 0,
      };
    }

    // Równoczesne skoki dla pojedynku 1v1 (obaj gracze idą o swoje punkty!)
    const multiBounces = room?.phase === "MOVE" ? room?.lastMoveBouncesByTeam : null;
    if (multiBounces && multiBounces._at && handledBouncesByTeamAtRef.current !== multiBounces._at) {
      handledBouncesByTeamAtRef.current = multiBounces._at;
      Object.entries(multiBounces).forEach(([tid, info]) => {
        if (tid === "_at" || !info) return;
        bounceQueueRef.current[tid] = {
          steps: [...toArray(info.forwardPath), { pause: true }, ...toArray(info.bouncePath)],
          idx: 0,
        };
      });
    }

    const multiPaths = room?.phase === "MOVE" ? room?.lastMovePathsByTeam : null;
    if (multiPaths && multiPaths._at && handledPathsByTeamAtRef.current !== multiPaths._at) {
      handledPathsByTeamAtRef.current = multiPaths._at;
      Object.entries(multiPaths).forEach(([tid, steps]) => {
        if (tid === "_at") return;
        const arr = toArray(steps);
        if (arr.length > 0) {
          pathQueueRef.current[tid] = { steps: arr, idx: 0 };
        }
      });
    }

    const timers = [];
    for (const tid of teamIds) {
      const target = teamsObj[tid]?.position || 0;
      const cur = displayPositions[tid];

      if (cur === undefined) {
        setDisplayPositions((prev) => ({ ...prev, [tid]: target }));
        continue;
      }

      const bq = bounceQueueRef.current[tid];
      if (bq && bq.idx < bq.steps.length) {
        const nextStep = bq.steps[bq.idx];
        const t = setTimeout(() => {
          bq.idx += 1;
          if (nextStep && typeof nextStep === "object" && nextStep.pause) {
            playSfx("trap", sfxMutedRef.current);
            setBoardShake(true);
            setTimeout(() => setBoardShake(false), 480);
            setBounceTick((x) => x + 1);
          } else {
            setHoppingTeamId(tid);
            setHoppingTeamIds((prev) => ({ ...prev, [tid]: true }));
            playSfx("hop", sfxMutedRef.current);
            setDisplayPositions((prev) => ({ ...prev, [tid]: nextStep }));
            setTimeout(() => {
              setHoppingTeamId(null);
              setHoppingTeamIds((prev) => ({ ...prev, [tid]: false }));
            }, 220);
          }
        }, 240);
        timers.push(t);
        continue;
      } else if (bq) {
        delete bounceQueueRef.current[tid];
      }

      const pq = pathQueueRef.current[tid];
      if (pq && pq.idx < pq.steps.length) {
        const nextStep = pq.steps[pq.idx];
        const t = setTimeout(() => {
          pq.idx += 1;
          setHoppingTeamId(tid);
          setHoppingTeamIds((prev) => ({ ...prev, [tid]: true }));
          playSfx("hop", sfxMutedRef.current);
          setDisplayPositions((prev) => ({ ...prev, [tid]: nextStep }));
          setTimeout(() => {
            setHoppingTeamId(null);
            setHoppingTeamIds((prev) => ({ ...prev, [tid]: false }));
          }, 220);
        }, 240);
        timers.push(t);
        continue;
      } else if (pq) {
        delete pathQueueRef.current[tid];
        if (pendingTurntableRef.current && pendingTurntableRef.current.teamId === tid) {
          const ev = pendingTurntableRef.current;
          pendingTurntableRef.current = null;
          setActiveTurntableEvent(ev);
          continue;
        }
        if (pendingTrapdoorRef.current && pendingTrapdoorRef.current.teamId === tid) {
          const evTd = pendingTrapdoorRef.current;
          pendingTrapdoorRef.current = null;
          triggerTrapdoorSlide(evTd);
          continue;
        }
      }

      if (pendingTrapdoorRef.current && pendingTrapdoorRef.current.teamId === tid) {
        const evTd = pendingTrapdoorRef.current;
        pendingTrapdoorRef.current = null;
        triggerTrapdoorSlide(evTd);
        continue;
      }

      if (cur !== target) {
        const t = setTimeout(() => {
          setHoppingTeamId(tid);
          playSfx("hop", sfxMutedRef.current);
          setDisplayPositions((prev) => ({ ...prev, [tid]: target }));
          setTimeout(() => setHoppingTeamId(null), 220);
        }, 300);
        timers.push(t);
      }
    }

    return () => timers.forEach(clearTimeout);
  }, [
    room?.teams,
    room?.phase,
    room?.lastMoveBounce,
    room?.lastMovePath,
    room?.lastMovePathsByTeam,
    room?.lastMoveBouncesByTeam,
    room?.lastTurntableEvent,
    room?.lastTrapdoorEvent,
    displayPositions,
    bounceTick,
    activeTurntableEvent,
    overridePawnPos,
    activeChaosEvent,
  ]);

  // Po zakończeniu animacji wejścia pionka na ostatnie pole (Koronę/Metę) — przytrzymaj chwilę z fanfarami i przejdź do podium!
  useEffect(() => {
    if (room?.phase !== "MOVE" || !room?.pendingWinnerTeamId) return;
    if (activeTurntableEvent || overridePawnPos || activeChaosEvent) return;

    const teamsObj = room.teams || {};
    const anyMoving = Object.entries(teamsObj).some(([tid, t]) => {
      const target = t?.position || 0;
      const cur = displayPositions[tid];
      const pq = pathQueueRef.current[tid];
      const bq = bounceQueueRef.current[tid];
      return (
        cur !== target ||
        (pq && pq.idx < pq.steps.length) ||
        (bq && bq.idx < bq.steps.length)
      );
    });
    if (anyMoving) return;

    // Pionek właśnie wylądował na ostatnim polu — krótkie konfetti na planszy i po 2.2s otwieramy podium!
    fireConfetti({ intense: false });
    const t = setTimeout(() => {
      const cur = roomRef.current;
      if (!cur || cur.phase !== "MOVE" || !cur.pendingWinnerTeamId) return;
      update(ref(db, `rooms/${roomCode}`), {
        phase: "FINISHED",
        winnerTeamId: cur.pendingWinnerTeamId,
        pendingWinnerTeamId: null,
        lastMoveBanner: null,
        paused: false,
        pausedRemainingMs: null,
      }).catch(() => {});
    }, 2200);

    return () => clearTimeout(t);
  }, [
    room?.phase,
    room?.pendingWinnerTeamId,
    room?.teams,
    displayPositions,
    activeTurntableEvent,
    overridePawnPos,
    activeChaosEvent,
    roomCode,
  ]);

  // ANTY-CHEAT
  useEffect(() => {
    const phase = room?.phase;
    if (
      phase !== "INPUT" &&
      phase !== "ALL_BATTLE" &&
      phase !== "DUEL_INPUT" &&
      phase !== "JUDGE" &&
      phase !== "DUEL_JUDGE" &&
      phase !== "BATTLE_RESULT"
    ) {
      return;
    }

    const triggerAlert = (pid, name, reason, durationSec = null) => {
      if (alertHideTimerRef.current) clearTimeout(alertHideTimerRef.current);
      setActiveAlert({ name, reason, durationSec, at: Date.now() });
      playSfx("alert", sfxMutedRef.current);
      update(ref(db, `rooms/${roomCode}/stats/antiCheatViolations`), {
        [pid]: increment(1),
      }).catch(() => {});
      alertHideTimerRef.current = setTimeout(() => setActiveAlert(null), 4800);
    };

    const checkViolations = () => {
      const curRoom = roomRef.current;
      if (!curRoom) return;
      const now = Date.now();
      const awayObj = curRoom.currentTurn?.away || {};

      Object.entries(awayObj).forEach(([pid, info]) => {
        if (!info || !info.since) return;
        const key = `${pid}_${info.since}`;
        if (seenAwayRef.current[key]) return;
        if (now - info.since >= 2000) {
          seenAwayRef.current[key] = true;
          triggerAlert(pid, info.name || "Gracz", "zminimalizował aplikację (>2s)");
        }
      });

      const reportsObj = curRoom.currentTurn?.antiCheatReports || {};
      Object.entries(reportsObj).forEach(([rid, rep]) => {
        if (!rep || handledLeaveIdsRef.current.has(rid)) return;
        const awayKey = `${rep.playerId}_${rep.since}`;
        if (seenAwayRef.current[awayKey]) {
          handledLeaveIdsRef.current.add(rid);
          return;
        }
        if ((rep.durationMs || 0) >= 2000) {
          handledLeaveIdsRef.current.add(rid);
          seenAwayRef.current[awayKey] = true;
          const sec = Math.max(2, Math.round(rep.durationMs / 1000));
          triggerAlert(rep.playerId, rep.name || "Gracz", "wyszedł z aplikacji w trakcie rundy", sec);
        }
      });
    };

    checkViolations();
    const interval = setInterval(checkViolations, 500);
    return () => clearInterval(interval);
  }, [room?.phase, room?.currentTurn?.away, room?.currentTurn?.antiCheatReports, roomCode]);

  // READY → ROLLING (wszyscy aktywni gotowi)
  useEffect(() => {
    if (!room || room.phase !== "READY" || !room.currentTurn) return;
    const playersObj = room.players || {};
    const activeIds = toArray(room.currentTurn.activePlayerIds).filter((id) => !!playersObj[id]);
    if (activeIds.length === 0) return;
    if (!activeIds.every((id) => playersObj[id]?.ready)) return;

    update(ref(db, `rooms/${roomCode}`), { phase: "ROLLING" });
  }, [room?.phase, room?.players, room?.currentTurn?.activePlayerIds, roomCode]);

  // BĘBEN LOSUJĄCY
  useEffect(() => {
    if (room?.phase !== "ROLLING") return;
    setRollLocked(false);
    setRollStep(0);

    const tileType = roomRef.current?.currentTurn?.tileType;
    if (tileType === "BATTLE") playVoiceover("battle", sfxMutedRef.current);
    else if (tileType === "FAST") playVoiceover("fast", sfxMutedRef.current);
    else if (tileType === "TABOO") playVoiceover("taboo", sfxMutedRef.current);
    if (tileType === "VA_BANQUE" || roomRef.current?.currentTurn?.vaBanqueActive) {
      playSfx("vabanque", sfxMutedRef.current);
    }

    const schedule = [75, 155, 240, 335, 445, 575, 725, 900, 1100, 1320];
    const timeouts = [];

    schedule.forEach((ms, idx) => {
      const t = setTimeout(() => {
        setRollPreview(idx % 2 === 0 ? "WORD" : "IMAGE");
        setRollStep(idx + 1);
        playSfx("reel_tick", sfxMutedRef.current, { step: idx });
      }, ms);
      timeouts.push(t);
    });

    const lockT = setTimeout(() => {
      const finalKind = roomRef.current?.currentTurn?.promptKind || "WORD";
      setRollPreview(finalKind);
      setRollLocked(true);
      playSfx("reel_lock", sfxMutedRef.current);
    }, 1500);
    timeouts.push(lockT);

    const goCountdown = setTimeout(() => {
      const curT = roomRef.current?.currentTurn;
      const nextPhase =
        curT?.isDuel || roomRef.current?.settings?.gameMode === "duel_1v1"
          ? "DUEL_INPUT"
          : curT?.tileType === "BATTLE"
          ? "ALL_BATTLE"
          : "INPUT";
      update(ref(db, `rooms/${roomCode}`), {
        phase: "COUNTDOWN",
        "currentTurn/nextPhaseAfterCountdown": nextPhase,
        "currentTurn/countdownEndsAt": Date.now() + 2100,
      });
    }, 2250);
    timeouts.push(goCountdown);

    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [room?.phase, room?.currentTurn?.prompt?.id, roomCode]);

  // Odliczanie 3..2..1..START
  useEffect(() => {
    const endsAt = room?.currentTurn?.countdownEndsAt;
    if (room?.phase !== "COUNTDOWN" || !endsAt) return;

    let lastShown = -1;
    const interval = setInterval(() => {
      const remMs = Math.max(0, endsAt - Date.now());
      const rem = Math.min(3, Math.ceil(remMs / 700));
      if (rem !== lastShown) {
        lastShown = rem;
        setCountdownNum(rem);
        if (rem > 0) playSfx("tick", sfxMutedRef.current);
      }
      if (remMs <= 0) {
        clearInterval(interval);
        const curRoom = roomRef.current;
        if (!curRoom) return;
        const nextPhase = curRoom.currentTurn?.nextPhaseAfterCountdown || "INPUT";
        const dur =
          curRoom.currentTurn?.roundTimeOverride ||
          (curRoom.currentTurn?.tileType === "FAST"
            ? 20
            : curRoom.settings?.roundTimeSec || 40);
        playSfx("go", sfxMutedRef.current);
        update(ref(db, `rooms/${roomCode}`), {
          phase: nextPhase,
          paused: false,
          pausedRemainingMs: null,
          "currentTurn/endsAt": Date.now() + dur * 1000,
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [room?.phase, room?.currentTurn?.countdownEndsAt, roomCode]);

  // Timer rundy (obsługuje Pauzę)
  useEffect(() => {
    const endsAt = room?.currentTurn?.endsAt;
    if ((room?.phase !== "INPUT" && room?.phase !== "ALL_BATTLE" && room?.phase !== "DUEL_INPUT") || !endsAt) return;

    if (room?.paused) {
      setSecondsLeft(Math.max(0, Math.ceil((room.pausedRemainingMs || 0) / 1000)));
      return;
    }

    let prevSec = -1;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (rem !== prevSec) {
        prevSec = rem;
        setSecondsLeft(rem);
        if (rem <= 10 && rem > 0) {
          const hbNow = Date.now();
          if (hbNow - lastHeartbeatRef.current >= (rem <= 5 ? 680 : 950)) {
            lastHeartbeatRef.current = hbNow;
            playSfx("heartbeat", sfxMutedRef.current, { critical: rem <= 5 });
          }
          if (rem <= 5) playSfx("tick", sfxMutedRef.current, { urgent: true });
        }
      }
      if (rem <= 0 && endedEndsAtRef.current !== endsAt) {
        endedEndsAtRef.current = endsAt;
        clearInterval(interval);
        const curRoom = roomRef.current;
        if (!curRoom || curRoom.paused) return;
        if (curRoom.phase === "INPUT" || curRoom.phase === "DUEL_INPUT") finishInputPhase(curRoom);
        if (curRoom.phase === "ALL_BATTLE") finishBattlePhase(curRoom);
      }
    }, 180);

    return () => clearInterval(interval);
  }, [room?.phase, room?.currentTurn?.endsAt, room?.paused, room?.pausedRemainingMs, roomCode]);

  // Wcześniejsze zakończenie rundy, gdy wszyscy aktywni zapełnią limit LUB klikną „Gotowe”
  useEffect(() => {
    if (
      !room ||
      room.paused ||
      (room.phase !== "INPUT" && room.phase !== "ALL_BATTLE" && room.phase !== "DUEL_INPUT") ||
      !room.currentTurn
    ) {
      return;
    }
    const endsAt = room.currentTurn.endsAt;
    if (!endsAt || endedEndsAtRef.current === endsAt) return;

    const playersObj = room.players || {};
    const teamsObj = room.teams || {};
    const activeIds =
      room.phase === "ALL_BATTLE"
        ? getAllPlayingPlayerIds(playersObj, teamsObj)
        : toArray(room.currentTurn.activePlayerIds).filter((id) => !!playersObj[id]);

    if (activeIds.length === 0) return;

    const allDone = activeIds.every((id) => {
      const p = playersObj[id];
      if (!p) return true;
      const pLimit = getPlayerWordLimit(room, id);
      return !!p.doneTyping || toArray(p.words).length >= pLimit;
    });

    if (allDone) {
      endedEndsAtRef.current = endsAt;
      if (room.phase === "INPUT" || room.phase === "DUEL_INPUT") finishInputPhase(room);
      else finishBattlePhase(room);
    }
  }, [room?.phase, room?.paused, room?.players, room?.currentTurn?.wordLimit, room?.currentTurn?.endsAt]);

  function finishInputPhase(currentRoom) {
    if (currentRoom?.phase === "DUEL_INPUT" && currentRoom?.currentTurn?.duelVariant === "cover_shot") {
      const { patch } = buildFinishCoverShotPatch(currentRoom);
      playSfx("match", sfxMutedRef.current);
      update(ref(db, `rooms/${roomCode}`), patch);
      return;
    }
    const { pairsCount, patch } = buildFinishInputPatch(currentRoom);
    if (pairsCount > 0) playSfx("match", sfxMutedRef.current);
    update(ref(db, `rooms/${roomCode}`), patch);
  }

  function finishBattlePhase(currentRoom) {
    const { patch } = buildFinishBattlePatch(currentRoom);
    playSfx("match", sfxMutedRef.current);
    update(ref(db, `rooms/${roomCode}`), patch);
  }

  function tvTogglePause() {
    unlockAudio();
    const patch = buildPauseTogglePatch(roomRef.current);
    if (patch) update(ref(db, `rooms/${roomCode}`), patch);
  }

  function tvForceEndRound() {
    const cur = roomRef.current;
    if (!cur) return;
    if (cur.phase === "INPUT" || cur.phase === "DUEL_INPUT") finishInputPhase(cur);
    else if (cur.phase === "ALL_BATTLE") finishBattlePhase(cur);
  }

  function tvNextTurn() {
    const cur = roomRef.current;
    if (!cur) return;
    const patch = buildNextTurnPatch(cur, isDuel ? KLASYCZNA_1V1_TILES : tiles);
    if (patch) update(ref(db, `rooms/${roomCode}`), patch);
  }

  function tvStartFromReady() {
    const cur = roomRef.current;
    if (!cur || cur.phase !== "READY") return;
    unlockAudio();
    update(ref(db, `rooms/${roomCode}`), { phase: "ROLLING" });
  }

  function handleBoardClick(e) {
    if (!effectiveAdmin || !editorOpen || !boardBoxRef.current) return;
    const rect = boardBoxRef.current.getBoundingClientRect();
    const x = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1));
    const y = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1));

    if (movingTileIdx !== null) {
      const next = tiles.map((t, i) => (i === movingTileIdx ? { ...t, x, y } : t));
      saveTilesForCurrentMap(next);
      setMovingTileIdx(null);
      return;
    }

    if (editorMode === "add") {
      const next = [...tiles];
      const newIdx = next.length;
      if (newIdx > 1 && next[newIdx - 1]?.type === "FINISH") {
        next[newIdx - 1] = { ...next[newIdx - 1], type: "NORMAL" };
      }
      next.push({ id: newIdx, x, y, type: newIdx === 0 ? "START" : "FINISH", wordLimit: 5 });
      saveTilesForCurrentMap(next);
      setEditingTileIdx(newIdx);
    }
  }

  function popLastTile() {
    if (!effectiveAdmin || tiles.length <= 2) return;
    const next = tiles.slice(0, -1);
    next[next.length - 1] = { ...next[next.length - 1], type: "FINISH" };
    saveTilesForCurrentMap(next);
    setEditingTileIdx(null);
  }

  function updateEditedTile(patch) {
    if (!effectiveAdmin || editingTileIdx === null) return;
    const next = tiles.map((t, i) => (i === editingTileIdx ? { ...t, ...patch } : t));
    saveTilesForCurrentMap(next);
  }

  function deleteEditedTile() {
    if (!effectiveAdmin || editingTileIdx === null || tiles.length <= 2) return;
    const next = tiles.filter((_, i) => i !== editingTileIdx);
    next[0] = { ...next[0], type: "START" };
    next[next.length - 1] = { ...next[next.length - 1], type: "FINISH" };
    saveTilesForCurrentMap(next);
    setEditingTileIdx(null);
  }

  function returnToLobby() {
    stopRoundMusic();
    setEditorOpen(false);
    setDevOpen(false);
    setActiveBanner(null);
    setQrModalOpen(false);
    update(ref(db, `rooms/${roomCode}`), buildReturnToLobbyPatch(roomRef.current));
  }

  function createNewRoom() {
    const count = Object.keys(roomRef.current?.players || {}).length;
    if (
      count > 0 &&
      !window.confirm(
        "Utworzyć nowy pokój z nowym kodem QR? Obecni gracze zostaną w starym pokoju."
      )
    ) {
      return;
    }
    stopRoundMusic();
    const fresh = generateRoomCode();
    safeStorageSet("session", "dopasowani_tv_room", fresh);
    setDisplayPositions({});
    bounceQueueRef.current = {};
    handledBounceAtRef.current = null;
    handledPathsByTeamAtRef.current = null;
    handledBouncesByTeamAtRef.current = null;
    handledBannerAtRef.current = null;
    setActiveBanner(null);
    seenAwayRef.current = {};
    handledLeaveIdsRef.current = new Set();
    if (alertHideTimerRef.current) {
      clearTimeout(alertHideTimerRef.current);
      alertHideTimerRef.current = null;
    }
    setActiveAlert(null);
    endedEndsAtRef.current = null;
    setEditorOpen(false);
    setDevOpen(false);
    setQrModalOpen(false);
    setRoomCode(fresh);
  }

  function exitToLanding() {
    const count = Object.keys(roomRef.current?.players || {}).length;
    if (
      count > 0 &&
      !window.confirm("Wyjść do ekranu startowego? Obecny pokój zostanie odłączony od tego TV.")
    ) {
      return;
    }
    stopRoundMusic();
    onExitToLanding?.();
  }


  function changeGameModeFromTv(nextMode) {
    if (!effectiveAdmin && !roomRef.current?.players) return;
    if (nextMode !== "teams" && nextMode !== "duel_1v1") return;
    const cur = roomRef.current;
    const playersObj = cur?.players || {};
    const nextTiles =
      nextMode === "duel_1v1"
        ? KLASYCZNA_1V1_TILES
        : loadSavedTilesForMap(cur?.settings?.selectedMapId || "klasyczna");
    const patch = {
      "settings/gameMode": nextMode,
      boardTiles: nextTiles,
      seriesWins: {},
    };
    if (nextMode === "duel_1v1") {
      const playingEntries = Object.entries(playersObj).filter(([, p]) => p && p.role !== "spectator");
      if (playingEntries.length === 2 && playingEntries[0][1].team === playingEntries[1][1].team) {
        const secondPid = playingEntries[1][0];
        const targetTeam = playingEntries[0][1].team === "blue" ? "red" : "blue";
        const meta = TEAMS_META.find((t) => t.id === targetTeam) || TEAMS_META[1];
        const existingTarget = cur?.teams?.[targetTeam] || {};
        patch[`players/${secondPid}/team`] = targetTeam;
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

  function switchMapFromTv(nextMapId) {
    if (!effectiveAdmin || isDuel) return;
    const def = getMapById(nextMapId);
    const loaded = loadSavedTilesForMap(def.id);
    setTiles(loaded);
    setDevOpen(false);
    update(ref(db, `rooms/${roomCode}`), {
      "settings/selectedMapId": def.id,
      "settings/selectedMap": def.name,
      boardTiles: loaded,
      boardState: { bridgeMode: "shortcut", bridgeFlippedAt: null },
    }).catch(() => {});
  }

  function flipBridgeFromTv() {
    if (!effectiveAdmin) return;
    const curMode = roomRef.current?.boardState?.bridgeMode || "shortcut";
    update(ref(db, `rooms/${roomCode}/boardState`), {
      bridgeMode: curMode === "shortcut" ? "dungeon" : "shortcut",
      bridgeFlippedAt: Date.now(),
    }).catch(() => {});
  }

  function toggleBetaProFromTv() {
    if (!effectiveAdmin) return;
    const next = !roomRef.current?.settings?.betaProDemo;
    update(ref(db, `rooms/${roomCode}/settings`), { betaProDemo: next }).catch(() => {});
    setAdminToast(next ? "Włączono Tryb Beta PRO w tym pokoju!" : "Wyłączono Tryb Beta PRO.");
  }

  if (!room) {
    return (
      <div className="min-h-screen stage-bg flex items-center justify-center text-amber-950 font-display font-bold text-2xl">
        Tworzę pokój {roomCode}…
      </div>
    );
  }

  const pawnId = room.settings?.selectedPawnId || "klasyczny";
  const isBoardView = room.phase === "READY" || room.phase === "MOVE";
  const totalRoundSec =
    room.currentTurn?.roundTimeOverride ||
    (room.currentTurn?.tileType === "FAST" ? 20 : room.settings?.roundTimeSec || 40);

  if (isBoardView) {
    return (
      <TvBoardView
        room={room}
        roomCode={roomCode}
        joinUrl={joinUrl}
        tiles={effectiveTiles}
        isDuel={isDuel}
        seriesWins={room.seriesWins || {}}
        currentMap={currentMap}
        maxTileIdx={maxTileIdx}
        boardBoxRef={boardBoxRef}
        displayPositions={displayPositions}
        hoppingTeamId={hoppingTeamId}
        hoppingTeamIds={hoppingTeamIds}
        boardShake={boardShake}
        boardShakeHard={boardShakeHard}
        activeBanner={activeBanner}
        activeChaosEvent={activeChaosEvent}
        onChaosDone={() => setActiveChaosEvent(null)}
        activeTurntableEvent={activeTurntableEvent}
        onTurntableDone={handleTurntableDone}
        previewBridgeAngle={previewBridgeAngle}
        onPreviewBridgeAngle={setPreviewBridgeAngle}
        trapdoorOpen={trapdoorOpen}
        overridePawnPos={overridePawnPos}
        isFinalLap={isFinalLap}
        floatingReactions={floatingReactions}
        pawnId={pawnId}
        isFullscreen={isFullscreen}
        toggleFullscreen={toggleFullscreen}
        sfxMuted={sfxMuted}
        setSfxMuted={setSfxMuted}
        musicMuted={musicMuted}
        setMusicMuted={setMusicMuted}
        showLegend={showLegend}
        setShowLegend={setShowLegend}
        qrModalOpen={qrModalOpen}
        setQrModalOpen={setQrModalOpen}
        isRealAdmin={isRealAdmin}
        effectiveAdmin={effectiveAdmin}
        previewAsGuest={previewAsGuest}
        setPreviewAsGuest={setPreviewAsGuest}
        devOpen={devOpen}
        setDevOpen={setDevOpen}
        adminToast={adminToast}
        editorOpen={editorOpen}
        setEditorOpen={setEditorOpen}
        editorMode={editorMode}
        setEditorMode={setEditorMode}
        editingTileIdx={editingTileIdx}
        setEditingTileIdx={setEditingTileIdx}
        movingTileIdx={movingTileIdx}
        setMovingTileIdx={setMovingTileIdx}
        jsonModalOpen={jsonModalOpen}
        setJsonModalOpen={setJsonModalOpen}
        jsonMode={jsonMode}
        jsonText={jsonText}
        setJsonText={setJsonText}
        jsonFeedback={jsonFeedback}
        jsonTextareaRef={jsonTextareaRef}
        handleBoardClick={handleBoardClick}
        saveTilesForCurrentMap={saveTilesForCurrentMap}
        popLastTile={popLastTile}
        updateEditedTile={updateEditedTile}
        deleteEditedTile={deleteEditedTile}
        openJsonModal={openJsonModal}
        handleCopyJson={handleCopyJson}
        handleDownloadJson={handleDownloadJson}
        handleImportJson={handleImportJson}
        cleanupOldRooms={cleanupOldRooms}
        returnToLobby={returnToLobby}
        tvNextTurn={tvNextTurn}
        tvStartFromReady={tvStartFromReady}
        switchMapFromTv={switchMapFromTv}
        flipBridgeFromTv={flipBridgeFromTv}
        toggleBetaProFromTv={toggleBetaProFromTv}
      />
    );
  }

  return (
    <TvGameScreens
      room={room}
      roomCode={roomCode}
      joinUrl={joinUrl}
      isLocalhost={isLocalhost}
      tiles={effectiveTiles}
      isDuel={isDuel}
      seriesWins={room.seriesWins || {}}
      onResetSeries={() => update(ref(db, `rooms/${roomCode}`), { seriesWins: {} }).catch(() => {})}
      onChangeGameMode={changeGameModeFromTv}
      selectedMapId={selectedMapId}
      currentMap={currentMap}
      maxTileIdx={maxTileIdx}
      pawnId={pawnId}
      isFullscreen={isFullscreen}
      toggleFullscreen={toggleFullscreen}
      sfxMuted={sfxMuted}
      setSfxMuted={setSfxMuted}
      musicMuted={musicMuted}
      setMusicMuted={setMusicMuted}
      qrModalOpen={qrModalOpen}
      setQrModalOpen={setQrModalOpen}
      authUser={authUser}
      setAuthUser={setAuthUser}
      isRealAdmin={isRealAdmin}
      effectiveAdmin={effectiveAdmin}
      isPremium={isPremium}
      roomHasPro={roomHasPro}
      previewAsGuest={previewAsGuest}
      setPreviewAsGuest={setPreviewAsGuest}
      devOpen={devOpen}
      setDevOpen={setDevOpen}
      adminToast={adminToast}
      showAuthModal={showAuthModal}
      setShowAuthModal={setShowAuthModal}
      activeAlert={activeAlert}
      photoboothEvent={photoboothEvent}
      floatingReactions={floatingReactions}
      revealedPairCount={revealedPairCount}
      rollPreview={rollPreview}
      rollStep={rollStep}
      rollLocked={rollLocked}
      countdownNum={countdownNum}
      secondsLeft={secondsLeft}
      totalRoundSec={totalRoundSec}
      isFinalLap={isFinalLap}
      cleanupOldRooms={cleanupOldRooms}
      kickPlayerFromTv={kickPlayerFromTv}
      returnToLobby={returnToLobby}
      exitToLanding={exitToLanding}
      createNewRoom={createNewRoom}
      tvTogglePause={tvTogglePause}
      tvForceEndRound={tvForceEndRound}
    />
  );
}
