import React, { useEffect, useState } from "react";
import { ArrowRight, Sparkles, Eye, RefreshCw, Users, Crown, Lock, WifiOff } from "lucide-react";
import { TEAMS_META, AVATARS_CATALOG, getAvatarEmoji, getTeamDisplayName } from "../../gameData";
import { isPlayerCurrentlyOnline, FREE_PRO_PROMO } from "../../utils/storage";
import { vibrate } from "../../utils/sound";
import { GameLogo, MobileStageBackdrop, TeamPhotoMedallion, BuildBadge } from "../CommonUI";

export default function PhoneJoinView({
  roomCode,
  room,
  playersObj,
  nick,
  setNick,
  selectedAvatar,
  setSelectedAvatar,
  selectedTeam,
  setSelectedTeam,
  sessionNotice,
  onJoin,
  onJoinSpectator,
  authUser,
  isRealAdmin,
  onOpenAuth,
  onTakeOverPlayer,
  onChangeGameMode,
  onBackToStart,
}) {
  const teamsObj = room?.teams || {};
  const isLobby = room?.phase === "LOBBY" || room?.phase === "WELCOME";
  const isDuel = room?.settings?.gameMode === "duel_1v1";
  const maxPerTeam = isDuel ? 1 : 3;
  const visibleTeams = isDuel
    ? TEAMS_META.filter((t) => t.id === "blue" || t.id === "red")
    : TEAMS_META;

  // Odświeżaj zegar co 3 s, żeby status online/offline (po rozładowaniu baterii) aktualizował się na żywo
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 3000);
    return () => clearInterval(t);
  }, []);

  const existingPlayersList = Object.entries(playersObj || {}).map(([id, p]) => ({
    id,
    ...p,
    isOnline: isPlayerCurrentlyOnline(p, nowMs),
  }));
  const playingCount = existingPlayersList.filter((p) => p.role !== "spectator").length;
  const spectatorCount = existingPlayersList.filter((p) => p.role === "spectator").length;
  const offlinePlayers = existingPlayersList.filter((p) => !p.isOnline);
  const hasExistingPlayers = existingPlayersList.length > 0;

  // W Lobby domyślnie „Gracz”, w trakcie meczu domyślnie „Widz” (nigdy automatyczne przejmowanie!)
  const [tab, setTab] = useState(() => (isLobby ? "player" : "spectator"));

  // Jeśli w trakcie pobytu na ekranie gra wystartuje, przełącz z zakładki „Gracz” na „Widz”
  useEffect(() => {
    if (!isLobby && tab === "player") {
      setTab("spectator");
    }
  }, [isLobby, tab]);

  useEffect(() => {
    if (!isDuel || tab !== "player") return;
    const blueCnt = existingPlayersList.filter((p) => p.role !== "spectator" && p.team === "blue").length;
    const redCnt = existingPlayersList.filter((p) => p.role !== "spectator" && p.team === "red").length;
    if ((selectedTeam !== "blue" && selectedTeam !== "red") || (selectedTeam === "blue" && blueCnt >= 1 && redCnt === 0)) {
      setSelectedTeam("red");
    } else if (selectedTeam === "red" && redCnt >= 1 && blueCnt === 0) {
      setSelectedTeam("blue");
    }
  }, [isDuel, tab, selectedTeam, existingPlayersList.length]);

  function handleSubmit(e) {
    e.preventDefault();
    if (tab === "spectator") {
      onJoinSpectator(e);
    } else {
      onJoin(e);
    }
  }

  // Sortowanie w zakładce „Wróć do gry”: najpierw rozłączeni (do przejęcia), potem aktywni (zablokowani)
  const sortedForReconnect = [...existingPlayersList].sort((a, b) => {
    if (a.isOnline !== b.isOnline) return a.isOnline ? 1 : -1;
    return String(a.name || "").localeCompare(String(b.name || ""));
  });

  return (
    <MobileStageBackdrop className="min-h-screen justify-center p-3.5">
      <div className="game-card-3d rounded-3xl p-4 space-y-3.5 my-auto">
        <div className="flex flex-col items-center text-center gap-1.5">
          <GameLogo size="sm" />
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-200 border-2 border-amber-950 text-xs font-black flex-wrap justify-center">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" /> Pokój: {roomCode}
            <span className="px-1.5 py-0.5 rounded bg-white border border-amber-900/40 text-[10px]">
              {playingCount} {playingCount === 1 ? "gracz" : "graczy"}
              {spectatorCount > 0 ? ` · ${spectatorCount} widz.` : ""}
            </span>
            {!isLobby && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-300 border border-emerald-900 text-[10px]">
                GRA TRWA
              </span>
            )}
          </div>
          {isLobby && onChangeGameMode ? (
            <div className="w-full bg-amber-950 border-[3px] border-amber-300 rounded-2xl p-2 shadow-[0_4px_0_#451A03] space-y-1.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-200 text-center">
                TRYB GRY — KLIKNIJ, ABY ZMIENIĆ
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeGameMode("teams")}
                  className={`py-3 px-2 rounded-xl font-display font-bold text-sm border-2 transition ${
                    !isDuel
                      ? "bg-amber-400 text-amber-950 border-amber-950 shadow-[0_3px_0_#78350F]"
                      : "bg-white/10 text-amber-100 border-amber-200/30"
                  }`}
                >
                  👥 DRUŻYNY (4+)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeGameMode("duel_1v1")}
                  className={`py-3 px-2 rounded-xl font-display font-bold text-sm border-2 transition ${
                    isDuel
                      ? "bg-rose-500 text-white border-amber-200 shadow-[0_3px_0_#78350F]"
                      : "bg-white/10 text-amber-100 border-amber-200/30"
                  }`}
                >
                  ⚔️ 1v1 ZASŁONA
                </button>
              </div>
            </div>
          ) : (
            <div className={`px-3 py-1 rounded-full border-2 border-amber-950 text-[11px] font-black ${
              isDuel ? "bg-rose-200 text-amber-950" : "bg-sky-100 text-sky-950"
            }`}>
              {isDuel ? "⚔️ Tryb: 1v1 ZASŁONA I STRZAŁ (2 graczy)" : "👥 Tryb: DRUŻYNY (2–3 os. w drużynie)"}
            </div>
          )}
          {FREE_PRO_PROMO && (
            <div className="px-3 py-0.5 rounded-full bg-emerald-100 border border-emerald-700 text-emerald-950 text-[11px] font-black">
              🎉 Wersja PRO jest tymczasowo DARMOWA!
            </div>
          )}
        </div>

        {sessionNotice && (
          <div className="bg-orange-100 border-2 border-orange-600 text-orange-950 rounded-2xl px-3 py-2 text-xs font-bold text-center">
            {sessionNotice}
          </div>
        )}

        {/* Przełącznik trybu wejścia:
            - W Lobby: TYLKO 2 czyste zakładki (Gracz / Widz)
            - W trakcie gry: Widz / Wróć do gry (rozłączeni) */}
        {isLobby ? (
          <div className="grid grid-cols-2 gap-1.5 bg-amber-100 p-1 rounded-2xl border-2 border-amber-900/40">
            <button
              type="button"
              onClick={() => {
                vibrate(12);
                setTab("player");
              }}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                tab === "player"
                  ? "bg-amber-400 border-2 border-amber-950 shadow-[0_2px_0_#78350F]"
                  : "text-amber-900"
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Gracz
            </button>
            <button
              type="button"
              onClick={() => {
                vibrate(12);
                setTab("spectator");
              }}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                tab === "spectator"
                  ? "bg-sky-300 border-2 border-amber-950 shadow-[0_2px_0_#78350F]"
                  : "text-amber-900"
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Widz
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 bg-amber-100 p-1 rounded-2xl border-2 border-amber-900/40">
            <button
              type="button"
              onClick={() => {
                vibrate(12);
                setTab("spectator");
              }}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                tab === "spectator"
                  ? "bg-sky-300 border-2 border-amber-950 shadow-[0_2px_0_#78350F]"
                  : "text-amber-900"
              } ${!hasExistingPlayers ? "col-span-2" : ""}`}
            >
              <Eye className="w-3.5 h-3.5" /> Dołącz jako Widz
            </button>
            {hasExistingPlayers && (
              <button
                type="button"
                onClick={() => {
                  vibrate(12);
                  setTab("takeover");
                }}
                className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition ${
                  tab === "takeover"
                    ? "bg-emerald-300 border-2 border-amber-950 shadow-[0_2px_0_#78350F]"
                    : "text-amber-900"
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" /> Wróć do gry
                {offlinePlayers.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px]">
                    {offlinePlayers.length}
                  </span>
                )}
              </button>
            )}
          </div>
        )}

        {/* ZAKŁADKA: WRÓĆ DO GRY (TYLKO ROZŁĄCZENI GRACZE — AKTYWNYCH NIE DA SIĘ PODKRAŚĆ!) */}
        {tab === "takeover" ? (
          <div className="space-y-2.5">
            <div className="bg-amber-50 border-2 border-amber-900/35 rounded-2xl p-2.5 text-[11px] font-bold text-amber-900 text-center leading-snug">
              Przejąć można <b>wyłącznie rozłączonego gracza</b> (🔴). Jeśli padł Ci telefon,
              odczekaj ~15 sekund, aż pojawi się status „Rozłączony”.
            </div>

            {offlinePlayers.length === 0 && (
              <div className="bg-emerald-50 border-2 border-emerald-700/50 rounded-2xl p-3 text-center text-xs font-bold text-emerald-950 flex flex-col items-center gap-1">
                <span className="font-black">Wszyscy gracze ({existingPlayersList.length}) są obecnie aktywni!</span>
                <span className="text-[11px] opacity-85">
                  Nikt nie stracił połączenia. Możesz dołączyć jako <b>Widz</b>.
                </span>
              </div>
            )}

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
              {sortedForReconnect.map((p) => {
                const tMeta =
                  p.role === "spectator"
                    ? { name: "Widz", hex: "#0284C7", light: "#E0F2FE" }
                    : TEAMS_META.find((t) => t.id === p.team) || TEAMS_META[0];
                const locked = p.isOnline;

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      if (locked) return;
                      if (window.confirm(`Wrócić do gry jako „${p.name}”?`)) {
                        vibrate([18, 20, 18]);
                        onTakeOverPlayer(p.id);
                      }
                    }}
                    style={{ backgroundColor: tMeta.light }}
                    className={`w-full p-2.5 rounded-2xl border-2 border-amber-950 flex items-center justify-between gap-2 text-left transition ${
                      locked
                        ? "opacity-55 cursor-not-allowed"
                        : "shadow-[0_3px_0_#78350F] active:translate-y-0.5"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-xl leading-none">{getAvatarEmoji(p.avatarId)}</span>
                      <span className="min-w-0">
                        <span className="font-display font-bold text-base flex items-center gap-1 truncate">
                          {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                          {p.name}
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] font-black">
                          <span style={{ color: tMeta.hex }}>
                            {p.role === "spectator"
                              ? "Widownia"
                              : getTeamDisplayName(p.team, teamsObj[p.team], playersObj)}
                          </span>
                          <span>·</span>
                          {locked ? (
                            <span className="text-emerald-700">● Online</span>
                          ) : (
                            <span className="text-red-700 flex items-center gap-0.5">
                              <WifiOff className="w-3 h-3" /> Rozłączony
                            </span>
                          )}
                        </span>
                      </span>
                    </span>

                    {locked ? (
                      <span className="px-2.5 py-1 rounded-xl bg-white/70 border border-amber-900/40 text-[11px] font-black text-amber-900 flex items-center gap-1 shrink-0">
                        <Lock className="w-3 h-3" /> Gra
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-400 border-2 border-amber-950 text-xs font-black text-amber-950 shrink-0">
                        Wróć →
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {isLobby && (
              <button
                type="button"
                onClick={() => setTab("player")}
                className="w-full py-2 rounded-xl bg-amber-100 border-2 border-amber-900/50 text-xs font-black text-amber-950"
              >
                ← Wróć do tworzenia nowego gracza
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-amber-900 mb-1">
                Twoje imię / nick
              </label>
              <input
                type="text"
                maxLength={14}
                required
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                placeholder="np. Grzesiek"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white border-[3px] border-amber-950 font-bold text-base focus:outline-none focus:bg-amber-50"
              />
            </div>

            {/* Wybór awatara (16 ikon) */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-amber-900 mb-1">
                Twój awatar
              </label>
              <div className="grid grid-cols-8 gap-1 bg-amber-50 p-1.5 rounded-2xl border-2 border-amber-900/35">
                {AVATARS_CATALOG.map((av) => {
                  const isSel = selectedAvatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        vibrate(10);
                        setSelectedAvatar(av.id);
                      }}
                      title={av.label}
                      className={`aspect-square rounded-xl flex items-center justify-center text-lg transition ${
                        isSel
                          ? "bg-amber-400 border-2 border-amber-950 scale-110 shadow-[0_2px_0_#78350F]"
                          : "bg-white/80 border border-amber-900/20"
                      }`}
                    >
                      {av.emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wybór drużyny (2-3 osobowe!) albo info o Trybie Widza */}
            {tab === "player" ? (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-black uppercase tracking-wider text-amber-900">
                    Wybierz drużynę
                  </label>
                  {isLobby && onChangeGameMode ? (
                    <div className="inline-flex rounded-lg bg-amber-100 border border-amber-950 p-0.5 text-[10px] font-black">
                      <button
                        type="button"
                        onClick={() => onChangeGameMode("teams")}
                        className={`px-2 py-0.5 rounded-md ${!isDuel ? "bg-amber-400 text-amber-950" : "text-amber-900/75"}`}
                      >
                        Drużyny
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeGameMode("duel_1v1")}
                        className={`px-2 py-0.5 rounded-md ${isDuel ? "bg-rose-500 text-white" : "text-amber-900/75"}`}
                      >
                        ⚔️ 1v1
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] font-black text-amber-700">{isDuel ? "1v1 (1 os. na kolor)" : "2–3 os. w drużynie"}</span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {visibleTeams.map((t) => {
                    const cnt = Object.values(playersObj).filter(
                      (p) => p && p.role !== "spectator" && p.team === t.id
                    ).length;
                    const full = cnt >= maxPerTeam;
                    const active = selectedTeam === t.id;
                    const teamData = teamsObj[t.id];
                    const previewPawn = teamData?.pawnId || t.defaultPawnId;
                    return (
                      <button
                        type="button"
                        key={t.id}
                        disabled={full}
                        onClick={() => {
                          vibrate(14);
                          setSelectedTeam(t.id);
                        }}
                        style={{ backgroundColor: active ? t.hex : t.light }}
                        className={`p-2 rounded-2xl border-[3px] border-amber-950 font-display font-bold text-sm flex items-center justify-between gap-1 transition ${
                          active
                            ? "text-white shadow-[0_4px_0_#78350F] -translate-y-0.5"
                            : "text-amber-950"
                        } ${full ? "opacity-40" : ""}`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <TeamPhotoMedallion
                            photo={teamData?.photo}
                            pawnId={previewPawn}
                            teamId={t.id}
                            color={t.hex}
                            size="xs"
                          />
                          <span className="truncate">
                            {teamData?.customName?.trim() || t.name}
                            {t.id === "blue" && " ⚖"}
                          </span>
                        </span>
                        <span
                          className={`font-sans text-[11px] font-black px-1.5 py-0.5 rounded-full ${
                            active ? "bg-black/25 text-white" : "bg-white/85 text-amber-950"
                          }`}
                        >
                          {cnt}/{maxPerTeam}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-sky-100 border-2 border-sky-800 rounded-2xl p-3 text-xs font-bold text-sky-950 space-y-1">
                <div className="font-black text-sm flex items-center gap-1.5">
                  <Eye className="w-4 h-4" /> Tryb Widza (Widownia)
                </div>
                <p>
                  Nie zajmujesz miejsca w drużynach! Możesz dodawać tajne hasła w Lobby, obstawiać
                  wyniki rund (🔮 Jasnowidz) i rzucać reakcje emoji na ekran TV.
                </p>
              </div>
            )}

            {tab === "player" && (
              <p className="text-[11px] font-bold text-amber-900 bg-blue-50 border border-blue-300 rounded-xl px-2.5 py-1.5 text-center leading-snug">
                {isDuel
                  ? "⚖ Gracz Niebieski jest Sędzią (zaznacza sporne słowa po rundzie)."
                  : "⚖ Sędzią jest zawsze gracz Niebieski (każdy widzi na TV, co klika)."}
              </p>
            )}

            <button
              type="submit"
              className={`w-full py-3.5 rounded-2xl btn-3d font-display font-bold text-xl flex items-center justify-center gap-2 ${
                tab === "spectator"
                  ? "bg-gradient-to-b from-sky-300 to-sky-400"
                  : "bg-gradient-to-b from-amber-300 to-amber-400"
              }`}
            >
              {tab === "spectator" ? "DOŁĄCZ JAKO WIDZ" : "DOŁĄCZ DO GRY"}{" "}
              <ArrowRight className="w-5 h-5" />
            </button>

            {/* W Lobby pokaż dyskretny link „Wróć na swoje miejsce” TYLKO jeśli ktoś realnie się rozłączył */}
            {isLobby && offlinePlayers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  vibrate(12);
                  setTab("takeover");
                }}
                className="w-full py-2 rounded-xl bg-amber-50 border-2 border-amber-900/35 text-xs font-black text-amber-900 flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Rozłączyło Cię? Wróć na swoje miejsce (
                {offlinePlayers.length})
              </button>
            )}
          </form>
        )}

        {onOpenAuth && (
          <button
            type="button"
            onClick={onOpenAuth}
            className={`w-full py-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 underline ${
              isRealAdmin
                ? "text-emerald-900 bg-emerald-100/80 border border-emerald-600/60 no-underline"
                : "text-amber-900/80"
            }`}
          >
            {isRealAdmin ? (
              <>
                <Crown className="w-3.5 h-3.5 text-amber-600" /> Admin zalogowany — odblokujesz PRO dla pokoju!
              </>
            ) : authUser ? (
              <>
                <Lock className="w-3 h-3" /> Konto: {authUser.email}
              </>
            ) : (
              <>
                <Lock className="w-3 h-3" /> {FREE_PRO_PROMO ? "Zaloguj się (konto Admina)" : "Zaloguj (Admin / PRO odblokuje wszystko dla pokoju)"}
              </>
            )}
          </button>
        )}

        {onBackToStart && (
          <button
            type="button"
            onClick={onBackToStart}
            className="w-full text-xs font-bold text-amber-900/80 underline"
          >
            Wróć i wpisz inny kod
          </button>
        )}
      </div>
      <BuildBadge />
    </MobileStageBackdrop>
  );
}
