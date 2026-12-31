import React, { useState } from "react";
import { signOut } from "firebase/auth";
import { QRCodeSVG } from "qrcode.react";
import {
  Crown,
  Users,
  Check,
  Volume2,
  VolumeX,
  Music,
  Trophy,
  RotateCcw,
  Lock,
  ShieldAlert,
  Shield,
  LogOut,
  Maximize2,
  Minimize2,
  Image as ImageIcon,
  Type,
  Gavel,
  Eye,
  Pause,
  Play,
  FastForward,
  Sparkles,
  Home,
  QrCode,
  Trash2,
  X,
  Camera,
  MessageSquarePlus,
  Download,
  Flame,
} from "lucide-react";
import { auth } from "../firebase";
import {
  TEAMS_META,
  TILE_INFO,
  getTileInfo,
  MAPS_CATALOG,
  PROMPT_PACKS_CATALOG,
  PROMPTS,
  toArray,
  isWordForbidden,
  getAvatarEmoji,
  getTeamDisplayName,
  findNearMatches,
} from "../gameData";
import { createEmptyStats, toPlainUser, isPlayerCurrentlyOnline, FREE_PRO_PROMO } from "../utils/storage";
import { getRoundCommentary } from "../utils/commentary";
import {
  getAllPlayingPlayerIds,
  getPlayerWordLimit,
  getMatchedIndexSets,
  getPairDisplayLabel,
  getClairvoyantLeader,
  computeEndgameAwards,
  computeDuelBreakdown,
  computeCoverShotBreakdown,
} from "../utils/gameEngine";
import { shareOrDownloadRecapCard } from "../utils/recapCard";
import {
  SmartAsset,
  PawnVisual,
  GameLogo,
  StageBackdrop,
  PromptMiniCard,
  TeamPhotoMedallion,
  TeamPhotoPolaroid,
  QrOverlayModal,
  BuildBadge,
  FloatingReactionsLayer,
  GalaAwardsGrid,
} from "./CommonUI";
import AdminLoginModal from "./AdminLoginModal";

const POLAROID_TILTS = [-3, 2.5, -2, 3, -2.5, 2];

export default function TvGameScreens({
  room,
  roomCode,
  joinUrl,
  isLocalhost,
  tiles,
  isDuel = false,
  seriesWins = {},
  onResetSeries,
  onChangeGameMode,
  selectedMapId,
  currentMap,
  maxTileIdx,
  pawnId,
  isFullscreen,
  toggleFullscreen,
  sfxMuted,
  setSfxMuted,
  musicMuted,
  setMusicMuted,
  qrModalOpen,
  setQrModalOpen,
  authUser,
  setAuthUser,
  isRealAdmin,
  effectiveAdmin,
  isPremium,
  roomHasPro,
  previewAsGuest,
  setPreviewAsGuest,
  devOpen,
  setDevOpen,
  adminToast,
  showAuthModal,
  setShowAuthModal,
  activeAlert,
  photoboothEvent,
  floatingReactions,
  revealedPairCount,
  rollPreview,
  rollStep,
  rollLocked,
  countdownNum,
  secondsLeft,
  totalRoundSec,
  isFinalLap,
  cleanupOldRooms,
  kickPlayerFromTv,
  returnToLobby,
  exitToLanding,
  createNewRoom,
  tvTogglePause,
  tvForceEndRound,
}) {
  const [recapBusy, setRecapBusy] = useState(false);
  const playersObj = room.players || {};
  const playersList = Object.entries(playersObj).map(([id, p]) => ({ id, ...p }));
  const spectatorsList = playersList.filter((p) => p.role === "spectator");
  const teamsObj = room.teams || {};
  const currentTurn = room.currentTurn || {};
  const activeTeam = teamsObj[currentTurn.teamId];
  const activeTeamName = currentTurn.teamId
    ? getTeamDisplayName(currentTurn.teamId, activeTeam, playersObj)
    : "";
  const tileMeta = getTileInfo(currentTurn.tileType, isDuel);
  const stats = room.stats || createEmptyStats();
  const customPromptsCount = toArray(room.customPrompts).length;
  const clairvoyantLeader = getClairvoyantLeader(playersObj);
  const endgameAwards = room.phase === "FINISHED" ? computeEndgameAwards(room) : null;
  const isVaBanqueTurn = currentTurn.tileType === "VA_BANQUE" || !!currentTurn.vaBanqueActive;
  const isHotTeam = Number(activeTeam?.hotStreak || 0) >= 2;

  const violationsObj = stats.antiCheatViolations || {};
  const totalAlerts =
    Object.values(violationsObj).reduce((acc, v) => acc + (Number(v) || 0), 0) ||
    playersList.reduce((acc, p) => acc + (p.leftScreenCount || 0), 0);
  const topCheater = [...playersList].sort(
    (a, b) =>
      (violationsObj[b.id] || b.leftScreenCount || 0) -
      (violationsObj[a.id] || a.leftScreenCount || 0)
  )[0];
  const promptTextLen = (currentTurn.prompt?.text || "").length;

  const isTyping = room.phase === "INPUT" || room.phase === "ALL_BATTLE" || room.phase === "DUEL_INPUT";
  const timerPct =
    totalRoundSec > 0 ? Math.max(0, Math.min(100, (secondsLeft / totalRoundSec) * 100)) : 0;
  const timerUrgent = isTyping && !room.paused && secondsLeft <= 10 && secondsLeft > 0;
  const timerCritical = isTyping && !room.paused && secondsLeft <= 5 && secondsLeft > 0;
  const urgentLevel = timerCritical ? 2 : timerUrgent ? 1 : 0;
  const timerBarColor = timerCritical
    ? "bg-red-500"
    : timerUrgent
    ? "bg-orange-500"
    : "bg-emerald-500";

  return (
    <StageBackdrop
      phase={room.phase}
      tileType={isVaBanqueTurn ? "VA_BANQUE" : currentTurn.tileType}
      urgentLevel={urgentLevel}
      finalLap={isFinalLap}
    >
      <FloatingReactionsLayer reactions={floatingReactions} />

      {/* EFEKT FLESZA „FOTOBUDKI” W LOBBY */}
      {photoboothEvent && (
        <>
          <div key={`flash_${photoboothEvent.at}`} className="photobooth-flash" />
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] board-banner-pop game-card-3d rounded-3xl px-5 py-3 flex items-center gap-3.5 pointer-events-none">
            <TeamPhotoMedallion
              photo={photoboothEvent.photo}
              teamId={photoboothEvent.teamId}
              color={photoboothEvent.color}
              size="lg"
            />
            <div className="text-left">
              <div className="text-xs font-black uppercase tracking-wider text-amber-700 flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" /> Cyk! Nowa fotka drużyny!
              </div>
              <div className="font-display font-bold text-2xl text-amber-950">
                {photoboothEvent.teamName}
              </div>
            </div>
          </div>
        </>
      )}

      {/* PŁYWAJĄCE PIGUŁKI W ROGACH */}
      <div className="absolute top-3 left-4 z-30 flex items-center gap-2">
        <div className="tv-pill px-3.5 py-1.5 rounded-2xl flex items-center gap-2">
          <span className="font-display font-bold text-sm md:text-base tracking-tight">
            POKÓJ:
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-amber-300 border-2 border-amber-950 font-display font-bold text-sm tracking-widest">
            {roomCode}
          </span>
          {effectiveAdmin && (
            <span className="px-2 py-0.5 rounded-lg bg-purple-200 border border-purple-900 text-[10px] font-black flex items-center gap-1 text-purple-950">
              <Crown className="w-3 h-3" /> ADMIN
            </span>
          )}
        </div>

        {clairvoyantLeader && room.phase !== "LOBBY" && (
          <div className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1 bg-purple-100/95 text-purple-950">
            <span>🔮</span>
            <span className="max-w-[120px] truncate">{clairvoyantLeader.name}</span>
            <span className="px-1.5 py-0.2 rounded-full bg-purple-300 text-[10px]">
              {clairvoyantLeader.hits}
            </span>
          </div>
        )}
        {room.phase !== "LOBBY" && (
          <button
            onClick={() => setQrModalOpen(true)}
            className="tv-pill px-2.5 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
            title="Pokaż kod QR (dołącz jako Widz lub przejmij gracza)"
          >
            <QrCode className="w-4 h-4" /> QR
          </button>
        )}

        {isTyping && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={tvTogglePause}
              className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
              title="Pauza / Wznów (awaryjnie z TV)"
            >
              {room.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {room.paused ? "Wznów" : "Pauza"}
            </button>
            <button
              onClick={tvForceEndRound}
              className="tv-pill px-2.5 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
              title="Zakończ czas rundy (awaryjnie z TV)"
            >
              <FastForward className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="absolute top-3 right-4 z-30 flex items-center gap-1.5">
        {isRealAdmin && previewAsGuest && (
          <button
            onClick={() => setPreviewAsGuest(false)}
            className="tv-pill px-3 py-1.5 rounded-2xl bg-amber-400 text-xs font-black cursor-pointer"
          >
            Wróć do Admina
          </button>
        )}
        {room.phase !== "LOBBY" && (
          <button
            onClick={returnToLobby}
            className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1.5 hover:bg-amber-100 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Lobby
          </button>
        )}
        {room.phase === "LOBBY" && (
          <button
            onClick={exitToLanding}
            className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1.5 hover:bg-amber-100 cursor-pointer"
            title="Wróć na ekran startowy"
          >
            <Home className="w-4 h-4" /> Start
          </button>
        )}
        <button
          onClick={toggleFullscreen}
          className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1.5 hover:bg-amber-100 cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          <span className="hidden md:inline">{isFullscreen ? "Wyjdź" : "Pełny ekran"}</span>
        </button>
        <button
          onClick={() => setMusicMuted((m) => !m)}
          className={`tv-pill p-2 rounded-2xl cursor-pointer ${
            musicMuted ? "opacity-55" : "hover:bg-amber-100"
          }`}
          title={musicMuted ? "Włącz muzykę" : "Wycisz muzykę"}
        >
          <Music className="w-4 h-4" />
        </button>
        <button
          onClick={() => setSfxMuted((m) => !m)}
          className="tv-pill p-2 rounded-2xl hover:bg-amber-100 cursor-pointer"
          title={sfxMuted ? "Włącz efekty dźwiękowe" : "Wycisz efekty dźwiękowe"}
        >
          {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        {effectiveAdmin ? (
          <button
            onClick={() => setDevOpen((d) => !d)}
            className="tv-pill px-3 py-1.5 rounded-2xl bg-amber-300 text-xs font-black flex items-center gap-1 hover:bg-amber-200 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" /> Admin
          </button>
        ) : (
          <button
            onClick={() => setShowAuthModal(true)}
            className="tv-pill px-3 py-1.5 rounded-2xl text-xs font-bold hover:bg-amber-100 flex items-center gap-1 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" /> {authUser ? "Konto" : "Zaloguj"}
          </button>
        )}
      </div>

      {/* Toast Admina */}
      {adminToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[75] bg-amber-950 text-white px-4 py-2 rounded-xl text-xs font-black shadow-lg">
          {adminToast}
        </div>
      )}

      {/* Panel Admina */}
      {effectiveAdmin && devOpen && (
        <div className="absolute top-14 right-4 z-40 game-panel rounded-2xl p-3 flex flex-col gap-2 text-xs font-bold w-64">
          <button
            onClick={cleanupOldRooms}
            className="px-3 py-2 rounded-xl bg-amber-100 border-2 border-amber-900 text-amber-950 flex items-center gap-2 font-black hover:bg-amber-200"
          >
            <Trash2 className="w-4 h-4" /> Usuń stare pokoje (&gt;24h)
          </button>
          <button
            onClick={() => {
              setPreviewAsGuest(true);
              setDevOpen(false);
            }}
            className="px-3 py-2 rounded-xl bg-blue-100 border-2 border-blue-800 text-blue-950 flex items-center gap-2"
          >
            <Eye className="w-4 h-4" /> Podgląd jako gracz
          </button>
          <button
            onClick={() => createNewRoom()}
            className="px-3 py-2 rounded-xl bg-white border-2 border-amber-900 text-left"
          >
            Nowy kod pokoju
          </button>
          <button
            onClick={() => {
              setDevOpen(false);
              signOut(auth);
            }}
            className="px-3 py-2 rounded-xl bg-red-100 border-2 border-red-700 text-red-900 flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Wyloguj
          </button>
          <div className="text-[11px] text-amber-800 pt-1 border-t border-amber-200">
            Baza: {PROMPTS.WORD.length} słów · {PROMPTS.TABOO.length} Tabu · {PROMPTS.IMAGE.length} obrazków
          </div>
        </div>
      )}

      {/* Alarm Anty-Cheat */}
      {activeAlert && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[75] w-[92vw] max-w-2xl bg-red-600 text-white border-4 border-amber-950 rounded-2xl p-4 flex items-center justify-center gap-3 text-xl md:text-2xl font-display font-bold animate-bounce shadow-[0_6px_0_#78350F] pointer-events-none">
          <ShieldAlert className="w-8 h-8 shrink-0" />
          <span>
            ALARM! {activeAlert.name} {activeAlert.reason}!
          </span>
        </div>
      )}

      {/* Nakładka PAUZY */}
      {room.paused && isTyping && (
        <div className="fixed inset-0 z-[65] bg-amber-950/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="game-card-3d rounded-3xl px-10 py-8 text-center space-y-4 max-w-md">
            <Pause className="w-16 h-16 mx-auto text-amber-600" />
            <h2 className="text-4xl font-display font-bold">GRA WSTRZYMANA</h2>
            <p className="text-sm font-bold text-amber-800">
              Zegar zatrzymany na 0:{String(secondsLeft).padStart(2, "0")}.
            </p>
            <button
              onClick={tvTogglePause}
              className="px-8 py-3.5 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-xl flex items-center gap-2 mx-auto cursor-pointer"
            >
              <Play className="w-6 h-6" /> WZNÓW GRĘ
            </button>
          </div>
        </div>
      )}

      {/* GŁÓWNA SCENA */}
      <main className="flex-1 min-h-0 overflow-hidden flex items-center justify-center px-6 md:px-12 pt-14 pb-5">
        {/* === EKRAN 2: LOBBY NA SCENIE (POLAROIDY + AWATARY + 2-3 OS. + WIDZOWIE + WŁASNE HASŁA) === */}
        {room.phase === "LOBBY" && (
          <div className="w-full max-w-6xl max-h-full flex flex-col gap-3">
            <div className="shrink-0 w-full flex flex-col lg:flex-row items-center justify-between gap-3 bg-gradient-to-r from-amber-950 via-amber-900 to-amber-950 border-[3px] border-amber-300 rounded-3xl px-4 py-2.5 shadow-[0_6px_0_#451A03]">
              <div className="flex items-center gap-3">
                <GameLogo size="sm" />
                <div className="hidden sm:block text-left text-amber-100">
                  <div className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                    Wybierz tryb przed startem
                  </div>
                  <div className="text-xs font-bold opacity-90">
                    ⚖ Sędzia: zawsze Niebiescy (wszyscy widzą na TV)
                  </div>
                </div>
              </div>

              {onChangeGameMode && (
                <div className="flex items-center gap-2 bg-black/35 border-2 border-amber-200/70 rounded-2xl p-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeGameMode("teams")}
                    className={`px-5 py-2.5 rounded-xl font-display font-bold text-base md:text-xl transition cursor-pointer flex items-center gap-2 ${
                      !isDuel
                        ? "bg-amber-400 text-amber-950 border-2 border-amber-950 shadow-[0_4px_0_#78350F] scale-[1.02]"
                        : "text-amber-100 hover:bg-white/10 border-2 border-transparent"
                    }`}
                  >
                    <span>👥</span>
                    <span>DRUŻYNY (4+)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeGameMode("duel_1v1")}
                    className={`px-5 py-2.5 rounded-xl font-display font-bold text-base md:text-xl transition cursor-pointer flex items-center gap-2 ${
                      isDuel
                        ? "bg-rose-500 text-white border-2 border-amber-200 shadow-[0_4px_0_#78350F] scale-[1.02]"
                        : "text-amber-100 hover:bg-white/10 border-2 border-transparent"
                    }`}
                  >
                    <span>⚔️</span>
                    <span>POJEDYNEK 1v1</span>
                  </button>
                </div>
              )}
            </div>

            {isLocalhost && (
              <div className="shrink-0 bg-orange-200/95 border-2 border-orange-600 px-4 py-1 rounded-xl text-center text-xs font-bold text-orange-950">
                Otworzyłeś grę przez <code>localhost</code> — otwórz adres <b>Network</b> z terminala, żeby telefon połączył się z kodem QR!
              </div>
            )}

            <div className="flex-1 min-h-0 game-panel rounded-3xl p-4 md:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 overflow-y-auto">
              {/* Lewa strona: QR + status ustawień */}
              <div className="md:col-span-4 flex flex-col justify-between gap-3 border-b-2 md:border-b-0 md:border-r-2 border-amber-200 pb-4 md:pb-0 md:pr-5">
                <div className="flex flex-col items-center text-center gap-2">
                  <div className="p-2.5 bg-white border-[3px] border-amber-950 rounded-2xl shadow-[0_5px_0_#78350F]">
                    <QRCodeSVG
                      value={joinUrl}
                      size={170}
                      level="M"
                      bgColor="#FFFFFF"
                      fgColor="#000000"
                      style={{ width: "min(20vh, 154px)", height: "min(20vh, 154px)" }}
                    />
                  </div>
                  <div>
                    <h2 className="text-2xl font-display font-bold leading-tight">Dołącz do gry</h2>
                    <div className="mt-1 inline-block px-3.5 py-0.5 rounded-xl bg-amber-300 border-2 border-amber-950 font-display font-bold text-xl tracking-widest">
                      {roomCode}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="p-2.5 rounded-2xl bg-amber-50 border-2 border-amber-900/50">
                    <div className="flex items-center justify-between text-xs font-black uppercase text-amber-900">
                      <span>{isDuel ? "Tryb: ⚔️ Pojedynek 1v1" : "Plansza (Drużyny)"}</span>
                      {FREE_PRO_PROMO ? (
                        <span className="flex items-center gap-1 text-[10px] text-emerald-950 bg-emerald-200 px-2 py-0.5 rounded-full border border-emerald-800">
                          🎉 PRO tymczasowo darmowe!
                        </span>
                      ) : roomHasPro ? (
                        <span className="flex items-center gap-1 text-[10px] text-purple-900 bg-purple-200 px-1.5 py-0.5 rounded-full border border-purple-700">
                          👑 PRO pokoju
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px]">
                          <Lock className="w-3 h-3" /> Więcej wkrótce
                        </span>
                      )}
                    </div>
                    {isDuel ? (
                      <div className="mt-1.5 space-y-1 text-[11px] font-bold text-amber-950 leading-snug">
                        <div>🗺️ Mapa: <b>Klasyczna 1v1</b> (28 pól, bez Bitwy i Cofania)</div>
                        <div>⚖️ Sędzia: <b>Gracz Niebieski</b></div>
                        <div>📚 Baza: <b>400 haseł · 40 Tabu · 96 obrazków</b></div>
                      </div>
                    ) : (
                    <>
                    <div className="mt-1.5 flex gap-1.5 flex-wrap">
                      {MAPS_CATALOG.map((m) => {
                        const isPlayable = m.playable !== false;
                        const unlocked = !m.premium || !!roomHasPro;
                        const locked = !isPlayable || !unlocked;
                        return (
                          <span
                            key={m.id}
                            title={m.subtitle}
                            className={`px-2 py-0.5 rounded-xl text-[11px] font-bold border-2 ${
                              selectedMapId === m.id
                                ? "bg-amber-400 border-amber-950 shadow-[0_2px_0_#78350F]"
                                : !isPlayable
                                ? "bg-purple-50 border-purple-300 text-purple-900/60"
                                : locked
                                ? "bg-amber-100/70 border-amber-400 opacity-65"
                                : "bg-white border-amber-900"
                            }`}
                          >
                            {!isPlayable ? "⏳ " : m.premium ? (unlocked ? "👑 " : "🔒 ") : ""}
                            {m.name}
                          </span>
                        );
                      })}
                    </div>
                    <div className="mt-2 pt-1.5 border-t border-amber-200/80 flex gap-1 flex-wrap">
                      {PROMPT_PACKS_CATALOG.map((pk) => (
                        <span
                          key={pk.id}
                          className={`px-1.5 py-0.5 rounded-lg text-[10px] font-black border ${
                            pk.ready
                              ? "bg-emerald-100 border-emerald-700 text-emerald-950"
                              : "bg-purple-50 border-purple-300 text-purple-900/75"
                          }`}
                        >
                          {pk.ready ? "✓ " : "PRO · "}{pk.name}
                        </span>
                      ))}
                    </div>
                    </>
                    )}
                  </div>

                  <div className="text-xs font-bold text-amber-900 bg-amber-100/85 px-3 py-2 rounded-xl border border-amber-300 space-y-1">
                    <div>
                      <b>{isDuel ? "Klasyczna 1v1 (Zasłona)" : currentMap.name}</b> ({!isDuel && currentMap.hasBridge ? "51 pól" : `${tiles.length} pól`}) · Czas:{" "}
                      <b>{room.settings?.roundTimeSec || 40}s</b>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {room.settings?.warmupRound && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-200 border border-sky-800 text-sky-950 text-[10px] font-black">
                          Rozgrzewka: WŁ.
                        </span>
                      )}
                      {room.settings?.showPromptOnPhones && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-200 border border-emerald-800 text-emerald-950 text-[10px] font-black">
                          Hasło na tel.: WŁ.
                        </span>
                      )}
                      {customPromptsCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-200 border border-purple-800 text-purple-950 text-[10px] font-black flex items-center gap-1">
                          <MessageSquarePlus className="w-3 h-3" /> Własne hasła: {customPromptsCount}
                        </span>
                      )}
                      {roomHasPro && (
                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-black ${
                          FREE_PRO_PROMO
                            ? "bg-emerald-200 border-emerald-800 text-emerald-950"
                            : "bg-purple-300 border-purple-900 text-purple-950"
                        }`}>
                          {FREE_PRO_PROMO
                            ? "🎉 PRO tymczasowo darmowe (Beta)"
                            : room.settings?.betaProDemo
                            ? "👑 Wymuszone Beta PRO"
                            : "👑 PRO pokoju: WŁ."}
                        </span>
                      )}
                      {room.settings?.testSoloMode && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-300 border border-amber-900 text-[10px] font-black">
                          Test Solo
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Prawa strona: Drużyny z Polaroidami + Widzowie */}
              <div className="md:col-span-8 flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-xl md:text-2xl font-display font-bold flex items-center gap-2">
                        <Users className="w-5 h-5 text-amber-700" />{" "}
                        {isDuel
                          ? `Pojedynek 1v1 (${playersList.length - spectatorsList.length}/2 graczy)`
                          : `Drużyny (2–3 os. · ${playersList.length - spectatorsList.length} graczy)`}
                      </h3>
                    </div>
                    {((seriesWins.blue || 0) > 0 || (seriesWins.red || 0) > 0) && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-200 border-2 border-amber-950 text-xs font-black">
                        <span>🏆 Seria:</span>
                        <span className="text-blue-700">{seriesWins.blue || 0}</span>
                        <span>:</span>
                        <span className="text-red-700">{seriesWins.red || 0}</span>
                        {onResetSeries && (
                          <button
                            onClick={onResetSeries}
                            className="ml-1 px-1.5 py-0.5 rounded bg-white border border-amber-900 text-[10px] hover:bg-red-100 cursor-pointer"
                            title="Wyzeruj wynik serii"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    )}
                    <span className="text-[11px] font-black text-amber-800 bg-amber-100 px-2.5 py-1 rounded-xl border border-amber-300">
                      Zróbcie selfie drużyny na telefonie!
                    </span>
                  </div>

                  <div className="px-3 py-2 rounded-2xl bg-amber-50 border-2 border-amber-900/35 text-xs font-bold text-amber-950 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                    {isDuel ? (
                      <>
                        <span><b>1.</b> 🛡️ Nadawca wpisuje skojarzenia (na zmianę)</span>
                        <span><b>2.</b> 🎯 Strzelec zgaduje 1 „pewniaka” (kradnie pkt!)</span>
                        <span><b>3.</b> ⚖ Sędzia: <b>zawsze Niebieski</b></span>
                      </>
                    ) : (
                      <>
                        <span><b>1.</b> Drużyna wpisuje skojarzenia bez podglądania</span>
                        <span><b>2.</b> Wspólne słowo = <b>+1 pkt</b></span>
                        <span><b>3.</b> ⚖ Sędzia: <b>zawsze Niebiescy</b></span>
                      </>
                    )}
                  </div>

                  <div className={`grid gap-2.5 ${isDuel ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
                    {(isDuel ? TEAMS_META.filter((t) => t.id === "blue" || t.id === "red") : TEAMS_META).map((tm, idx) => {
                      const members = playersList.filter(
                        (p) => p.role !== "spectator" && p.team === tm.id
                      );
                      const teamData = teamsObj[tm.id];
                      const chosenPawn = teamData?.pawnId || tm.defaultPawnId || pawnId;
                      const displayName = getTeamDisplayName(tm.id, teamData, playersObj);

                      return (
                        <div
                          key={tm.id}
                          className="p-2.5 rounded-2xl border-[3px] border-amber-950 shadow-[0_4px_0_#78350F] flex gap-2.5 items-start"
                          style={{ backgroundColor: tm.light }}
                        >
                          <TeamPhotoPolaroid
                            photo={teamData?.photo}
                            teamId={tm.id}
                            color={tm.hex}
                            pawnId={chosenPawn}
                            label={tm.name}
                            tilt={POLAROID_TILTS[idx % POLAROID_TILTS.length]}
                          />
                          <div className="flex-1 min-w-0 flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className="font-display font-bold text-sm leading-tight truncate"
                                style={{ color: tm.hex }}
                                title={displayName}
                              >
                                {displayName}
                                {tm.id === "blue" && (
                                  <span className="ml-1 px-1.5 py-0.2 rounded bg-blue-200 border border-blue-800 text-blue-950 text-[9px] font-black align-middle">
                                    ⚖ SĘDZIA
                                  </span>
                                )}
                              </span>
                              <span className="text-[10px] font-black bg-white px-1.5 py-0.5 rounded-full border border-amber-900 shrink-0">
                                {members.length}/{isDuel ? 1 : 3}
                              </span>
                            </div>

                            <div className="space-y-1 min-h-[54px]">
                              {members.length === 0 ? (
                                <div className="text-[11px] text-amber-900/50 italic pt-1">
                                  Wolne miejsca…
                                </div>
                              ) : (
                                members.map((m) => (
                                  <div
                                    key={m.id}
                                    className="bg-white/95 px-2 py-0.5 rounded-lg border border-amber-900/60 text-xs font-bold flex items-center justify-between gap-1"
                                  >
                                    <span className="flex items-center gap-1 min-w-0">
                                      <span
                                        className={`w-2 h-2 rounded-full shrink-0 ${
                                          isPlayerCurrentlyOnline(m) ? "bg-emerald-500" : "bg-red-500 animate-pulse"
                                        }`}
                                        title={isPlayerCurrentlyOnline(m) ? "Online" : "Rozłączony"}
                                      />
                                      <span className="text-sm leading-none shrink-0">
                                        {getAvatarEmoji(m.avatarId)}
                                      </span>
                                      {m.isHost && (
                                        <Crown className="w-3 h-3 text-amber-500 shrink-0" />
                                      )}
                                      <span className="truncate">{m.name}</span>
                                      {(m.hasPro || m.isAdmin) && (
                                        <span className="px-1 py-0.2 rounded bg-purple-200 border border-purple-700 text-purple-950 text-[8px] font-black shrink-0">
                                          PRO
                                        </span>
                                      )}
                                    </span>
                                    {effectiveAdmin && (
                                      <button
                                        onClick={() => kickPlayerFromTv(m.id)}
                                        className="p-0.5 rounded hover:bg-red-200 text-red-700 shrink-0"
                                        title="Wyrzuć gracza"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Widzowie (Audience) */}
                  {spectatorsList.length > 0 && (
                    <div className="bg-amber-50 border-2 border-amber-900/50 rounded-2xl px-3 py-2 flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black uppercase text-amber-800 flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> Widownia ({spectatorsList.length}):
                      </span>
                      {spectatorsList.map((s) => (
                        <span
                          key={s.id}
                          className="px-2.5 py-0.5 rounded-xl bg-white border border-amber-900/60 text-xs font-bold flex items-center gap-1"
                        >
                          <span>{getAvatarEmoji(s.avatarId)}</span>
                          <span>{s.name}</span>
                          {(s.hasPro || s.isAdmin) && (
                            <span className="px-1 py-0.2 rounded bg-purple-200 border border-purple-700 text-purple-950 text-[8px] font-black">
                              PRO
                            </span>
                          )}
                          {effectiveAdmin && (
                            <button
                              onClick={() => kickPlayerFromTv(s.id)}
                              className="text-red-700 hover:bg-red-100 rounded p-0.5"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 bg-amber-200/85 border-2 border-amber-900 rounded-2xl px-4 py-2.5">
                  <div className="font-bold text-xs md:text-sm">
                    Host ({playersList.find((p) => p.isHost)?.name || "pierwszy gracz"}) klika{" "}
                    <span className="font-black uppercase">START GRY</span> na telefonie.
                  </div>
                  <button
                    onClick={createNewRoom}
                    className="px-3 py-1.5 rounded-xl bg-white btn-3d-sm font-black text-xs shrink-0 hover:bg-amber-50 cursor-pointer"
                  >
                    Nowy kod
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === EKRAN 2B: BĘBEN LOSUJĄCY (SLOT REEL) === */}
        {room.phase === "ROLLING" && (
          <div className="w-full max-w-3xl flex flex-col items-center text-center gap-5">
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              <span
                className="px-5 py-2 rounded-2xl text-white font-display font-bold text-2xl md:text-3xl border-[3px] border-amber-950 shadow-[0_5px_0_#78350F] flex items-center gap-2.5"
                style={{
                  backgroundColor:
                    currentTurn.tileType === "BATTLE" ? "#B45309" : activeTeam?.color || "#2563EB",
                }}
              >
                {activeTeam && currentTurn.tileType !== "BATTLE" && (
                  <TeamPhotoMedallion
                    photo={activeTeam.photo}
                    pawnId={activeTeam.pawnId}
                    teamId={currentTurn.teamId}
                    color={activeTeam.color}
                    size="sm"
                  />
                )}
                {isDuel ? "⚔️ 1v1: ZASŁONA I STRZAŁ" : currentTurn.tileType === "BATTLE" ? "BITWA WSZYSTKICH!" : activeTeamName}
              </span>
              <span className="tv-pill px-4 py-2 rounded-2xl font-display font-bold text-xl md:text-2xl text-blue-900">
                {currentTurn.wordLimit || 5} SŁÓW
              </span>
              {isHotTeam && currentTurn.tileType !== "BATTLE" && (
                <span className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 border-[3px] border-amber-950 text-white font-display font-bold text-lg flex items-center gap-1 shadow-[0_4px_0_#78350F]">
                  <Flame className="w-5 h-5" /> W GAZIE!
                </span>
              )}
              {isVaBanqueTurn && (
                <span className="px-4 py-2 rounded-2xl bg-yellow-300 border-[3px] border-amber-950 text-amber-950 font-display font-bold text-lg md:text-xl vabanque-glow">
                  VA BANQUE: min. {currentTurn.vaBanqueTarget || 4} (+2 / -1)
                </span>
              )}
              {currentTurn.isWarmup && (
                <span className="px-4 py-2 rounded-2xl bg-sky-200 border-[3px] border-sky-900 text-sky-950 font-display font-bold text-lg">
                  ROZGRZEWKA
                </span>
              )}
              {currentTurn.tileType === "TABOO" && (
                <span className="px-4 py-2 rounded-2xl bg-red-100 border-[3px] border-red-700 text-red-950 font-display font-bold text-xl md:text-2xl shadow-[0_4px_0_#991B1B]">
                  TABU!
                </span>
              )}
            </div>

            <div className="tv-pill px-5 py-1.5 rounded-full text-sm md:text-base font-black uppercase tracking-widest text-amber-900">
              {rollLocked ? "Wylosowano kategorię!" : "Losujemy kategorię rundy…"}
            </div>

            <div
              className={`reel-window w-full max-w-xl h-56 md:h-64 rounded-[2rem] flex items-center justify-center ${
                rollLocked ? "reel-lock-pop ring-8 ring-amber-400/80" : ""
              }`}
            >
              <div className="absolute left-3 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[14px] border-y-transparent border-l-[20px] border-l-amber-950 z-20" />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[14px] border-y-transparent border-r-[20px] border-r-amber-950 z-20" />

              <div
                key={`${rollPreview}_${rollStep}_${rollLocked}`}
                className={`flex flex-col items-center justify-center gap-3 px-10 py-6 rounded-3xl transition-transform duration-100 ${
                  rollPreview === "WORD"
                    ? "bg-amber-300/90 text-amber-950"
                    : "bg-emerald-300/90 text-emerald-950"
                } border-4 border-amber-950 shadow-[0_6px_0_#78350F]`}
              >
                {rollPreview === "WORD" ? (
                  <>
                    <Type className="w-16 h-16 md:w-20 md:h-20" />
                    <span className="text-4xl md:text-6xl font-display font-bold tracking-wide">
                      SŁOWO
                    </span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-16 h-16 md:w-20 md:h-20" />
                    <span className="text-4xl md:text-6xl font-display font-bold tracking-wide">
                      OBRAZEK
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* === EKRAN 2C: ODLICZANIE 3..2..1 === */}
        {room.phase === "COUNTDOWN" && (
          <div className="flex flex-col items-center text-center gap-5">
            <span
              className="px-7 py-2.5 rounded-2xl text-white font-display font-bold text-2xl md:text-4xl border-[3px] border-amber-950 shadow-[0_6px_0_#78350F]"
              style={{
                backgroundColor:
                  currentTurn.nextPhaseAfterCountdown === "ALL_BATTLE"
                    ? "#B45309"
                    : activeTeam?.color || "#2563EB",
              }}
            >
              {isDuel
                ? `⚔️ POJEDYNEK 1v1 · ${currentTurn.promptKind === "IMAGE" ? "OBRAZEK" : "SŁOWO"}`
                : currentTurn.nextPhaseAfterCountdown === "ALL_BATTLE"
                ? `BITWA WSZYSTKICH · ${currentTurn.promptKind === "IMAGE" ? "OBRAZEK" : "SŁOWO"}`
                : `${activeTeamName} · ${
                    currentTurn.tileType === "TABOO"
                      ? `TABU (${currentTurn.promptKind === "IMAGE" ? "OBRAZEK" : "SŁOWO"})`
                      : currentTurn.promptKind === "IMAGE"
                      ? "OBRAZEK"
                      : "SŁOWO"
                  }`}
            </span>
            <div className="tv-pill px-5 py-1.5 rounded-full text-sm md:text-base font-black uppercase tracking-widest text-amber-900">
              {currentTurn.isWarmup
                ? "Runda próbna — bez ruchu na planszy!"
                : `Przygotujcie klawiatury! (${currentTurn.wordLimit || 5} słów)`}
            </div>
            <div
              key={countdownNum}
              className="countdown-pop text-[clamp(7rem,26vh,13rem)] leading-none font-display font-bold text-amber-950 drop-shadow-[0_8px_0_rgba(255,255,255,0.85)]"
            >
              {countdownNum > 0 ? countdownNum : "START!"}
            </div>
          </div>
        )}

        {/* === EKRAN 3: AKCJA === */}
        {(room.phase === "INPUT" || room.phase === "ALL_BATTLE" || room.phase === "DUEL_INPUT") && (
          <div className="w-full max-w-[1480px] h-full flex flex-col justify-between gap-3">
            <div className="shrink-0 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className="px-4 py-1.5 rounded-2xl text-white font-display font-bold text-2xl md:text-3xl border-[3px] border-amber-950 shadow-[0_4px_0_#78350F] flex items-center gap-2.5"
                    style={{
                      backgroundColor:
                        room.phase === "DUEL_INPUT" ? "#BE123C" : room.phase === "ALL_BATTLE" ? "#B45309" : activeTeam?.color || "#2563EB",
                    }}
                  >
                    {activeTeam && room.phase !== "ALL_BATTLE" && (
                      <TeamPhotoMedallion
                        photo={activeTeam.photo}
                        pawnId={activeTeam.pawnId}
                        teamId={currentTurn.teamId}
                        color={activeTeam.color}
                        size="sm"
                      />
                    )}
                    {room.phase === "DUEL_INPUT" ? `⚔️ ZASŁONA: ${getTeamDisplayName(currentTurn.senderTeamId || "blue", teamsObj[currentTurn.senderTeamId || "blue"], playersObj)} · STRZAŁ: ${getTeamDisplayName((currentTurn.senderTeamId || "blue") === "blue" ? "red" : "blue", teamsObj[(currentTurn.senderTeamId || "blue") === "blue" ? "red" : "blue"], playersObj)}` : room.phase === "ALL_BATTLE" ? "BITWA WSZYSTKICH!" : activeTeamName}
                  </span>
                  <span className="tv-pill px-4 py-1.5 rounded-xl font-black text-base md:text-lg text-blue-950">
                    Limit: {currentTurn.wordLimit || 5} słów
                  </span>
                  {currentTurn.roundTimeOverride === 20 && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-red-600 border-2 border-amber-950 text-white font-black text-sm animate-pulse">
                      ⏱ SABOTAŻ 20s!
                    </span>
                  )}
                  {currentTurn.doubleTaboo && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-orange-600 border-2 border-amber-950 text-white font-black text-sm">
                      🚫 4× TABU!
                    </span>
                  )}
                  {currentTurn.globalDoublePoints && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-yellow-300 border-2 border-amber-950 text-amber-950 font-black text-sm">
                      🔥 STAWKA ×2!
                    </span>
                  )}
                  {currentTurn.tileType === "STAIRS_GATE" && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-amber-400 border-2 border-amber-950 text-amber-950 font-black text-sm animate-pulse">
                      🪜 BRAMA SCHODÓW: min. 5 trafień → taras pod Koroną!
                    </span>
                  )}
                  {currentTurn.tileType === "TURNTABLE" && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-cyan-200 border-2 border-cyan-950 text-cyan-950 font-black text-sm">
                      🧭 O MOST: 4+ = Korona · 2–3 = Ruletka 50/50 · 1 = Lochy
                    </span>
                  )}
                  {isHotTeam && currentTurn.tileType !== "BATTLE" && (
                <span className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 border-[3px] border-amber-950 text-white font-display font-bold text-lg flex items-center gap-1 shadow-[0_4px_0_#78350F]">
                  <Flame className="w-5 h-5" /> W GAZIE!
                </span>
              )}
              {isVaBanqueTurn && (
                <span className="px-4 py-2 rounded-2xl bg-yellow-300 border-[3px] border-amber-950 text-amber-950 font-display font-bold text-lg md:text-xl vabanque-glow">
                  VA BANQUE: min. {currentTurn.vaBanqueTarget || 4} (+2 / -1)
                </span>
              )}
              {currentTurn.isWarmup && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-sky-200 border-2 border-sky-900 text-sky-950 font-black text-sm">
                      ROZGRZEWKA
                    </span>
                  )}
                  {room.finalRound?.active && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-amber-300 border-2 border-amber-950 text-amber-950 font-black text-sm animate-pulse">
                      OSTATNIA KOLEJKA!
                    </span>
                  )}
                  {currentTurn.tileType !== "NORMAL" && (
                    <span
                      className="px-4 py-1.5 rounded-xl border-2 font-black text-base md:text-lg shadow-[0_3px_0_#78350F]"
                      style={{
                        backgroundColor: tileMeta.bg,
                        borderColor: tileMeta.color,
                        color: tileMeta.color,
                      }}
                    >
                      {tileMeta.label}
                    </span>
                  )}
                </div>

                <div
                  className={`text-4xl md:text-6xl font-display font-bold px-6 py-1 rounded-2xl border-[3px] border-amber-950 shadow-[0_5px_0_#78350F] leading-none transition-colors ${
                    timerCritical
                      ? "bg-red-500 text-white animate-pulse"
                      : timerUrgent
                      ? "bg-orange-400 text-amber-950"
                      : "bg-white text-amber-950"
                  }`}
                >
                  0:{String(secondsLeft).padStart(2, "0")}
                </div>
              </div>

              <div className="w-full h-3.5 rounded-full bg-amber-950/20 border-2 border-amber-950 overflow-hidden shadow-inner">
                <div
                  style={{ width: `${timerPct}%` }}
                  className={`h-full transition-all duration-300 ease-linear ${timerBarColor}`}
                />
              </div>
            </div>

            {/* Środkowa fizyczna karta 3D */}
            <div className="flex-1 min-h-0 w-full py-4 px-6 rounded-[2rem] game-card-3d flex flex-col items-center justify-center text-center gap-2.5 overflow-hidden relative">
              {currentTurn.prompt?.isCustom && (
                <div className="shrink-0 px-4 py-1 rounded-full bg-purple-200 border-2 border-purple-900 text-purple-950 font-black text-xs md:text-sm uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Hasło z pokoju!
                </div>
              )}

              {currentTurn.prompt?.slug ? (
                <>
                  <div className="flex-1 min-h-0 w-full flex items-center justify-center">
                    <div className="h-full max-h-[50vh] aspect-square max-w-full bg-white border-4 border-amber-950 rounded-3xl p-1 shadow-[0_6px_0_#92400E] flex items-center justify-center overflow-hidden">
                      <SmartAsset
                        basePath={`/assets/images/${currentTurn.prompt.slug}`}
                        alt={currentTurn.prompt.label}
                        className="w-full h-full object-contain scale-[1.12] grayscale contrast-125 mix-blend-multiply"
                        fallback={
                          <div className="w-full h-full flex flex-col items-center justify-center border-4 border-dashed border-amber-950 rounded-2xl px-4 text-center">
                            <span className="text-3xl md:text-5xl font-display font-bold tracking-tight text-amber-950">
                              {currentTurn.prompt.label}
                            </span>
                            <span className="text-xs font-bold text-amber-800 mt-2">
                              Brak pliku: /assets/images/{currentTurn.prompt.slug}
                            </span>
                          </div>
                        }
                      />
                    </div>
                  </div>
                  <div className="shrink-0 text-sm md:text-xl font-display font-semibold uppercase tracking-widest text-amber-800">
                    Wpisujcie skojarzenia do obrazka!
                  </div>
                </>
              ) : (
                <div
                  className={`font-display font-bold tracking-wide text-amber-950 break-words max-w-full px-4 leading-[1.06] ${
                    promptTextLen > 14
                      ? "text-[clamp(2.2rem,5.8vw,5.8rem)]"
                      : "text-[clamp(3rem,8.4vw,8.4rem)]"
                  }`}
                >
                  {currentTurn.prompt?.text}
                </div>
              )}

              {currentTurn.tileType === "TABOO" && currentTurn.prompt?.forbidden && (
                <div className="shrink-0 px-6 py-1.5 md:py-2 rounded-2xl bg-red-100 border-[3px] border-red-600 text-red-900 font-display font-bold text-lg md:text-3xl shadow-[0_3px_0_#991B1B]">
                  ZAKAZANE SŁOWA: {toArray(currentTurn.prompt.forbidden).join(" · ")}
                </div>
              )}
            </div>

            {/* Postęp graczy u dołu sceny (z obsługą „Gotowe ✓” i bez widzów!) */}
            <div className="shrink-0 w-full flex justify-center gap-2.5 flex-wrap">
              {(room.phase === "ALL_BATTLE" || room.phase === "DUEL_INPUT"
                ? getAllPlayingPlayerIds(playersObj, teamsObj)
                : toArray(currentTurn.activePlayerIds)
              ).map((pid) => {
                const p = playersObj[pid];
                if (!p || p.role === "spectator") return null;
                const count = toArray(p.words).length;
                const pLimit = getPlayerWordLimit(room, pid);
                const isFinished = !!p.doneTyping || count >= pLimit;
                const tMeta = TEAMS_META.find((t) => t.id === p.team) || TEAMS_META[0];
                return (
                  <div
                    key={pid}
                    className={`flex items-center gap-2.5 px-4 py-1.5 rounded-2xl border-2 border-amber-950 shadow-[0_3px_0_#78350F] transition-colors ${
                      isFinished ? "ring-2 ring-emerald-500" : ""
                    }`}
                    style={{
                      backgroundColor: isFinished
                        ? "#D1FAE5"
                        : room.phase === "ALL_BATTLE" || room.phase === "DUEL_INPUT"
                        ? tMeta.light
                        : "#FFFDF5",
                    }}
                  >
                    <span className="text-lg leading-none">{getAvatarEmoji(p.avatarId)}</span>
                    <span
                      className="font-display font-bold text-base md:text-xl"
                      style={{ color: room.phase === "ALL_BATTLE" || room.phase === "DUEL_INPUT" ? tMeta.hex : "#451A03" }}
                    >
                      {p.name}
                    </span>
                    {room.phase === "DUEL_INPUT" && currentTurn.duelVariant === "cover_shot" && p.team !== currentTurn.senderTeamId ? (
                      p.doneTyping ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-xs font-black flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 stroke-[3]" /> 🎯 STRZAŁ ODDANY
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-100 border border-rose-700 text-rose-900 text-xs font-black">
                          🎯 Celuje…
                        </span>
                      )
                    ) : isFinished ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-xs font-black flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 stroke-[3]" /> {room.phase === "DUEL_INPUT" && currentTurn.duelVariant === "cover_shot" ? `🛡️ GOTOWE (${count})` : `GOTOWE (${count})`}
                      </span>
                    ) : (
                      <div className="flex gap-1">
                        {Array.from({ length: pLimit }).map((_, dot) => (
                          <span
                            key={dot}
                            className={`w-4 h-4 md:w-5 md:h-5 rounded-full border-2 border-amber-950 transition-colors ${
                              dot < count ? "bg-emerald-500" : "bg-white"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === EKRAN 3B: WYNIKI BITWY WSZYSTKICH (OBSŁUGA 2 ORAZ 3 GRACZY W DRUŻYNIE!) === */}

        {/* === EKRAN 3C: WERYFIKACJA POJEDYNKU 1v1 („UNIKAT”) === */}

        {room.phase === "DUEL_JUDGE" && currentTurn?.duelVariant === "cover_shot" && currentTurn?.coverShotState && (() => {
          const cs = currentTurn.coverShotState;
          const forb = currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];
          const hostTid = currentTurn.hostTeamId || currentTurn.teamId || "blue";
          const bd = computeCoverShotBreakdown(cs, forb, currentTurn.tileType, hostTid);
          const judgeName = playersObj[currentTurn.judgePlayerId]?.name || "Niebieski";
          return (
            <div className="w-full max-w-5xl h-full game-panel rounded-3xl p-5 flex flex-col gap-3 overflow-hidden">
              <div className="shrink-0 flex items-center justify-between border-b-2 border-amber-200 pb-2.5 flex-wrap gap-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-2xl md:text-3xl font-display font-bold">
                    ⚔️ 1v1: ZASŁONA I STRZAŁ
                  </h2>
                  <PromptMiniCard prompt={currentTurn.prompt} tileType={currentTurn.tileType} />
                </div>
                <span className="text-xs md:text-sm font-black bg-blue-200 px-3.5 py-1.5 rounded-xl border-2 border-blue-900 text-blue-950 flex items-center gap-1.5">
                  <Gavel className="w-4 h-4" /> Sędzia (Niebieski): {judgeName}
                </span>
              </div>

              <div className="shrink-0 flex flex-wrap items-center justify-center gap-2 text-xs font-black">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-200 border border-emerald-800 text-emerald-950">🟩 Ważne słowo</span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-200 border border-rose-800 text-rose-950">🎯 Przechwycone</span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-200 border border-slate-600 text-slate-800">⬜ Odrzucone / Tabu</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0 overflow-hidden">
                <div className="rounded-3xl border-4 border-amber-950 bg-blue-50 p-4 flex flex-col gap-2 min-h-0 overflow-hidden shadow-[0_6px_0_#78350F]">
                  <div className="shrink-0 flex justify-between items-center font-display font-bold text-xl gap-2">
                    <span className="truncate">🛡️ Nadawca: {bd.sender.name}</span>
                    <span className={`px-3 py-1 rounded-xl border-2 border-amber-950 shrink-0 ${bd.senderDelta < 0 ? "bg-red-500 text-white" : "bg-white"}`}>
                      {bd.senderDelta >= 0 ? `+${bd.senderDelta}` : bd.senderDelta}
                    </span>
                  </div>
                  {bd.bonusNoteSender && (
                    <div className="shrink-0 text-xs font-black text-center px-2 py-1 rounded-xl bg-amber-300 border-2 border-amber-950 text-amber-950">
                      {bd.bonusNoteSender}
                    </div>
                  )}
                  <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
                    {bd.senderWords.length === 0 ? (
                      <div className="text-sm font-bold text-amber-900/60 italic py-6 text-center">
                        Brak wpisanych słów
                      </div>
                    ) : (
                      bd.senderWords.map((w, i) => {
                        const st = bd.statuses[i];
                        const isShotHit = bd.hit && bd.hitWordIdx === i;
                        const cls = isShotHit
                          ? "bg-rose-200 border-rose-700 text-rose-950 ring-2 ring-rose-500"
                          : st === "valid"
                          ? "bg-emerald-100 border-emerald-700 text-emerald-950"
                          : st === "taboo"
                          ? "bg-orange-200 border-orange-700 text-orange-950 line-through"
                          : "bg-slate-200 border-slate-500 text-slate-600 line-through";
                        const tag = isShotHit ? "🎯 TRAF!" : st === "valid" ? "✓" : st === "taboo" ? "TABU 0" : "✗ 0";
                        return (
                          <div key={i} className={`px-3.5 py-2 rounded-xl border-2 font-bold text-base md:text-lg flex items-center justify-between gap-2 ${cls}`}>
                            <span className="truncate">{i + 1}. {w}</span>
                            <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-white/80 shrink-0 no-underline">{tag}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="rounded-3xl border-4 border-amber-950 bg-rose-50 p-4 flex flex-col justify-between gap-3 min-h-0 overflow-hidden shadow-[0_6px_0_#78350F]">
                  <div className="shrink-0 flex justify-between items-center font-display font-bold text-xl gap-2">
                    <span className="truncate">🎯 Strzelec: {bd.shooter.name}</span>
                    <span className={`px-3 py-1 rounded-xl border-2 border-amber-950 shrink-0 ${bd.shooterDelta < 0 ? "bg-red-500 text-white" : "bg-white"}`}>
                      {bd.shooterDelta >= 0 ? `+${bd.shooterDelta}` : bd.shooterDelta}
                    </span>
                  </div>
                  {bd.bonusNoteShooter && (
                    <div className="shrink-0 text-xs font-black text-center px-2 py-1 rounded-xl bg-amber-300 border-2 border-amber-950 text-amber-950">
                      {bd.bonusNoteShooter}
                    </div>
                  )}
                  <div className="p-5 rounded-2xl bg-white border-[3px] border-amber-950 text-center space-y-2 my-auto shadow-inner">
                    <div className="text-xs font-black uppercase text-amber-800">Oddany strzał</div>
                    <div className="text-3xl md:text-5xl font-display font-bold text-amber-950 break-words">
                      {bd.shotWord || "—"}
                    </div>
                    <div className={`text-lg md:text-xl font-black ${bd.hit ? "text-rose-600" : "text-emerald-700"}`}>
                      {bd.hit ? "🎯 PRZECHWYCONO!" : bd.validCount > 0 ? "🛡️ ZASŁONA UTRZYMANA (+2 blef)" : "Brak ważnych słów Nadawcy"}
                    </div>
                    {currentTurn.tileType === "TABOO" && bd.shooter.tabooCall && (
                      <div className={`inline-block px-3 py-1 rounded-xl border-2 text-xs font-black ${
                        bd.tabooCallCorrect
                          ? "bg-orange-300 border-orange-900 text-orange-950"
                          : "bg-slate-100 border-slate-400 text-slate-700"
                      }`}>
                        {bd.tabooCallCorrect ? "🚫 Zakład Tabu: TRAFIONY (+bonus)!" : "🚫 Zakład Tabu: pudło"}
                      </div>
                    )}
                    {bd.overrideMode !== "auto" && (
                      <div className="text-[11px] font-black text-amber-700">
                        (Wynik ustawiony ręcznie przez Sędziego)
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 text-xs font-black text-amber-950/80 text-center border-t border-amber-950/15 pt-1">
                    Ważne słowa Nadawcy: {bd.validCount} {bd.mult > 1 ? `· Stawka ×${bd.mult}` : ""}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {room.phase === "DUEL_JUDGE" && currentTurn?.duelVariant !== "cover_shot" && (() => {
          const ds = currentTurn.duelState || {};
          const forb = currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];
          const hostTid = currentTurn.hostTeamId || currentTurn.teamId || "blue";
          const bd = computeDuelBreakdown(ds, forb, currentTurn.tileType, hostTid);
          const { playerA, playerB, statA, statB, deltaA, deltaB, bonusNoteA, bonusNoteB, mult } = bd;
          const judgeName = playersObj[currentTurn.judgePlayerId]?.name || playerA.name || "Niebieski";

          const renderCol = (player, stat, delta, bonusNote, colorHex, bgHex, isBlueJudge) => {
            const wList = toArray(player.words);
            const isHostCol = hostTid === player.teamId;
            return (
              <div
                className="flex-1 min-w-0 rounded-3xl border-4 border-amber-950 p-4 flex flex-col gap-2.5 shadow-[0_6px_0_#78350F]"
                style={{ backgroundColor: bgHex }}
              >
                <div className="flex items-center justify-between gap-2 border-b-2 border-amber-950/20 pb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-2xl leading-none">{getAvatarEmoji(player.avatarId)}</span>
                    <div className="min-w-0 text-left">
                      <div className="font-display font-bold text-xl md:text-2xl truncate" style={{ color: colorHex }}>
                        {player.name}
                      </div>
                      <div className="flex items-center gap-1 flex-wrap">
                        {isBlueJudge && (
                          <span className="px-1.5 py-0.2 rounded bg-blue-200 border border-blue-900 text-[10px] font-black text-blue-950">
                            ⚖ SĘDZIA
                          </span>
                        )}
                        {isHostCol && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-300 border border-amber-900 text-[10px] font-black text-amber-950">
                            Gospodarz pola
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`px-4 py-1.5 rounded-2xl border-[3px] border-amber-950 font-display font-bold text-2xl md:text-3xl shrink-0 shadow ${
                      delta < 0 ? "bg-red-500 text-white" : "bg-white text-amber-950"
                    }`}
                  >
                    {delta >= 0 ? `+${delta}` : delta}
                  </div>
                </div>

                {bonusNote && (
                  <div className="text-xs font-black text-center px-2 py-1 rounded-xl bg-amber-300 border-2 border-amber-950 text-amber-950">
                    {bonusNote}
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
                  {wList.length === 0 ? (
                    <div className="text-sm font-bold text-amber-900/60 italic py-6 text-center">
                      Brak wpisanych słów
                    </div>
                  ) : (
                    wList.map((w, i) => {
                      const st = stat.statuses[i];
                      const cls =
                        st === "unique"
                          ? "bg-emerald-200 border-emerald-700 text-emerald-950"
                          : st === "collision"
                          ? "bg-red-200 border-red-700 text-red-950 line-through"
                          : st === "taboo"
                          ? "bg-orange-200 border-orange-700 text-orange-950 line-through"
                          : "bg-slate-200 border-slate-500 text-slate-600 line-through";
                      const tag =
                        st === "unique"
                          ? "+1"
                          : st === "collision"
                          ? "💥 0"
                          : st === "taboo"
                          ? "TABU 0"
                          : "✗ 0";
                      return (
                        <div
                          key={i}
                          className={`px-3.5 py-2 rounded-xl border-2 font-bold text-base md:text-xl flex items-center justify-between gap-2 ${cls}`}
                        >
                          <span className="truncate">
                            {i + 1}. {w}
                          </span>
                          <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-white/80 shrink-0 no-underline">
                            {tag}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="text-xs font-black text-amber-950/80 text-center pt-1 border-t border-amber-950/15">
                  Unikaty: {stat.uniques} {mult > 1 ? `×${mult}` : ""} · Zderzenia: {stat.colCount} · Odrzucone: {stat.rejCount + stat.tabCount}
                </div>
              </div>
            );
          };

          return (
            <div className="w-full max-w-6xl h-full game-panel rounded-3xl p-4 md:p-5 flex flex-col gap-3 overflow-hidden">
              <div className="shrink-0 flex items-center justify-between border-b-2 border-amber-200 pb-2.5 flex-wrap gap-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="px-3.5 py-1 rounded-xl bg-rose-200 border-2 border-amber-950 font-display font-bold text-lg md:text-xl">
                    ⚔️ WYNIK 1v1 UNIKAT
                  </span>
                  <PromptMiniCard prompt={currentTurn.prompt} tileType={currentTurn.tileType} />
                </div>
                <span className="text-xs md:text-sm font-black bg-blue-200 px-3.5 py-1.5 rounded-xl border-2 border-blue-900 text-blue-950 flex items-center gap-1.5">
                  <Gavel className="w-4 h-4" /> Sędzia (Niebieski): {judgeName}
                </span>
              </div>

              {/* Prosta legenda kolorów */}
              <div className="shrink-0 flex flex-wrap items-center justify-center gap-2 text-xs font-black">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-200 border border-emerald-800 text-emerald-950">🟩 Unikat = +1 pkt</span>
                <span className="px-2.5 py-0.5 rounded-full bg-red-200 border border-red-800 text-red-950">🟥 Zderzenie = 0 pkt</span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-200 border border-slate-600 text-slate-800">⬜ Odrzucone / Tabu = 0 pkt</span>
              </div>

              <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-4 items-stretch overflow-hidden">
                {renderCol(playerA, statA, deltaA, bonusNoteA, "#2563EB", "#EFF6FF", true)}
                {renderCol(playerB, statB, deltaB, bonusNoteB, "#DC2626", "#FEF2F2", false)}
              </div>
            </div>
          );
        })()}

        {room.phase === "BATTLE_RESULT" && (
          <div className="w-full max-w-[1540px] h-full game-panel rounded-3xl p-4 md:p-5 flex flex-col gap-3 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between border-b-2 border-amber-200 pb-2.5 flex-wrap gap-2">
              <div className="flex items-center gap-3 flex-wrap">
                <div>
                  <h2 className="text-2xl md:text-3xl font-display font-bold leading-tight">
                    WYNIKI BITWY WSZYSTKICH!
                  </h2>
                  <p className="text-xs font-bold text-amber-800">
                    Każda drużyna przesuwa pionek o liczbę wspólnych trafień (Meta = dokładne pkt).
                  </p>
                </div>
                <PromptMiniCard prompt={currentTurn.prompt} tileType={currentTurn.tileType} />
              </div>
              <span className="text-sm md:text-base font-black bg-amber-200 px-4 py-1.5 rounded-xl border-2 border-amber-900 flex items-center gap-2">
                <Gavel className="w-4 h-4 md:w-5 md:h-5" /> Sędzia:{" "}
                {playersObj[currentTurn.judgePlayerId]?.name || "Host"}
              </span>
            </div>

            {(() => {
              const results = currentTurn.battleResults || {};
              const entries = Object.entries(results);
              const activeBattleTid = currentTurn.activeBattleTeamId;
              const gridCols =
                entries.length <= 2
                  ? "grid-cols-1 md:grid-cols-2"
                  : entries.length <= 4
                  ? "grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3";

              return (
                <div className={`flex-1 min-h-0 overflow-y-auto p-1 grid ${gridCols} gap-3.5 content-start`}>
                  {entries.map(([tid, r]) => {
                    const teamPlayers =
                      toArray(r.players).length > 0
                        ? toArray(r.players)
                        : [
                            { name: r.playerAName, words: toArray(r.wordsA) },
                            { name: r.playerBName, words: toArray(r.wordsB) },
                          ];
                    const teamLimit = r.wordLimit || currentTurn.wordLimit || 6;
                    const pairs = toArray(r.matchedPairs);
                    const matchedSets = getMatchedIndexSets(pairs, teamPlayers.length);
                    const isFocused = activeBattleTid === tid;
                    const teamData = teamsObj[tid];

                    return (
                      <div
                        key={tid}
                        className={`p-3 rounded-2xl border-[3px] flex flex-col gap-2 transition-all duration-300 ${
                          isFocused
                            ? "border-amber-950 bg-amber-100 ring-4 ring-amber-400 scale-[1.015] shadow-[0_8px_0_#78350F]"
                            : "border-amber-950/75 bg-amber-50/90 shadow-[0_4px_0_#78350F]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 border-b-2 border-amber-200 pb-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamPhotoMedallion
                              photo={teamData?.photo}
                              pawnId={teamData?.pawnId}
                              teamId={tid}
                              color={r.color}
                              size="xs"
                            />
                            <span
                              className="px-3 py-0.5 rounded-xl text-white font-display font-bold text-base md:text-lg border-2 border-amber-950 truncate"
                              style={{ backgroundColor: r.color }}
                            >
                              {r.name}
                            </span>
                            {isFocused && (
                              <span className="text-[10px] font-black uppercase bg-amber-400 border border-amber-950 px-2 py-0.5 rounded-full shrink-0">
                                Sprawdzane
                              </span>
                            )}
                          </div>
                          <span className="text-xl md:text-2xl font-display font-bold text-amber-950 shrink-0">
                            +{pairs.length} PKT
                          </span>
                        </div>

                        <div
                          className={`grid gap-2 ${
                            teamPlayers.length >= 3 ? "grid-cols-3" : "grid-cols-2"
                          }`}
                        >
                          {teamPlayers.map((tp, pIdx) => {
                            const wArr = toArray(tp.words);
                            const mSet = matchedSets[pIdx] || new Set();
                            return (
                              <div key={pIdx} className="space-y-1 min-w-0">
                                <div className="text-xs font-black text-center uppercase text-amber-900 truncate">
                                  {tp.name}
                                </div>
                                {Array.from({ length: teamLimit }).map((_, i) => {
                                  const w = wArr[i];
                                  const isMatch = mSet.has(i);
                                  return (
                                    <div
                                      key={i}
                                      className={`px-2 py-0.5 rounded-lg border-2 text-xs font-bold flex items-center justify-between gap-1 ${
                                        isMatch
                                          ? "bg-emerald-200 border-emerald-700 text-emerald-950"
                                          : "bg-white border-amber-900/50"
                                      }`}
                                    >
                                      <span className="truncate">
                                        {i + 1}. {w || "—"}
                                      </span>
                                      {isMatch && (
                                        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {pairs.length === 0 ? (
                            <span className="text-xs font-bold text-amber-800">
                              Brak wspólnych trafień
                            </span>
                          ) : (
                            pairs.map((pair, idx) => (
                              <span
                                key={idx}
                                className="match-pop px-2 py-0.5 rounded-lg bg-white border-2 border-emerald-700 text-emerald-900 text-xs font-black"
                              >
                                {getPairDisplayLabel(pair)}
                                {pair.isTrio ? " · TRIO!" : ""}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* === EKRAN 4: WERYFIKACJA SŁÓW (OBSŁUGA 2 ORAZ 3 GRACZY!) === */}
        {room.phase === "JUDGE" && (
          <div className="w-full max-w-7xl h-full game-panel rounded-3xl p-4 md:p-5 flex flex-col gap-3 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between border-b-2 border-amber-200 pb-2.5 flex-wrap gap-2">
              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className="px-4 py-1.5 rounded-2xl text-white font-display font-bold text-xl md:text-2xl border-[3px] border-amber-950 flex items-center gap-2.5"
                  style={{ backgroundColor: activeTeam?.color || "#2563EB" }}
                >
                  {activeTeam && (
                    <TeamPhotoMedallion
                      photo={activeTeam.photo}
                      pawnId={activeTeam.pawnId}
                      teamId={currentTurn.teamId}
                      color={activeTeam.color}
                      size="xs"
                    />
                  )}
                  {activeTeamName}
                </span>
                <PromptMiniCard prompt={currentTurn.prompt} tileType={currentTurn.tileType} />
                {isHotTeam && currentTurn.tileType !== "BATTLE" && (
                  <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 border-2 border-amber-950 text-white text-xs font-black flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> W GAZIE!
                  </span>
                )}
                {isVaBanqueTurn && (
                  <span className="px-3 py-1 rounded-xl bg-yellow-300 border-2 border-amber-950 text-amber-950 text-xs font-black">
                    VA BANQUE: min. {currentTurn.vaBanqueTarget || 4} (+2 / -1)
                  </span>
                )}
              {currentTurn.isWarmup && (
                  <span className="px-3 py-1 rounded-xl bg-sky-200 border-2 border-sky-900 text-sky-950 text-xs font-black">
                    ROZGRZEWKA (bez ruchu)
                  </span>
                )}
              </div>
              <span className="text-sm md:text-base font-black bg-amber-200 px-4 py-1.5 rounded-xl border-2 border-amber-900 flex items-center gap-2">
                <Gavel className="w-4 h-4 md:w-5 md:h-5" /> Sędziuje:{" "}
                {playersObj[currentTurn.judgePlayerId]?.name || "Host"}
              </span>
            </div>

            {(() => {
              const activeIds = toArray(currentTurn.activePlayerIds);
              const teamCols =
                activeIds.length <= 1
                  ? [
                      {
                        name: playersObj[activeIds[0]]?.name || "Gracz 1",
                        avatarId: playersObj[activeIds[0]]?.avatarId,
                        words: toArray(playersObj[activeIds[0]]?.words),
                      },
                      {
                        name: "Bot (Test)",
                        avatarId: "robot",
                        words: toArray(currentTurn.soloMockWordsB),
                      },
                    ]
                  : activeIds.map((pid) => ({
                      name: playersObj[pid]?.name || "Gracz",
                      avatarId: playersObj[pid]?.avatarId,
                      words: toArray(playersObj[pid]?.words),
                    }));

              const isThreePlayers = teamCols.length >= 3;
              const limit = currentTurn.wordLimit || 5;
              const allPairs = toArray(currentTurn.matchedPairs);
              const visiblePairs = allPairs.slice(0, Math.max(0, revealedPairCount ?? allPairs.length));
              const pairs = visiblePairs;
              const matchedSets = getMatchedIndexSets(visiblePairs, teamCols.length);
              const forbidden =
                currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];
              const nearList = findNearMatches(
                teamCols.map((c) => c.words),
                allPairs,
                forbidden
              );
              const nearSets = Array.from({ length: teamCols.length }, () => new Set());
              nearList.forEach((n) => {
                nearSets[n.a.pIdx]?.add(n.a.wIdx);
                nearSets[n.b.pIdx]?.add(n.b.wIdx);
              });
              const isStairsGateTurn = currentTurn.tileType === "STAIRS_GATE";
              const mult = !isVaBanqueTurn && (currentTurn.tileType === "FAST" || !!currentTurn.globalDoublePoints) ? 2 : 1;
              const compactRow = limit > 6 || isThreePlayers;
              const guessesObj = currentTurn.guesses || {};
              const guessesList = Object.entries(guessesObj);
              const commentary = getRoundCommentary({
                count: pairs.length,
                seed: (stats.roundsPlayed || 0) + pairs.length * 3,
              });

              const renderPlayerCol = (col, pIdx, spanClass) => {
                const mSet = matchedSets[pIdx] || new Set();
                return (
                  <div
                    key={pIdx}
                    className={`${spanClass} bg-amber-50 border-[3px] border-amber-950 rounded-2xl p-3 flex flex-col min-h-0 overflow-hidden shadow-[0_4px_0_#78350F]`}
                  >
                    <h3 className="shrink-0 font-display font-bold text-lg md:text-xl mb-2 text-center truncate flex items-center justify-center gap-1.5">
                      <span>{getAvatarEmoji(col.avatarId)}</span>
                      <span className="truncate">{col.name}</span>
                    </h3>
                    <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
                      {Array.from({ length: limit }).map((_, i) => {
                        const w = col.words[i];
                        const isMatch = mSet.has(i);
                        const isForb = w && isWordForbidden(w, forbidden);
                        const isNear = !isMatch && !isForb && nearSets[pIdx]?.has(i);
                        return (
                          <div
                            key={i}
                            className={`px-3 ${
                              compactRow ? "py-1 text-sm md:text-base" : "py-1.5 text-base md:text-lg"
                            } rounded-xl border-2 font-bold flex items-center justify-between gap-2 transition-colors ${
                              isMatch
                                ? "bg-emerald-200 border-emerald-700 text-emerald-950"
                                : isForb
                                ? "bg-red-200 border-red-700 text-red-950 line-through"
                                : isNear
                                ? "bg-yellow-100 border-amber-500 text-amber-950"
                                : "bg-white border-amber-900/60"
                            }`}
                          >
                            <span className="truncate">
                              {i + 1}. {w || "—"}
                            </span>
                            {isMatch && <Check className="w-5 h-5 text-emerald-700 shrink-0" />}
                            {isNear && (
                              <span className="text-[10px] font-black text-amber-800 shrink-0">
                                ≈?
                              </span>
                            )}
                            {isForb && (
                              <span className="text-[10px] font-black no-underline shrink-0">
                                TABU
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              const scoreCard = (spanClass) => (
                <div
                  className={`${spanClass} flex flex-col items-center justify-center bg-amber-100 border-[3px] border-amber-950 rounded-2xl p-4 text-center gap-2 min-h-0 overflow-hidden shadow-[0_4px_0_#78350F]`}
                >
                  <div className="shrink-0 w-11 h-11 rounded-full bg-emerald-500 border-[3px] border-amber-950 flex items-center justify-center text-white shadow-[0_3px_0_#78350F]">
                    <Check className="w-6 h-6 stroke-[3]" />
                  </div>
                  <div className="space-y-1.5 w-full flex-1 min-h-0 overflow-y-auto flex flex-col justify-center">
                    {pairs.length === 0 ? (
                      <div className="text-sm font-bold text-amber-800">Brak wspólnych trafień</div>
                    ) : (
                      pairs.map((pair, idx) => (
                        <div
                          key={idx}
                          style={{ animationDelay: `${idx * 90}ms` }}
                          className="match-pop bg-white border-2 border-emerald-700 rounded-xl py-1 px-2.5 font-display font-bold text-sm md:text-base text-emerald-900 flex items-center justify-center gap-1.5 flex-wrap"
                        >
                          <span>{getPairDisplayLabel(pair)}</span>
                          {pair.isTrio && (
                            <span className="text-[10px] font-sans font-black bg-amber-300 text-amber-950 px-1.5 py-0.5 rounded-full border border-amber-900">
                              3/3 TRIO!
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                  <div className="shrink-0 text-[clamp(2.2rem,6.5vh,3.5rem)] leading-none font-display font-bold text-amber-950">
                    {isStairsGateTurn
                      ? pairs.length >= (currentTurn.stairsGateTarget || 5)
                        ? "🪜 SCHODY!"
                        : `${pairs.length * mult} PKT`
                      : isVaBanqueTurn
                      ? pairs.length >= (currentTurn.vaBanqueTarget || 4)
                        ? `+${pairs.length + 2} PKT`
                        : "-1 POLE"
                      : `${pairs.length * mult} PKT`}
                  </div>
                  {isStairsGateTurn && (
                    <span
                      className={`shrink-0 px-3 py-0.5 rounded-full border-2 text-xs font-black uppercase ${
                        pairs.length >= (currentTurn.stairsGateTarget || 5)
                          ? "bg-emerald-300 border-emerald-900 text-emerald-950"
                          : "bg-purple-200 border-purple-900 text-purple-950"
                      }`}
                    >
                      {pairs.length >= (currentTurn.stairsGateTarget || 5)
                        ? `Brama Schodów otwarta (${pairs.length}/5) → taras pod Koroną!`
                        : `Zabrakło do 5 trafień — idziecie dalej pętlą na Most`}
                    </span>
                  )}
                  {isVaBanqueTurn && (
                    <span
                      className={`shrink-0 px-3 py-0.5 rounded-full border-2 text-xs font-black uppercase ${
                        pairs.length >= (currentTurn.vaBanqueTarget || 4)
                          ? "bg-emerald-300 border-emerald-900 text-emerald-950"
                          : "bg-red-200 border-red-800 text-red-950"
                      }`}
                    >
                      {pairs.length >= (currentTurn.vaBanqueTarget || 4)
                        ? `Va Banque dowiezione! (${pairs.length}/${currentTurn.vaBanqueTarget || 4} +2 bonus)`
                        : `Brakuje do progu ${currentTurn.vaBanqueTarget || 4}!`}
                    </span>
                  )}
                  <div className="shrink-0 text-xs font-black text-amber-900 italic px-1">
                    „{commentary}”
                  </div>
                  {pairs.length >= 4 && (
                    <span className="shrink-0 px-3 py-0.5 rounded-full bg-amber-400 border-2 border-amber-950 text-xs font-black uppercase animate-bounce flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Czysta telepatia!
                    </span>
                  )}
                  {mult > 1 && (
                    <span className="shrink-0 text-xs font-black text-amber-800">
                      {currentTurn.globalDoublePoints ? "(Globalna Podwójna Stawka ×2!)" : "(Mnożnik x2 za Szybką Piłkę!)"}
                    </span>
                  )}
                </div>
              );

              return (
                <>
                  <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch overflow-hidden">
                    {isThreePlayers ? (
                      <>
                        {renderPlayerCol(teamCols[0], 0, "md:col-span-3")}
                        {renderPlayerCol(teamCols[1], 1, "md:col-span-3")}
                        {renderPlayerCol(teamCols[2], 2, "md:col-span-3")}
                        {scoreCard("md:col-span-3")}
                      </>
                    ) : (
                      <>
                        {renderPlayerCol(teamCols[0], 0, "md:col-span-4")}
                        {scoreCard("md:col-span-4")}
                        {renderPlayerCol(teamCols[1], 1, "md:col-span-4")}
                      </>
                    )}
                  </div>

                  {guessesList.length > 0 && (
                    <div className="shrink-0 flex flex-wrap items-center justify-center gap-2 text-xs font-bold bg-amber-100 px-3 py-1.5 rounded-xl border border-amber-400">
                      <span className="uppercase font-black text-amber-900">Typy widzów:</span>
                      {guessesList.map(([pid, bucket]) => {
                        const hit =
                          (bucket === "0-1" && pairs.length <= 1) ||
                          (bucket === "2-3" && pairs.length >= 2 && pairs.length <= 3) ||
                          (bucket === "4+" && pairs.length >= 4);
                        return (
                          <span
                            key={pid}
                            className={`px-2.5 py-0.5 rounded-lg border ${
                              hit ? "bg-emerald-300 border-emerald-800" : "bg-white border-amber-700"
                            }`}
                          >
                            {clairvoyantLeader?.id === pid ? "🔮 " : ""}{playersObj[pid]?.name}: {bucket} {hit ? "✓" : ""}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* === EKRAN 6: ZWYCIĘZCY + STATYSTYKI (Z MEDALIONEM ZDJĘCIA ZWYCIĘZCÓW!) === */}
        {room.phase === "FINISHED" && (
          <div className="w-full max-w-3xl max-h-full overflow-y-auto game-card-3d rounded-3xl p-5 md:p-6 text-center flex flex-col items-center gap-3.5">
            <div className="flex items-center gap-4">
              <Trophy className="w-16 h-16 md:w-20 md:h-20 text-amber-500 drop-shadow shrink-0" />
              {teamsObj[room.winnerTeamId] && (
                <TeamPhotoMedallion
                  photo={teamsObj[room.winnerTeamId]?.photo}
                  pawnId={teamsObj[room.winnerTeamId]?.pawnId}
                  teamId={room.winnerTeamId}
                  color={teamsObj[room.winnerTeamId]?.color}
                  size="lg"
                />
              )}
              {teamsObj[room.winnerTeamId]?.photo && (
                <div className="w-16 h-16 shrink-0">
                  <PawnVisual
                    pawnId={teamsObj[room.winnerTeamId]?.pawnId}
                    teamId={room.winnerTeamId}
                    color={teamsObj[room.winnerTeamId]?.color}
                  />
                </div>
              )}
            </div>
            <h1 className="text-3xl md:text-4xl font-display font-bold leading-tight">
              ZWYCIĘŻAJĄ:{" "}
              {getTeamDisplayName(room.winnerTeamId, teamsObj[room.winnerTeamId], playersObj)}!
            </h1>
            {room.lastMoveCommentary && (
              <p className="text-sm font-black text-amber-800 italic">„{room.lastMoveCommentary}”</p>
            )}

            {((seriesWins.blue || 0) > 0 || (seriesWins.red || 0) > 0 || isDuel) && (
              <div className="px-5 py-2 rounded-2xl bg-gradient-to-r from-blue-100 via-amber-100 to-red-100 border-[3px] border-amber-950 shadow-[0_4px_0_#78350F] flex items-center gap-3 font-display font-bold text-lg md:text-xl">
                <span>🏆 Wynik serii:</span>
                <span className="px-2.5 py-0.5 rounded-xl bg-blue-600 text-white">
                  {getTeamDisplayName("blue", teamsObj.blue, playersObj)}: {seriesWins.blue || 0}
                </span>
                <span>:</span>
                <span className="px-2.5 py-0.5 rounded-xl bg-red-600 text-white">
                  {getTeamDisplayName("red", teamsObj.red, playersObj)}: {seriesWins.red || 0}
                </span>
              </div>
            )}

            <div className="w-full space-y-1.5 text-left">
              {Object.entries(teamsObj)
                .sort((a, b) => (b[1].position || 0) - (a[1].position || 0))
                .map(([tid, t], idx) => (
                  <div
                    key={tid}
                    className="flex justify-between items-center bg-amber-50 border-2 border-amber-950 px-4 py-2 rounded-xl font-display font-bold text-base md:text-lg shadow-[0_3px_0_#78350F]"
                  >
                    <span className="flex items-center gap-2.5">
                      <TeamPhotoMedallion
                        photo={t.photo}
                        pawnId={t.pawnId}
                        teamId={tid}
                        color={t.color}
                        size="xs"
                      />
                      <span>
                        {idx + 1}. {getTeamDisplayName(tid, t, playersObj)}
                      </span>
                    </span>
                    <span>
                      Pole #{t.position || 0}
                    </span>
                  </div>
                ))}
            </div>

            <div className="w-full grid grid-cols-3 gap-2.5 text-center">
              <div className="bg-amber-100 border-2 border-amber-950 rounded-2xl p-2.5">
                <div className="text-[11px] font-black uppercase text-amber-800">Rozegrane rundy</div>
                <div className="text-2xl md:text-3xl font-display font-bold">
                  {stats.roundsPlayed || 0}
                </div>
              </div>
              <div className="bg-emerald-100 border-2 border-emerald-800 rounded-2xl p-2.5">
                <div className="text-[11px] font-black uppercase text-emerald-900">{isDuel ? "Ważne słowa" : "Łącznie trafień"}</div>
                <div className="text-2xl md:text-3xl font-display font-bold">
                  {stats.totalMatches || 0}
                </div>
              </div>
              <div className="bg-red-100 border-2 border-red-800 rounded-2xl p-2.5">
                <div className="text-[11px] font-black uppercase text-red-900">{isDuel ? "Przechwyty / Odrzuc." : "Alarmy anty-cheat"}</div>
                <div className="text-2xl md:text-3xl font-display font-bold">{isDuel ? `${stats.totalCollisions || 0} / ${stats.totalRejected || 0}` : totalAlerts}</div>
                {totalAlerts > 0 && topCheater && (
                  <div className="text-[10px] font-bold truncate">Lider: {topCheater.name}</div>
                )}
              </div>
            </div>

            {stats.bestRoundScore?.points > 0 && (
              <div className="text-xs md:text-sm font-black bg-amber-300 border-2 border-amber-950 rounded-xl px-4 py-1.5">
                Rekord rundy: {stats.bestRoundScore.teamName} — {stats.bestRoundScore.points} pkt
                {stats.bestRoundScore.promptLabel ? ` (${stats.bestRoundScore.promptLabel})` : ""}
              </div>
            )}

            <GalaAwardsGrid awards={endgameAwards} />

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={recapBusy}
                onClick={async () => {
                  setRecapBusy(true);
                  try {
                    await shareOrDownloadRecapCard(room, maxTileIdx, false);
                  } finally {
                    setRecapBusy(false);
                  }
                }}
                className="px-6 py-3 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-400 btn-3d font-display font-bold text-base md:text-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-5 h-5" />{" "}
                {recapBusy ? "Generuję grafikę…" : "Pobierz Kartę Wspomnień (PNG)"}
              </button>
            </div>

            <p className="text-xs md:text-sm font-bold text-amber-800">
              Host może rozpocząć rewanż tymi samymi składami na swoim telefonie!
            </p>
          </div>
        )}
      </main>

      {qrModalOpen && (
        <QrOverlayModal
          roomCode={roomCode}
          joinUrl={joinUrl}
          onClose={() => setQrModalOpen(false)}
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
    </StageBackdrop>
  );
}
