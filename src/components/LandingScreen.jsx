import React, { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  Tv,
  Smartphone,
  Sparkles,
  Users,
  Zap,
  Shield,
  LogIn,
  LogOut,
  ArrowRight,
  Maximize2,
} from "lucide-react";
import { auth } from "../firebase";
import { isMobileDevice, isUserAdmin, toPlainUser, FREE_PRO_PROMO } from "../utils/storage";
import { unlockAudio, playSfx } from "../utils/sound";
import { GameLogo, StageBackdrop, MobileStageBackdrop, BuildBadge } from "./CommonUI";
import AdminLoginModal from "./AdminLoginModal";

const STEPS = [
  {
    num: "1",
    icon: Tv,
    title: "Odpal na TV lub laptopie",
    desc: "Jeden duży ekran pokazuje planszę, hasła i emocje na żywo.",
    bg: "bg-amber-100 border-amber-800 text-amber-950",
  },
  {
    num: "2",
    icon: Users,
    title: "Dobierzcie się telefonami",
    desc: "Zeskanujcie kod QR lub wpiszcie 4-literowy kod — zero instalacji.",
    bg: "bg-sky-100 border-sky-800 text-sky-950",
  },
  {
    num: "3",
    icon: Zap,
    title: "Czytajcie sobie w myślach!",
    desc: "Wpisujecie skojarzenia bez podglądania. Każde wspólne słowo to ruch na planszy!",
    bg: "bg-emerald-100 border-emerald-800 text-emerald-950",
  },
];

export default function LandingScreen({ onCreateTvRoom, onJoinRoom }) {
  const [isMobile, setIsMobile] = useState(() => isMobileDevice());
  const [codeInput, setCodeInput] = useState("");
  const [joinError, setJoinError] = useState("");
  const [showCodeModal, setShowCodeModal] = useState(false);

  const [authUser, setAuthUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const isAdmin = isUserAdmin(authUser);

  useEffect(() => {
    const onResize = () => setIsMobile(isMobileDevice());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    try {
      const unsub = onAuthStateChanged(auth, (u) => setAuthUser(toPlainUser(u)));
      return () => unsub();
    } catch {
      return undefined;
    }
  }, []);

  function submitJoinCode(e) {
    e?.preventDefault();
    const clean = codeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length < 3) {
      setJoinError("Wpisz 4-znakowy kod pokoju z ekranu TV.");
      return;
    }
    unlockAudio();
    playSfx("pop", false);
    onJoinRoom(clean);
  }

  function handleStartTv() {
    unlockAudio();
    playSfx("go", false);
    onCreateTvRoom();
  }

  // === WIDOK TELEFONU (pod reklamy FB/IG/TikTok — wielki przycisk Dołącz + brak śmiecenia w bazie) ===
  if (isMobile) {
    return (
      <MobileStageBackdrop className="min-h-screen justify-between p-4 pb-6">
        <div className="w-full max-w-md mx-auto flex flex-col gap-5 my-auto">
          <div className="flex flex-col items-center text-center gap-2 pt-2">
            <GameLogo size="md" />
            <p className="text-sm font-black text-amber-900 bg-white/80 px-4 py-1 rounded-full border-2 border-amber-900/30">
              Drużyny (4+ os.) oraz Pojedynek 1v1 (2 graczy)!
            </p>
          </div>

          {FREE_PRO_PROMO && (
            <div className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-emerald-200 via-yellow-200 to-purple-200 border-2 border-amber-950 shadow-[0_3px_0_#78350F] text-center text-xs font-black text-amber-950">
              🎉 PROMOCJA: Wersja PRO (Zamek Tajemnic + 6 pionków 3D) jest teraz tymczasowo DARMOWA!
            </div>
          )}

          <form
            onSubmit={submitJoinCode}
            className="game-card-3d rounded-3xl p-5 space-y-3.5 text-center"
          >
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-900 bg-emerald-100 border-2 border-emerald-700 px-3 py-1 rounded-full">
              <Smartphone className="w-3.5 h-3.5" /> Jesteś na telefonie
            </div>
            <h1 className="text-2xl font-display font-bold leading-tight">
              Dołącz do gry z kodem z TV
            </h1>

            <input
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
                setJoinError("");
              }}
              maxLength={6}
              placeholder="NP. ABCD"
              autoCapitalize="characters"
              autoCorrect="off"
              className="w-full px-4 py-3.5 rounded-2xl border-[3px] border-amber-950 bg-white text-center font-display font-bold text-3xl tracking-[0.28em] uppercase outline-none focus:bg-amber-50"
            />

            {joinError && (
              <div className="text-xs font-black text-red-700 bg-red-100 border-2 border-red-400 rounded-xl px-3 py-2">
                {joinError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 rounded-2xl bg-emerald-400 btn-3d font-display font-bold text-xl flex items-center justify-center gap-2"
            >
              DOŁĄCZ DO POKOJU <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          {/* 3 proste kroki dla nowych graczy z reklamy */}
          <div className="game-panel rounded-3xl p-4 space-y-2.5">
            <div className="text-xs font-black uppercase tracking-wider text-amber-800 text-center">
              Jak zagrać w 3 krokach?
            </div>
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.num}
                  className="flex items-start gap-3 bg-white/90 border-2 border-amber-900/20 rounded-2xl p-2.5"
                >
                  <div
                    className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center shrink-0 ${s.bg}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm leading-tight">
                      {s.num}. {s.title}
                    </div>
                    <p className="text-xs font-bold text-amber-900/80 leading-snug">{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={handleStartTv}
            className="w-full py-3 rounded-2xl bg-amber-200/95 btn-3d-sm font-black text-sm flex items-center justify-center gap-2 text-amber-950"
          >
            <Tv className="w-4 h-4" /> Chcę uruchomić ten ekran jako TV / Host
          </button>
        </div>
        <BuildBadge />
      </MobileStageBackdrop>
    );
  }

  // === WIDOK TV / LAPTOP (pełna scena teleturnieju + logo 3D + 0 śmiecenia w Firebase) ===
  return (
    <StageBackdrop phase="WELCOME" tileType="NORMAL">
      {/* Pływające pigułki w rogach zamiast ciężkiego nagłówka */}
      <div className="absolute top-4 right-5 z-20 flex items-center gap-2">
        <button
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen?.().catch(() => {});
            } else {
              document.exitFullscreen?.().catch(() => {});
            }
          }}
          className="tv-pill px-3 py-2 rounded-2xl font-black text-xs flex items-center gap-1.5 hover:bg-amber-100"
          title="Pełny ekran"
        >
          <Maximize2 className="w-4 h-4" /> Pełny ekran
        </button>

        {authUser ? (
          <div className="tv-pill px-3 py-1.5 rounded-2xl flex items-center gap-2 text-xs font-black">
            {isAdmin ? (
              <span className="flex items-center gap-1 text-purple-900">
                <Shield className="w-4 h-4" /> ADMIN
              </span>
            ) : (
              <span>{authUser.email}</span>
            )}
            <button
              onClick={() => signOut(auth)}
              className="p-1 rounded-lg bg-amber-200 hover:bg-amber-300"
              title="Wyloguj"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowAuthModal(true)}
            className="tv-pill px-3.5 py-2 rounded-2xl font-black text-xs flex items-center gap-1.5 hover:bg-amber-100"
          >
            <LogIn className="w-4 h-4" /> Zaloguj
          </button>
        )}
      </div>

      {/* Główna scena */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 py-6 gap-5 max-w-5xl mx-auto w-full text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full tv-pill text-xs font-black uppercase tracking-widest text-amber-900">
          <Sparkles className="w-4 h-4 text-amber-600" /> Imprezowa gra skojarzeń · Drużyny (4+ os.) i NOWY Pojedynek 1v1!
        </div>

        <GameLogo size="lg" />

        <p className="text-lg md:text-2xl font-black text-amber-950 max-w-2xl leading-snug drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
          Telewizor to plansza. Telefony to kontrolery.
          <span className="block text-amber-900/90 text-base md:text-xl mt-0.5">
            Wpisujcie te same skojarzenia bez podglądania i pędźcie do mety!
          </span>
        </p>

        {FREE_PRO_PROMO && (
          <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bg-gradient-to-r from-emerald-200 via-yellow-200 to-purple-200 border-[2.5px] border-amber-950 shadow-[0_4px_0_#78350F] text-xs md:text-sm font-black text-amber-950">
            <span>🎉 PROMOCJA:</span>
            <span>Tryb 1v1 (2 graczy) + 400 haseł + PRO (Zamek i 6 pionków 3D) tymczasowo DARMOWE!</span>
          </div>
        )}

        {/* 3 kroki na scenie */}
        <div className="grid grid-cols-3 gap-4 w-full max-w-4xl">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.num}
                className="game-panel rounded-3xl p-4 flex flex-col items-center text-center gap-2"
              >
                <div
                  className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center ${s.bg}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="font-display font-bold text-lg leading-tight">
                  {s.num}. {s.title}
                </div>
                <p className="text-xs md:text-sm font-bold text-amber-900/85 leading-snug">
                  {s.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Główny przycisk akcji (dopiero tutaj powstaje pokój w Firebase + odblokowuje audio!) */}
        <div className="flex flex-col items-center gap-3 pt-1">
          <button
            onClick={handleStartTv}
            className="px-12 py-5 rounded-3xl bg-gradient-to-b from-emerald-300 via-emerald-400 to-emerald-500 btn-3d font-display font-bold text-2xl md:text-3xl text-amber-950 flex items-center gap-3 hover:scale-[1.02] transition-transform cursor-pointer"
          >
            <Tv className="w-8 h-8" /> STWÓRZ POKÓJ I GRAJ!
          </button>

          <button
            onClick={() => setShowCodeModal(true)}
            className="text-sm font-black text-amber-950/85 hover:text-amber-950 underline decoration-2 underline-offset-4 flex items-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" /> Mam już kod pokoju z innego ekranu — dołącz jako gracz
          </button>
        </div>
      </div>

      {/* Modal ręcznego wpisania kodu na laptopie */}
      {showCodeModal && (
        <div className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={submitJoinCode}
            className="game-card-3d rounded-3xl p-6 max-w-sm w-full space-y-4 text-center"
          >
            <h2 className="text-2xl font-display font-bold">Dołącz z kodem</h2>
            <p className="text-xs font-bold text-amber-800">
              Wpisz 4-znakowy kod widoczny na głównym ekranie TV.
            </p>
            <input
              type="text"
              autoFocus
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
                setJoinError("");
              }}
              maxLength={6}
              placeholder="NP. ABCD"
              className="w-full px-4 py-3 rounded-2xl border-[3px] border-amber-950 bg-white text-center font-display font-bold text-3xl tracking-widest uppercase outline-none"
            />
            {joinError && (
              <div className="text-xs font-black text-red-700 bg-red-100 rounded-xl px-3 py-1.5">
                {joinError}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                className="flex-1 py-3 rounded-2xl bg-amber-100 btn-3d-sm font-black text-sm"
              >
                Anuluj
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-2xl bg-emerald-400 btn-3d-sm font-display font-bold text-lg"
              >
                DOŁĄCZ →
              </button>
            </div>
          </form>
        </div>
      )}

      {showAuthModal && (
        <AdminLoginModal
          authUser={authUser}
          isAdmin={isAdmin}
          onRefresh={(u) => setAuthUser(toPlainUser(u))}
          onClose={() => setShowAuthModal(false)}
        />
      )}
      <BuildBadge />
    </StageBackdrop>
  );
}
