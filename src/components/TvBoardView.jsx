import React from "react";
import { signOut } from "firebase/auth";
import {
  Crown,
  X,
  Volume2,
  VolumeX,
  Music,
  RotateCcw,
  Copy,
  Crosshair,
  Shield,
  LogOut,
  Maximize2,
  Minimize2,
  Undo2,
  HelpCircle,
  Plus,
  Trash2,
  Shuffle,
  Sliders,
  Move,
  Download,
  Eye,
  Play,
  ArrowRight,
  Sparkles,
  QrCode,
} from "lucide-react";
import { auth } from "../firebase";
import {
  TEAMS_META,
  TILE_INFO,
  getTileInfo,
  toArray,
  getTileBadge,
  getTileById,
  getFinishTileId,
  applyBalancedBoardLayout,
  getTeamDisplayName,
  ZAMEK_BRIDGE_CONFIG,
  ZAMEK_TRAPDOOR_CONFIG,
  ZAMEK_TORCHES,
  ZAMEK_ARROWS,
} from "../gameData";
import { safeStorageRemove } from "../utils/storage";
import { SmartAsset, PawnVisual, TeamPhotoMedallion, QrOverlayModal, FloatingReactionsLayer, BuildBadge, getPawnOffset } from "./CommonUI";
import ChaosRouletteModal from "./ChaosRouletteModal";
import TurntableRouletteModal from "./TurntableRouletteModal";

const AMBIENT_PARTICLES = [
  { left: "14%", top: "74%", delay: "0s", size: 9 },
  { left: "30%", top: "62%", delay: "1.4s", size: 7 },
  { left: "48%", top: "76%", delay: "2.8s", size: 10 },
  { left: "66%", top: "68%", delay: "0.7s", size: 8 },
  { left: "82%", top: "56%", delay: "2.1s", size: 9 },
  { left: "56%", top: "34%", delay: "3.5s", size: 7 },
  { left: "24%", top: "30%", delay: "4.2s", size: 8 },
];

const BANNER_STYLES = {
  shortcut: "from-purple-500 via-fuchsia-500 to-amber-400 text-white",
  trap: "from-red-600 via-rose-600 to-orange-500 text-white",
  telepathy: "from-amber-400 via-yellow-300 to-emerald-400 text-amber-950",
  battle: "from-amber-500 via-orange-500 to-red-500 text-white",
  vabanque_win: "from-yellow-300 via-amber-400 to-orange-400 text-amber-950",
};

export default function TvBoardView({
  room,
  roomCode,
  joinUrl,
  tiles,
  isDuel = false,
  seriesWins = {},
  currentMap,
  maxTileIdx,
  boardBoxRef,
  displayPositions,
  hoppingTeamId,
  hoppingTeamIds = {},
  boardShake,
  boardShakeHard,
  activeBanner,
  activeChaosEvent,
  onChaosDone,
  activeTurntableEvent,
  onTurntableDone,
  previewBridgeAngle,
  onPreviewBridgeAngle,
  trapdoorOpen,
  overridePawnPos,
  isFinalLap,
  floatingReactions,
  pawnId,
  isFullscreen,
  toggleFullscreen,
  sfxMuted,
  setSfxMuted,
  musicMuted,
  setMusicMuted,
  showLegend,
  setShowLegend,
  qrModalOpen,
  setQrModalOpen,
  isRealAdmin,
  effectiveAdmin,
  previewAsGuest,
  setPreviewAsGuest,
  devOpen,
  setDevOpen,
  adminToast,
  editorOpen,
  setEditorOpen,
  editorMode,
  setEditorMode,
  editingTileIdx,
  setEditingTileIdx,
  movingTileIdx,
  setMovingTileIdx,
  jsonModalOpen,
  setJsonModalOpen,
  jsonMode,
  jsonText,
  setJsonText,
  jsonFeedback,
  jsonTextareaRef,
  handleBoardClick,
  saveTilesForCurrentMap,
  popLastTile,
  updateEditedTile,
  deleteEditedTile,
  openJsonModal,
  handleCopyJson,
  handleDownloadJson,
  handleImportJson,
  cleanupOldRooms,
  returnToLobby,
  tvNextTurn,
  tvStartFromReady,
  switchMapFromTv,
  flipBridgeFromTv,
  toggleBetaProFromTv,
}) {
  const playersObj = room.players || {};
  const teamsObj = room.teams || {};
  const currentTurn = room.currentTurn || {};
  const activeTeam = teamsObj[currentTurn.teamId];
  const tileMeta = getTileInfo(currentTurn.tileType, isDuel);
  const editingTile = editingTileIdx !== null ? tiles[editingTileIdx] : null;
  const isLargeBoard = currentMap.badgeWidthPct >= 4.2;

  const bridgeMode = room.boardState?.bridgeMode || "shortcut";
  const bridgeAngle =
    bridgeMode === "dungeon"
      ? ZAMEK_BRIDGE_CONFIG.angleDungeon
      : ZAMEK_BRIDGE_CONFIG.angleShortcut;
  const effectiveBridgeAngle =
    previewBridgeAngle !== null && previewBridgeAngle !== undefined
      ? previewBridgeAngle
      : bridgeAngle;
  const globalEffects = room.globalEffects || {};
  const finishTileId = getFinishTileId(tiles);

  const pawnEntries = Object.entries(teamsObj)
    .map(([tid, team]) => {
      const shownPos =
        displayPositions[tid] !== undefined
          ? displayPositions[tid]
          : team.position || 0;
      const baseTile = getTileById(tiles, shownPos);
      const override = overridePawnPos && overridePawnPos.teamId === tid ? overridePawnPos : null;
      const tile = override ? { ...baseTile, x: override.x, y: override.y } : baseTile;
      return { tid, team, shownPos, tile, isSliding: !!override };
    })
    .filter((item) => item.tile);

  const groupsByTile = {};
  pawnEntries.forEach((item) => {
    if (!groupsByTile[item.shownPos]) groupsByTile[item.shownPos] = [];
    groupsByTile[item.shownPos].push(item.tid);
  });
  Object.values(groupsByTile).forEach((arr) => arr.sort());

  const activeTeamPos =
    room.phase === "READY" && activeTeam ? (activeTeam.position || 0) : -1;

  return (
    <div
      className="h-screen w-screen overflow-hidden relative flex items-center justify-center select-none font-sans text-amber-950"
      style={{
        backgroundColor: currentMap.bgFill,
        backgroundImage:
          "radial-gradient(circle at 50% 50%, rgba(255,244,204,0.35) 0%, rgba(92,51,18,0.85) 100%)",
      }}
    >
      <div
        ref={boardBoxRef}
        onClick={handleBoardClick}
        style={{
          width: "min(100vw, calc(100vh * 16 / 9))",
          height: "min(100vh, calc(100vw * 9 / 16))",
        }}
        className={`relative overflow-hidden shadow-2xl ${
          boardShakeHard ? "board-shake-hard" : boardShake ? "board-shake" : ""
        } ${
          editorOpen && (editorMode === "add" || movingTileIdx !== null) ? "cursor-crosshair" : ""
        }`}
      >
        <SmartAsset
          basePath={currentMap.assetBase}
          alt={currentMap.name}
          className="w-full h-full object-fill pointer-events-none"
          fallback={
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#FFF6BF] text-amber-950 font-black p-8 text-center gap-2">
              <span className="text-2xl font-display">Brak obrazka mapy: {currentMap.name}</span>
              <span className="text-sm font-bold text-amber-800">
                Zapisz plik jako <code>public{currentMap.assetBase}.jpg</code> w VS Code!
              </span>
            </div>
          }
        />

        {/* === ZAMEK TAJEMNIC: ŻYWE WARSTWY VFX, OBROTOWY MOST I ZAPADNIA === */}
        {currentMap.hasBridge && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {/* Wirująca fioletowo-turkusowa mgła w przepaści */}
            <div
              style={{ left: "49.2%", top: "53.5%", width: "26%", aspectRatio: "1/1" }}
              className="chasm-mist z-[2]"
            />

            {/* Migoczące płomienie pochodni */}
            {ZAMEK_TORCHES.map((t, i) => (
              <div
                key={i}
                style={{
                  left: `${t.x}%`,
                  top: `${t.y}%`,
                  width: `${t.size}px`,
                  height: `${t.size}px`,
                  animationDelay: t.delay,
                }}
                className="torch-glow z-[4]"
              />
            ))}

            {/* Iskry nad złotą koroną na Mecie */}
            {[
              { x: 85.8, y: 12.2, d: "0s" },
              { x: 90.2, y: 11.4, d: "0.7s" },
              { x: 88.0, y: 9.8,  d: "1.4s" },
            ].map((sp, i) => (
              <span
                key={i}
                style={{ left: `${sp.x}%`, top: `${sp.y}%`, animationDelay: sp.d }}
                className="crown-sparkle text-yellow-200 text-lg z-[6]"
              >
                ✦
              </span>
            ))}

            {/* Subtelne świecące strzałki kierunkowe (Pętla Lochów + Schody + Czerwony Dywan) */}
            {ZAMEK_ARROWS.map((ar, idx) => (
              <div
                key={idx}
                style={{ left: `${ar.x}%`, top: `${ar.y}%`, color: ar.color }}
                className="castle-dir-arrow z-[8] text-base md:text-xl leading-none"
              >
                <span style={{ display: "inline-block", transform: `rotate(${ar.rot}deg)` }}>
                  ➤
                </span>
              </div>
            ))}

            {/* Żar i idealnie dopasowana izometryczna krata ZAPADNI w lochach */}
            <div
              style={{
                left: `${ZAMEK_TRAPDOOR_CONFIG.x}%`,
                top: `${ZAMEK_TRAPDOOR_CONFIG.y}%`,
                width: `${ZAMEK_TRAPDOOR_CONFIG.widthPct * 1.12}%`,
                aspectRatio: "1/1",
              }}
              className="trapdoor-ember-pulse z-[3]"
            />
            <div
              style={{
                left: `${ZAMEK_TRAPDOOR_CONFIG.x}%`,
                top: `${ZAMEK_TRAPDOOR_CONFIG.y}%`,
                width: `${ZAMEK_TRAPDOOR_CONFIG.widthPct}%`,
                aspectRatio: "1/1",
                transform: ZAMEK_TRAPDOOR_CONFIG.closedTransform,
              }}
              className={`absolute z-[5] trapdoor-grate-layer ${
                trapdoorOpen ? "trapdoor-grate-open" : ""
              }`}
            >
              <SmartAsset
                basePath="/assets/zamek_zapadnia"
                alt="Krata Zapadni"
                className="w-full h-full object-contain"
                fallback={null}
              />
            </div>

            {/* OBROTOWY MOST 2.5D — prawdziwy niezależny sprite PNG! */}
            <div
              style={{
                left: `${ZAMEK_BRIDGE_CONFIG.centerX}%`,
                top: `${ZAMEK_BRIDGE_CONFIG.centerY}%`,
                width: `${ZAMEK_BRIDGE_CONFIG.widthPct}%`,
                aspectRatio: "1/1",
                transform: `translate(-50%, -50%) rotate(${effectiveBridgeAngle}deg)`,
              }}
              className={`absolute z-[7] castle-bridge-rotator ${
                previewBridgeAngle !== null && previewBridgeAngle !== undefined
                  ? "castle-bridge-spin-fast"
                  : ""
              }`}
            >
              <SmartAsset
                basePath="/assets/zamek_most"
                alt="Obrotowy Most"
                className="w-full h-full object-contain"
                fallback={null}
              />
            </div>
          </div>
        )}

        {/* Final Lap złota poświata */}
        {isFinalLap && !editorOpen && <div className="final-lap-vignette" />}

        {/* Delikatne ciepłe drobinki światła */}
        {!editorOpen && (
          <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
            {AMBIENT_PARTICLES.map((pt, i) => (
              <span
                key={i}
                style={{
                  left: pt.left,
                  top: pt.top,
                  width: pt.size,
                  height: pt.size,
                  animationDelay: pt.delay,
                }}
                className="ambient-particle"
              />
            ))}
          </div>
        )}

        {/* Wypukłe żetony pól na kamiennych polach planszy */}
        {tiles.map((tile, idx) => {
          const badge = getTileBadge(tile, isDuel);
          const isBeingEdited = editorOpen && editingTileIdx === idx;
          const isBeingMoved = editorOpen && movingTileIdx === idx;
          const clickableInEdit = effectiveAdmin && editorOpen && editorMode === "edit" && movingTileIdx === null;
          const tileKey = tile.id ?? idx;
          const isActiveTile = !editorOpen && tileKey === activeTeamPos;

          return (
            <div
              key={tileKey}
              onClick={(e) => {
                if (clickableInEdit) {
                  e.stopPropagation();
                  setEditingTileIdx(idx);
                }
              }}
              style={{
                left: `${tile.x}%`,
                top: `${tile.y}%`,
                width: `${
                  tile.penultimate || tile.type === "TURNTABLE" || tile.type === "STAIRS_GATE" || tile.type === "FINISH"
                    ? currentMap.badgeWidthPct * 1.16
                    : currentMap.badgeWidthPct
                }%`,
                backgroundColor: badge.bg,
                borderColor: badge.color,
                color: badge.color,
                transform:
                  isBeingEdited || isBeingMoved
                    ? "translate(-50%, -50%) scale(1.18) scaleY(0.76)"
                    : "translate(-50%, -50%) scaleY(0.76)",
              }}
              className={`tile-token ${tile.penultimate ? "penultimate-token-ring" : ""} absolute aspect-square rounded-full border-[3px] flex flex-col items-center justify-center font-display font-bold transition-transform leading-none ${
                clickableInEdit
                  ? "cursor-pointer pointer-events-auto hover:ring-4 hover:ring-amber-400"
                  : "pointer-events-none"
              } ${isBeingEdited || isBeingMoved ? "ring-4 ring-red-500 z-50" : "z-10"}`}
            >
              {isActiveTile && <span className="active-tile-ring" />}
              <span
                className={
                  isLargeBoard
                    ? badge.text.length > 2
                      ? "text-[clamp(9px,0.95vw,18px)]"
                      : "text-[clamp(15px,1.9vw,34px)]"
                    : badge.text.length > 2
                    ? "text-[clamp(7px,0.68vw,12px)] tracking-tight"
                    : "text-[clamp(11px,1.15vw,21px)]"
                }
              >
                {badge.text}
              </span>
              {isLargeBoard && badge.sub && (
                <span className="text-[clamp(7px,0.62vw,11px)] font-sans font-black opacity-85 mt-0.5">
                  {badge.sub}
                </span>
              )}
              {editorOpen && (
                <span
                  style={{ transform: "translateX(-50%) scaleY(1.32)" }}
                  className="absolute -top-4 left-1/2 bg-amber-950 text-white text-[10px] font-sans px-1.5 py-0.5 rounded-md leading-tight shadow"
                >
                  #{tileKey}
                </span>
              )}
            </div>
          );
        })}

        {/* Pionki 3D na planszy (indywidualny pionek każdej drużyny!) */}
        {!editorOpen &&
          pawnEntries.map(({ tid, team, shownPos, tile, isSliding }) => {
            const meta = TEAMS_META.find((m) => m.id === tid) || TEAMS_META[0];
            const teamPawnId = team.pawnId || meta.defaultPawnId || pawnId;
            const group = groupsByTile[shownPos] || [tid];
            const sameTileIdx = group.indexOf(tid);
            const sameTileCount = group.length;
            const { x: offsetX, y: offsetY, widthScale } = getPawnOffset(sameTileIdx, sameTileCount);
            const isHopping = hoppingTeamId === tid || !!hoppingTeamIds[tid];
            const isActiveTurnTeam =
              room.phase === "READY" &&
              (currentTurn.tileType === "BATTLE" || currentTurn.teamId === tid);
            const safeZ =
              15 + Math.round(((tile.y + offsetY) / 100) * 18) + (offsetY > 0 ? 1 : 0);

            return (
              <React.Fragment key={tid}>
                {isActiveTurnTeam && (
                  <div
                    style={{
                      left: `${tile.x + offsetX}%`,
                      top: `${tile.y + offsetY}%`,
                      width: `${currentMap.pawnWidthPct * widthScale * 1.12}%`,
                      borderColor: meta.hex,
                      backgroundColor: `${meta.hex}33`,
                      zIndex: safeZ - 1,
                    }}
                    className="pawn-active-ring absolute aspect-[1.6/1] rounded-full border-[3px] pointer-events-none"
                  />
                )}
                {Number(team.hotStreak || 0) >= 2 && (
                  <div
                    style={{
                      left: `${tile.x + offsetX}%`,
                      top: `${tile.y + offsetY}%`,
                      width: `${currentMap.pawnWidthPct * widthScale * 0.92}%`,
                      zIndex: safeZ - 1,
                    }}
                    className="hot-streak-ring absolute -translate-x-1/2 -translate-y-1/2 aspect-[1.6/1] rounded-full bg-orange-400/30 pointer-events-none"
                  />
                )}
                <div
                  style={{
                    left: `${tile.x + offsetX}%`,
                    top: `${tile.y + offsetY}%`,
                    width: `${currentMap.pawnWidthPct * widthScale}%`,
                    zIndex: safeZ,
                  }}
                  className={`absolute -translate-x-1/2 transition-all duration-200 ease-out flex flex-col items-center pointer-events-none ${
                    isHopping ? "-translate-y-[112%] scale-110" : "-translate-y-[82%] scale-100"
                  }`}
                >
                  <div className="mb-0.5 flex items-center gap-0.5">
                    {team.hasShield && (
                      <span className="px-1 py-0.5 rounded-full bg-yellow-300 border border-amber-950 text-[10px] font-black shadow leading-none" title="Złota Tarcza">
                        🛡️
                      </span>
                    )}
                    {Number(team.hotStreak || 0) >= 2 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-red-500 border border-amber-950 text-[9px] font-black text-white shadow leading-none">
                        🔥 W GAZIE
                      </span>
                    )}
                  </div>
                  <div className={`w-full transition-transform duration-150 ${isSliding ? "rotate-[20deg] scale-95" : ""}`}>
                    <PawnVisual
                      pawnId={teamPawnId}
                      teamId={tid}
                      color={meta.hex}
                      filter={meta.filter}
                      name={team.name}
                      showTeamRing
                    />
                  </div>
                </div>
              </React.Fragment>
            );
          })}

        {/* SMUKŁY BANER AKCJI U GÓRY — nie zasłania środka planszy, pionków ani mostu! */}
        {!editorOpen && activeBanner && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[55] pointer-events-none w-[90%] max-w-xl top-banner-slide">
            <div
              className={`bg-gradient-to-r ${
                BANNER_STYLES[activeBanner.kind] || BANNER_STYLES.telepathy
              } border-[3px] border-amber-950 rounded-2xl px-5 py-2 shadow-[0_6px_0_#451A03,0_14px_28px_rgba(0,0,0,0.35)] text-center`}
            >
              <div className="font-display font-bold text-xl md:text-2xl tracking-wide drop-shadow-[0_2px_0_rgba(0,0,0,0.25)] flex items-center justify-center gap-2 leading-tight">
                <Sparkles className="w-5 h-5 shrink-0" />
                <span>{activeBanner.title}</span>
                <Sparkles className="w-5 h-5 shrink-0" />
              </div>
              {activeBanner.subtitle && (
                <div className="mt-0.5 text-xs md:text-sm font-black opacity-95 leading-snug">
                  {activeBanner.subtitle}
                </div>
              )}
            </div>
          </div>
        )}

        {/* LEWY GÓRNY RÓG (pływające pigułki) */}
        <div className="absolute top-2.5 left-3 z-40 flex items-center gap-2">
          <div className="tv-pill px-3.5 py-1.5 rounded-2xl flex items-center gap-2">
            <span className="font-display font-bold text-sm md:text-base tracking-tight">
              DOPASOWANI
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-900 font-black text-xs">
              {roomCode}
            </span>
            {effectiveAdmin && (
              <span className="px-2 py-0.5 rounded-lg bg-amber-400 border border-amber-950 text-[10px] font-black flex items-center gap-1">
                <Crown className="w-3 h-3" /> ADMIN
              </span>
            )}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowLegend((s) => !s);
            }}
            className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" /> Legenda
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setQrModalOpen(true);
            }}
            className="tv-pill px-2.5 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
            title="Pokaż QR (Widz lub przejęcie gracza)"
          >
            <QrCode className="w-4 h-4" /> QR
          </button>
        </div>

        {/* ŚRODEK GÓRY: ZWROTNICA + GLOBALNE EFEKTY CHAOSU */}
        {!editorOpen && (
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 flex-wrap justify-center max-w-[46%]">
            {isDuel && (
              <div className="tv-pill px-3 py-1 rounded-2xl text-[11px] font-black flex items-center gap-2 bg-rose-100/95 text-amber-950 border-amber-950">
                <span>⚔️ 1v1 ZASŁONA</span>
                <span className="px-1.5 py-0.2 rounded bg-blue-600 text-white">
                  {seriesWins.blue || 0}
                </span>
                <span>:</span>
                <span className="px-1.5 py-0.2 rounded bg-red-600 text-white">
                  {seriesWins.red || 0}
                </span>
              </div>
            )}
            {currentMap.hasBridge && (
              <div
                className={`tv-pill px-3 py-1 rounded-2xl text-[11px] font-black flex items-center gap-1 transition-colors ${
                  bridgeMode === "dungeon"
                    ? "bg-purple-200/95 text-purple-950 border-purple-900"
                    : "bg-cyan-100/95 text-cyan-950 border-cyan-900"
                }`}
              >
                <span>🧭 Most:</span>
                <span>{bridgeMode === "dungeon" ? "LOCHY 💀" : "KORONA 👑"}</span>
              </div>
            )}
            {Number(globalEffects.sabotage20TurnsLeft || 0) > 0 && (
              <div className="px-3 py-1 rounded-2xl bg-red-600 text-white border-2 border-amber-950 text-[11px] font-black animate-pulse shadow">
                ⏱️ SABOTAŻ 20s (wszyscy!) · {globalEffects.sabotage20TurnsLeft}t
              </div>
            )}
            {Number(globalEffects.doubleTabooTurnsLeft || 0) > 0 && (
              <div className="px-3 py-1 rounded-2xl bg-orange-600 text-white border-2 border-amber-950 text-[11px] font-black shadow">
                🚫 4× TABU (wszyscy!) · {globalEffects.doubleTabooTurnsLeft}t
              </div>
            )}
            {Number(globalEffects.doublePointsTurnsLeft || 0) > 0 && (
              <div className="px-3 py-1 rounded-2xl bg-yellow-300 text-amber-950 border-2 border-amber-950 text-[11px] font-black shadow">
                🔥 STAWKA ×2 (wszyscy!) · {globalEffects.doublePointsTurnsLeft}t
              </div>
            )}
          </div>
        )}

        {/* PRAWY GÓRNY RÓG */}
        <div className="absolute top-2.5 right-3 z-40 flex items-center gap-1.5">
          {isRealAdmin && previewAsGuest && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setPreviewAsGuest(false);
              }}
              className="tv-pill px-3 py-1.5 rounded-2xl bg-amber-400 text-xs font-black"
            >
              Wróć do Admina
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              returnToLobby();
            }}
            className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1.5 hover:bg-amber-100 cursor-pointer"
            title="Wróć do Lobby"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Lobby</span>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFullscreen();
            }}
            className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1.5 hover:bg-amber-100 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isFullscreen ? "Wyjdź" : "Pełny ekran"}</span>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMusicMuted((m) => !m);
            }}
            className={`tv-pill p-2 rounded-2xl cursor-pointer ${
              musicMuted ? "opacity-55" : "hover:bg-amber-100"
            }`}
            title={musicMuted ? "Włącz muzykę" : "Wycisz muzykę"}
          >
            <Music className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSfxMuted((m) => !m);
            }}
            className="tv-pill p-2 rounded-2xl hover:bg-amber-100 cursor-pointer"
            title={sfxMuted ? "Włącz efekty dźwiękowe" : "Wycisz efekty dźwiękowe"}
          >
            {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {effectiveAdmin && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setDevOpen((d) => !d);
              }}
              className="tv-pill px-3 py-1.5 rounded-2xl bg-amber-300 text-xs font-black hover:bg-amber-200 flex items-center gap-1 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" /> Admin
            </button>
          )}
        </div>

        {adminToast && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[70] bg-amber-950 text-white px-4 py-2 rounded-xl text-xs font-black shadow-lg">
            {adminToast}
          </div>
        )}

        {showLegend && !editorOpen && (() => {
          const presentTypes = new Set((tiles || []).map((t) => t.type));
          const orderedTypes = isDuel
            ? ["TABOO", "FAST", "SHORTCUT", "TRAP", "VA_BANQUE"]
            : ["TURNTABLE", "STAIRS_GATE", "TRAPDOOR", "BRIDGE_GATE", "CHAOS", "VA_BANQUE", "TABOO", "FAST", "SHORTCUT", "TRAP", "REVERSE", "BATTLE"].filter((k) => presentTypes.has(k));
          return (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-14 left-3 z-50 game-panel rounded-2xl p-3 space-y-2 text-xs font-bold max-w-md"
            >
              <div className="px-2.5 py-1.5 rounded-xl bg-blue-100 border-2 border-blue-700 text-blue-950 leading-snug">
                {isDuel ? (
                  <><b>⚔️ 1v1 ZASŁONA I STRZAŁ:</b> Nadawca wpisuje skojarzenia, Strzelec celuje w 1 pewniaka! <b>Sędzia: zawsze Niebieski ⚖</b>.</>
                ) : (
                  <><b>5–8</b> = limit słów · <b>META ★</b> = dokładna liczba pkt · <b>Sędzia: Niebiescy ⚖</b> (gdy nie grają).</>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {orderedTypes.map((k) => {
                  const info = getTileInfo(k, isDuel);
                  return (
                    <div
                      key={k}
                      className="px-2 py-1.5 rounded-xl border-2 flex items-start gap-1.5 leading-tight"
                      style={{
                        backgroundColor: info.bg,
                        borderColor: info.color,
                        color: info.color,
                      }}
                    >
                      <span className="font-black shrink-0">{info.short}</span>
                      <div>
                        <div className="font-black text-[11px]">{info.label}</div>
                        <div className="text-[10px] opacity-85 font-bold">{info.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {effectiveAdmin && devOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-14 right-3 z-50 game-panel rounded-2xl p-3 flex flex-col gap-2 text-xs font-bold w-64"
          >
            {!isDuel && (
            <button
              onClick={() => {
                setEditorOpen(true);
                setEditorMode("edit");
                setEditingTileIdx(null);
                setMovingTileIdx(null);
                setDevOpen(false);
              }}
              className="px-3 py-2.5 rounded-xl bg-amber-300 btn-3d-sm flex items-center gap-2 font-black"
            >
              <Sliders className="w-4 h-4" /> Edytuj pola mapy ({tiles.length})
            </button>
            )}
            <button
              onClick={() => openJsonModal("export")}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-amber-900 flex items-center gap-2 font-black hover:bg-amber-100"
            >
              <Copy className="w-4 h-4" /> Eksport / Import JSON pól
            </button>
            <button
              onClick={() => {
                safeStorageRemove("local", `dopasowani_map_${currentMap.id}_v4`);
                safeStorageRemove("local", `dopasowani_map_${currentMap.id}_v5`);
                safeStorageRemove("local", `dopasowani_map_${currentMap.id}_v6`);
                safeStorageRemove("local", `dopasowani_map_${currentMap.id}_v7`);
                saveTilesForCurrentMap(currentMap.defaultTiles);
              }}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-amber-900 text-left"
            >
              Resetuj domyślne ({currentMap.defaultTiles.length} pól)
            </button>
            {!isDuel && (
            <button
              onClick={() => switchMapFromTv?.(currentMap.id === "zamek_tajemnic" ? "klasyczna" : "zamek_tajemnic")}
              className="w-full px-3 py-2 rounded-xl bg-purple-200 border-2 border-purple-900 text-purple-950 flex items-center gap-2 font-black hover:bg-purple-300"
            >
              <Shuffle className="w-4 h-4" /> Mapa: {currentMap.id === "zamek_tajemnic" ? "Przełącz na Klasyczną" : "Przełącz na Zamek"}
            </button>
            )}
            {currentMap.hasBridge && (
              <button
                onClick={() => flipBridgeFromTv?.()}
                className="w-full px-3 py-2 rounded-xl bg-cyan-100 border-2 border-cyan-900 text-cyan-950 flex items-center gap-2 font-black hover:bg-cyan-200"
              >
                ⚙ Obróć most (test)
              </button>
            )}
            <button
              onClick={() => toggleBetaProFromTv?.()}
              className="w-full px-3 py-2 rounded-xl bg-yellow-200 border-2 border-amber-900 text-amber-950 flex items-center gap-2 font-black hover:bg-yellow-300"
            >
              <Crown className="w-4 h-4" /> Wymuś Beta PRO: {room.settings?.betaProDemo ? "WŁ." : "WYŁ."}
            </button>
            <button
              onClick={cleanupOldRooms}
              className="w-full px-3 py-2 rounded-xl bg-amber-100 border-2 border-amber-900 text-amber-950 flex items-center gap-2 font-black hover:bg-amber-200"
            >
              <Trash2 className="w-4 h-4" /> Usuń stare pokoje (&gt;24h)
            </button>
            <button
              onClick={() => {
                setPreviewAsGuest(true);
                setDevOpen(false);
              }}
              className="w-full px-3 py-2 rounded-xl bg-blue-100 border-2 border-blue-800 text-blue-950 flex items-center gap-2"
            >
              <Eye className="w-4 h-4" /> Podgląd jako gracz
            </button>
            <button
              onClick={() => {
                setDevOpen(false);
                signOut(auth);
              }}
              className="w-full px-3 py-2 rounded-xl bg-red-100 border-2 border-red-700 text-red-900 flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Wyloguj Admina
            </button>
          </div>
        )}

        {effectiveAdmin && editorOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-14 left-1/2 -translate-x-1/2 z-40 game-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-center gap-2 text-xs font-black max-w-[95%]"
          >
            <span className="px-2.5 py-1 rounded-lg bg-amber-200 border border-amber-900">
              {currentMap.name}: {tiles.length} pól
            </span>
            <button
              onClick={() => {
                setEditorMode("edit");
                setMovingTileIdx(null);
              }}
              className={`px-3 py-1.5 rounded-xl border-2 border-amber-950 flex items-center gap-1 ${
                editorMode === "edit" ? "bg-amber-400" : "bg-white"
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Edytuj pole
            </button>
            <button
              onClick={() => {
                setEditorMode("add");
                setEditingTileIdx(null);
                setMovingTileIdx(null);
              }}
              className={`px-3 py-1.5 rounded-xl border-2 border-amber-950 flex items-center gap-1 ${
                editorMode === "add" ? "bg-emerald-400" : "bg-white"
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Dodaj na końcu
            </button>
            <button
              onClick={popLastTile}
              className="px-2.5 py-1.5 rounded-xl bg-white border-2 border-amber-950 flex items-center gap-1"
            >
              <Undo2 className="w-3.5 h-3.5" /> Cofnij ostatnie
            </button>
            <button
              onClick={() => saveTilesForCurrentMap(applyBalancedBoardLayout(tiles))}
              className="px-2.5 py-1.5 rounded-xl bg-blue-100 border-2 border-blue-800 text-blue-950 flex items-center gap-1"
            >
              <Shuffle className="w-3.5 h-3.5" /> Auto-rozłóż
            </button>
            <button
              onClick={() => openJsonModal("export")}
              className="px-2.5 py-1.5 rounded-xl bg-white border-2 border-amber-950 flex items-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> JSON
            </button>
            <button
              disabled={tiles.length < 2}
              onClick={() => {
                setEditorOpen(false);
                setEditingTileIdx(null);
                setMovingTileIdx(null);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-amber-950 text-white disabled:opacity-40"
            >
              Gotowe ✓
            </button>
          </div>
        )}

        {effectiveAdmin && editorOpen && movingTileIdx !== null && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white border-[3px] border-amber-950 rounded-2xl px-5 py-2.5 shadow-[0_5px_0_#78350F] flex items-center gap-3 font-black text-sm"
          >
            <Crosshair className="w-5 h-5" />
            <span>Kliknij nowe miejsce dla pola #{movingTileIdx}</span>
            <button
              onClick={() => {
                setMovingTileIdx(null);
                setEditorMode("edit");
              }}
              className="px-3 py-1 rounded-lg bg-white text-amber-950 text-xs"
            >
              Anuluj
            </button>
          </div>
        )}

        {effectiveAdmin && editorOpen && editingTile && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setEditingTileIdx(null);
            }}
            className="absolute inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="game-panel rounded-3xl p-6 w-full max-w-lg space-y-5 max-h-[90%] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b-2 border-amber-200 pb-3">
                <div>
                  <h3 className="text-2xl font-display font-bold">Edycja pola #{editingTileIdx}</h3>
                  <p className="text-xs font-bold text-amber-800">
                    Mapa: {currentMap.name} (zapis globalny Firebase)
                  </p>
                </div>
                <button
                  onClick={() => setEditingTileIdx(null)}
                  className="p-2 rounded-xl bg-amber-100 border-2 border-amber-950 hover:bg-amber-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <div className="text-xs font-black uppercase text-amber-900 mb-2">
                  1. Ilość słów do wpisania w tej rundzie
                </div>
                <div className="grid grid-cols-4 gap-2.5">
                  {[5, 6, 7, 8].map((cnt) => (
                    <button
                      key={cnt}
                      onClick={() => updateEditedTile({ wordLimit: cnt })}
                      className={`py-3 rounded-2xl border-[3px] border-amber-950 font-display font-bold text-xl transition ${
                        (editingTile.wordLimit || 5) === cnt
                          ? "bg-blue-500 text-white shadow-[0_3px_0_#78350F]"
                          : "bg-[#FFF6BF] hover:bg-amber-200"
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-black uppercase text-amber-900 mb-2">
                  2. Bonus / efekt pola
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { type: "NORMAL", title: "Zwykłe pole", desc: "Tylko cyfra (Słowo lub Obrazek)" },
                    { type: "TABOO", title: "Zakazane (Tabu)", desc: "2 słowa są zakazane (0 pkt)" },
                    { type: "FAST", title: "Szybka piłka (x2)", desc: "20 sek., podwójne punkty" },
                    { type: "SHORTCUT", title: "Skrót / Most", desc: "Min. 3 trafienia = skok +5 pól" },
                    { type: "TRAP", title: "Czarna dziura (-2)", desc: "0–1 trafień = cofnięcie o 2 pola" },
                    { type: "REVERSE", title: "Cofanie ruchu (←)", desc: "Wejście cofa o tyle pól, ile zdobyłeś pkt" },
                    { type: "VA_BANQUE", title: "Va Banque", desc: "Min. 4 trafienia: sukces +2 bonus, porażka 0 pkt i -1 pole" },
                    { type: "BATTLE", title: "Bitwa Wszystkich", desc: "W kolejnej turze grają wszyscy naraz; każdy rusza się za trafienia" },
                    { type: "CHAOS", title: "Skrzynia Chaosu (?)", desc: "Ruletka 6 szalonych zdarzeń!" },
                    { type: "TURNTABLE", title: "Zwrotnica Mostu (🧭)", desc: "4+ = Korona, 2-3 = Ruletka 50/50, 1 = Lochy" },
                    { type: "BRIDGE_GATE", title: "Brama Mostu (⇄)", desc: "Wejście do Lochów i powrót na Most" },
                    { type: "STAIRS_GATE", title: "Brama Schodów (🪜5+)", desc: "8 słów, min. 5 trafień = awans schodami!" },
                    { type: "TRAPDOOR", title: "Zapadnia Lochów (▼)", desc: "Zatrzymanie tu natychmiast wrzuca zjeżdżalnią na #2!" },
                    { type: "START", title: "Pole START", desc: "Początek trasy" },
                    { type: "FINISH", title: "Pole META", desc: "Koniec trasy (dokładna liczba pkt)" },
                  ].map((opt) => {
                    const info = TILE_INFO[opt.type];
                    const active = editingTile.type === opt.type;
                    return (
                      <button
                        key={opt.type}
                        onClick={() => updateEditedTile({ type: opt.type })}
                        className={`p-3 rounded-2xl border-[3px] text-left flex items-start gap-2.5 transition ${
                          active
                            ? "border-amber-950 bg-amber-300 shadow-[0_3px_0_#78350F]"
                            : "border-amber-900/50 bg-white hover:bg-[#FFF6BF]"
                        }`}
                      >
                        <span
                          className="px-2 py-1 rounded-lg border-2 text-[11px] font-black shrink-0 mt-0.5"
                          style={{ backgroundColor: info.bg, borderColor: info.color, color: info.color }}
                        >
                          {info.short}
                        </span>
                        <div>
                          <div className="font-black text-sm leading-tight">{opt.title}</div>
                          <div className="text-[11px] font-semibold text-amber-900/80 mt-0.5">{opt.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t-2 border-amber-200">
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setMovingTileIdx(editingTileIdx);
                      setEditingTileIdx(null);
                      setEditorMode("edit");
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FFF6BF] border-2 border-amber-950 font-black text-xs flex items-center gap-1.5"
                  >
                    <Move className="w-4 h-4" /> Przesuń
                  </button>
                  <button
                    onClick={deleteEditedTile}
                    className="px-3.5 py-2.5 rounded-xl bg-red-100 border-2 border-red-700 text-red-900 font-black text-xs flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" /> Usuń
                  </button>
                </div>
                <button
                  onClick={() => setEditingTileIdx(null)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-400 btn-3d-sm font-black text-sm"
                >
                  Zapisz i zamknij ✓
                </button>
              </div>
            </div>
          </div>
        )}

        {effectiveAdmin && jsonModalOpen && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setJsonModalOpen(false);
            }}
            className="absolute inset-0 bg-black/50 z-[60] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="game-panel rounded-3xl p-5 w-full max-w-2xl space-y-3"
            >
              <div className="flex items-center justify-between border-b-2 border-amber-200 pb-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openJsonModal("export")}
                    className={`px-3 py-1.5 rounded-xl border-2 border-amber-950 text-xs font-black ${
                      jsonMode === "export" ? "bg-amber-400" : "bg-white"
                    }`}
                  >
                    Eksportuj ({tiles.length} pól)
                  </button>
                  <button
                    onClick={() => openJsonModal("import")}
                    className={`px-3 py-1.5 rounded-xl border-2 border-amber-950 text-xs font-black ${
                      jsonMode === "import" ? "bg-amber-400" : "bg-white"
                    }`}
                  >
                    Importuj JSON
                  </button>
                </div>
                <button
                  onClick={() => setJsonModalOpen(false)}
                  className="p-1.5 rounded-xl bg-amber-100 border-2 border-amber-950"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <textarea
                ref={jsonTextareaRef}
                readOnly={jsonMode === "export"}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                onFocus={(e) => {
                  if (jsonMode === "export") e.target.select();
                }}
                placeholder={
                  jsonMode === "import" ? "Wklej tutaj tablicę JSON [ { ... }, { ... } ]" : ""
                }
                className="w-full h-72 p-3 rounded-2xl bg-white border-2 border-amber-950 font-mono text-xs select-text focus:outline-none focus:ring-2 focus:ring-amber-500"
              />

              {jsonFeedback && (
                <div className="text-xs font-black text-center px-3 py-2 rounded-xl bg-amber-200 border border-amber-900">
                  {jsonFeedback}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                {jsonMode === "export" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={handleCopyJson}
                      className="px-4 py-2 rounded-xl bg-emerald-400 btn-3d-sm font-black text-xs flex items-center gap-1.5"
                    >
                      <Copy className="w-4 h-4" /> Zaznacz i kopiuj
                    </button>
                    <button
                      onClick={handleDownloadJson}
                      className="px-4 py-2 rounded-xl bg-blue-100 border-2 border-amber-950 font-black text-xs flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Pobierz plik .json
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleImportJson}
                    className="px-4 py-2 rounded-xl bg-emerald-400 btn-3d-sm font-black text-xs"
                  >
                    Zapisz wklejone pola ✓
                  </button>
                )}
                <button
                  onClick={() => setJsonModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white border-2 border-amber-950 font-black text-xs"
                >
                  Zamknij
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SMUKŁY DOLNY PASEK STATUSU (nie zasłania dolnego rzędu pól!) */}
        {!editorOpen && !jsonModalOpen && (
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-[88%] max-w-3xl tv-pill rounded-2xl px-3.5 py-1.5 flex items-center justify-between gap-3 z-40">
            {room.phase === "READY" && activeTeam && (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <TeamPhotoMedallion
                    photo={activeTeam.photo}
                    pawnId={activeTeam.pawnId}
                    teamId={currentTurn.teamId}
                    color={activeTeam.color}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap leading-tight">
                      <span
                        className="font-display font-bold text-base md:text-lg"
                        style={{
                          color: currentTurn.tileType === "BATTLE" ? "#B45309" : activeTeam.color,
                        }}
                      >
                        {isDuel
                          ? `🛡️ ${getTeamDisplayName(currentTurn.senderTeamId || "blue", teamsObj[currentTurn.senderTeamId || "blue"], playersObj)} vs 🎯 ${getTeamDisplayName((currentTurn.senderTeamId || "blue") === "blue" ? "red" : "blue", teamsObj[(currentTurn.senderTeamId || "blue") === "blue" ? "red" : "blue"], playersObj)}`
                          : currentTurn.tileType === "BATTLE"
                          ? "BITWA WSZYSTKICH!"
                          : getTeamDisplayName(currentTurn.teamId, activeTeam, playersObj)}
                      </span>
                      {currentTurn.roundTimeOverride === 20 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-600 text-white font-black uppercase animate-pulse">
                          ⏱ SABOTAŻ 20s!
                        </span>
                      )}
                      {currentTurn.doubleTaboo && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-600 text-white font-black uppercase">
                          🚫 4× TABU!
                        </span>
                      )}
                      {currentTurn.globalDoublePoints && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-300 border border-amber-950 text-amber-950 font-black uppercase">
                          🔥 ×2 PKT!
                        </span>
                      )}
                      {currentTurn.tileType === "STAIRS_GATE" && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 border border-amber-950 text-amber-950 font-black uppercase animate-pulse">
                          🪜 SCHODY: min. 5/8 trafień!
                        </span>
                      )}
                      {currentTurn.tileType === "TURNTABLE" && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-200 border border-cyan-950 text-cyan-950 font-black uppercase">
                          🧭 O MOST (4+ = Korona!)
                        </span>
                      )}
                      {activeTeam.dungeonExitReady && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-200 border border-indigo-900 text-indigo-950 font-black uppercase">
                          ⇄ Powrót na Most!
                        </span>
                      )}
                      {activeTeam.hasShield && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-300 border border-amber-950 text-amber-950 font-black uppercase">
                          🛡️ TARCZA
                        </span>
                      )}
                      {Number(activeTeam.hotStreak || 0) >= 2 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-black uppercase">
                          🔥 W GAZIE!
                        </span>
                      )}
                      {(currentTurn.tileType === "VA_BANQUE" || currentTurn.vaBanqueActive) && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-300 border border-amber-950 text-amber-950 font-black uppercase animate-pulse">
                          VA BANQUE: min. {currentTurn.vaBanqueTarget || 4} (+2 / -1)
                        </span>
                      )}
                      {currentTurn.isWarmup && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-200 border border-sky-800 text-sky-950 font-black uppercase">
                          Rozgrzewka
                        </span>
                      )}
                      {room.finalRound?.active && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-300 border border-amber-950 text-amber-950 font-black uppercase animate-pulse">
                          Ostatnia kolejka!
                        </span>
                      )}
                      <span
                        className="text-[11px] font-sans px-2 py-0.5 rounded-full border-2 font-black"
                        style={{
                          backgroundColor: tileMeta.bg,
                          borderColor: tileMeta.color,
                          color: tileMeta.color,
                        }}
                      >
                        {currentTurn.tileType === "NORMAL"
                          ? `${currentTurn.wordLimit || 5} słów`
                          : `${tileMeta.label} (${currentTurn.wordLimit || 5})`}
                      </span>
                      <span className="text-[11px] font-black text-amber-800">
                        Pole {activeTeam.position || 0} (Meta: #{finishTileId})
                      </span>
                      {playersObj[currentTurn.judgePlayerId] && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 border border-blue-800 text-blue-950 font-black">
                          ⚖ Sędzia: {playersObj[currentTurn.judgePlayerId].name}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-amber-900/90 truncate">{tileMeta.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex gap-1 justify-end flex-wrap">
                    {toArray(currentTurn.activePlayerIds).map((pid) => {
                      const p = playersObj[pid];
                      return (
                        <span
                          key={pid}
                          className={`px-2 py-0.5 rounded-lg border-2 border-amber-950 text-[11px] font-black ${
                            p?.ready ? "bg-emerald-400 text-amber-950" : "bg-amber-100"
                          }`}
                        >
                          {p?.name} {p?.ready ? "✓" : "…"}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    onClick={tvStartFromReady}
                    className="px-2.5 py-1 rounded-xl bg-amber-300 btn-3d-sm text-[11px] font-black flex items-center gap-1 hover:bg-amber-200 cursor-pointer"
                    title="Awaryjny start z TV (gdy ktoś jest AFK)"
                  >
                    <Play className="w-3 h-3" /> Start
                  </button>
                </div>
              </>
            )}

            {room.phase === "MOVE" && (
              <div className="w-full flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm md:text-base font-display font-bold leading-tight truncate">
                    {room.lastMoveText}
                  </div>
                  {room.lastMoveCommentary && (
                    <div className="text-[11px] font-black text-amber-800 italic truncate">
                      „{room.lastMoveCommentary}”
                    </div>
                  )}
                </div>
                <button
                  onClick={tvNextTurn}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-400 btn-3d-sm text-xs font-black shrink-0 flex items-center gap-1 hover:bg-amber-300 cursor-pointer"
                  title="Można też kliknąć na telefonie Hosta"
                >
                  {room.pendingWinnerTeamId ? "🏆 Zobacz podium" : "Następna tura"}{" "}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
        <FloatingReactionsLayer reactions={floatingReactions} />
        {!editorOpen && activeTurntableEvent && (
          <TurntableRouletteModal
            event={activeTurntableEvent}
            sfxMuted={sfxMuted}
            onPreviewAngle={onPreviewBridgeAngle}
            onDone={onTurntableDone}
          />
        )}
        {!editorOpen && activeChaosEvent && (
          <ChaosRouletteModal event={activeChaosEvent} sfxMuted={sfxMuted} onDone={onChaosDone} />
        )}
        {qrModalOpen && (
          <QrOverlayModal
            roomCode={roomCode}
            joinUrl={joinUrl}
            onClose={() => setQrModalOpen(false)}
          />
        )}
      </div>
      <BuildBadge />
    </div>
  );
}
