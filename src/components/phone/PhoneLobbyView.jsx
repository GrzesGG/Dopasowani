import React, { useRef, useState } from "react";
import { ref, update } from "firebase/database";
import {
  Play,
  LogOut,
  Lock,
  Clock,
  Sparkles,
  Camera,
  Image as ImageIcon,
  Trash2,
  Plus,
  MessageSquarePlus,
  Users,
  X,
  Eye,
  Flame,
  Smartphone,
  Crown,
  Map as MapIcon,
} from "lucide-react";
import { db } from "../../firebase";
import {
  PAWNS_CATALOG,
  MAPS_CATALOG,
  PROMPT_PACKS_CATALOG,
  toArray,
  getAvatarEmoji,
  getTeamMeta,
} from "../../gameData";
import { compressTeamPhoto } from "../../utils/imageCompress";
import { FREE_PRO_PROMO } from "../../utils/storage";
import { vibrate } from "../../utils/sound";
import { PawnVisual, TeamPhotoMedallion } from "../CommonUI";

export default function PhoneLobbyView({
  room,
  roomCode,
  playerId,
  playersObj,
  me,
  myTeamMeta,
  myTeamData,
  isRealAdmin,
  roomHasPro,
  playerHasPro,
  authUser,
  isDuel = false,
  seriesWins = {},
  onResetSeries,
  onChangeGameMode,
  onChangeMap,
  onToggleBetaPro,
  onOpenPro,
  onStartMatch,
  onKickPlayer,
  onLeaveRoom,
  onOpenAuth,
}) {
  const isSpectator = me.role === "spectator";
  const currentPawnId = myTeamData?.pawnId || myTeamMeta?.defaultPawnId || "klasyczny";
  const selectedMapId = room.settings?.selectedMapId || "klasyczna";

  const [teamNameDraft, setTeamNameDraft] = useState(myTeamData?.customName || "");
  const [teamNameSaved, setTeamNameSaved] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [customWordInput, setCustomWordInput] = useState("");
  const [packInfo, setPackInfo] = useState("");

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const allCustomPrompts = toArray(room.customPrompts);
  const myCustomPrompts = allCustomPrompts.filter((cp) => cp.authorId === playerId);
  const allPlayersList = Object.entries(playersObj || {}).map(([id, p]) => ({ id, ...p }));

  const freePawns = PAWNS_CATALOG.filter((p) => !p.premium && !p.privateOwnerOnly);
  const proPawns = PAWNS_CATALOG.filter((p) => p.premium && !p.privateOwnerOnly);
  // Prywatne pionki ze zdjęć (Shar-Pei, Nasz Duet) — renderowane WYŁĄCZNIE dla właściciela konta Admina!
  const privatePawns = isRealAdmin ? PAWNS_CATALOG.filter((p) => p.privateOwnerOnly) : [];

  function handlePickPawn(pawnDef) {
    if (pawnDef.privateOwnerOnly && !isRealAdmin) return;
    if (pawnDef.premium && !roomHasPro) {
      vibrate([25, 25]);
      onOpenPro?.();
      return;
    }
    vibrate(14);
    update(ref(db, `rooms/${roomCode}/teams/${me.team}`), { pawnId: pawnDef.id }).catch(() => {});
  }

  function saveTeamName(e) {
    e?.preventDefault();
    vibrate(14);
    update(ref(db, `rooms/${roomCode}/teams/${me.team}`), {
      customName: teamNameDraft.trim(),
    }).catch(() => {});
    setTeamNameSaved(true);
    setTimeout(() => setTeamNameSaved(false), 1600);
  }

  async function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      const dataUrl = await compressTeamPhoto(file, 180);
      await update(ref(db, `rooms/${roomCode}/teams/${me.team}`), {
        photo: dataUrl,
        photoUpdatedAt: Date.now(),
      });
      vibrate([20, 30, 20]);
    } catch (err) {
      setPhotoError(err?.message || "Nie udało się wgrać zdjęcia.");
    } finally {
      setPhotoBusy(false);
    }
  }

  function removeTeamPhoto() {
    vibrate(12);
    update(ref(db, `rooms/${roomCode}/teams/${me.team}`), {
      photo: null,
      photoUpdatedAt: null,
    }).catch(() => {});
  }

  function addCustomPrompt(e) {
    e.preventDefault();
    const clean = customWordInput.trim();
    if (!clean || myCustomPrompts.length >= 2) return;
    vibrate(15);
    const id = `cp_${playerId}_${Date.now()}`;
    update(ref(db, `rooms/${roomCode}/customPrompts`), {
      [id]: {
        id,
        text: clean.toUpperCase(),
        authorId: playerId,
        authorName: me.name,
        createdAt: Date.now(),
      },
    }).catch(() => {});
    setCustomWordInput("");
  }

  function removeCustomPrompt(cpId) {
    vibrate(10);
    update(ref(db, `rooms/${roomCode}/customPrompts`), { [cpId]: null }).catch(() => {});
  }

  return (
    <div className="game-card-3d rounded-3xl p-4 space-y-3.5 my-auto">
      <div className="text-center space-y-0.5">
        <div
          className={`inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
            isSpectator
              ? "text-sky-950 bg-sky-100 border-sky-700"
              : "text-emerald-900 bg-emerald-100 border-emerald-700"
          }`}
        >
          {isSpectator ? <Eye className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
          {isSpectator ? "Jesteś na Widowni!" : "Jesteś w Lobby"}
        </div>
        <h2 className="text-2xl font-display font-bold">
          {isSpectator ? "Szykuj się na show!" : isDuel ? "Pojedynek 1v1 (Unikat)" : "Przygotujcie drużynę!"}
        </h2>
      </div>

      {/* PRZEŁĄCZNIK TRYBU GRY (najważniejszy wybór na samej górze — maksymalnie prosto!) */}
      {me.isHost ? (
        <div className="bg-amber-50 border-2 border-amber-950 rounded-2xl p-2 space-y-2 shadow-[0_3px_0_#78350F]">
          <div className="text-[11px] font-black uppercase tracking-wider text-amber-900 text-center">
            Wybierz tryb gry
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onChangeGameMode?.("teams")}
              className={`py-2 px-2 rounded-xl border-2 text-xs font-black transition ${
                !isDuel
                  ? "bg-amber-400 border-amber-950 shadow-[0_2px_0_#78350F]"
                  : "bg-white border-amber-900/35 text-amber-900/80"
              }`}
            >
              👥 Drużyny (4+ os.)
            </button>
            <button
              type="button"
              onClick={() => onChangeGameMode?.("duel_1v1")}
              className={`py-2 px-2 rounded-xl border-2 text-xs font-black transition ${
                isDuel
                  ? "bg-rose-400 text-white border-amber-950 shadow-[0_2px_0_#78350F]"
                  : "bg-white border-amber-900/35 text-amber-900/80"
              }`}
            >
              ⚔️ 1v1 Unikat (2 os.)
            </button>
          </div>
          <p className="text-[11px] font-bold text-amber-900 text-center leading-snug">
            {isDuel
              ? "Obaj piszecie naraz! Takie samo słowo = 0 pkt. Każdy idzie o tyle pól, ile zdobędzie unikatów (mapa Klasyczna 1v1)."
              : "Wspólne słowa drużyny = +1 pkt. Dobierzcie się po 2–3 osoby."}
          </p>
        </div>
      ) : (
        <div className={`rounded-2xl border-2 border-amber-950 px-3 py-2 text-center text-xs font-black ${
          isDuel ? "bg-rose-100 text-amber-950" : "bg-sky-100 text-sky-950"
        }`}>
          {isDuel
            ? "⚔️ Tryb: POJEDYNEK 1v1 — pisz INACZEJ niż rywal!"
            : "👥 Tryb: DRUŻYNY — szukacie wspólnych słów!"}
        </div>
      )}

      {/* Prosta ściąga kto sędziuje + wynik serii */}
      {!isSpectator && (
        <div className="bg-blue-50 border-2 border-blue-700/50 rounded-2xl px-3 py-2 text-[11px] font-bold text-blue-950 flex items-center justify-between gap-2">
          <span>
            {me.team === "blue"
              ? "⚖ Jesteś Sędzią — po rundzie zatwierdzasz sporne słowa."
              : "⚖ Sędzia: gracz Niebieski (zatwierdza wynik po rundzie)."}
          </span>
          {((seriesWins.blue || 0) > 0 || (seriesWins.red || 0) > 0) && (
            <span className="px-2 py-0.5 rounded-lg bg-white border border-blue-900 font-black shrink-0">
              {seriesWins.blue || 0}:{seriesWins.red || 0}
            </span>
          )}
        </div>
      )}

      {/* Baner Dopasowani PRO */}
      {!isDuel && (
      <button
        type="button"
        onClick={onOpenPro}
        className={`w-full py-2 px-3 rounded-2xl border-2 border-amber-950 shadow-[0_3px_0_#78350F] flex items-center justify-between gap-2 text-xs font-black text-amber-950 ${
          FREE_PRO_PROMO
            ? "bg-gradient-to-r from-emerald-200 via-yellow-200 to-purple-200"
            : "bg-gradient-to-r from-amber-300 via-yellow-200 to-purple-200"
        }`}
      >
        <span className="flex items-center gap-1.5 text-left leading-tight">
          <Crown className="w-4 h-4 text-purple-800 shrink-0" />
          {FREE_PRO_PROMO
            ? "🎉 Wersja PRO jest tymczasowo DARMOWA! (Zamek + 6 pionków ✓)"
            : roomHasPro
            ? playerHasPro
              ? "Dopasowani PRO — AKTYWNE (dla całego pokoju ✓)"
              : "PRO aktywne w pokoju! (Zamek + 6 pionków ✓)"
            : "Dopasowani PRO — Zamek, 6 pionków, 18+"}
        </span>
        <span className="px-2 py-0.5 rounded-lg bg-white/95 border border-amber-900 text-[10px] shrink-0">
          {FREE_PRO_PROMO ? "0 zł · BETA" : roomHasPro ? "Szczegóły" : "9 zł / 34 zł"}
        </span>
      </button>
      )}

      {/* PERSONALIZACJA DRUŻYNY */}
      {!isSpectator && myTeamMeta && (
        <div className="space-y-3">
          {/* Wspólne selfie drużyny */}
          <div className="bg-amber-50/95 border-2 border-amber-900/45 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" /> Zdjęcie drużyny (opcjonalnie)
              </span>
              <span className="text-[10px] font-bold text-amber-700">Znika z pokojem</span>
            </div>

            <div className="flex items-center gap-3">
              <TeamPhotoMedallion
                photo={myTeamData?.photo}
                pawnId={currentPawnId}
                teamId={me.team}
                color={myTeamMeta.hex}
                size="lg"
              />
              <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handlePhotoSelected}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelected}
                  className="hidden"
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex-1 py-2 px-2 rounded-xl bg-amber-400 btn-3d-sm font-black text-xs flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5" /> {photoBusy ? "…" : "Selfie"}
                  </button>
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex-1 py-2 px-2 rounded-xl bg-white btn-3d-sm font-black text-xs flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Galeria
                  </button>
                </div>
                {myTeamData?.photo && (
                  <button
                    type="button"
                    onClick={removeTeamPhoto}
                    className="text-[11px] font-bold text-red-700 flex items-center gap-1 self-start underline"
                  >
                    <Trash2 className="w-3 h-3" /> Usuń zdjęcie
                  </button>
                )}
              </div>
            </div>
            {photoError && (
              <div className="text-[11px] font-black text-red-700 bg-red-100 rounded-lg px-2 py-1">
                {photoError}
              </div>
            )}
          </div>

          {/* Własna nazwa drużyny */}
          <form onSubmit={saveTeamName} className="flex gap-1.5">
            <input
              type="text"
              maxLength={22}
              value={teamNameDraft}
              onChange={(e) => setTeamNameDraft(e.target.value)}
              placeholder={`Nazwa drużyny (domyślnie imiona)`}
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-amber-950 font-bold text-xs focus:outline-none focus:bg-amber-50"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-emerald-300 btn-3d-sm font-black text-xs shrink-0"
            >
              {teamNameSaved ? "Zapisano ✓" : "Zapisz"}
            </button>
          </form>

          {/* === PRYWATNE PIONKI (TYLKO KONTO WŁAŚCICIELA!) === */}
          {privatePawns.length > 0 && (
            <div className="bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 border-2 border-amber-950 rounded-2xl p-2.5 space-y-1.5 shadow-[0_3px_0_#78350F]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-950 flex items-center gap-1">
                  ⭐ Moje prywatne pionki (tylko Ty!)
                </span>
                <span className="text-[9px] font-black bg-amber-950 text-amber-200 px-1.5 py-0.5 rounded-full">
                  KONTO ADMINA
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {privatePawns.map((p) => {
                  const active = currentPawnId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePickPawn(p)}
                      className={`p-2 rounded-xl border-2 flex items-center gap-2 transition ${
                        active
                          ? "bg-amber-400 border-amber-950 shadow-[0_3px_0_#78350F] -translate-y-0.5"
                          : "bg-white border-amber-900/50"
                      }`}
                    >
                      <div className="w-11 h-11 shrink-0">
                        <PawnVisual
                          pawnId={p.id}
                          teamId={me.team}
                          color={myTeamMeta.hex}
                          showTeamRing
                          name={p.name}
                        />
                      </div>
                      <div className="text-left min-w-0">
                        <div className="text-xs font-black leading-tight truncate">{p.name}</div>
                        <div className="text-[9px] font-bold text-amber-800">Unikalny 3D</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* === 6 DARMOWYCH PIONKÓW === */}
          <div className="bg-amber-50/90 border-2 border-amber-900/45 rounded-2xl p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-900">
                Pionki Darmowe ({myTeamMeta.name})
              </span>
              <span className="text-[10px] font-black text-amber-700">6 wzorów</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {freePawns.map((p) => {
                const active = currentPawnId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePickPawn(p)}
                    className={`p-1.5 rounded-xl border-2 flex flex-col items-center gap-0.5 transition ${
                      active
                        ? "bg-amber-300 border-amber-950 shadow-[0_3px_0_#78350F] -translate-y-0.5"
                        : "bg-white border-amber-900/35"
                    }`}
                  >
                    <div className="w-10 h-10">
                      <PawnVisual
                        pawnId={p.id}
                        teamId={me.team}
                        color={myTeamMeta.hex}
                        filter={myTeamMeta.filter}
                        name={p.name}
                      />
                    </div>
                    <span className="text-[10px] font-black leading-none truncate max-w-full">
                      {p.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* === 6 EKSKLUZYWNYCH PIONKÓW PRO (odblokowane dla wszystkich, gdy ktokolwiek w pokoju ma PRO!) === */}
          <div className="bg-purple-50/90 border-2 border-purple-900/45 rounded-2xl p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-purple-950 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-purple-700" /> Pionki PRO (pełny kolor 3D)
              </span>
              <span className="text-[10px] font-black text-purple-800">
                {FREE_PRO_PROMO ? "Tymczasowo darmowe ✓" : roomHasPro ? (playerHasPro ? "Odblokowane (Ty ✓)" : "Odblokowane w pokoju ✓") : "Gdy 1 gracz ma PRO"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {proPawns.map((p) => {
                const active = currentPawnId === p.id;
                const locked = !roomHasPro;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePickPawn(p)}
                    className={`relative p-1.5 rounded-xl border-2 flex flex-col items-center gap-0.5 transition ${
                      active
                        ? "bg-purple-300 border-amber-950 shadow-[0_3px_0_#451A03] -translate-y-0.5"
                        : locked
                        ? "bg-white/65 border-purple-300 opacity-75"
                        : "bg-white border-purple-800/50"
                    }`}
                  >
                    {locked && (
                      <span className="absolute top-1 right-1 px-1 py-0.2 rounded bg-purple-700 text-white text-[8px] font-black flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5" /> PRO
                      </span>
                    )}
                    <div className={`w-10 h-10 ${locked ? "grayscale-[35%]" : ""}`}>
                      <PawnVisual
                        pawnId={p.id}
                        teamId={me.team}
                        color={myTeamMeta.hex}
                        showTeamRing
                        name={p.name}
                      />
                    </div>
                    <span className="text-[10px] font-black leading-none truncate max-w-full">
                      {p.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* WŁASNE TAJNE HASŁA (w 1v1 ukryte, żeby nie przytłaczać) */}
      {!isDuel && (
      <div className="bg-purple-50/90 border-2 border-purple-900/45 rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-purple-950 flex items-center gap-1">
            <MessageSquarePlus className="w-3.5 h-3.5" /> Tajne hasła na tę grę ({myCustomPrompts.length}/2)
          </span>
          <span className="text-[10px] font-black text-purple-800">
            W puli: {allCustomPrompts.length}
          </span>
        </div>
        <p className="text-[11px] font-bold text-purple-900/80 leading-snug">
          Wrzuć ksywkę znajomego lub lokalny żart — istnieje tylko w tej partii!
        </p>

        {myCustomPrompts.length < 2 && (
          <form onSubmit={addCustomPrompt} className="flex gap-1.5">
            <input
              type="text"
              maxLength={24}
              value={customWordInput}
              onChange={(e) => setCustomWordInput(e.target.value)}
              placeholder="Wpisz tajne hasło…"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-purple-900 font-bold text-xs focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customWordInput.trim()}
              className="px-3 py-2 rounded-xl bg-purple-400 text-white btn-3d-sm font-black text-xs flex items-center gap-1 disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Dodaj
            </button>
          </form>
        )}

        {myCustomPrompts.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {myCustomPrompts.map((cp) => (
              <span
                key={cp.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border-2 border-purple-800 text-purple-950 text-xs font-black"
              >
                <span>{cp.text}</span>
                <button
                  type="button"
                  onClick={() => removeCustomPrompt(cp.id)}
                  className="text-red-600 hover:bg-red-100 rounded p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      )}

      {/* USTAWIENIA HOSTA: WYBÓR PLANSZY + PACZEK + CZASU + KICK */}
      {me.isHost && (
        <div className="space-y-3 pt-2 border-t-2 border-amber-200">
          {!isDuel && (
          <>
          {/* Wybór mapy (Klasyczna Free / Zamek Tajemnic PRO / 3 Wkrótce!) */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1">
              <MapIcon className="w-3.5 h-3.5" /> Wybierz planszę (grajecie wszyscy!)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {MAPS_CATALOG.filter((m) => m.playable !== false).map((m) => {
                const locked = m.premium && !roomHasPro;
                const active = selectedMapId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (locked) {
                        onOpenPro?.();
                        return;
                      }
                      onChangeMap?.(m.id);
                    }}
                    className={`p-2.5 rounded-2xl border-2 text-left flex items-center justify-between gap-2 transition ${
                      active
                        ? "bg-amber-300 border-amber-950 shadow-[0_3px_0_#78350F]"
                        : locked
                        ? "bg-purple-50 border-purple-400"
                        : "bg-white border-amber-900/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm leading-tight flex items-center gap-1.5">
                        <span>{m.premium ? (locked ? "🔒" : "👑") : "🌿"}</span>
                        <span>{m.name}</span>
                        {m.premium && (
                          <span className="px-1.5 py-0.2 rounded bg-purple-700 text-white text-[9px] font-sans font-black">
                            PRO
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-bold text-amber-900/80 truncate">{m.subtitle}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-white border border-amber-900 text-[10px] font-black shrink-0">
                      {active ? "Wybrana ✓" : locked ? "Odblokuj" : "Wybierz"}
                    </span>
                  </button>
                );
              })}
              <div className="grid grid-cols-3 gap-1">
                {MAPS_CATALOG.filter((m) => m.playable === false).map((m) => (
                  <div
                    key={m.id}
                    className="px-2 py-1.5 rounded-xl bg-purple-50/70 border border-dashed border-purple-400 text-center"
                  >
                    <div className="text-[10px] font-black text-purple-950 truncate">{m.name}</div>
                    <div className="text-[9px] font-bold text-purple-700">Wkrótce</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Paczki haseł (podgląd pod Paczkę 2) */}
          <div className="space-y-1">
            <div className="text-[11px] font-black uppercase tracking-wider text-amber-900">
              Paczka haseł
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {PROMPT_PACKS_CATALOG.map((pk) => (
                <button
                  key={pk.id}
                  type="button"
                  onClick={() => {
                    vibrate(10);
                    setPackInfo(
                      pk.ready
                        ? "Aktywna baza: 400 słów, 40 Tabu i 96 obrazków."
                        : `Paczka „${pk.name}” wejdzie w kolejnej aktualizacji (Paczka 2)!`
                    );
                  }}
                  className={`p-1.5 rounded-xl border-2 text-center text-[10px] font-black ${
                    pk.ready
                      ? "bg-emerald-100 border-emerald-700 text-emerald-950"
                      : "bg-purple-50 border-purple-300 text-purple-900"
                  }`}
                >
                  {pk.ready ? "✓ " : "⏳ "}{pk.name}
                </button>
              ))}
            </div>
            {packInfo && (
              <div className="text-[10px] font-bold text-amber-900 bg-amber-100 rounded-lg px-2 py-1 text-center">
                {packInfo}
              </div>
            )}
          </div>

          </>
          )}

          {isDuel && (
            <div className="px-3 py-2 rounded-xl bg-amber-100 border border-amber-400 text-[11px] font-bold text-amber-950">
              🗺️ Mapa: <b>Klasyczna 1v1</b> (28 pól — bez Bitwy i Cofania, limity 4–6 słów).
            </div>
          )}

          <div>
            <div className="text-[11px] font-black uppercase tracking-wider text-amber-900 mb-1.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Czas na rundę
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[30, 40, 50].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    vibrate(14);
                    update(ref(db, `rooms/${roomCode}/settings`), { roundTimeSec: sec });
                  }}
                  className={`py-2 rounded-xl btn-3d-sm font-black text-sm ${
                    (room.settings?.roundTimeSec || 40) === sec ? "bg-amber-400" : "bg-white"
                  }`}
                >
                  {sec} sek
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            {!isDuel && (
            <label className="flex items-center justify-between gap-2 bg-sky-50 px-3 py-2 rounded-xl border-2 border-sky-800/40 cursor-pointer">
              <span className="text-xs font-black flex items-center gap-1.5 text-sky-950">
                <Flame className="w-4 h-4 text-sky-700 shrink-0" /> 1. runda na rozgrzewkę (bez ruchu)
              </span>
              <input
                type="checkbox"
                checked={!!room.settings?.warmupRound}
                onChange={(e) => {
                  vibrate(12);
                  update(ref(db, `rooms/${roomCode}/settings`), { warmupRound: e.target.checked });
                }}
                className="w-5 h-5 accent-sky-600 shrink-0"
              />
            </label>
            )}

            <label className="flex items-center justify-between gap-2 bg-emerald-50 px-3 py-2 rounded-xl border-2 border-emerald-800/40 cursor-pointer">
              <span className="text-xs font-black flex items-center gap-1.5 text-emerald-950">
                <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" /> Pokaż hasło też na telefonach
              </span>
              <input
                type="checkbox"
                checked={!!room.settings?.showPromptOnPhones}
                onChange={(e) => {
                  vibrate(12);
                  update(ref(db, `rooms/${roomCode}/settings`), {
                    showPromptOnPhones: e.target.checked,
                  });
                }}
                className="w-5 h-5 accent-emerald-600 shrink-0"
              />
            </label>

            {isRealAdmin && (
              <>
                <label className="flex items-center justify-between gap-2 bg-purple-100 px-3 py-2 rounded-xl border-2 border-purple-900 cursor-pointer">
                  <span className="text-xs font-black text-purple-950">
                    Wymuś Beta PRO (nawet bez konta PRO w pokoju)
                  </span>
                  <input
                    type="checkbox"
                    checked={!!room.settings?.betaProDemo}
                    onChange={(e) => onToggleBetaPro?.(e.target.checked)}
                    className="w-5 h-5 accent-purple-700 shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 bg-amber-100 px-3 py-2 rounded-xl border-2 border-amber-900 cursor-pointer">
                  <span className="text-xs font-black">Tryb testowy Admina (1 os. w drużynie)</span>
                  <input
                    type="checkbox"
                    checked={!!room.settings?.testSoloMode}
                    onChange={(e) =>
                      update(ref(db, `rooms/${roomCode}/settings`), { testSoloMode: e.target.checked })
                    }
                    className="w-5 h-5 accent-amber-600 shrink-0"
                  />
                </label>
              </>
            )}
          </div>

          {allPlayersList.length > 1 && (
            <div className="bg-amber-50 border-2 border-amber-900/40 rounded-2xl p-2.5 space-y-1.5">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1">
                <Users className="w-3 h-3" /> Gracze w pokoju (możesz wyrzucić AFK)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {allPlayersList.map((p) => {
                  const isMe = p.id === playerId;
                  const meta = p.role === "spectator" ? null : getTeamMeta(p.team);
                  return (
                    <span
                      key={p.id}
                      style={{ backgroundColor: meta ? meta.light : "#E0F2FE" }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-900/60 text-[11px] font-bold"
                    >
                      <span>{getAvatarEmoji(p.avatarId)}</span>
                      <span>{p.name}</span>
                      {!isMe && (
                        <button
                          type="button"
                          onClick={() => onKickPlayer(p.id)}
                          className="ml-0.5 p-0.5 rounded bg-white/90 text-red-700 hover:bg-red-200"
                          title={`Wyrzuć ${p.name}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {((seriesWins.blue || 0) > 0 || (seriesWins.red || 0) > 0) && onResetSeries && (
            <button
              type="button"
              onClick={onResetSeries}
              className="w-full py-2 rounded-xl bg-amber-100 border-2 border-amber-900/40 text-xs font-black text-amber-900"
            >
              Wyzeruj wynik serii ({seriesWins.blue || 0}:{seriesWins.red || 0})
            </button>
          )}

          <button
            type="button"
            onClick={onStartMatch}
            className="w-full py-4 rounded-2xl bg-gradient-to-b from-emerald-300 to-emerald-400 btn-3d font-display font-bold text-2xl flex items-center justify-center gap-2"
          >
            <Play className="w-6 h-6" /> {isDuel ? "START POJEDYNKU 1v1" : "START GRY"}
          </button>
        </div>
      )}

      {/* Gdy Admin dołączył po Hoście: szybki wybór planszy z telefonu */}
      {!me.isHost && isRealAdmin && (
        <div className="bg-amber-50 border-2 border-amber-950 rounded-2xl p-2.5 space-y-1.5">
          <div className="text-[11px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1">
            <MapIcon className="w-3.5 h-3.5" /> Zmień planszę (Admin)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MAPS_CATALOG.filter((m) => m.playable !== false).map((m) => {
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMap?.(m.id)}
                  className={`py-2 px-2 rounded-xl border-2 text-xs font-black transition ${
                    active
                      ? "bg-amber-300 border-amber-950 shadow-[0_2px_0_#78350F]"
                      : "bg-white border-amber-900/50"
                  }`}
                >
                  {m.premium ? "👑 " : "🌿 "}{m.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-1.5 pt-1">
        <button
          type="button"
          onClick={onLeaveRoom}
          className="w-full py-2.5 rounded-2xl bg-red-100 border-2 border-red-700 text-red-900 font-black text-xs flex items-center justify-center gap-1.5"
        >
          <LogOut className="w-4 h-4" /> Zmień nick, awatar lub drużynę
        </button>

        <button
          type="button"
          onClick={onOpenAuth}
          className="w-full pt-0.5 text-[11px] font-bold text-amber-800/80 flex items-center justify-center gap-1 underline"
        >
          <Lock className="w-3 h-3" />
          {isRealAdmin
            ? "Konto Admina (zalogowano)"
            : authUser
            ? `Konto: ${authUser.email}`
            : "Zaloguj / Zarejestruj"}
        </button>
      </div>
    </div>
  );
}
