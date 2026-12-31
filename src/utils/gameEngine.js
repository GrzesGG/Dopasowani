import {
  toArray,
  autoMatchTeamLists,
  buildSoloMockWords,
  pickSmartPrompt,
  isWordForbidden,
  getTeamDisplayName,
  getTileById,
  getFinishTileId,
  getNextTileId,
  getPrevTileId,
  getDistanceToFinish,
  pickExtraTabooWords,
  KLASYCZNA_1V1_TILES,
  wordsMatch,
  CHAOS_EVENTS,
} from "../gameData";
import { createEmptyStats } from "./storage";
import { getRoundCommentary } from "./commentary";

export const VA_BANQUE_TARGET = 4;
export const STAIRS_GATE_TARGET = 5;

export function getTeamPlayers(playersObj = {}, teamId) {
  return Object.entries(playersObj || {})
    .filter(([, p]) => p && p.role !== "spectator" && p.team === teamId)
    .map(([id, p]) => ({ id, ...p }));
}

export function getAllPlayingPlayerIds(playersObj = {}, teamsObj = {}) {
  return Object.entries(playersObj || {})
    .filter(([, p]) => p && p.role !== "spectator" && p.team && teamsObj[p.team])
    .map(([id]) => id);
}

// === STAŁY SĘDZIA (GRACZ Z NIEBIESKIEJ DRUŻYNY) ===
// W trybie 1v1: zawsze gracz Niebieski (`blue`) zaznacza sporne słowa/zderzenia (obaj ustalają na głos).
// W trybie drużynowym i 1v1: zawsze jeden stały gracz z drużyny Niebieskiej (każdy widzi na TV, co klika).
export function pickSingleJudgePlayerId(playersObj = {}, activeTeamId = null, isDuel = false) {
  const entries = Object.entries(playersObj || {}).filter(([, p]) => !!p);
  if (entries.length === 0) return null;

  const bluePlayers = entries.filter(([, p]) => p.role !== "spectator" && p.team === "blue");
  const hostEntry = entries.find(([, p]) => p.isHost);

  // Zawsze gracz z drużyny Niebieskiej (każdy na TV widzi, co klika)
  if (bluePlayers.length > 0) return bluePlayers[0][0];
  return hostEntry ? hostEntry[0] : entries[0][0];
}

// Balans dla drużyn 3-osobowych: limit słów o 1 mniejszy (min. 4), każde trafienie = 1 pkt.
export function getEffectiveWordLimit(baseLimit, teamPlayerCount, isDuel = false) {
  const base = Number(baseLimit) || 5;
  if (isDuel) return base;
  return teamPlayerCount >= 3 ? Math.max(4, base - 1) : base;
}

export function getPlayerWordLimit(room, playerId) {
  const ct = room?.currentTurn;
  if (!ct) return 5;
  if (ct.isDuel || room?.settings?.gameMode === "duel_1v1") {
    return ct.wordLimit || ct.baseWordLimit || 5;
  }
  const playersObj = room?.players || {};
  const player = playersObj[playerId];
  if (!player || player.role === "spectator") return ct.wordLimit || 5;
  const base = ct.baseWordLimit || ct.wordLimit || 5;
  if (room?.phase === "ALL_BATTLE") {
    const teamCount = getTeamPlayers(playersObj, player.team).length;
    return getEffectiveWordLimit(base, teamCount);
  }
  return ct.wordLimit || base;
}

export function getMatchedIndexSets(pairs = [], playerCount = 2) {
  const sets = Array.from({ length: Math.max(2, playerCount) }, () => new Set());
  toArray(pairs).forEach((pair) => {
    const members = toArray(pair?.members);
    if (members.length > 0) {
      members.forEach((m) => {
        if (sets[m.pIdx]) sets[m.pIdx].add(m.wIdx);
      });
    } else {
      if (pair?.idxA !== undefined) sets[0].add(pair.idxA);
      if (pair?.idxB !== undefined) sets[1].add(pair.idxB);
    }
  });
  return sets;
}

export function isPairForbidden(pair, forbidden = []) {
  const members = toArray(pair?.members);
  if (members.length > 0) {
    return members.some((m) => isWordForbidden(m.word, forbidden));
  }
  return isWordForbidden(pair?.wordA, forbidden) || isWordForbidden(pair?.wordB, forbidden);
}

export function getPairDisplayLabel(pair) {
  if (pair?.label) return pair.label;
  const members = toArray(pair?.members);
  if (members.length > 0) {
    const unique = Array.from(
      new Set(members.map((m) => String(m.word || "").trim()).filter(Boolean))
    );
    return unique.join(" = ");
  }
  return pair?.wordA === pair?.wordB ? pair?.wordA : `${pair?.wordA} = ${pair?.wordB}`;
}

// === OBLICZANIE WYNIKU POJEDYNKU 1v1 („UNIKAT”) ===
// Zasada: wspólne słowo/synonim = 💥 ZDERZENIE (0 pkt), odrzucone/Tabu = 0 pkt, reszta = +1 pkt!
export function computeDuelBreakdown(duelState, forbidden = [], tileType = "NORMAL", hostTeamId = "blue") {
  const pA = duelState?.playerA || { teamId: "blue", name: "Niebieski", words: [] };
  const pB = duelState?.playerB || { teamId: "red", name: "Czerwony", words: [] };
  const wordsA = toArray(pA.words);
  const wordsB = toArray(pB.words);
  const collisions = toArray(duelState?.collisions);
  const rejected = duelState?.rejected && typeof duelState.rejected === "object" ? duelState.rejected : {};
  const forbList = tileType === "TABOO" ? toArray(forbidden) : [];

  const collidedSets = getMatchedIndexSets(collisions, 2);

  const calcPlayer = (words, pIdx) => {
    let uniques = 0;
    let colCount = 0;
    let rejCount = 0;
    let tabCount = 0;
    const statuses = words.map((w, wIdx) => {
      if (!w || !String(w).trim()) return "empty";
      if (isWordForbidden(w, forbList)) {
        tabCount += 1;
        return "taboo";
      }
      if (collidedSets[pIdx]?.has(wIdx)) {
        colCount += 1;
        return "collision";
      }
      if (rejected[`${pIdx}_${wIdx}`]) {
        rejCount += 1;
        return "rejected";
      }
      uniques += 1;
      return "unique";
    });
    return { uniques, colCount, rejCount, tabCount, statuses };
  };

  const statA = calcPlayer(wordsA, 0);
  const statB = calcPlayer(wordsB, 1);

  const isHostA = hostTeamId === pA.teamId;
  const isHostB = hostTeamId === pB.teamId;

  const mult = tileType === "FAST" ? 2 : 1;
  let deltaA = statA.uniques * mult;
  let deltaB = statB.uniques * mult;
  let bonusNoteA = "";
  let bonusNoteB = "";
  let hostOutcome = "normal"; // normal | bonus | trap | vb_win | vb_fail

  const applyHostSpecial = (stat, isA) => {
    if (tileType === "SHORTCUT") {
      if (stat.colCount === 0 && stat.uniques >= 3) {
        if (isA) { deltaA += 2; bonusNoteA = "Skrót +2!"; }
        else { deltaB += 2; bonusNoteB = "Skrót +2!"; }
        hostOutcome = "bonus";
      }
    } else if (tileType === "TRAP") {
      if (stat.uniques <= 1) {
        if (isA) { deltaA = -2; bonusNoteA = "Pułapka -2!"; }
        else { deltaB = -2; bonusNoteB = "Pułapka -2!"; }
        hostOutcome = "trap";
      }
    } else if (tileType === "VA_BANQUE") {
      if (stat.uniques >= VA_BANQUE_TARGET) {
        if (isA) { deltaA = stat.uniques + 2; bonusNoteA = "Va Banque +2!"; }
        else { deltaB = stat.uniques + 2; bonusNoteB = "Va Banque +2!"; }
        hostOutcome = "vb_win";
      } else {
        if (isA) { deltaA = -1; bonusNoteA = "Va Banque -1!"; }
        else { deltaB = -1; bonusNoteB = "Va Banque -1!"; }
        hostOutcome = "vb_fail";
      }
    }
  };

  if (isHostA) applyHostSpecial(statA, true);
  else if (isHostB) applyHostSpecial(statB, false);

  return {
    playerA: pA,
    playerB: pB,
    statA,
    statB,
    mult,
    deltaA,
    deltaB,
    bonusNoteA,
    bonusNoteB,
    hostOutcome,
    collisionsCount: collisions.length,
  };
}

// === MINI-RANKING JASNOWIDZ ===
export function getClairvoyantLeader(playersObj = {}) {
  const candidates = Object.entries(playersObj || {})
    .map(([id, p]) => ({
      id,
      name: p?.name || "Gracz",
      avatarId: p?.avatarId || "fox",
      hits: Number(p?.clairvoyantHits || 0),
      total: Number(p?.clairvoyantTotal || 0),
    }))
    .filter((c) => c.hits >= 1);

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (b.hits !== a.hits) return b.hits - a.hits;
    const accA = a.total > 0 ? a.hits / a.total : 0;
    const accB = b.total > 0 ? b.hits / b.total : 0;
    if (accB !== accA) return accB - accA;
    return a.name.localeCompare(b.name);
  });
  return candidates[0];
}

// === GALA NAGRÓD INDYWIDUALNYCH ===
export function computeEndgameAwards(room) {
  const playersObj = room?.players || {};
  const violationsObj = room?.stats?.antiCheatViolations || {};
  const list = Object.entries(playersObj).map(([id, p]) => {
    const hits = Number(p?.clairvoyantHits || 0);
    const total = Number(p?.clairvoyantTotal || 0);
    const misses = Math.max(0, total - hits);
    const roundsTyped = Number(p?.roundsTyped || 0);
    const totalWords = Number(p?.totalWordsSubmitted || 0);
    const alerts = Number(violationsObj[id] || p?.leftScreenCount || 0);
    return {
      id,
      name: p?.name || "Gracz",
      avatarId: p?.avatarId || "fox",
      role: p?.role || "player",
      hits,
      total,
      misses,
      roundsTyped,
      totalWords,
      avgWords: roundsTyped > 0 ? Number((totalWords / roundsTyped).toFixed(1)) : 0,
      alerts,
    };
  });

  const clairvoyant = getClairvoyantLeader(playersObj);
  const missPool = list.filter((p) => p.misses >= 1);
  const missNonLeader = clairvoyant ? missPool.filter((p) => p.id !== clairvoyant.id) : missPool;
  const effectiveMissPool = missNonLeader.length > 0 ? missNonLeader : missPool;
  effectiveMissPool.sort((a, b) => {
    if (b.misses !== a.misses) return b.misses - a.misses;
    return a.hits - b.hits;
  });
  const miss = effectiveMissPool[0] || null;

  const typers = list.filter((p) => p.role !== "spectator" && p.roundsTyped >= 1 && p.totalWords >= 1);
  typers.sort((a, b) => {
    if (b.avgWords !== a.avgWords) return b.avgWords - a.avgWords;
    return b.totalWords - a.totalWords;
  });
  const fastest = typers[0] || null;

  const cheaters = list.filter((p) => p.alerts >= 1);
  cheaters.sort((a, b) => b.alerts - a.alerts);
  const cheater = cheaters[0] || null;

  return { clairvoyant, miss, fastest, cheater };
}

export function canTeamUseLastChanceVaBanque(room, teamId, boardTiles = null) {
  if (!room || !teamId || room.phase !== "READY") return false;
  if (room.settings?.gameMode === "duel_1v1") return false;
  const ct = room.currentTurn;
  if (!ct || ct.isDuel || ct.teamId !== teamId) return false;
  if (
    ct.isWarmup ||
    ct.tileType === "BATTLE" ||
    ct.tileType === "VA_BANQUE" ||
    ct.tileType === "STAIRS_GATE"
  ) {
    return false;
  }

  const teamsObj = room.teams || {};
  const teamIds = Object.keys(teamsObj);
  if (teamIds.length < 2) return false;

  const roundsPlayed = Number(room.stats?.roundsPlayed || 0);
  if (roundsPlayed < 2) return false;

  const myTeam = teamsObj[teamId];
  if (!myTeam || myTeam.usedLastChanceVaBanque) return false;

  const tiles = boardTiles || room.boardTiles || [];
  const bridgeMode = room.boardState?.bridgeMode || "shortcut";
  const dists = teamIds.map((id) =>
    tiles.length > 1
      ? getDistanceToFinish(tiles, Number(teamsObj[id]?.position || 0), bridgeMode)
      : Math.max(0, 27 - Number(teamsObj[id]?.position || 0))
  );
  const bestDist = Math.min(...dists);
  const worstDist = Math.max(...dists);
  const myDist =
    tiles.length > 1
      ? getDistanceToFinish(tiles, Number(myTeam.position || 0), bridgeMode)
      : Math.max(0, 27 - Number(myTeam.position || 0));

  return myDist === worstDist && myDist - bestDist >= 3;
}

// === SILNIK RUCHU PO GRAFIE (ZWROTNICA LOSU + DWUKIERUNKOWA BRAMA MOSTU #34 + ODBICIA!) ===
function decideTurntableBranch(rawCount) {
  if (rawCount >= 4) {
    return { chosenMode: "shortcut", modeKind: "guaranteed_shortcut" };
  }
  if (rawCount >= 2) {
    return {
      chosenMode: Math.random() < 0.5 ? "shortcut" : "dungeon",
      modeKind: "roulette",
    };
  }
  return { chosenMode: "dungeon", modeKind: "forced_dungeon" };
}

function walkForward(tiles, startId, steps, {
  rawCount = 0,
  startReturning = false,
  currentBridgeMode = "shortcut",
  triggerTurntableSpin = true,
  teamId = "",
  teamName = "",
} = {}) {
  const finishId = getFinishTileId(tiles);
  const forwardPath = [];
  let cur = startId;
  let returning = !!startReturning;
  let activeBridge = currentBridgeMode || "shortcut";
  let overshoot = 0;
  let turntableEvent = null;

  for (let i = 0; i < steps; i++) {
    if (cur === finishId) {
      overshoot = steps - i;
      break;
    }

    const curTile = getTileById(tiles, cur);

    if (curTile?.branchOnBridge && triggerTurntableSpin && !turntableEvent) {
      const dec = decideTurntableBranch(rawCount);
      activeBridge = dec.chosenMode;
      turntableEvent = {
        teamId,
        teamName,
        rawCount,
        chosenMode: dec.chosenMode,
        modeKind: dec.modeKind,
        preSteps: [...forwardPath],
        postSteps: [],
        at: Date.now(),
      };
    }

    const nxt = getNextTileId(tiles, cur, activeBridge, returning);
    if (nxt === cur) {
      overshoot = steps - i;
      break;
    }

    if (curTile?.entersBridgeReturn) {
      returning = true;
    } else if (curTile?.branchOnBridge && nxt === curTile.nextDungeon) {
      returning = false;
    } else if (nxt !== 34) {
      returning = false;
    }

    cur = nxt;
    forwardPath.push(cur);
    if (turntableEvent) {
      turntableEvent.postSteps.push(cur);
    }
  }

  let bouncePath = [];
  let finalId = cur;
  if (overshoot > 0) {
    for (let j = 0; j < overshoot; j++) {
      const pv = getPrevTileId(tiles, finalId);
      if (pv === finalId) break;
      finalId = pv;
      bouncePath.push(finalId);
    }
    returning = false;
  }

  return {
    forwardPath,
    bouncePath,
    overshoot,
    finalId,
    finalReturning: finalId === 34 ? returning : false,
    finalBridgeMode: activeBridge,
    turntableEvent,
    reachedFinish: finalId === finishId && overshoot === 0,
  };
}

function walkBackward(tiles, startId, steps) {
  const path = [];
  let cur = startId;
  for (let i = 0; i < steps; i++) {
    const pv = getPrevTileId(tiles, cur);
    if (pv === cur) break;
    cur = pv;
    path.push(cur);
  }
  return { path, finalId: cur };
}

export function isRoomInFinalLap(room, tiles) {
  if (!room) return false;
  const ct = room.currentTurn;
  if (ct && (ct.tileType === "VA_BANQUE" || ct.vaBanqueActive || ct.tileType === "STAIRS_GATE")) {
    return true;
  }
  if (room.finalRound?.active) return true;
  const bridgeMode = room.boardState?.bridgeMode || "shortcut";
  return Object.values(room.teams || {}).some((t) => {
    const pos = Number(t?.position || 0);
    return pos > 0 && getDistanceToFinish(tiles, pos, bridgeMode) <= 4;
  });
}

function buildChaosOutcome(room, tiles, actorTeamId) {
  const teamsObj = room.teams || {};
  const playersObj = room.players || {};
  const actorTeam = teamsObj[actorTeamId];
  const actorName = getTeamDisplayName(actorTeamId, actorTeam, playersObj);
  const bridgeMode = room.boardState?.bridgeMode || "shortcut";
  const order = toArray(room.turnOrder).length > 0 ? toArray(room.turnOrder) : Object.keys(teamsObj);
  const cycleLen = Math.max(1, order.length);

  const picked = CHAOS_EVENTS[Math.floor(Math.random() * CHAOS_EVENTS.length)];
  const updates = {};
  let summary = "";

  if (picked.id === "swap_leader") {
    const otherIds = Object.keys(teamsObj).filter((id) => id !== actorTeamId);
    if (otherIds.length === 0) {
      summary = `${actorName} grają sami — zamiast zamiany dostają Złotą Tarczę!`;
      updates[`teams/${actorTeamId}/hasShield`] = true;
    } else {
      otherIds.sort(
        (a, b) =>
          getDistanceToFinish(tiles, teamsObj[a]?.position || 0, bridgeMode) -
          getDistanceToFinish(tiles, teamsObj[b]?.position || 0, bridgeMode)
      );
      const victimId = otherIds[0];
      const victimName = getTeamDisplayName(victimId, teamsObj[victimId], playersObj);
      if (teamsObj[victimId]?.hasShield) {
        updates[`teams/${victimId}/hasShield`] = false;
        summary = `${victimName} mieli Złotą Tarczę i odbili Zamianę Miejsc od ${actorName}!`;
      } else {
        const myPos = actorTeam?.position || 0;
        const vPos = teamsObj[victimId]?.position || 0;
        updates[`teams/${actorTeamId}/position`] = vPos;
        updates[`teams/${actorTeamId}/dungeonExitReady`] = !!teamsObj[victimId]?.dungeonExitReady;
        updates[`teams/${victimId}/position`] = myPos;
        updates[`teams/${victimId}/dungeonExitReady`] = !!actorTeam?.dungeonExitReady;
        summary = `SZOK! ${actorName} zamieniają się miejscami z ${victimName}!`;
      }
    }
  } else if (picked.id === "golden_shield") {
    updates[`teams/${actorTeamId}/hasShield`] = true;
    summary = `${actorName} zdobywają Złotą Tarczę (chroni przed następną Zapadnią, pułapką lub odbiciem)!`;
  } else if (picked.id === "sabotage_timer") {
    updates["globalEffects/sabotage20TurnsLeft"] = cycleLen;
    summary = `SABOTAŻ 20s DLA WSZYSTKICH! Każda drużyna ma teraz po 20 sekund przez pełną kolejkę (${cycleLen} tur)!`;
  } else if (picked.id === "double_taboo") {
    updates["globalEffects/doubleTabooTurnsLeft"] = cycleLen;
    summary = `KLĄTWA 4× TABU DLA WSZYSTKICH! Przez pełną kolejkę (${cycleLen} tur) każda runda ma 4 zakazane słowa!`;
  } else if (picked.id === "double_points") {
    updates["globalEffects/doublePointsTurnsLeft"] = cycleLen;
    summary = `PODWÓJNA STAWKA ×2 DLA WSZYSTKICH! Przez pełną kolejkę (${cycleLen} tur) każde trafienie liczy się podwójnie!`;
  } else if (picked.id === "tailwind") {
    const finishId = getFinishTileId(tiles);
    Object.entries(teamsObj).forEach(([tid, t]) => {
      const p = Number(t?.position || 0);
      if (p === finishId) return;
      const res = walkForward(tiles, p, 2, {
        rawCount: 2,
        startReturning: !!t?.dungeonExitReady,
        currentBridgeMode: bridgeMode,
        triggerTurntableSpin: false,
      });
      updates[`teams/${tid}/position`] = res.reachedFinish ? finishId : res.finalId;
      updates[`teams/${tid}/dungeonExitReady`] = res.finalReturning;
    });
    summary = `PODMUCH WIATRU! Wszystkie drużyny lecą +2 pola do przodu!`;
  }

  return {
    updates,
    event: {
      id: picked.id,
      icon: picked.icon,
      title: picked.title,
      summary,
      color: picked.color,
      bg: picked.bg,
      at: Date.now(),
    },
  };
}

function guessBucketMatches(bucket, count) {
  return (
    (bucket === "0-1" && count <= 1) ||
    (bucket === "2-3" && count >= 2 && count <= 3) ||
    (bucket === "4+" && count >= 4)
  );
}

export function buildStartMatchPatch(room, boardTiles, allowSolo = false) {
  const playersObj = room.players || {};
  const teamsObj = room.teams || {};
  const isDuel = room.settings?.gameMode === "duel_1v1";
  const effectiveTiles = isDuel ? KLASYCZNA_1V1_TILES : boardTiles;

  let activeTeamIds = Object.keys(teamsObj).filter((tid) => {
    const cnt = getTeamPlayers(playersObj, tid).length;
    if (isDuel) return cnt >= 1 && (tid === "blue" || tid === "red");
    return allowSolo ? cnt >= 1 : cnt >= 2;
  });

  if (isDuel) {
    // Zawsze Niebieski pierwszy jako Gospodarz i Sędzia
    activeTeamIds.sort((a, b) => (a === "blue" ? -1 : b === "blue" ? 1 : 0));
    if (!allowSolo && activeTeamIds.length < 2) return null;
    if (activeTeamIds.length === 0) return null;
  } else if (activeTeamIds.length === 0) {
    return null;
  }

  const firstTeamId = activeTeamIds[0];
  const firstTile = effectiveTiles[0] || { type: "START", wordLimit: 5 };
  const customPrompts = toArray(room.customPrompts);
  const { prompt, promptKind, nextUsedWordCategories, nextLastWordCategory } =
    pickSmartPrompt("NORMAL", [], [], null, customPrompts);

  const allPlayingIds = getAllPlayingPlayerIds(playersObj, teamsObj);
  const activePlayerIds = isDuel
    ? allPlayingIds.filter((pid) => activeTeamIds.includes(playersObj[pid]?.team))
    : getTeamPlayers(playersObj, firstTeamId).map((p) => p.id);

  const baseLimit = firstTile.wordLimit || 5;
  const effectiveLimit = getEffectiveWordLimit(baseLimit, activePlayerIds.length, isDuel);
  const isWarmup = isDuel ? false : !!room.settings?.warmupRound;
  const judgePlayerId = pickSingleJudgePlayerId(playersObj, firstTeamId, isDuel);

  const resetPlayers = {};
  Object.keys(playersObj).forEach((pid) => {
    resetPlayers[`players/${pid}/ready`] = false;
    resetPlayers[`players/${pid}/words`] = [];
    resetPlayers[`players/${pid}/doneTyping`] = false;
    resetPlayers[`players/${pid}/shotWord`] = "";
    resetPlayers[`players/${pid}/tabooCall`] = false;
    resetPlayers[`players/${pid}/leftScreenCount`] = 0;
    resetPlayers[`players/${pid}/clairvoyantHits`] = 0;
    resetPlayers[`players/${pid}/clairvoyantTotal`] = 0;
    resetPlayers[`players/${pid}/totalWordsSubmitted`] = 0;
    resetPlayers[`players/${pid}/roundsTyped`] = 0;
  });

  const resetTeams = {};
  activeTeamIds.forEach((tid) => {
    resetTeams[`teams/${tid}/position`] = 0;
    resetTeams[`teams/${tid}/hotStreak`] = 0;
    resetTeams[`teams/${tid}/usedLastChanceVaBanque`] = false;
    resetTeams[`teams/${tid}/hasShield`] = false;
    resetTeams[`teams/${tid}/dungeonExitReady`] = false;
    resetTeams[`teams/${tid}/nextTurnSabotage`] = null;
    resetTeams[`teams/${tid}/totalUniques`] = 0;
  });

  return {
    ...resetPlayers,
    ...resetTeams,
    boardTiles: effectiveTiles,
    phase: "READY",
    paused: false,
    pausedRemainingMs: null,
    finalRound: null,
    reactions: null,
    globalEffects: null,
    boardState: { bridgeMode: "shortcut", bridgeFlippedAt: null },
    lastChaosEvent: null,
    lastTrapdoorEvent: null,
    lastTurntableEvent: null,
    lastMovePath: null,
    lastMovePathsByTeam: null,
    lastMoveBouncesByTeam: null,
    turnOrder: activeTeamIds,
    turnIndex: 0,
    usedPromptIds: [prompt.id],
    usedWordCategories: nextUsedWordCategories,
    lastWordCategory: nextLastWordCategory,
    stats: {
      ...createEmptyStats(),
      totalCollisions: 0,
      totalRejected: 0,
    },
    seriesWins: room.seriesWins || {},
    lastMoveText: "",
    lastMoveCommentary: "",
    lastMoveType: "normal",
    lastMovePoints: 0,
    lastMoveBanner: null,
    lastMoveBounce: null,
    winnerTeamId: null,
    pendingWinnerTeamId: null,
    currentTurn: {
      isDuel,
      duelVariant: "cover_shot",
      senderTeamId: "blue",
      hostTeamId: firstTeamId,
      teamId: firstTeamId,
      activePlayerIds,
      judgePlayerId,
      tileType: "NORMAL",
      baseWordLimit: baseLimit,
      wordLimit: effectiveLimit,
      isWarmup,
      roundTimeOverride: null,
      doubleTaboo: false,
      globalDoublePoints: false,
      vaBanqueActive: false,
      vaBanqueLastChance: false,
      vaBanqueTarget: null,
      tileId: 0,
      prompt,
      promptKind,
      endsAt: null,
      countdownEndsAt: null,
      matchedPairs: [],
      duelState: null,
      battleResults: null,
      activeBattleTeamId: null,
      guesses: {},
      antiCheatAlert: null,
    },
  };
}


// === 1v1 „ZASŁONA I STRZAŁ” (ASYMETRYCZNY POJEDYNEK 2 GRACZY) ===
// Nadawca wpisuje skojarzenia do hasła (ukryte podczas rundy).
// Strzelec celuje w 1 „pewniaka” (słowo, które jego zdaniem wpisze Nadawca) —
// na polu TABU może dodatkowo obstawić, że Nadawca wpadnie w zakazane słowo!
export function computeCoverShotBreakdown(state, forbidden = [], tileType = "NORMAL", hostTeamId = "blue") {
  const sender = state?.sender || { teamId: "blue", name: "Niebieski", words: [] };
  const shooter = state?.shooter || { teamId: "red", name: "Czerwony", shotWord: "", tabooCall: false };
  const senderWords = toArray(sender.words);
  const rejected = state?.rejected && typeof state.rejected === "object" ? state.rejected : {};
  const forbList = tileType === "TABOO" ? toArray(forbidden) : [];
  const shotWord = String(shooter.shotWord || "").trim();
  const forceHit = !!state?.forceHit;
  const forceMiss = !!state?.forceMiss;

  let validCount = 0;
  let tabooHits = 0;
  let hitWordIdx = -1;
  const statuses = senderWords.map((w, idx) => {
    if (!w || !String(w).trim()) return "empty";
    if (isWordForbidden(w, forbList)) {
      tabooHits += 1;
      return "taboo";
    }
    if (rejected[`0_${idx}`]) {
      return "rejected";
    }
    validCount += 1;
    if (hitWordIdx === -1 && shotWord && wordsMatch(w, shotWord)) {
      hitWordIdx = idx;
    }
    return "valid";
  });

  const autoHit = hitWordIdx !== -1;
  const hit = forceMiss ? false : forceHit ? true : autoHit;
  const overrideMode = forceHit ? "hit" : forceMiss ? "miss" : "auto";
  const tabooCallCorrect = tileType === "TABOO" && !!shooter.tabooCall && tabooHits > 0;
  const mult = tileType === "FAST" ? 2 : 1;

  let senderDelta = 0;
  let shooterDelta = 0;
  let outcome = "miss";

  if (hit) {
    senderDelta = Math.max(0, (validCount - 1) * mult);
    shooterDelta = (2 + (tabooCallCorrect ? 1 : 0)) * mult;
    outcome = "hit";
  } else {
    senderDelta = validCount > 0 ? (validCount + 2) * mult : 0;
    shooterDelta = tabooCallCorrect ? 2 * mult : 0;
    outcome = "miss";
  }

  const senderIsHost = hostTeamId === sender.teamId;
  const shooterIsHost = hostTeamId === shooter.teamId;
  const senderWonRound = !hit && validCount > 0;
  const shooterWonRound = hit;
  let bonusNoteSender = "";
  let bonusNoteShooter = "";
  let hostOutcome = "normal";

  const applyHostTile = (isSender, won) => {
    if (tileType === "SHORTCUT" && won) {
      if (isSender) { senderDelta += 2; bonusNoteSender = "Skrót +2!"; }
      else { shooterDelta += 2; bonusNoteShooter = "Skrót +2!"; }
      hostOutcome = "bonus";
    } else if (tileType === "TRAP" && !won) {
      if (isSender) { senderDelta = -2; bonusNoteSender = "Pułapka -2!"; }
      else { shooterDelta = -2; bonusNoteShooter = "Pułapka -2!"; }
      hostOutcome = "trap";
    } else if (tileType === "VA_BANQUE") {
      if (won) {
        if (isSender) { senderDelta += 2; bonusNoteSender = "Va Banque +2!"; }
        else { shooterDelta += 2; bonusNoteShooter = "Va Banque +2!"; }
        hostOutcome = "vb_win";
      } else {
        if (isSender) { senderDelta = -1; bonusNoteSender = "Va Banque -1!"; }
        else { shooterDelta = -1; bonusNoteShooter = "Va Banque -1!"; }
        hostOutcome = "vb_fail";
      }
    }
  };

  if (senderIsHost) applyHostTile(true, senderWonRound);
  else if (shooterIsHost) applyHostTile(false, shooterWonRound);

  return {
    sender,
    shooter,
    senderWords,
    statuses,
    hitWordIdx,
    validCount,
    tabooHits,
    shotWord,
    hit,
    autoHit,
    overrideMode,
    tabooCallCorrect,
    mult,
    senderDelta,
    shooterDelta,
    bonusNoteSender,
    bonusNoteShooter,
    hostOutcome,
    outcome,
  };
}

export function buildFinishCoverShotPatch(room) {
  const playersObj = room.players || {};
  const ct = room.currentTurn || {};
  const senderTeamId = ct.senderTeamId || ct.teamId || "blue";
  const shooterTeamId = senderTeamId === "blue" ? "red" : "blue";

  const senderP = getTeamPlayers(playersObj, senderTeamId)[0] || null;
  const shooterP = getTeamPlayers(playersObj, shooterTeamId)[0] || null;
  const wordLimit = ct.wordLimit || 5;

  const sender = senderP
    ? { id: senderP.id, teamId: senderTeamId, name: senderP.name, avatarId: senderP.avatarId || "fox", words: toArray(senderP.words) }
    : { id: "bot_s", teamId: senderTeamId, name: "Nadawca (Bot)", avatarId: "robot", words: buildSoloMockWords([], wordLimit) };

  const shooter = shooterP
    ? {
        id: shooterP.id,
        teamId: shooterTeamId,
        name: shooterP.name,
        avatarId: shooterP.avatarId || "lion",
        shotWord: String(shooterP.shotWord || "").trim(),
        tabooCall: !!shooterP.tabooCall,
      }
    : { id: "bot_sh", teamId: shooterTeamId, name: "Strzelec (Bot)", avatarId: "robot", shotWord: "", tabooCall: false };

  const judgeId = pickSingleJudgePlayerId(playersObj, senderTeamId, true);

  return {
    patch: {
      phase: "DUEL_JUDGE",
      paused: false,
      pausedRemainingMs: null,
      "currentTurn/judgePlayerId": judgeId,
      "currentTurn/coverShotState": {
        sender,
        shooter,
        rejected: {},
        forceHit: false,
        forceMiss: false,
      },
    },
  };
}

export function buildApproveCoverShotPatch(room, boardTiles) {
  const ct = room.currentTurn;
  if (!room || !ct || !ct.coverShotState) return null;

  const tiles = boardTiles && boardTiles.length > 1 ? boardTiles : KLASYCZNA_1V1_TILES;
  const finishId = getFinishTileId(tiles);
  const teamsObj = room.teams || {};
  const playersObj = room.players || {};
  const forb = ct.tileType === "TABOO" ? toArray(ct.prompt?.forbidden) : [];
  const hostTeamId = ct.hostTeamId || ct.teamId || "blue";
  const bd = computeCoverShotBreakdown(ct.coverShotState, forb, ct.tileType, hostTeamId);
  const {
    sender,
    shooter,
    senderDelta,
    shooterDelta,
    bonusNoteSender,
    bonusNoteShooter,
    hostOutcome,
    hit,
    validCount,
    shotWord,
  } = bd;

  const updates = {};
  const pathsByTeam = {};
  const bouncesByTeam = {};

  const applyMove = (p, delta, bonusNote) => {
    const tid = p.teamId;
    if (!teamsObj[tid]) return { tid, finalPos: 0, reached: false, overshoot: 0, name: p.name, delta, bonusNote };
    const oldPos = Number(teamsObj[tid]?.position || 0);
    const name = getTeamDisplayName(tid, teamsObj[tid], playersObj);

    if (p.id && playersObj[p.id]) {
      updates[`players/${p.id}/roundsTyped`] = Number(playersObj[p.id].roundsTyped || 0) + 1;
      if (p.teamId === sender.teamId) {
        updates[`players/${p.id}/totalWordsSubmitted`] =
          Number(playersObj[p.id].totalWordsSubmitted || 0) + toArray(p.words).length;
      }
    }

    let finalPos = oldPos;
    let reached = false;
    let overshoot = 0;

    if (delta < 0) {
      const bRes = walkBackward(tiles, oldPos, Math.abs(delta));
      finalPos = bRes.finalId;
      pathsByTeam[tid] = bRes.path;
    } else if (delta > 0) {
      const fRes = walkForward(tiles, oldPos, delta, { rawCount: delta, triggerTurntableSpin: false });
      finalPos = fRes.finalId;
      reached = fRes.reachedFinish;
      overshoot = fRes.overshoot;
      if (overshoot > 0) {
        bouncesByTeam[tid] = { forwardPath: fRes.forwardPath, bouncePath: fRes.bouncePath, at: Date.now() };
      } else {
        pathsByTeam[tid] = fRes.forwardPath;
      }
    }
    updates[`teams/${tid}/position`] = finalPos;
    return { tid, name, finalPos, reached, overshoot, delta, bonusNote };
  };

  const resS = applyMove(sender, senderDelta, bonusNoteSender);
  const resSh = applyMove(shooter, shooterDelta, bonusNoteShooter);

  const prevStats = room.stats || createEmptyStats();
  const promptLabel = ct.prompt?.label || ct.prompt?.text || "";
  const bestPrev = prevStats.bestRoundScore || { teamName: "", points: 0, promptLabel: "" };
  const topRound = resS.delta >= resSh.delta ? resS : resSh;
  const rejCount = Object.values(ct.coverShotState?.rejected || {}).filter(Boolean).length;
  const nextStats = {
    ...prevStats,
    roundsPlayed: (prevStats.roundsPlayed || 0) + 1,
    totalMatches: (prevStats.totalMatches || 0) + validCount,
    totalCollisions: Number(prevStats.totalCollisions || 0) + (hit ? 1 : 0),
    totalRejected: Number(prevStats.totalRejected || 0) + rejCount,
    bestRoundScore:
      topRound.delta > (bestPrev.points || 0)
        ? { teamName: topRound.name, points: topRound.delta, promptLabel }
        : bestPrev,
  };

  const fmt = (r) => {
    const sign = r.delta >= 0 ? `+${r.delta}` : `${r.delta}`;
    const note = r.bonusNote ? ` (${r.bonusNote})` : "";
    const ov = r.overshoot > 0 ? ` · odbicie o ${r.overshoot}` : "";
    return `${r.name}: ${sign}${note}${ov}`;
  };

  const nextSeries = { ...(room.seriesWins || {}) };
  let pendingWinnerTeamId = null;
  if (resS.reached && resSh.reached) {
    if (resSh.delta !== resS.delta) {
      pendingWinnerTeamId = resSh.delta > resS.delta ? shooter.teamId : sender.teamId;
    } else {
      const retryPos = Math.max(0, finishId - 2);
      updates[`teams/${sender.teamId}/position`] = retryPos;
      updates[`teams/${shooter.teamId}/position`] = retryPos;
      pathsByTeam[sender.teamId] = [finishId, retryPos];
      pathsByTeam[shooter.teamId] = [finishId, retryPos];
    }
  } else if (resSh.reached) {
    pendingWinnerTeamId = shooter.teamId;
  } else if (resS.reached) {
    pendingWinnerTeamId = sender.teamId;
  }

  let msg = hit
    ? `🎯 PRZECHWYT „${shotWord || "słowo"}”! ${fmt(resSh)} · ${fmt(resS)}`
    : `🛡️ ZASŁONA UTRZYMANA! ${fmt(resS)} · ${fmt(resSh)}`;

  let banner = {
    kind: hostOutcome === "trap" || hostOutcome === "vb_fail" ? "trap" : hit ? "battle" : "vabanque_win",
    title: hit ? "🎯 PRZECHWYT!" : "🛡️ ZASŁONA UTRZYMANA!",
    subtitle: `${fmt(resS)} · ${fmt(resSh)}`,
    at: Date.now(),
  };

  if (resS.reached && resSh.reached && !pendingWinnerTeamId) {
    msg = `⚖️ REMIS NA MECIE! Obaj cofają się na #${Math.max(0, finishId - 2)} — dogrywka!`;
    banner = {
      kind: "battle",
      title: "⚖️ REMIS NA MECIE!",
      subtitle: `Obaj na Koronie — szybka dogrywka!`,
      at: Date.now(),
    };
  } else if (pendingWinnerTeamId) {
    nextSeries[pendingWinnerTeamId] = Number(nextSeries[pendingWinnerTeamId] || 0) + 1;
    const wName = getTeamDisplayName(pendingWinnerTeamId, teamsObj[pendingWinnerTeamId], playersObj);
    msg = `👑 ${wName} wygrywa pojedynek Zasłona i Strzał! (${fmt(resS)} · ${fmt(resSh)})`;
    banner = {
      kind: "telepathy",
      title: "👑 MAMY ZWYCIĘZCĘ 1v1!",
      subtitle: `${wName} · Seria: ${nextSeries.blue || 0} : ${nextSeries.red || 0}`,
      at: Date.now(),
    };
  }

  return {
    ...updates,
    stats: nextStats,
    seriesWins: nextSeries,
    phase: "MOVE",
    paused: false,
    pausedRemainingMs: null,
    winnerTeamId: null,
    pendingWinnerTeamId,
    lastMoveText: msg,
    lastMoveCommentary: getRoundCommentary({ count: validCount, moveType: hit ? "battle" : "duel_win", seed: prevStats.roundsPlayed || 0 }),
    lastMoveType: hit || hostOutcome === "trap" || hostOutcome === "vb_fail" ? "trap" : "shortcut",
    lastMovePoints: Math.max(senderDelta, shooterDelta),
    lastMovePath: null,
    lastMoveBounce: null,
    lastMovePathsByTeam: { ...pathsByTeam, _at: Date.now() },
    lastMoveBouncesByTeam: Object.keys(bouncesByTeam).length > 0 ? { ...bouncesByTeam, _at: Date.now() } : null,
    lastMoveBanner: banner,
    lastChaosEvent: null,
    lastTrapdoorEvent: null,
    lastTurntableEvent: null,
  };
}

export function buildFinishInputPatch(room) {
  const playersObj = room.players || {};
  const currentTurn = room.currentTurn || {};
  const isDuel = !!currentTurn.isDuel || room.settings?.gameMode === "duel_1v1" || room.phase === "DUEL_INPUT";
  const wordLimit = currentTurn.wordLimit || 5;
  const forbidden = currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];

  if (isDuel && currentTurn.duelVariant === "cover_shot") {
    const csRes = buildFinishCoverShotPatch(room);
    return { pairsCount: 0, patch: csRes.patch };
  }

  if (isDuel) {
    const blueP = getTeamPlayers(playersObj, "blue")[0] || null;
    const redP = getTeamPlayers(playersObj, "red")[0] || null;

    const pA = blueP
      ? { id: blueP.id, teamId: "blue", name: blueP.name, avatarId: blueP.avatarId || "fox", words: toArray(blueP.words) }
      : { id: "bot_blue", teamId: "blue", name: "Niebieski (Bot)", avatarId: "robot", words: buildSoloMockWords(toArray(redP?.words), wordLimit) };

    const pB = redP
      ? { id: redP.id, teamId: "red", name: redP.name, avatarId: redP.avatarId || "lion", words: toArray(redP.words) }
      : { id: "bot_red", teamId: "red", name: "Czerwony (Bot)", avatarId: "robot", words: buildSoloMockWords(pA.words, wordLimit) };

    const collisions = autoMatchTeamLists([pA.words, pB.words], forbidden);
    const judgeId = pickSingleJudgePlayerId(playersObj, currentTurn.teamId, true);

    return {
      pairsCount: collisions.length,
      patch: {
        phase: "DUEL_JUDGE",
        paused: false,
        pausedRemainingMs: null,
        "currentTurn/judgePlayerId": judgeId,
        "currentTurn/duelState": {
          playerA: pA,
          playerB: pB,
          collisions,
          rejected: {},
        },
      },
    };
  }

  const activeIds = toArray(currentTurn.activePlayerIds);
  let listsByPlayer = [];
  let soloMockWordsB = null;

  if (activeIds.length <= 1) {
    const wA = toArray(playersObj[activeIds[0]]?.words);
    soloMockWordsB = buildSoloMockWords(wA, wordLimit);
    listsByPlayer = [wA, soloMockWordsB];
  } else {
    listsByPlayer = activeIds.map((pid) => toArray(playersObj[pid]?.words));
  }

  const pairs = autoMatchTeamLists(listsByPlayer, forbidden);
  const judgeId = pickSingleJudgePlayerId(playersObj, currentTurn.teamId, false);

  return {
    pairsCount: pairs.length,
    patch: {
      phase: "JUDGE",
      paused: false,
      pausedRemainingMs: null,
      "currentTurn/judgePlayerId": judgeId,
      "currentTurn/matchedPairs": pairs,
      "currentTurn/soloMockWordsB": soloMockWordsB,
    },
  };
}

export function buildApproveDuelPatch(room, boardTiles) {
  const currentTurn = room.currentTurn;
  if (!room || !currentTurn || !currentTurn.duelState) return null;

  const tiles = boardTiles && boardTiles.length > 1 ? boardTiles : KLASYCZNA_1V1_TILES;
  const finishId = getFinishTileId(tiles);
  const teamsObj = room.teams || {};
  const playersObj = room.players || {};
  const forbidden = currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];
  const hostTeamId = currentTurn.hostTeamId || currentTurn.teamId || "blue";

  const bd = computeDuelBreakdown(currentTurn.duelState, forbidden, currentTurn.tileType, hostTeamId);
  const { playerA, playerB, statA, statB, deltaA, deltaB, bonusNoteA, bonusNoteB, hostOutcome, collisionsCount } = bd;

  const updates = {};
  const pathsByTeam = {};
  const bouncesByTeam = {};

  const applyForPlayer = (p, stat, delta, bonusNote) => {
    const tid = p.teamId;
    if (!teamsObj[tid]) return { finalPos: 0, reached: false, overshoot: 0, oldPos: 0, name: p.name };
    const oldPos = Number(teamsObj[tid]?.position || 0);
    const name = getTeamDisplayName(tid, teamsObj[tid], playersObj);

    if (p.id && playersObj[p.id]) {
      updates[`players/${p.id}/totalWordsSubmitted`] =
        Number(playersObj[p.id].totalWordsSubmitted || 0) + toArray(p.words).length;
      updates[`players/${p.id}/roundsTyped`] = Number(playersObj[p.id].roundsTyped || 0) + 1;
    }
    updates[`teams/${tid}/totalUniques`] = Number(teamsObj[tid]?.totalUniques || 0) + stat.uniques;

    let finalPos = oldPos;
    let reached = false;
    let overshoot = 0;

    if (delta < 0) {
      const bRes = walkBackward(tiles, oldPos, Math.abs(delta));
      finalPos = bRes.finalId;
      pathsByTeam[tid] = bRes.path;
    } else if (delta > 0) {
      const fRes = walkForward(tiles, oldPos, delta, {
        rawCount: stat.uniques,
        triggerTurntableSpin: false,
      });
      finalPos = fRes.finalId;
      reached = fRes.reachedFinish;
      overshoot = fRes.overshoot;
      if (overshoot > 0) {
        bouncesByTeam[tid] = {
          forwardPath: fRes.forwardPath,
          bouncePath: fRes.bouncePath,
          at: Date.now(),
        };
      } else {
        pathsByTeam[tid] = fRes.forwardPath;
      }
    }

    updates[`teams/${tid}/position`] = finalPos;
    return { tid, name, oldPos, finalPos, reached, overshoot, uniques: stat.uniques, delta, bonusNote };
  };

  const resA = applyForPlayer(playerA, statA, deltaA, bonusNoteA);
  const resB = applyForPlayer(playerB, statB, deltaB, bonusNoteB);

  const prevStats = room.stats || createEmptyStats();
  const promptLabel = currentTurn.prompt?.label || currentTurn.prompt?.text || "";
  const bestPrev = prevStats.bestRoundScore || { teamName: "", points: 0, promptLabel: "" };
  const topRound = resA.delta >= resB.delta ? resA : resB;
  const nextStats = {
    ...prevStats,
    roundsPlayed: (prevStats.roundsPlayed || 0) + 1,
    totalMatches: (prevStats.totalMatches || 0) + statA.uniques + statB.uniques,
    totalCollisions: Number(prevStats.totalCollisions || 0) + collisionsCount,
    totalRejected: Number(prevStats.totalRejected || 0) + statA.rejCount + statB.rejCount,
    bestRoundScore:
      topRound.delta > (bestPrev.points || 0)
        ? { teamName: topRound.name, points: topRound.delta, promptLabel }
        : bestPrev,
  };

  const fmtMove = (r) => {
    const sign = r.delta >= 0 ? `+${r.delta}` : `${r.delta}`;
    const note = r.bonusNote ? ` (${r.bonusNote})` : "";
    const ov = r.overshoot > 0 ? ` · odbicie o ${r.overshoot}` : "";
    return `${r.name}: ${sign}${note}${ov}`;
  };

  let msg = `${fmtMove(resA)} · ${fmtMove(resB)}`;
  if (collisionsCount > 0) msg += ` · 💥 Zderzenia: ${collisionsCount}`;

  let banner = null;
  let moveType = "duel_win";
  let pendingWinnerTeamId = null;
  const nextSeries = { ...(room.seriesWins || {}) };

  const bothReached = resA.reached && resB.reached;
  if (bothReached) {
    const totA = Number(teamsObj[playerA.teamId]?.totalUniques || 0) + statA.uniques;
    const totB = Number(teamsObj[playerB.teamId]?.totalUniques || 0) + statB.uniques;
    if (statA.uniques !== statB.uniques) {
      pendingWinnerTeamId = statA.uniques > statB.uniques ? playerA.teamId : playerB.teamId;
    } else if (totA !== totB) {
      pendingWinnerTeamId = totA > totB ? playerA.teamId : playerB.teamId;
    } else {
      // Pełny remis na mecie -> dogrywka z pola #25!
      const retryPos = Math.max(0, finishId - 2);
      updates[`teams/${playerA.teamId}/position`] = retryPos;
      updates[`teams/${playerB.teamId}/position`] = retryPos;
      pathsByTeam[playerA.teamId] = [finishId, retryPos];
      pathsByTeam[playerB.teamId] = [finishId, retryPos];
      moveType = "duel_tie";
      msg = `REMIS NA MECIE! Obaj cofają się na #${retryPos} — dogrywka!`;
      banner = {
        kind: "battle",
        title: "⚖️ REMIS NA MECIE!",
        subtitle: `Obaj na Koronie — szybka dogrywka z pola #${retryPos}!`,
        at: Date.now(),
      };
    }
  } else if (resA.reached) {
    pendingWinnerTeamId = playerA.teamId;
  } else if (resB.reached) {
    pendingWinnerTeamId = playerB.teamId;
  }

  if (pendingWinnerTeamId) {
    nextSeries[pendingWinnerTeamId] = Number(nextSeries[pendingWinnerTeamId] || 0) + 1;
    const wName = getTeamDisplayName(pendingWinnerTeamId, teamsObj[pendingWinnerTeamId], playersObj);
    msg = `👑 ${wName} zdobywają Metę! (${fmtMove(resA)} · ${fmtMove(resB)})`;
    banner = {
      kind: "telepathy",
      title: "👑 MAMY ZWYCIĘZCĘ 1v1!",
      subtitle: `${wName} wygrywają pojedynek! Seria: ${nextSeries.blue || 0} : ${nextSeries.red || 0}`,
      at: Date.now(),
    };
    moveType = "win";
  } else if (!banner) {
    if (hostOutcome === "trap" || hostOutcome === "vb_fail") {
      moveType = "trap";
      banner = {
        kind: "trap",
        title: hostOutcome === "trap" ? "CZARNA DZIURA! -2" : "VA BANQUE PUDŁO! -1",
        subtitle: msg,
        at: Date.now(),
      };
    } else if (hostOutcome === "bonus" || hostOutcome === "vb_win") {
      moveType = "shortcut";
      banner = {
        kind: "vabanque_win",
        title: hostOutcome === "bonus" ? "SKRÓT UNIKATU! +2" : "VA BANQUE WYGRANE! +2",
        subtitle: msg,
        at: Date.now(),
      };
    } else if (collisionsCount >= 2) {
      moveType = "duel_collision";
      banner = {
        kind: "trap",
        title: `💥 ${collisionsCount}× ZDERZENIE!`,
        subtitle: msg,
        at: Date.now(),
      };
    } else {
      banner = {
        kind: "telepathy",
        title: `${resA.name} ${resA.delta >= 0 ? "+" : ""}${resA.delta} · ${resB.name} ${resB.delta >= 0 ? "+" : ""}${resB.delta}`,
        subtitle: collisionsCount > 0 ? `Zderzenia: ${collisionsCount}` : "Zero zderzeń — czyste unikaty!",
        at: Date.now(),
      };
    }
  }

  return {
    ...updates,
    stats: nextStats,
    seriesWins: nextSeries,
    phase: "MOVE",
    paused: false,
    pausedRemainingMs: null,
    winnerTeamId: null,
    pendingWinnerTeamId,
    lastMoveText: msg,
    lastMoveCommentary: getRoundCommentary({ count: Math.max(statA.uniques, statB.uniques), moveType, seed: (prevStats.roundsPlayed || 0) + collisionsCount }),
    lastMoveType: moveType === "trap" ? "trap" : moveType === "shortcut" ? "shortcut" : "normal",
    lastMovePoints: topRound.delta,
    lastMovePath: null,
    lastMoveBounce: null,
    lastMovePathsByTeam: { ...pathsByTeam, _at: Date.now() },
    lastMoveBouncesByTeam: Object.keys(bouncesByTeam).length > 0 ? { ...bouncesByTeam, _at: Date.now() } : null,
    lastMoveBanner: banner,
    lastChaosEvent: null,
    lastTrapdoorEvent: null,
    lastTurntableEvent: null,
  };
}

export function buildFinishBattlePatch(room) {
  const playersObj = room.players || {};
  const teamsObj = room.teams || {};
  const baseLimit = room.currentTurn?.baseWordLimit || room.currentTurn?.wordLimit || 6;
  const battleResults = {};
  let firstTeamId = null;

  Object.entries(teamsObj).forEach(([tid, team]) => {
    const teamPlayers = getTeamPlayers(playersObj, tid);
    if (teamPlayers.length === 0) return;
    if (!firstTeamId) firstTeamId = tid;

    const teamLimit = getEffectiveWordLimit(baseLimit, teamPlayers.length);
    let playersList = [];
    let listsByPlayer = [];

    if (teamPlayers.length === 1) {
      const wA = toArray(teamPlayers[0].words);
      const wB = buildSoloMockWords(wA, teamLimit);
      playersList = [
        { id: teamPlayers[0].id, name: teamPlayers[0].name, words: wA },
        { id: "bot", name: "Bot (Test)", words: wB },
      ];
      listsByPlayer = [wA, wB];
    } else {
      playersList = teamPlayers.map((p) => ({
        id: p.id,
        name: p.name,
        words: toArray(p.words),
      }));
      listsByPlayer = playersList.map((p) => p.words);
    }

    const pairs = autoMatchTeamLists(listsByPlayer);
    battleResults[tid] = {
      name: getTeamDisplayName(tid, team, playersObj),
      color: team.color,
      wordLimit: teamLimit,
      players: playersList,
      playerAName: playersList[0]?.name || "Gracz 1",
      playerBName: playersList[1]?.name || "Gracz 2",
      wordsA: playersList[0]?.words || [],
      wordsB: playersList[1]?.words || [],
      matchedPairs: pairs,
    };
  });

  return {
    patch: {
      phase: "BATTLE_RESULT",
      paused: false,
      pausedRemainingMs: null,
      "currentTurn/battleResults": battleResults,
      "currentTurn/activeBattleTeamId": firstTeamId,
    },
  };
}

function pickWinnerFromFinalCandidates(candidates = []) {
  const sorted = [...candidates].sort((a, b) => {
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    if ((b.steps || 0) !== (a.steps || 0)) return (b.steps || 0) - (a.steps || 0);
    return (a.at || 0) - (b.at || 0);
  });
  return sorted[0]?.teamId || null;
}

export function buildApproveJudgePatch(room, boardTiles) {
  const currentTurn = room.currentTurn;
  if (!room || !currentTurn) return null;

  const playersObj = room.players || {};
  const forbidden =
    currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];
  const validPairs = toArray(currentTurn.matchedPairs).filter(
    (p) => !isPairForbidden(p, forbidden)
  );
  const rawCount = validPairs.length;
  const tid = currentTurn.teamId;
  const team = room.teams?.[tid];
  if (!team) return null;

  const teamName = getTeamDisplayName(tid, team, playersObj);
  const seed = (room.stats?.roundsPlayed || 0) + rawCount * 7 + (team.position || 0);
  const bridgeMode = room.boardState?.bridgeMode || "shortcut";
  const finishId = getFinishTileId(boardTiles);

  if (currentTurn.isWarmup) {
    return {
      phase: "MOVE",
      paused: false,
      pausedRemainingMs: null,
      lastMoveText: `Rozgrzewka! ${teamName} trafili ${rawCount} wspólnych słów. Teraz zaczynamy prawdziwy wyścig od pola START!`,
      lastMoveCommentary: getRoundCommentary({ count: rawCount, moveType: "warmup", seed }),
      lastMoveType: "normal",
      lastMovePoints: 0,
      lastMovePath: null,
      lastMoveBounce: null,
      lastChaosEvent: null,
      lastTrapdoorEvent: null,
      lastTurntableEvent: null,
      lastMoveBanner: {
        kind: "telepathy",
        title: "ROZGRZEWKA ZALICZONA!",
        subtitle: "Od następnej tury gramy już na punkty!",
        at: Date.now(),
      },
    };
  }

  const extraUpdates = {};
  toArray(currentTurn.activePlayerIds).forEach((pid) => {
    const p = playersObj[pid];
    if (!p) return;
    extraUpdates[`players/${pid}/totalWordsSubmitted`] =
      Number(p.totalWordsSubmitted || 0) + toArray(p.words).length;
    extraUpdates[`players/${pid}/roundsTyped`] = Number(p.roundsTyped || 0) + 1;
  });

  const guessesObj = currentTurn.guesses || {};
  Object.entries(guessesObj).forEach(([gpid, bucket]) => {
    const gp = playersObj[gpid];
    if (!gp || !bucket) return;
    extraUpdates[`players/${gpid}/clairvoyantTotal`] = Number(gp.clairvoyantTotal || 0) + 1;
    if (guessBucketMatches(bucket, rawCount)) {
      extraUpdates[`players/${gpid}/clairvoyantHits`] = Number(gp.clairvoyantHits || 0) + 1;
    }
  });

  const nextHotStreak = rawCount >= 3 ? Number(team.hotStreak || 0) + 1 : 0;
  extraUpdates[`teams/${tid}/hotStreak`] = nextHotStreak;
  if (currentTurn.vaBanqueLastChance) {
    extraUpdates[`teams/${tid}/usedLastChanceVaBanque`] = true;
  }

  let hasShield = !!team.hasShield;
  const consumeShield = () => {
    hasShield = false;
    extraUpdates[`teams/${tid}/hasShield`] = false;
  };

  const oldPos = Number(team.position || 0);
  const startTile = getTileById(boardTiles, oldPos);
  const tileType = currentTurn.tileType;
  const isVaBanque = tileType === "VA_BANQUE" || !!currentTurn.vaBanqueActive;
  const vaTarget = Number(currentTurn.vaBanqueTarget) || VA_BANQUE_TARGET;
  const isStairsGate = tileType === "STAIRS_GATE";

  const hasDoublePoints = !isVaBanque && (tileType === "FAST" || !!currentTurn.globalDoublePoints);
  const mult = hasDoublePoints ? 2 : 1;

  let steps = rawCount * mult;
  let isBackAction = false;
  let moveType = "normal";
  let msg = `${teamName}: +${steps} pkt (${rawCount} wspólnych słów${mult > 1 ? " ×2!" : ""}).`;
  let banner = null;
  let lastMoveBounce = null;
  let lastMovePath = null;
  let lastTrapdoorEvent = null;
  let lastChaosEvent = null;
  let lastTurntableEvent = null;

  let newPos = oldPos;
  let newReturning = !!team.dungeonExitReady;
  let reachedFinish = false;

  if (isStairsGate && rawCount >= STAIRS_GATE_TARGET) {
    const exitId = startTile?.stairsExitTo ?? 49;
    newPos = exitId;
    newReturning = false;
    steps = rawCount;
    moveType = "stairs_win";
    lastMovePath = { teamId: tid, from: oldPos, steps: [exitId], at: Date.now() };
    msg = `BRAMA SCHODÓW ZDOBYTA! ${teamName} trafili ${rawCount}/${STAIRS_GATE_TARGET} i wbiegają na górny taras pod Koronę!`;
    banner = {
      kind: "vabanque_win",
      title: "🪜 SCHODY ZDOBYTE!",
      subtitle: `${teamName} (${rawCount} trafień!) uciekają z Lochów prosto pod Koronę!`,
      at: Date.now(),
    };
  } else {
    if (isStairsGate) {
      msg = `Brama Schodów zamknięta (${rawCount}/${STAIRS_GATE_TARGET}) — ${teamName} ruszają dalej Pętlą Lochów o +${steps} pól w stronę powrotu na Most!`;
    } else if (isVaBanque) {
      if (rawCount >= vaTarget) {
        steps = rawCount + 2;
        moveType = "vabanque_win";
        msg = `VA BANQUE WYGRANE! ${teamName} trafiają ${rawCount}/${vaTarget} i zgarniają +${steps} pól (BONUS +2)!`;
        banner = {
          kind: "vabanque_win",
          title: `VA BANQUE! +${steps} PÓL!`,
          subtitle: `${teamName} dowieźli próg ${vaTarget} i zgarniają bonus +2!`,
          at: Date.now(),
        };
      } else {
        steps = 1;
        isBackAction = true;
        moveType = "vabanque_fail";
        msg = `VA BANQUE PUDŁO! ${teamName} trafili tylko ${rawCount}/${vaTarget} — 0 pkt i cofnięcie o 1 pole!`;
        banner = {
          kind: "trap",
          title: "VA BANQUE PUDŁO! -1",
          subtitle: `${teamName} nie dowieźli progu ${vaTarget} — cofka o 1 pole!`,
          at: Date.now(),
        };
      }
    } else if (tileType === "SHORTCUT" && rawCount >= 3) {
      steps = 5;
      msg = `${teamName} trafiają ${rawCount} słowa i przeskakują SKRÓTEM (+5 pól)!`;
      moveType = "shortcut";
      banner = {
        kind: "shortcut",
        title: "SKRÓT! +5 PÓL!",
        subtitle: `${teamName} przeskakują nad rywalami!`,
        at: Date.now(),
      };
    } else if (tileType === "TRAP" && rawCount <= 1) {
      if (hasShield) {
        consumeShield();
        steps = rawCount * mult;
        moveType = "shield";
        msg = `Złota Tarcza! ${teamName} zablokowali Czarną Dziurę (-2)!`;
        banner = {
          kind: "vabanque_win",
          title: "🛡️ TARCZA OBRONIŁA!",
          subtitle: `${teamName} ignorują Czarną Dziurę!`,
          at: Date.now(),
        };
      } else {
        steps = 2;
        isBackAction = true;
        moveType = "trap";
        msg = `Czarna dziura! ${teamName} (${rawCount} trafień) cofają się o 2 pola!`;
        banner = {
          kind: "trap",
          title: "CZARNA DZIURA! -2",
          subtitle: `${teamName} wpadają w pułapkę!`,
          at: Date.now(),
        };
      }
    } else if (rawCount >= 4) {
      banner = {
        kind: "telepathy",
        title: "CZYSTA TELEPATIA!",
        subtitle: `${teamName} zgarniają +${steps} pól!`,
        at: Date.now(),
      };
    } else if (nextHotStreak === 2) {
      banner = {
        kind: "battle",
        title: "🔥 W GAZIE!",
        subtitle: `${teamName} mają serię ${nextHotStreak} mocnych rund z rzędu!`,
        at: Date.now(),
      };
    }

    if (isBackAction) {
      if (hasShield && tileType !== "TRAP") {
        consumeShield();
        moveType = "shield";
        msg = `Złota Tarcza! ${teamName} nie cofają się!`;
        banner = {
          kind: "vabanque_win",
          title: "🛡️ TARCZA OBRONIŁA!",
          subtitle: `${teamName} nie spadają w tył!`,
          at: Date.now(),
        };
      } else {
        const bRes = walkBackward(boardTiles, oldPos, steps);
        newPos = bRes.finalId;
        newReturning = false;
        lastMovePath = { teamId: tid, from: oldPos, steps: bRes.path, at: Date.now() };
      }
    } else if (steps > 0) {
      const fRes = walkForward(boardTiles, oldPos, steps, {
        rawCount,
        startReturning: !!team.dungeonExitReady,
        currentBridgeMode: bridgeMode,
        triggerTurntableSpin: true,
        teamId: tid,
        teamName,
      });

      if (fRes.turntableEvent) {
        lastTurntableEvent = fRes.turntableEvent;
        extraUpdates["boardState/bridgeMode"] = fRes.finalBridgeMode;
        extraUpdates["boardState/bridgeFlippedAt"] = Date.now();
        if (fRes.finalBridgeMode === "shortcut") {
          moveType = "turntable_shortcut";
          msg =
            fRes.turntableEvent.modeKind === "guaranteed_shortcut"
              ? `🧭 ZWROTNICA (4+ trafienia!): ${teamName} gwarantują sobie SKRÓT DO KORONY (+${steps} pól)!`
              : `🧭 ZWROTNICA 50/50: Los sprzyja ${teamName} — MOST OTWIERA SKRÓT DO KORONY!`;
        } else {
          moveType = "turntable_dungeon";
          msg =
            fRes.turntableEvent.modeKind === "forced_dungeon"
              ? `🧭 ZWROTNICA (${rawCount} trafienie): Most kieruje ${teamName} prosto w PĘTLĘ LOCHÓW!`
              : `🧭 ZWROTNICA 50/50: Pech! Most kieruje ${teamName} w PĘTLĘ LOCHÓW!`;
        }
        banner = null;
      }

      if (fRes.overshoot > 0) {
        if (hasShield) {
          consumeShield();
          newPos = finishId;
          newReturning = false;
          reachedFinish = true;
          moveType = "shield";
          lastMovePath = { teamId: tid, from: oldPos, steps: fRes.forwardPath, at: Date.now() };
        } else {
          newPos = fRes.finalId;
          newReturning = false;
          moveType = "overshoot";
          lastMoveBounce = {
            teamId: tid,
            from: oldPos,
            peak: finishId,
            to: newPos,
            forwardPath: fRes.forwardPath,
            bouncePath: fRes.bouncePath,
            at: Date.now(),
          };
          msg = `Za mocno! ${teamName} odbijają się od Mety o ${fRes.overshoot} pkt → pole #${newPos}!`;
          banner = {
            kind: "trap",
            title: "ODBICIE OD METY!",
            subtitle: `Za dużo o ${fRes.overshoot} pkt — ${teamName} cofają się!`,
            at: Date.now(),
          };
        }
      } else {
        newPos = fRes.finalId;
        newReturning = fRes.finalReturning;
        reachedFinish = fRes.reachedFinish;
        lastMovePath = { teamId: tid, from: oldPos, steps: fRes.forwardPath, at: Date.now() };
      }
    }

    let landedTile = getTileById(boardTiles, newPos);
    if (!isBackAction && !lastMoveBounce && steps > 0 && newPos !== oldPos && landedTile?.type === "REVERSE") {
      if (hasShield) {
        consumeShield();
        moveType = "shield";
        msg = `Złota Tarcza! ${teamName} zablokowali Cofanie ruchu (←)!`;
        banner = {
          kind: "vabanque_win",
          title: "🛡️ TARCZA OBRONIŁA!",
          subtitle: `${teamName} zostają na polu #${newPos}!`,
          at: Date.now(),
        };
      } else {
        const revRes = walkBackward(boardTiles, newPos, steps);
        const bouncePeak = newPos;
        newPos = revRes.finalId;
        newReturning = false;
        moveType = "trap";
        lastMoveBounce = {
          teamId: tid,
          from: oldPos,
          peak: bouncePeak,
          to: newPos,
          forwardPath: lastMovePath?.steps || [],
          bouncePath: revRes.path,
          at: Date.now(),
        };
        msg = `Cofanie ruchu (←)! ${teamName} odbijają się w tył o ${steps} pól!`;
        banner = {
          kind: "trap",
          title: "PUŁAPKA ← COFANIE!",
          subtitle: `${teamName} cofają się w tył o ${steps} pól!`,
          at: Date.now(),
        };
      }
    }
  }

  let finalTile = getTileById(boardTiles, newPos);
  if (!reachedFinish && newPos !== oldPos && finalTile?.type === "TRAPDOOR") {
    if (hasShield) {
      consumeShield();
      moveType = "shield";
      msg = `🛡️ Złota Tarcza pękła i uratowała ${teamName} przed Zapadnią Lochów!`;
      banner = {
        kind: "vabanque_win",
        title: "🛡️ TARCZA PRZED ZAPADNIĄ!",
        subtitle: `${teamName} o włos uniknęli zjeżdżalni!`,
        at: Date.now(),
      };
    } else {
      const dropTo = finalTile.trapdoorDropTo ?? 2;
      lastTrapdoorEvent = {
        teamId: tid,
        teamName,
        fromTileId: finalTile.id,
        toTileId: dropTo,
        at: Date.now(),
      };
      newPos = dropTo;
      newReturning = false;
      finalTile = getTileById(boardTiles, newPos);
      moveType = "trapdoor";
      msg = `ZAPADNIA OTWARTA! ${teamName} wpadli na kratę i zjeżdżają zjeżdżalnią na pole #${dropTo}!`;
      banner = {
        kind: "trap",
        title: "ZAPADNIA OTWARTA! ▼",
        subtitle: `${teamName} lecą zjeżdżalnią prawie na Start!`,
        at: Date.now(),
      };
    }
  }

  const order =
    toArray(room.turnOrder).length > 0 ? toArray(room.turnOrder) : Object.keys(room.teams || {});
  const curTurnIdx = room.turnIndex || 0;
  const isLastInCycle = curTurnIdx >= order.length - 1;

  const prevStats = room.stats || createEmptyStats();
  const promptLabel = currentTurn.prompt?.label || currentTurn.prompt?.text || "";
  const bestPrev = prevStats.bestRoundScore || { teamName: "", points: 0, promptLabel: "" };
  const reportedPoints = isBackAction ? 0 : steps;
  const nextStats = {
    roundsPlayed: (prevStats.roundsPlayed || 0) + 1,
    totalMatches: (prevStats.totalMatches || 0) + rawCount,
    bestRoundScore:
      reportedPoints > (bestPrev.points || 0)
        ? { teamName, points: reportedPoints, promptLabel }
        : bestPrev,
    antiCheatViolations: prevStats.antiCheatViolations || {},
  };

  let nextFinalRound = room.finalRound
    ? { active: !!room.finalRound.active, candidates: [...toArray(room.finalRound.candidates)] }
    : null;

  if (reachedFinish) {
    const candidate = { teamId: tid, teamName, score: rawCount, steps: reportedPoints, at: Date.now() };
    const existingCandidates = nextFinalRound?.candidates || [];
    const updatedCandidates = [...existingCandidates.filter((c) => c.teamId !== tid), candidate];

    if (isLastInCycle || order.length <= 1) {
      const winnerId = pickWinnerFromFinalCandidates(updatedCandidates) || tid;
      const winnerName = getTeamDisplayName(winnerId, room.teams?.[winnerId], playersObj);
      const nextSeries = { ...(room.seriesWins || {}) };
      nextSeries[winnerId] = Number(nextSeries[winnerId] || 0) + 1;
      return {
        ...extraUpdates,
        [`teams/${tid}/position`]: finishId,
        [`teams/${tid}/dungeonExitReady`]: false,
        stats: nextStats,
        seriesWins: nextSeries,
        finalRound: { active: false, candidates: updatedCandidates },
        phase: "MOVE",
        paused: false,
        pausedRemainingMs: null,
        winnerTeamId: null,
        pendingWinnerTeamId: winnerId,
        lastMoveText: `👑 ${teamName} weszli dokładnie na METĘ! Zwyciężają: ${winnerName}!`,
        lastMoveType: "shortcut",
        lastMovePoints: reportedPoints,
        lastMovePath,
        lastMoveBounce: null,
        lastMoveBanner: {
          kind: "telepathy",
          title: "👑 MAMY ZWYCIĘZCĘ!",
          subtitle: `${winnerName} zdobywają Koronę!`,
          at: Date.now(),
        },
        lastChaosEvent: null,
        lastTrapdoorEvent: null,
        lastTurntableEvent,
        lastMoveCommentary: getRoundCommentary({ count: rawCount, moveType: "win", seed }),
      };
    }

    nextFinalRound = { active: true, candidates: updatedCandidates };
    return {
      ...extraUpdates,
      [`teams/${tid}/position`]: finishId,
      [`teams/${tid}/dungeonExitReady`]: false,
      stats: nextStats,
      finalRound: nextFinalRound,
      phase: "MOVE",
      paused: false,
      pausedRemainingMs: null,
      lastMoveText: `${teamName} weszli dokładnie na METĘ! Pozostałe drużyny dogrywają ostatnią turę!`,
      lastMoveCommentary: getRoundCommentary({ count: rawCount, moveType: "finalRound", seed }),
      lastMoveType: "shortcut",
      lastMovePoints: reportedPoints,
      lastMovePath,
      lastMoveBounce: null,
      lastChaosEvent: null,
      lastTrapdoorEvent: null,
      lastTurntableEvent,
      lastMoveBanner: {
        kind: "telepathy",
        title: "META! OSTATNIA SZANSA!",
        subtitle: `${teamName} na Mecie — reszta drużyn dogrywa kolejkę!`,
        at: Date.now(),
      },
    };
  }

  extraUpdates[`teams/${tid}/position`] = newPos;
  extraUpdates[`teams/${tid}/dungeonExitReady`] = !!newReturning;

  if (!lastTrapdoorEvent && newPos !== oldPos) {
    if (finalTile?.type === "CHAOS") {
      const chaosRoomSnap = {
        ...room,
        teams: {
          ...room.teams,
          [tid]: { ...team, position: newPos, hasShield, dungeonExitReady: newReturning },
        },
      };
      const chaosRes = buildChaosOutcome(chaosRoomSnap, boardTiles, tid);
      Object.assign(extraUpdates, chaosRes.updates);
      lastChaosEvent = chaosRes.event;
      moveType = "chaos";
      msg = `SKRZYNIA CHAOSU! ${chaosRes.event.title} — ${chaosRes.event.summary}`;
      banner = null;
    } else if (finalTile?.type === "TURNTABLE") {
      msg = `${teamName} stają dokładnie na ZWROTNICY MOSTU! W następnej turze grają o kierunek mostu (4+ = Korona)!`;
      banner = {
        kind: "battle",
        title: "🧭 ZWROTNICA MOSTU!",
        subtitle: `Następna runda ${teamName} decyduje: Korona czy Lochy!`,
        at: Date.now(),
      };
    } else if (finalTile?.type === "STAIRS_GATE") {
      msg = `${teamName} dotarli do BRAMY SCHODÓW! W następnej turze 5+ trafień z 8 słów = awans prosto pod Koronę!`;
      banner = {
        kind: "vabanque_win",
        title: "🪜 BRAMA SCHODÓW!",
        subtitle: `W następnej turze: min. 5 trafień = ucieczka z Lochów!`,
        at: Date.now(),
      };
    } else if (finalTile?.type === "BRIDGE_GATE" && newReturning) {
      msg += ` Dotarli do Bramy Powrotnej — w następnej turze wracają prosto na Zwrotnicę Mostu!`;
    } else if (finalTile?.type === "BATTLE") {
      msg += " Weszli na pole BITWA WSZYSTKICH — w ich kolejnej turze zagrają wszyscy!";
      banner = {
        kind: "battle",
        title: "POLE BITWY!",
        subtitle: `W kolejnej turze ${teamName} zagrają wszyscy naraz!`,
        at: Date.now(),
      };
    }
  }

  if (nextFinalRound?.active && isLastInCycle && nextFinalRound.candidates.length > 0) {
    const winnerId = pickWinnerFromFinalCandidates(nextFinalRound.candidates);
    const winnerName = getTeamDisplayName(winnerId, room.teams?.[winnerId], playersObj);
    const nextSeries = { ...(room.seriesWins || {}) };
    nextSeries[winnerId] = Number(nextSeries[winnerId] || 0) + 1;
    return {
      ...extraUpdates,
      stats: nextStats,
      seriesWins: nextSeries,
      finalRound: { active: false, candidates: nextFinalRound.candidates },
      phase: "MOVE",
      paused: false,
      pausedRemainingMs: null,
      winnerTeamId: null,
      pendingWinnerTeamId: winnerId,
      lastMoveText: `${msg} Koniec ostatniej kolejki — zwyciężają ${winnerName}!`,
      lastMoveType: moveType === "overshoot" ? "trap" : "shortcut",
      lastMovePoints: reportedPoints,
      lastMovePath,
      lastMoveBounce,
      lastMoveBanner: {
        kind: "telepathy",
        title: "👑 KONIEC GRY!",
        subtitle: `Zwyciężają ${winnerName}!`,
        at: Date.now(),
      },
      lastChaosEvent: null,
      lastTrapdoorEvent,
      lastTurntableEvent,
      lastMoveCommentary: getRoundCommentary({ count: rawCount, moveType: "win", seed }),
    };
  }

  return {
    ...extraUpdates,
    stats: nextStats,
    phase: "MOVE",
    paused: false,
    pausedRemainingMs: null,
    lastMoveText: msg,
    lastMoveCommentary: getRoundCommentary({ count: rawCount, moveType, seed }),
    lastMoveType:
      moveType === "overshoot" || moveType === "vabanque_fail" || moveType === "trapdoor"
        ? "trap"
        : moveType === "vabanque_win" || moveType === "shield" || moveType === "stairs_win"
        ? "shortcut"
        : moveType,
    lastMovePoints: reportedPoints,
    lastMovePath,
    lastMoveBanner: banner,
    lastMoveBounce,
    lastChaosEvent,
    lastTrapdoorEvent,
    lastTurntableEvent,
  };
}

export function buildApplyBattleResultsPatch(room, boardTiles) {
  const currentTurn = room.currentTurn;
  if (!room || !currentTurn) return null;

  const playersObj = room.players || {};
  const teamsObj = room.teams || {};
  const results = currentTurn.battleResults || {};
  const updates = {};
  const movedParts = [];
  const finishers = [...toArray(room.finalRound?.candidates)];
  let totalBattleMatches = 0;

  getAllPlayingPlayerIds(playersObj, teamsObj).forEach((pid) => {
    const p = playersObj[pid];
    if (!p) return;
    updates[`players/${pid}/totalWordsSubmitted`] =
      Number(p.totalWordsSubmitted || 0) + toArray(p.words).length;
    updates[`players/${pid}/roundsTyped`] = Number(p.roundsTyped || 0) + 1;
  });

  const prevStats = room.stats || createEmptyStats();
  const promptLabel = currentTurn.prompt?.label || currentTurn.prompt?.text || "";
  let bestRoundScore = prevStats.bestRoundScore || { teamName: "", points: 0, promptLabel: "" };
  const mult = currentTurn.globalDoublePoints ? 2 : 1;

  Object.entries(results).forEach(([tid, r]) => {
    const rawScore = toArray(r.matchedPairs).length;
    const score = rawScore * mult;
    totalBattleMatches += rawScore;
    const prevStreak = Number(teamsObj[tid]?.hotStreak || 0);
    updates[`teams/${tid}/hotStreak`] = rawScore >= 3 ? prevStreak + 1 : 0;

    if (score > (bestRoundScore.points || 0)) {
      bestRoundScore = { teamName: r.name, points: score, promptLabel };
    }
    if (score <= 0) return;

    const curPos = teamsObj[tid]?.position || 0;
    const bridgeMode = room.boardState?.bridgeMode || "shortcut";
    const fRes = walkForward(boardTiles, curPos, score, {
      rawCount: rawScore,
      startReturning: !!teamsObj[tid]?.dungeonExitReady,
      currentBridgeMode: bridgeMode,
      triggerTurntableSpin: false,
    });
    let newPos = fRes.finalId;
    let newRet = fRes.finalReturning;

    const landed = getTileById(boardTiles, newPos);
    if (!fRes.reachedFinish && landed?.type === "TRAPDOOR") {
      if (teamsObj[tid]?.hasShield) {
        updates[`teams/${tid}/hasShield`] = false;
        movedParts.push(`${r.name} +${score} (🛡️ Tarcza!)`);
      } else {
        newPos = landed.trapdoorDropTo ?? 2;
        newRet = false;
        movedParts.push(`${r.name} ▼ ZAPADNIA → #${newPos}!`);
      }
    } else if (fRes.reachedFinish) {
      finishers.push({ teamId: tid, teamName: r.name, score: rawScore, steps: score, at: Date.now() });
      movedParts.push(`${r.name} → META!`);
    } else if (fRes.overshoot > 0) {
      movedParts.push(`${r.name} odbicie → pole #${newPos}`);
    } else {
      movedParts.push(`${r.name} +${score}`);
    }

    updates[`teams/${tid}/position`] = newPos;
    updates[`teams/${tid}/dungeonExitReady`] = !!newRet;
  });

  updates.stats = {
    ...prevStats,
    roundsPlayed: (prevStats.roundsPlayed || 0) + 1,
    totalMatches: (prevStats.totalMatches || 0) + totalBattleMatches,
    bestRoundScore,
  };

  if (finishers.length > 0) {
    const winnerId = pickWinnerFromFinalCandidates(finishers);
    const winnerName = getTeamDisplayName(winnerId, teamsObj[winnerId], playersObj);
    const nextSeries = { ...(room.seriesWins || {}) };
    nextSeries[winnerId] = Number(nextSeries[winnerId] || 0) + 1;
    return {
      ...updates,
      seriesWins: nextSeries,
      finalRound: { active: false, candidates: finishers },
      phase: "MOVE",
      paused: false,
      pausedRemainingMs: null,
      winnerTeamId: null,
      pendingWinnerTeamId: winnerId,
      lastMoveText: `👑 BITWA ROZSTRZYGNĘŁA MECZ! ${movedParts.join(" · ")}`,
      lastMoveType: "shortcut",
      lastMovePoints: totalBattleMatches,
      lastMovePath: null,
      lastMoveBounce: null,
      lastTurntableEvent: null,
      lastMoveBanner: {
        kind: "telepathy",
        title: "👑 MAMY ZWYCIĘZCĘ!",
        subtitle: `${winnerName} zdobywają Koronę w Bitwie Wszystkich!`,
        at: Date.now(),
      },
      lastMoveCommentary: getRoundCommentary({
        count: finishers[0]?.score || 2,
        moveType: "win",
        seed: totalBattleMatches,
      }),
    };
  }

  return {
    ...updates,
    phase: "MOVE",
    paused: false,
    pausedRemainingMs: null,
    lastMoveBounce: null,
    lastTurntableEvent: null,
    lastMoveType: movedParts.length > 0 ? "shortcut" : "normal",
    lastMovePoints: totalBattleMatches,
    lastMoveCommentary: getRoundCommentary({
      count: totalBattleMatches,
      moveType: "battle",
      seed: prevStats.roundsPlayed || 0,
    }),
    lastMoveBanner: {
      kind: "battle",
      title: "BITWA ROZSTRZYGNIĘTA!",
      subtitle:
        movedParts.length > 0
          ? movedParts.join(" · ")
          : "Nikt nie zdobył wspólnych trafień!",
      at: Date.now(),
    },
    lastMoveText:
      movedParts.length > 0
        ? `Bitwa Wszystkich! Ruchy: ${movedParts.join(" · ")}`
        : "Bitwa Wszystkich bez wspólnych trafień — nikt się nie rusza!",
  };
}

export function buildNextTurnPatch(room, boardTiles) {
  if (!room) return null;
  if (room.pendingWinnerTeamId) {
    return {
      phase: "FINISHED",
      winnerTeamId: room.pendingWinnerTeamId,
      pendingWinnerTeamId: null,
      lastMoveBanner: null,
      paused: false,
      pausedRemainingMs: null,
    };
  }
  const playersObj = room.players || {};
  const teamsObj = room.teams || {};
  const isDuel = room.settings?.gameMode === "duel_1v1" || !!room.currentTurn?.isDuel;
  const effectiveTiles = isDuel ? KLASYCZNA_1V1_TILES : boardTiles;
  const order =
    toArray(room.turnOrder).length > 0 ? toArray(room.turnOrder) : Object.keys(teamsObj);
  if (order.length === 0) return null;

  const wasWarmup = !!room.currentTurn?.isWarmup;
  const usedIds = toArray(room.usedPromptIds);
  const usedWordCategories = toArray(room.usedWordCategories);
  const lastWordCategory = room.lastWordCategory || null;
  const customPrompts = toArray(room.customPrompts);

  const playerResets = {};
  Object.keys(playersObj).forEach((pid) => {
    playerResets[`players/${pid}/ready`] = false;
    playerResets[`players/${pid}/words`] = [];
    playerResets[`players/${pid}/doneTyping`] = false;
    playerResets[`players/${pid}/shotWord`] = "";
    playerResets[`players/${pid}/tabooCall`] = false;
  });

  const nextIdx = wasWarmup ? 0 : ((room.turnIndex || 0) + 1) % order.length;
  const nextTeamId = order[nextIdx];
  const pos = teamsObj[nextTeamId]?.position || 0;
  const tile = getTileById(effectiveTiles, pos);

  if (isDuel) {
    const effectiveType =
      tile.type === "START" || tile.type === "FINISH" ? "NORMAL" : tile.type;
    const { prompt, promptKind, nextUsedWordCategories, nextLastWordCategory } =
      pickSmartPrompt(effectiveType, usedIds, usedWordCategories, lastWordCategory, customPrompts);
    const activeIds = getAllPlayingPlayerIds(playersObj, teamsObj);
    const judgeId = pickSingleJudgePlayerId(playersObj, nextTeamId, true);
    const baseLimit = tile.wordLimit || (effectiveType === "FAST" ? 4 : 5);

    return {
      ...playerResets,
      phase: "READY",
      paused: false,
      pausedRemainingMs: null,
      turnIndex: nextIdx,
      usedPromptIds: [...usedIds, prompt.id],
      usedWordCategories: nextUsedWordCategories,
      lastWordCategory: nextLastWordCategory,
      lastMovePath: null,
      lastMovePathsByTeam: null,
      lastMoveBouncesByTeam: null,
      lastMoveBounce: null,
      lastMoveBanner: null,
      lastChaosEvent: null,
      lastTrapdoorEvent: null,
      lastTurntableEvent: null,
      currentTurn: {
        isDuel: true,
        duelVariant: "cover_shot",
        senderTeamId: room.currentTurn?.senderTeamId === "blue" ? "red" : "blue",
        hostTeamId: nextTeamId,
        teamId: nextTeamId,
        activePlayerIds: activeIds,
        judgePlayerId: judgeId,
        tileType: effectiveType,
        baseWordLimit: baseLimit,
        wordLimit: baseLimit,
        isWarmup: false,
        roundTimeOverride: null,
        doubleTaboo: false,
        globalDoublePoints: false,
        vaBanqueActive: effectiveType === "VA_BANQUE",
        vaBanqueLastChance: false,
        vaBanqueTarget: effectiveType === "VA_BANQUE" ? VA_BANQUE_TARGET : null,
        stairsGateTarget: null,
        tileId: pos,
        prompt,
        promptKind,
        endsAt: null,
        countdownEndsAt: null,
        matchedPairs: [],
        duelState: null,
        battleResults: null,
        activeBattleTeamId: null,
        guesses: {},
        antiCheatAlert: null,
      },
    };
  }

  // === TRYB DRUŻYNOWY ===
  const ge = room.globalEffects || {};
  const sabLeft = Number(ge.sabotage20TurnsLeft || 0);
  const tabooLeft = Number(ge.doubleTabooTurnsLeft || 0);
  const dpLeft = Number(ge.doublePointsTurnsLeft || 0);

  const timerOverride = sabLeft > 0 ? 20 : null;
  const extraTaboo = tabooLeft > 0;
  const globalDoublePoints = dpLeft > 0;

  const extraPatch = {};
  if (sabLeft > 0) extraPatch["globalEffects/sabotage20TurnsLeft"] = sabLeft - 1;
  if (tabooLeft > 0) extraPatch["globalEffects/doubleTabooTurnsLeft"] = tabooLeft - 1;
  if (dpLeft > 0) extraPatch["globalEffects/doublePointsTurnsLeft"] = dpLeft - 1;

  let effectiveType =
    tile.type === "START" ||
    tile.type === "FINISH" ||
    tile.type === "REVERSE" ||
    tile.type === "CHAOS" ||
    tile.type === "TRAPDOOR" ||
    tile.type === "BRIDGE_GATE"
      ? "NORMAL"
      : tile.type;

  if (extraTaboo && effectiveType !== "BATTLE" && effectiveType !== "STAIRS_GATE") {
    effectiveType = "TABOO";
  }

  const isBattleTurn = effectiveType === "BATTLE";
  const isVaBanqueTile = effectiveType === "VA_BANQUE";
  const isStairsGateTile = effectiveType === "STAIRS_GATE";

  let { prompt, promptKind, nextUsedWordCategories, nextLastWordCategory } =
    pickSmartPrompt(
      effectiveType === "TURNTABLE" || isStairsGateTile ? "NORMAL" : effectiveType,
      usedIds,
      usedWordCategories,
      lastWordCategory,
      customPrompts
    );

  if (extraTaboo && effectiveType === "TABOO" && prompt) {
    prompt = {
      ...prompt,
      forbidden: pickExtraTabooWords(prompt, 4),
    };
  }

  const allPlayingIds = getAllPlayingPlayerIds(playersObj, teamsObj);
  const teamPlayerIds = getTeamPlayers(playersObj, nextTeamId).map((p) => p.id);
  const activeIds = isBattleTurn ? allPlayingIds : teamPlayerIds;
  const judgeId = pickSingleJudgePlayerId(playersObj, isBattleTurn ? null : nextTeamId, false);

  const baseLimit = isStairsGateTile ? 8 : tile.wordLimit || (isBattleTurn ? 6 : 5);
  const wordLimit = isBattleTurn
    ? baseLimit
    : getEffectiveWordLimit(baseLimit, teamPlayerIds.length);

  return {
    ...playerResets,
    ...extraPatch,
    phase: "READY",
    paused: false,
    pausedRemainingMs: null,
    turnIndex: nextIdx,
    usedPromptIds: [...usedIds, prompt.id],
    usedWordCategories: nextUsedWordCategories,
    lastWordCategory: nextLastWordCategory,
    lastMovePath: null,
    lastMovePathsByTeam: null,
    lastMoveBouncesByTeam: null,
    lastMoveBounce: null,
    lastMoveBanner: null,
    lastChaosEvent: null,
    lastTrapdoorEvent: null,
    lastTurntableEvent: null,
    currentTurn: {
      isDuel: false,
      hostTeamId: nextTeamId,
      teamId: nextTeamId,
      activePlayerIds: activeIds,
      judgePlayerId: judgeId,
      tileType: effectiveType,
      baseWordLimit: baseLimit,
      wordLimit,
      isWarmup: false,
      roundTimeOverride: timerOverride,
      doubleTaboo: extraTaboo && effectiveType === "TABOO",
      globalDoublePoints,
      vaBanqueActive: isVaBanqueTile,
      vaBanqueLastChance: false,
      vaBanqueTarget: isVaBanqueTile ? VA_BANQUE_TARGET : null,
      stairsGateTarget: isStairsGateTile ? STAIRS_GATE_TARGET : null,
      tileId: pos,
      prompt,
      promptKind,
      endsAt: null,
      countdownEndsAt: null,
      matchedPairs: [],
      duelState: null,
      battleResults: null,
      activeBattleTeamId: null,
      guesses: {},
      antiCheatAlert: null,
    },
  };
}

export function buildReturnToLobbyPatch(room) {
  const playersObj = room?.players || {};
  const teamsObj = room?.teams || {};
  const resets = {};
  Object.keys(playersObj).forEach((pid) => {
    resets[`players/${pid}/ready`] = false;
    resets[`players/${pid}/words`] = [];
    resets[`players/${pid}/doneTyping`] = false;
    resets[`players/${pid}/shotWord`] = "";
    resets[`players/${pid}/tabooCall`] = false;
    resets[`players/${pid}/clairvoyantHits`] = 0;
    resets[`players/${pid}/clairvoyantTotal`] = 0;
    resets[`players/${pid}/totalWordsSubmitted`] = 0;
    resets[`players/${pid}/roundsTyped`] = 0;
  });
  Object.keys(teamsObj).forEach((tid) => {
    resets[`teams/${tid}/position`] = 0;
    resets[`teams/${tid}/hotStreak`] = 0;
    resets[`teams/${tid}/usedLastChanceVaBanque`] = false;
    resets[`teams/${tid}/hasShield`] = false;
    resets[`teams/${tid}/dungeonExitReady`] = false;
    resets[`teams/${tid}/nextTurnSabotage`] = null;
    resets[`teams/${tid}/totalUniques`] = 0;
  });
  return {
    ...resets,
    phase: "LOBBY",
    paused: false,
    pausedRemainingMs: null,
    finalRound: null,
    reactions: null,
    globalEffects: null,
    currentTurn: null,
    winnerTeamId: null,
    pendingWinnerTeamId: null,
    usedPromptIds: [],
    usedWordCategories: [],
    lastWordCategory: null,
    stats: createEmptyStats(),
    boardState: { bridgeMode: "shortcut", bridgeFlippedAt: null },
    lastChaosEvent: null,
    lastTrapdoorEvent: null,
    lastTurntableEvent: null,
    lastMovePath: null,
    lastMovePathsByTeam: null,
    lastMoveBouncesByTeam: null,
    lastMoveBounce: null,
    lastMoveBanner: null,
    lastMoveText: "",
    lastMoveCommentary: "",
  };
}

export function buildPauseTogglePatch(room) {
  if (!room) return null;
  const isTimed = room.phase === "INPUT" || room.phase === "ALL_BATTLE" || room.phase === "DUEL_INPUT";
  if (!isTimed) return null;

  if (!room.paused) {
    const rem = Math.max(1000, (room.currentTurn?.endsAt || Date.now()) - Date.now());
    return {
      paused: true,
      pausedRemainingMs: rem,
    };
  }
  const rem = Math.max(1000, room.pausedRemainingMs || 15000);
  return {
    paused: false,
    pausedRemainingMs: null,
    "currentTurn/endsAt": Date.now() + rem,
  };
}
