import React, { useEffect, useRef, useState } from "react";
import { ref, set, update, onValue, get, increment } from "firebase/database";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import { QRCodeSVG } from "qrcode.react";
import {
  Crown,
  Users,
  Check,
  X,
  Volume2,
  VolumeX,
  Trophy,
  RotateCcw,
  Unlink,
  Lock,
  Send,
  Copy,
  Crosshair,
  ShieldAlert,
  Shield,
  Play,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Undo2,
  HelpCircle,
  Plus,
  Trash2,
  Shuffle,
  Image as ImageIcon,
  Type,
  Sliders,
  Move,
  AlertTriangle,
  Gavel,
  FastForward,
  Download,
  Eye,
} from "lucide-react";
import { db, auth, ADMIN_EMAIL } from "./firebase";
import {
  TEAMS_META,
  PAWNS_CATALOG,
  getPawnById,
  TILE_INFO,
  MAPS_CATALOG,
  getMapById,
  loadSavedTilesForMap,
  PROMPTS,
  toArray,
  getTileBadge,
  applyBalancedBoardLayout,
  normalizePl,
  autoMatchLists,
  buildSoloMockWords,
  isWordForbidden,
  generateRoomCode,
  playTone,
  pickSmartPrompt,
} from "./gameData";

function safeStorageGet(kind, key) {
  try {
    const s = kind === "session" ? window.sessionStorage : window.localStorage;
    return s.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(kind, key, val) {
  try {
    const s = kind === "session" ? window.sessionStorage : window.localStorage;
    s.setItem(key, val);
  } catch {
    // Android WebView / tryb prywatny może blokować storage
  }
}

function safeStorageRemove(kind, key) {
  try {
    const s = kind === "session" ? window.sessionStorage : window.localStorage;
    s.removeItem(key);
  } catch {
    // ignore
  }
}

function getRoomCodeFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("room");
    if (fromQuery) {
      return fromQuery.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    }
    const hashMatch = window.location.hash.match(/room=([A-Za-z0-9]+)/i);
    if (hashMatch) return hashMatch[1].toUpperCase();
  } catch {
    // ignore
  }
  return "";
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#FFF6BF] text-amber-950 flex items-center justify-center p-5 font-sans">
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 max-w-md w-full shadow-[6px_6px_0_#78350F] text-center space-y-4">
            <h2 className="text-2xl font-black">Coś poszło nie tak</h2>
            <p className="text-xs font-bold text-red-800 bg-red-100 border-2 border-red-400 rounded-xl p-3 break-words">
              {String(this.state.error?.message || this.state.error || "Nieznany błąd")}
            </p>
            <p className="text-xs font-bold text-amber-800">
              Jeśli otworzyłeś link w skanerze aparatu, wybierz w menu przeglądarki „Otwórz w Chrome”.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-3 rounded-2xl bg-amber-400 border-[3px] border-amber-950 font-black shadow-[3px_3px_0_#78350F]"
            >
              Odśwież stronę
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function SmartAsset({ basePath, alt, className, style, fallback }) {
  const exts = [".png", ".jpg", ".jpeg", ".webp"];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [basePath]);

  if (idx >= exts.length) return fallback || null;
  return (
    <img
      src={`${basePath}${exts[idx]}`}
      alt={alt}
      className={className}
      style={style}
      onError={() => setIdx((i) => i + 1)}
    />
  );
}

// Śledzi dokładny obszar nad wirtualną klawiaturą (iOS Safari + Android Chrome)
function useVisualViewport(enabled = true) {
  const [vp, setVp] = useState(() => ({
    height:
      typeof window !== "undefined"
        ? Math.round(window.visualViewport?.height || window.innerHeight)
        : 0,
    offsetTop:
      typeof window !== "undefined" ? Math.round(window.visualViewport?.offsetTop || 0) : 0,
  }));

  useEffect(() => {
    if (!enabled) return;
    const updateVp = () => {
      const vv = window.visualViewport;
      if (vv) {
        setVp({
          height: Math.round(vv.height),
          offsetTop: Math.round(vv.offsetTop),
        });
      } else {
        setVp({ height: window.innerHeight, offsetTop: 0 });
      }
    };

    updateVp();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", updateVp);
    vv?.addEventListener("scroll", updateVp);
    window.addEventListener("resize", updateVp);
    return () => {
      vv?.removeEventListener("resize", updateVp);
      vv?.removeEventListener("scroll", updateVp);
      window.removeEventListener("resize", updateVp);
    };
  }, [enabled]);

  return vp;
}

function toPlainUser(u) {
  return u ? { uid: u.uid, email: u.email, emailVerified: u.emailVerified } : null;
}

function isMatchingAdminEmail(user) {
  if (!user || !user.email || !ADMIN_EMAIL || ADMIN_EMAIL === "twoj@email.pl") return false;
  return user.email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase();
}

function isUserAdmin(user) {
  return isMatchingAdminEmail(user) && !!user?.emailVerified;
}

function mapAuthError(code) {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Nieprawidłowy e-mail lub hasło.";
    case "auth/email-already-in-use":
      return "Konto na ten adres e-mail już istnieje. Przełącz się na zakładkę Zaloguj.";
    case "auth/weak-password":
      return "Hasło musi mieć minimum 6 znaków.";
    case "auth/too-many-requests":
      return "Za dużo prób. Odczekaj chwilę i spróbuj ponownie.";
    case "auth/operation-not-allowed":
      return "Włącz metodę Email/Password w konsoli Firebase (Authentication).";
    case "auth/network-request-failed":
      return "Brak połączenia z serwerem logowania.";
    case "auth/invalid-email":
      return "Podaj poprawny adres e-mail.";
    default:
      return `Błąd logowania (${code || "nieznany"}).`;
  }
}

// Modal logowania i rejestracji dla wszystkich użytkowników (zweryfikowany ADMIN_EMAIL = Admin + Premium)
function AdminLoginModal({ authUser, isAdmin, onRefresh, onClose }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const isPendingAdmin = !!authUser && isMatchingAdminEmail(authUser) && !authUser.emailVerified;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const cleanEmail = email.trim();
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        try {
          await sendEmailVerification(cred.user);
          setInfo("Konto utworzone! Kliknij link potwierdzający wysłany na Twój e-mail.");
        } catch {
          setInfo("Konto utworzone! Możesz wysłać link potwierdzający przyciskiem poniżej.");
        }
        onRefresh?.(cred.user);
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        onRefresh?.(cred.user);
        if (isUserAdmin(cred.user)) {
          onClose();
        } else if (isMatchingAdminEmail(cred.user) && !cred.user.emailVerified) {
          setInfo("Zalogowano, ale potwierdź swój e-mail linkiem ze skrzynki, aby aktywować uprawnienia Admina.");
        } else {
          onClose();
        }
      }
    } catch (err) {
      setError(mapAuthError(err.code));
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword() {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Wpisz najpierw swój adres e-mail powyżej.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo("Wysłaliśmy link do zresetowania hasła na podany e-mail.");
    } catch (err) {
      setError(mapAuthError(err.code));
    }
  }

  async function handleResendVerification() {
    setError("");
    setInfo("");
    if (!auth.currentUser) return;
    setBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setInfo("Wysłaliśmy ponownie link potwierdzający na Twój e-mail.");
    } catch (err) {
      setError(mapAuthError(err.code));
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckVerified() {
    setError("");
    setInfo("");
    if (!auth.currentUser) return;
    setBusy(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      onRefresh?.(auth.currentUser);
      if (auth.currentUser.emailVerified) {
        setInfo("E-mail potwierdzony! Uprawnienia są aktywne.");
      } else {
        setError("E-mail nie jest jeszcze potwierdzony. Sprawdź skrzynkę (również folder Spam).");
      }
    } catch (err) {
      setError(mapAuthError(err.code));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      onClose();
    } catch (err) {
      setError(mapAuthError(err.code));
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[80]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 max-w-sm w-full shadow-[6px_6px_0_#78350F] space-y-4 text-amber-950"
      >
        <div className="flex justify-between items-center border-b-2 border-amber-200 pb-2">
          <h3 className="text-xl font-black flex items-center gap-2">
            <Shield className="w-5 h-5" />{" "}
            {authUser ? "Twoje konto" : mode === "login" ? "Logowanie" : "Rejestracja"}
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-amber-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {authUser ? (
          <div className="space-y-3 text-sm">
            <div className="bg-[#FFF6BF] border-2 border-amber-900 rounded-2xl p-3 space-y-1">
              <div className="font-black break-all">{authUser.email}</div>
              <div className="text-xs font-bold text-amber-800">
                Status:{" "}
                {isAdmin
                  ? "ADMIN · PREMIUM (aktywne)"
                  : isPendingAdmin
                  ? "Admin oczekuje na potwierdzenie e-maila"
                  : authUser.emailVerified
                  ? "Konto darmowe (Premium wkrótce)"
                  : "Konto darmowe (niepotwierdzony e-mail)"}
              </div>
            </div>

            {!authUser.emailVerified && (
              <div className="bg-orange-100 border-2 border-orange-500 rounded-2xl p-3 space-y-2 text-xs font-bold text-orange-950">
                <p>
                  {isPendingAdmin
                    ? "Kliknij link w mailu, a potem naciśnij „Sprawdź potwierdzenie”, żeby odblokować panel Admina."
                    : "Potwierdź swój adres e-mail linkiem ze skrzynki."}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCheckVerified}
                    className="flex-1 py-2 rounded-xl bg-green-400 border-2 border-amber-950 font-black disabled:opacity-50"
                  >
                    Sprawdź potwierdzenie
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResendVerification}
                    className="px-3 py-2 rounded-xl bg-white border-2 border-amber-950 font-black disabled:opacity-50"
                  >
                    Wyślij ponownie
                  </button>
                </div>
              </div>
            )}

            {info && (
              <div className="text-xs font-black text-green-900 bg-green-100 border border-green-600 p-2 rounded-xl">
                {info}
              </div>
            )}
            {error && (
              <div className="text-xs font-black text-red-800 bg-red-100 border border-red-400 p-2 rounded-xl">
                {error}
              </div>
            )}
            <button
              onClick={handleLogout}
              className="w-full py-3 rounded-2xl bg-red-100 border-2 border-red-700 text-red-900 font-black flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Wyloguj się
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 bg-amber-100 p-1 rounded-xl border border-amber-300">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                  setInfo("");
                }}
                className={`py-1.5 rounded-lg text-xs font-black ${
                  mode === "login" ? "bg-white border-2 border-amber-950" : "text-amber-900"
                }`}
              >
                Zaloguj
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                  setInfo("");
                }}
                className={`py-1.5 rounded-lg text-xs font-black ${
                  mode === "register" ? "bg-white border-2 border-amber-950" : "text-amber-900"
                }`}
              >
                Zarejestruj
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase mb-1">E-mail</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="twoj@email.pl"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-amber-950 font-bold text-base focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black uppercase mb-1">Hasło</label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "min. 6 znaków" : "••••••••"}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-amber-950 font-bold text-base focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {info && (
              <div className="text-xs font-black text-green-900 bg-green-100 border border-green-600 p-2 rounded-xl">
                {info}
              </div>
            )}
            {error && (
              <div className="text-xs font-black text-red-800 bg-red-100 border border-red-400 p-2 rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-2xl bg-amber-400 border-[3px] border-amber-950 font-black shadow-[3px_3px_0_#78350F] disabled:opacity-50"
            >
              {busy ? "Chwilę…" : mode === "login" ? "Zaloguj się" : "Załóż konto"}
            </button>

            {mode === "login" && (
              <button
                type="button"
                onClick={handleResetPassword}
                className="w-full text-[11px] font-bold underline text-amber-900/80"
              >
                Zapomniałem hasła
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

// Symetryczne rozstawienie pionków stojących na tym samym polu (1–6 drużyn)
function getPawnOffset(index, total) {
  if (total <= 1) return { x: 0, y: 0, widthScale: 1 };
  if (total === 2) {
    return {
      x: index === 0 ? -2.4 : 2.4,
      y: index === 0 ? -0.9 : 0.9,
      widthScale: 0.82,
    };
  }
  if (total === 3) {
    const pts = [
      { x: -2.5, y: -1.3 },
      { x: 2.5, y: -1.3 },
      { x: 0, y: 1.4 },
    ];
    return { ...(pts[index] || pts[0]), widthScale: 0.74 };
  }
  if (total === 4) {
    const pts = [
      { x: -2.4, y: -1.5 },
      { x: 2.4, y: -1.5 },
      { x: -2.4, y: 1.5 },
      { x: 2.4, y: 1.5 },
    ];
    return { ...(pts[index] || pts[0]), widthScale: 0.68 };
  }
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: (col - 1) * 2.6,
    y: row === 0 ? -1.6 : 1.6,
    widthScale: 0.62,
  };
}

function ClassicPawnSvg({ color = "#2563EB", className = "" }) {
  return (
    <svg viewBox="0 0 64 80" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="32" cy="72" rx="22" ry="6" fill="rgba(0,0,0,0.28)" />
      <path
        d="M14 68 C14 58, 22 48, 24 38 L40 38 C42 48, 50 58, 50 68 C50 72, 14 72, 14 68 Z"
        fill={color}
        stroke="#291A0D"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <rect
        x="19"
        y="34"
        width="26"
        height="7"
        rx="3.5"
        fill={color}
        stroke="#291A0D"
        strokeWidth="3.5"
      />
      <circle cx="32" cy="21" r="14" fill={color} stroke="#291A0D" strokeWidth="4" />
      <circle cx="27" cy="16" r="4" fill="rgba(255,255,255,0.45)" />
      <path
        d="M22 60 C23 53, 25 47, 26.5 43"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PawnVisual({ pawnId, color, filter, name }) {
  const pawnDef = getPawnById(pawnId);
  return (
    <SmartAsset
      basePath={pawnDef.assetBase}
      alt={name}
      className="w-full aspect-square object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.45)]"
      style={pawnDef.useFilter ? { filter } : undefined}
      fallback={
        <ClassicPawnSvg
          color={color}
          className="w-full h-full drop-shadow-[0_4px_4px_rgba(0,0,0,0.3)]"
        />
      }
    />
  );
}

function useWakeLock() {
  useEffect(() => {
    let lock = null;
    async function request() {
      try {
        if ("wakeLock" in navigator) {
          lock = await navigator.wakeLock.request("screen");
        }
      } catch {
        // niektóre przeglądarki wymagają HTTPS
      }
    }
    request();
    const onVis = () => {
      if (document.visibilityState === "visible") request();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (lock) lock.release().catch(() => {});
    };
  }, []);
}

function createEmptyStats() {
  return {
    roundsPlayed: 0,
    totalMatches: 0,
    bestRoundScore: { teamName: "", points: 0, promptLabel: "" },
  };
}

function AppInner() {
  useWakeLock();
  const [joinRoomCode, setJoinRoomCode] = useState(() => getRoomCodeFromUrl());

  function handleJoinByCode(code) {
    const clean = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!clean) return;
    try {
      const nextUrl = `${window.location.pathname}?room=${clean}`;
      window.history.replaceState({}, "", nextUrl);
    } catch {
      // ignore
    }
    setJoinRoomCode(clean);
  }

  function handleLeaveJoinView() {
    try {
      window.history.replaceState({}, "", window.location.pathname);
    } catch {
      // ignore
    }
    setJoinRoomCode("");
  }

  if (joinRoomCode) {
    return (
      <PhoneController
        roomCode={joinRoomCode}
        onChangeRoomCode={handleJoinByCode}
        onBackToStart={handleLeaveJoinView}
      />
    );
  }
  return <TvHostApp onManualJoin={handleJoinByCode} />;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppInner />
    </AppErrorBoundary>
  );
}

/* ============================================================================
   EKRAN TV (HOST DISPLAY)
   ============================================================================ */
function TvHostApp({ onManualJoin }) {
  const [roomCode, setRoomCode] = useState(() => {
    const saved = safeStorageGet("session", "dopasowani_tv_room");
    if (saved) return saved;
    const fresh = generateRoomCode();
    safeStorageSet("session", "dopasowani_tv_room", fresh);
    return fresh;
  });
  const [manualJoinOpen, setManualJoinOpen] = useState(false);
  const [manualCodeInput, setManualCodeInput] = useState("");

  // Prawdziwy stan logowania Firebase Auth
  const [authUser, setAuthUser] = useState(null);
  const [previewAsGuest, setPreviewAsGuest] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [adminToast, setAdminToast] = useState("");

  const isRealAdmin = isUserAdmin(authUser);
  const effectiveAdmin = isRealAdmin && !previewAsGuest;
  // Admin zawsze ma odblokowane funkcje Premium
  const isPremium = effectiveAdmin;

  const [room, setRoom] = useState(null);
  const roomRef = useRef(null);
  roomRef.current = room;

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [devOpen, setDevOpen] = useState(false);

  const selectedMapId = "klasyczna";
  const currentMap = getMapById(selectedMapId);
  const [tiles, setTiles] = useState(() => loadSavedTilesForMap("klasyczna"));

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

  // Animacje pionków
  const [displayPositions, setDisplayPositions] = useState({});
  const [hoppingTeamId, setHoppingTeamId] = useState(null);
  const [bounceTick, setBounceTick] = useState(0);
  const bounceQueueRef = useRef({});
  const handledBounceAtRef = useRef(null);

  // Timery i losowanie
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [countdownNum, setCountdownNum] = useState(3);
  const [rollPreview, setRollPreview] = useState("WORD");
  const [rollLocked, setRollLocked] = useState(false);
  const [activeAlert, setActiveAlert] = useState(null);

  // Anty-cheat (refy po stronie TV — zegar TV nie zamarza jak telefon w tle)
  const seenAwayRef = useRef({});
  const handledLeaveIdsRef = useRef(new Set());
  const alertHideTimerRef = useRef(null);

  const endedEndsAtRef = useRef(null);
  const lastWinPhaseRef = useRef(false);
  const boardBoxRef = useRef(null);

  const isLocalhost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const joinUrl = `${window.location.origin}/?room=${roomCode}`;
  const maxTileIdx = Math.max(1, tiles.length - 1);

  useEffect(() => {
    try {
      const unsub = onAuthStateChanged(auth, (u) => {
        const plain = toPlainUser(u);
        setAuthUser(plain);
        if (!isUserAdmin(plain)) {
          setEditorOpen(false);
          setJsonModalOpen(false);
          setDevOpen(false);
          setPreviewAsGuest(false);
        }
      });
      return () => unsub();
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (alertHideTimerRef.current) clearTimeout(alertHideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!adminToast) return;
    const t = setTimeout(() => setAdminToast(""), 3500);
    return () => clearTimeout(t);
  }, [adminToast]);

  // Nasłuchuj oficjalnego układu pól z Firebase (/maps/klasyczna/tiles)
  useEffect(() => {
    const mapRefDb = ref(db, `maps/${selectedMapId}/tiles`);
    const unsub = onValue(mapRefDb, (snap) => {
      if (snap.exists()) {
        const remoteTiles = toArray(snap.val());
        if (remoteTiles.length >= 2) {
          setTiles(remoteTiles);
          safeStorageSet("local", `dopasowani_map_${selectedMapId}_v3`, JSON.stringify(remoteTiles));
        }
      }
    });
    return () => unsub();
  }, [selectedMapId]);

  function saveTilesForCurrentMap(nextTiles) {
    if (!effectiveAdmin) return;
    const indexed = nextTiles.map((t, idx) => ({ ...t, id: idx }));
    setTiles(indexed);
    safeStorageSet("local", `dopasowani_map_${selectedMapId}_v3`, JSON.stringify(indexed));
    update(ref(db, `rooms/${roomCode}`), { boardTiles: indexed }).catch(() => {});

    // Globalny zapis oficjalnej mapy (chroniony przez Reguły Firebase — tylko zweryfikowany ADMIN_EMAIL)
    set(ref(db, `maps/${selectedMapId}/tiles`), indexed)
      .then(() => setAdminToast("Zapisano układ globalnie dla wszystkich graczy."))
      .catch((err) => setAdminToast(`Błąd zapisu globalnego (${err.code || "odmowa uprawnień"}).`));
  }

  function openJsonModal(mode = "export") {
    if (!effectiveAdmin) return;
    setJsonMode(mode);
    setJsonText(mode === "export" ? JSON.stringify(tiles, null, 2) : "");
    setJsonFeedback("");
    setJsonModalOpen(true);
    setDevOpen(false);
  }

  function handleCopyJson() {
    const text = JSON.stringify(tiles, null, 2);
    if (jsonTextareaRef.current) {
      jsonTextareaRef.current.focus();
      jsonTextareaRef.current.select();
      jsonTextareaRef.current.setSelectionRange(0, text.length);
    }

    let fallbackCopied = false;
    try {
      fallbackCopied = document.execCommand("copy");
    } catch {
      fallbackCopied = false;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => setJsonFeedback("Skopiowano do schowka!"))
        .catch(() =>
          setJsonFeedback(
            fallbackCopied
              ? "Skopiowano do schowka!"
              : "Tekst jest zaznaczony — wciśnij Ctrl + C albo pobierz plik."
          )
        );
    } else {
      setJsonFeedback(
        fallbackCopied
          ? "Skopiowano do schowka!"
          : "Tekst jest zaznaczony — wciśnij Ctrl + C albo pobierz plik."
      );
    }
  }

  function handleDownloadJson() {
    const text = JSON.stringify(tiles, null, 2);
    const blob = new Blob([text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${currentMap.id}_pola.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setJsonFeedback(`Pobrano plik ${currentMap.id}_pola.json!`);
  }

  function handleImportJson() {
    try {
      const parsed = JSON.parse(jsonText);
      if (!Array.isArray(parsed) || parsed.length < 2) {
        setJsonFeedback("Błąd: JSON musi być tablicą zawierającą co najmniej 2 pola.");
        return;
      }
      const valid = parsed.every(
        (t) =>
          typeof t === "object" &&
          t !== null &&
          typeof t.x === "number" &&
          typeof t.y === "number"
      );
      if (!valid) {
        setJsonFeedback("Błąd: każde pole musi mieć liczbowe pola x oraz y.");
        return;
      }
      saveTilesForCurrentMap(parsed);
      setJsonFeedback(`Zaimportowano ${parsed.length} pól!`);
      setTimeout(() => setJsonModalOpen(false), 700);
    } catch {
      setJsonFeedback("Błąd składni JSON — sprawdź, czy wkleiłeś całość od [ do ].");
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

  // Utwórz pokój w Firebase pobierając oficjalną mapę z /maps/klasyczna/tiles
  useEffect(() => {
    const roomRefDb = ref(db, `rooms/${roomCode}`);

    async function initRoom() {
      let officialTiles = loadSavedTilesForMap("klasyczna");
      try {
        const mapSnap = await get(ref(db, `maps/${selectedMapId}/tiles`));
        if (mapSnap.exists() && toArray(mapSnap.val()).length >= 2) {
          officialTiles = toArray(mapSnap.val());
        }
      } catch {
        // użyj domyślnych lokalnie
      }

      const snap = await get(roomRefDb);
      if (!snap.exists()) {
        set(roomRefDb, {
          roomCode,
          phase: "WELCOME",
          createdAt: Date.now(),
          boardTiles: officialTiles,
          settings: {
            roundTimeSec: 40,
            testSoloMode: false,
            selectedMapId: "klasyczna",
            selectedMap: "Klasyczna",
            selectedPawnId: "klasyczny",
          },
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
          lastMoveType: "normal",
          lastMoveBounce: null,
          winnerTeamId: null,
        });
      } else {
        setTiles(officialTiles);
        update(roomRefDb, {
          "settings/selectedMapId": "klasyczna",
          "settings/selectedMap": "Klasyczna",
          boardTiles: officialTiles,
        });
      }
    }

    initRoom();
    const unsub = onValue(roomRefDb, (snap) => {
      if (snap.exists()) setRoom(snap.val());
    });
    return () => unsub();
  }, [roomCode, selectedMapId]);

  useEffect(() => {
    if (!room) return;
    if (room.phase === "WELCOME" && Object.keys(room.players || {}).length > 0) {
      update(ref(db, `rooms/${roomCode}`), { phase: "LOBBY" });
    }
  }, [room?.phase, room?.players, roomCode]);

  useEffect(() => {
    if (room?.phase === "FINISHED" && !lastWinPhaseRef.current) {
      lastWinPhaseRef.current = true;
      playTone("win", mutedRef.current);
    } else if (room?.phase !== "FINISHED") {
      lastWinPhaseRef.current = false;
    }
  }, [room?.phase]);

  useEffect(() => {
    if (room?.phase !== "MOVE") return;
    if (room.lastMoveType === "trap" && !room.lastMoveBounce) playTone("trap", mutedRef.current);
    else if (room.lastMoveType === "shortcut") playTone("match", mutedRef.current);
  }, [room?.phase, room?.lastMoveType, room?.lastMoveText, room?.lastMoveBounce]);

  // Sekwencyjne skakanie pionków po polach (z odbiciem na polu ←)
  useEffect(() => {
    const teamsObj = room?.teams || {};
    const teamIds = Object.keys(teamsObj);
    if (teamIds.length === 0) return;

    if (room?.phase === "LOBBY") {
      bounceQueueRef.current = {};
      const nextMap = {};
      let changed = false;
      for (const tid of teamIds) {
        const t = Math.min(teamsObj[tid]?.position || 0, maxTileIdx);
        nextMap[tid] = t;
        if (displayPositions[tid] !== t) changed = true;
      }
      if (changed) setDisplayPositions(nextMap);
      return;
    }

    const bounce = room?.phase === "MOVE" ? room?.lastMoveBounce : null;
    if (bounce && bounce.at && bounce.at !== handledBounceAtRef.current) {
      handledBounceAtRef.current = bounce.at;
      if (displayPositions[bounce.teamId] !== undefined) {
        bounceQueueRef.current[bounce.teamId] = {
          peak: Math.min(bounce.peak, maxTileIdx),
          to: Math.max(0, Math.min(bounce.to, maxTileIdx)),
          phase: "going_up",
        };
      }
    }

    let timer = null;
    let pauseTimer = null;

    for (const tid of teamIds) {
      const realTarget = Math.min(teamsObj[tid]?.position || 0, maxTileIdx);
      const current = displayPositions[tid];

      if (current === undefined) {
        setDisplayPositions((prev) => ({ ...prev, [tid]: realTarget }));
        continue;
      }

      const activeBounce = bounceQueueRef.current[tid];
      if (activeBounce) {
        const stepTarget = activeBounce.phase === "going_up" ? activeBounce.peak : activeBounce.to;
        if (current !== stepTarget) {
          const step = stepTarget > current ? 1 : -1;
          timer = setTimeout(() => {
            setHoppingTeamId(tid);
            playTone("hop", mutedRef.current);
            setDisplayPositions((prev) => ({ ...prev, [tid]: current + step }));
            setTimeout(() => setHoppingTeamId(null), 170);
          }, 270);
          break;
        } else if (activeBounce.phase === "going_up") {
          playTone("trap", mutedRef.current);
          pauseTimer = setTimeout(() => {
            if (bounceQueueRef.current[tid]) {
              bounceQueueRef.current[tid].phase = "going_back";
              setBounceTick((n) => n + 1);
            }
          }, 550);
          break;
        } else {
          delete bounceQueueRef.current[tid];
        }
        continue;
      }

      if (current !== realTarget) {
        const step = realTarget > current ? 1 : -1;
        timer = setTimeout(() => {
          setHoppingTeamId(tid);
          playTone("hop", mutedRef.current);
          setDisplayPositions((prev) => ({ ...prev, [tid]: current + step }));
          setTimeout(() => setHoppingTeamId(null), 170);
        }, 280);
        break;
      }
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (pauseTimer) clearTimeout(pauseTimer);
    };
  }, [room?.teams, room?.phase, room?.lastMoveBounce, displayPositions, bounceTick, maxTileIdx]);

  // Reset stanu anty-cheat przy nowym pokoju lub nowej rundzie
  useEffect(() => {
    seenAwayRef.current = {};
    handledLeaveIdsRef.current = new Set();
    if (alertHideTimerRef.current) {
      clearTimeout(alertHideTimerRef.current);
      alertHideTimerRef.current = null;
    }
    setActiveAlert(null);
  }, [roomCode, room?.currentTurn?.endsAt]);

  // Anty-cheat (dwutorowy: pomiar na żywo na TV + odbiór raportów awaryjnych po powrocie)
  useEffect(() => {
    const phase = room?.phase;
    if (phase !== "INPUT" && phase !== "ALL_BATTLE" && phase !== "JUDGE" && phase !== "BATTLE_RESULT") return;

    const triggerCheat = (leaveId, playerIdToBump, playerName) => {
      if (!leaveId || handledLeaveIdsRef.current.has(leaveId)) return;
      handledLeaveIdsRef.current.add(leaveId);
      setActiveAlert({ playerName: playerName || "Gracz", at: Date.now() });
      playTone("alarm", mutedRef.current);

      if (alertHideTimerRef.current) clearTimeout(alertHideTimerRef.current);
      alertHideTimerRef.current = setTimeout(() => setActiveAlert(null), 4500);

      if (playerIdToBump) {
        update(ref(db, `rooms/${roomCode}`), {
          [`players/${playerIdToBump}/leftScreenCount`]: increment(1),
        }).catch(() => {});
      }
    };

    const checkAway = () => {
      const curRoom = roomRef.current;
      if (!curRoom) return;
      const curPhase = curRoom.phase;
      const awayObj = curRoom.currentTurn?.away || {};
      const reportsObj = curRoom.currentTurn?.antiCheatReports || {};

      // 1. Raport awaryjny po powrocie (gdy OS zamroził sieć podczas minimalizacji)
      Object.entries(reportsObj).forEach(([leaveId, rep]) => {
        if (rep && !handledLeaveIdsRef.current.has(leaveId)) {
          triggerCheat(leaveId, rep.playerId, rep.playerName);
        }
      });

      // 2. Wykrywanie na żywo przez TV (zegar TV nie zamarza)
      const activeIdsNow = new Set();
      if (curPhase === "INPUT" || curPhase === "ALL_BATTLE") {
        Object.entries(awayObj).forEach(([pid, info]) => {
          if (!info || !info.id) return;
          activeIdsNow.add(info.id);
          if (handledLeaveIdsRef.current.has(info.id)) return;
          if (!seenAwayRef.current[info.id]) {
            seenAwayRef.current[info.id] = Date.now();
          }
          if (Date.now() - seenAwayRef.current[info.id] >= 1500) {
            triggerCheat(info.id, pid, info.name);
          }
        });
      }

      // Wyczyść wpisy graczy, którzy wrócili w < 1.5s
      Object.keys(seenAwayRef.current).forEach((id) => {
        if (!activeIdsNow.has(id)) delete seenAwayRef.current[id];
      });
    };

    checkAway();
    const interval = setInterval(checkAway, 250);
    return () => clearInterval(interval);
  }, [room?.phase, room?.currentTurn?.away, room?.currentTurn?.antiCheatReports, roomCode]);

  useEffect(() => {
    if (!room || room.phase !== "READY" || !room.currentTurn) return;
    const playersObj = room.players || {};
    const activeIds = toArray(room.currentTurn.activePlayerIds);
    if (activeIds.length === 0) return;
    if (!activeIds.every((id) => playersObj[id]?.ready)) return;

    update(ref(db, `rooms/${roomCode}`), { phase: "ROLLING" });
  }, [room?.phase, room?.players, room?.currentTurn?.activePlayerIds, roomCode]);

  useEffect(() => {
    if (room?.phase !== "ROLLING") return;
    setRollLocked(false);

    let flip = false;
    const spin = setInterval(() => {
      flip = !flip;
      setRollPreview(flip ? "WORD" : "IMAGE");
      playTone("tick", mutedRef.current);
    }, 120);

    const stopAt = setTimeout(() => {
      clearInterval(spin);
      setRollPreview(roomRef.current?.currentTurn?.promptKind || "WORD");
      setRollLocked(true);
      playTone("match", mutedRef.current);
    }, 1300);

    const goCountdown = setTimeout(() => {
      const nextPhase =
        roomRef.current?.currentTurn?.tileType === "BATTLE" ? "ALL_BATTLE" : "INPUT";
      update(ref(db, `rooms/${roomCode}`), {
        phase: "COUNTDOWN",
        "currentTurn/nextPhaseAfterCountdown": nextPhase,
        "currentTurn/countdownEndsAt": Date.now() + 3000,
      });
    }, 2200);

    return () => {
      clearInterval(spin);
      clearTimeout(stopAt);
      clearTimeout(goCountdown);
    };
  }, [room?.phase, room?.currentTurn?.prompt?.id, roomCode]);

  useEffect(() => {
    const endsAt = room?.currentTurn?.countdownEndsAt;
    if (room?.phase !== "COUNTDOWN" || !endsAt) return;

    let lastShown = -1;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (rem !== lastShown) {
        lastShown = rem;
        setCountdownNum(rem);
        if (rem > 0) playTone("tick", mutedRef.current);
      }
      if (rem <= 0) {
        clearInterval(interval);
        const curRoom = roomRef.current;
        if (!curRoom) return;
        const nextPhase = curRoom.currentTurn?.nextPhaseAfterCountdown || "INPUT";
        const dur =
          curRoom.currentTurn?.tileType === "FAST"
            ? 20
            : curRoom.settings?.roundTimeSec || 40;
        playTone("go", mutedRef.current);
        update(ref(db, `rooms/${roomCode}`), {
          phase: nextPhase,
          "currentTurn/endsAt": Date.now() + dur * 1000,
        });
      }
    }, 150);

    return () => clearInterval(interval);
  }, [room?.phase, room?.currentTurn?.countdownEndsAt, roomCode]);

  useEffect(() => {
    const endsAt = room?.currentTurn?.endsAt;
    if ((room?.phase !== "INPUT" && room?.phase !== "ALL_BATTLE") || !endsAt) return;

    let prevSec = -1;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (rem !== prevSec) {
        prevSec = rem;
        setSecondsLeft(rem);
        if (rem <= 5 && rem > 0) playTone("tick", mutedRef.current);
      }
      if (rem <= 0 && endedEndsAtRef.current !== endsAt) {
        endedEndsAtRef.current = endsAt;
        clearInterval(interval);
        const curRoom = roomRef.current;
        if (!curRoom) return;
        if (curRoom.phase === "INPUT") finishInputPhase(curRoom);
        if (curRoom.phase === "ALL_BATTLE") finishBattlePhase(curRoom);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [room?.phase, room?.currentTurn?.endsAt, roomCode]);

  useEffect(() => {
    if (!room || (room.phase !== "INPUT" && room.phase !== "ALL_BATTLE") || !room.currentTurn) return;
    const endsAt = room.currentTurn.endsAt;
    if (!endsAt || endedEndsAtRef.current === endsAt) return;

    const playersObj = room.players || {};
    const wordLimit = room.currentTurn.wordLimit || 5;
    const activeIds =
      room.phase === "ALL_BATTLE"
        ? Object.keys(playersObj)
        : toArray(room.currentTurn.activePlayerIds);

    if (activeIds.length === 0) return;
    const allFull = activeIds.every((id) => toArray(playersObj[id]?.words).length >= wordLimit);
    if (allFull) {
      endedEndsAtRef.current = endsAt;
      if (room.phase === "INPUT") finishInputPhase(room);
      else finishBattlePhase(room);
    }
  }, [room?.phase, room?.players, room?.currentTurn?.wordLimit, room?.currentTurn?.endsAt]);

  function finishInputPhase(currentRoom) {
    const playersObj = currentRoom.players || {};
    const activeIds = toArray(currentRoom.currentTurn?.activePlayerIds);
    const wordLimit = currentRoom.currentTurn?.wordLimit || 5;
    const wordsA = toArray(playersObj[activeIds[0]]?.words);
    const wordsB = activeIds[1]
      ? toArray(playersObj[activeIds[1]]?.words)
      : buildSoloMockWords(wordsA, wordLimit);

    const forbidden =
      currentRoom.currentTurn?.tileType === "TABOO"
        ? toArray(currentRoom.currentTurn?.prompt?.forbidden)
        : [];
    const pairs = autoMatchLists(wordsA, wordsB, forbidden);
    if (pairs.length > 0) playTone("match", mutedRef.current);

    update(ref(db, `rooms/${roomCode}`), {
      phase: "JUDGE",
      "currentTurn/matchedPairs": pairs,
      "currentTurn/soloMockWordsB": activeIds[1] ? null : wordsB,
    });
  }

  function finishBattlePhase(currentRoom) {
    const playersObj = currentRoom.players || {};
    const teamsObj = currentRoom.teams || {};
    const wordLimit = currentRoom.currentTurn?.wordLimit || 6;
    const battleResults = {};

    Object.entries(teamsObj).forEach(([tid, team]) => {
      const pIds = Object.keys(playersObj).filter((pid) => playersObj[pid].team === tid);
      if (pIds.length === 0) return;
      const pA = playersObj[pIds[0]];
      const pB = pIds[1] ? playersObj[pIds[1]] : null;
      const wA = toArray(pA?.words);
      const wB = pB ? toArray(pB.words) : buildSoloMockWords(wA, wordLimit);
      const pairs = autoMatchLists(wA, wB);
      battleResults[tid] = {
        name: team.name,
        color: team.color,
        playerAName: pA?.name || "Gracz 1",
        playerBName: pB?.name || "Bot (Test)",
        wordsA: wA,
        wordsB: wB,
        matchedPairs: pairs,
      };
    });

    playTone("match", mutedRef.current);
    update(ref(db, `rooms/${roomCode}`), {
      phase: "BATTLE_RESULT",
      "currentTurn/battleResults": battleResults,
    });
  }

  function handleBoardClick(e) {
    if (!effectiveAdmin || !editorOpen || !boardBoxRef.current || editingTileIdx !== null) return;
    const rect = boardBoxRef.current.getBoundingClientRect();
    const x = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1));
    const y = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1));

    if (editorMode === "add") {
      const wordCycle = [5, 6, 7, 5, 8, 6];
      const next = tiles.map((t, idx) =>
        idx === tiles.length - 1 && tiles.length > 1 && t.type === "FINISH"
          ? { ...t, type: "NORMAL", wordLimit: wordCycle[idx % wordCycle.length] }
          : t
      );
      const newType = next.length === 0 ? "START" : "FINISH";
      next.push({ id: next.length, x, y, type: newType, wordLimit: newType === "START" ? 5 : 6 });
      saveTilesForCurrentMap(next);
    } else if (editorMode === "move" && movingTileIdx !== null) {
      const next = tiles.map((t, idx) => (idx === movingTileIdx ? { ...t, x, y } : t));
      saveTilesForCurrentMap(next);
      setMovingTileIdx(null);
      setEditorMode("edit");
    }
  }

  function popLastTile() {
    if (!effectiveAdmin || tiles.length === 0) return;
    const next = tiles.slice(0, -1);
    if (next.length > 1) next[next.length - 1] = { ...next[next.length - 1], type: "FINISH" };
    saveTilesForCurrentMap(next);
  }

  function updateEditedTile(patch) {
    if (!effectiveAdmin || editingTileIdx === null) return;
    const next = tiles.map((t, idx) => (idx === editingTileIdx ? { ...t, ...patch } : t));
    saveTilesForCurrentMap(next);
  }

  function deleteEditedTile() {
    if (!effectiveAdmin || editingTileIdx === null || tiles.length <= 2) return;
    const next = tiles.filter((_, idx) => idx !== editingTileIdx);
    next[0] = { ...next[0], type: "START" };
    next[next.length - 1] = { ...next[next.length - 1], type: "FINISH" };
    saveTilesForCurrentMap(next);
    setEditingTileIdx(null);
  }

  function returnToLobby() {
    if (
      roomRef.current?.phase !== "FINISHED" &&
      !window.confirm("Wrócić do Lobby i przerwać bieżącą rundę?")
    ) {
      return;
    }
    bounceQueueRef.current = {};
    handledBounceAtRef.current = null;
    endedEndsAtRef.current = null;
    seenAwayRef.current = {};
    handledLeaveIdsRef.current = new Set();
    if (alertHideTimerRef.current) {
      clearTimeout(alertHideTimerRef.current);
      alertHideTimerRef.current = null;
    }
    setActiveAlert(null);
    setEditorOpen(false);
    setEditingTileIdx(null);
    setMovingTileIdx(null);
    setJsonModalOpen(false);
    setDevOpen(false);

    const playerResets = {};
    Object.keys(roomRef.current?.players || {}).forEach((pid) => {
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
    const fresh = generateRoomCode();
    safeStorageSet("session", "dopasowani_tv_room", fresh);
    setDisplayPositions({});
    bounceQueueRef.current = {};
    handledBounceAtRef.current = null;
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
    setRoomCode(fresh);
  }

  function exitTvLobby() {
    const count = Object.keys(roomRef.current?.players || {}).length;
    if (count === 0) {
      update(ref(db, `rooms/${roomCode}`), { phase: "WELCOME" });
    } else {
      createNewRoom();
    }
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-[#FFF6BF] flex items-center justify-center text-amber-950 font-bold text-xl">
        Łączenie z bazą Dopasowani…
      </div>
    );
  }

  const playersObj = room.players || {};
  const playersList = Object.entries(playersObj).map(([id, p]) => ({ id, ...p }));
  const teamsObj = room.teams || {};
  const currentTurn = room.currentTurn || {};
  const activeTeam = teamsObj[currentTurn.teamId];
  const tileMeta = TILE_INFO[currentTurn.tileType] || TILE_INFO.NORMAL;
  const pawnId = room.settings?.selectedPawnId || "klasyczny";
  const isBoardView = room.phase === "READY" || room.phase === "MOVE";

  // === PEŁNOEKRANOWY WIDOK PLANSZY 2.5D ===
  if (isBoardView) {
    const editingTile = editingTileIdx !== null ? tiles[editingTileIdx] : null;
    const isLargeBoard = currentMap.badgeWidthPct >= 4.5;

    const pawnEntries = Object.entries(teamsObj)
      .map(([tid, team]) => {
        const shownPos =
          displayPositions[tid] !== undefined
            ? displayPositions[tid]
            : Math.min(team.position || 0, maxTileIdx);
        const tile = tiles[Math.min(shownPos, maxTileIdx)] || tiles[0];
        return { tid, team, shownPos, tile };
      })
      .filter((item) => item.tile);

    const groupsByTile = {};
    pawnEntries.forEach((item) => {
      if (!groupsByTile[item.shownPos]) groupsByTile[item.shownPos] = [];
      groupsByTile[item.shownPos].push(item.tid);
    });
    Object.values(groupsByTile).forEach((arr) => arr.sort());

    return (
      <div
        className="h-screen w-screen overflow-hidden relative flex items-center justify-center select-none font-sans text-amber-950"
        style={{ backgroundColor: currentMap.bgFill }}
      >
        <div
          ref={boardBoxRef}
          onClick={handleBoardClick}
          style={{
            width: "min(100vw, calc(100vh * 16 / 9))",
            height: "min(100vh, calc(100vw * 9 / 16))",
          }}
          className={`relative overflow-hidden shadow-2xl ${
            editorOpen && (editorMode === "add" || editorMode === "move") ? "cursor-crosshair" : ""
          }`}
        >
          <SmartAsset
            basePath={currentMap.assetBase}
            alt={currentMap.name}
            className="w-full h-full object-fill pointer-events-none"
            fallback={
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#FFF6BF] text-amber-950 font-black p-8 text-center gap-2">
                <span className="text-2xl">Brak obrazka mapy: {currentMap.name}</span>
                <span className="text-sm font-bold text-amber-800">
                  Zapisz plik jako <code>public{currentMap.assetBase}.png</code> (lub <code>.jpeg</code>) w VS Code!
                </span>
              </div>
            }
          />

          {tiles.map((tile, idx) => {
            const badge = getTileBadge(tile);
            const isBeingEdited = editorOpen && editingTileIdx === idx;
            const isBeingMoved = editorOpen && editorMode === "move" && movingTileIdx === idx;
            const clickableInEdit = effectiveAdmin && editorOpen && editorMode === "edit";

            return (
              <div
                key={idx}
                onClick={(e) => {
                  if (clickableInEdit) {
                    e.stopPropagation();
                    setEditingTileIdx(idx);
                  }
                }}
                style={{
                  left: `${tile.x}%`,
                  top: `${tile.y}%`,
                  width: `${currentMap.badgeWidthPct}%`,
                  backgroundColor: badge.bg,
                  borderColor: badge.color,
                  color: badge.color,
                  transform:
                    isBeingEdited || isBeingMoved
                      ? "translate(-50%, -50%) scale(1.16) scaleY(0.74)"
                      : "translate(-50%, -50%) scaleY(0.74)",
                }}
                className={`absolute aspect-square rounded-full border-[3px] flex flex-col items-center justify-center font-black shadow-md transition-transform leading-none ${
                  clickableInEdit
                    ? "cursor-pointer pointer-events-auto hover:ring-4 hover:ring-amber-400"
                    : "pointer-events-none"
                } ${isBeingEdited || isBeingMoved ? "ring-4 ring-red-500 z-50" : "z-10"}`}
              >
                <span
                  className={
                    isLargeBoard
                      ? badge.text.length > 2
                        ? "text-[clamp(10px,1.05vw,20px)]"
                        : "text-[clamp(16px,2.1vw,38px)]"
                      : "text-[clamp(10px,0.8vw,15px)]"
                  }
                >
                  {badge.text}
                </span>
                {isLargeBoard && badge.sub && (
                  <span className="text-[clamp(8px,0.7vw,12px)] opacity-85 mt-0.5">{badge.sub}</span>
                )}
                {editorOpen && (
                  <span
                    style={{ transform: "translateX(-50%) scaleY(1.35)" }}
                    className="absolute -top-4 left-1/2 bg-amber-950 text-white text-[10px] px-1.5 py-0.5 rounded-md leading-tight shadow"
                  >
                    #{idx}
                  </span>
                )}
              </div>
            );
          })}

          {!editorOpen &&
            pawnEntries.map(({ tid, team, shownPos, tile }) => {
              const meta = TEAMS_META.find((m) => m.id === tid) || TEAMS_META[0];
              const group = groupsByTile[shownPos] || [tid];
              const sameTileIdx = group.indexOf(tid);
              const sameTileCount = group.length;
              const { x: offsetX, y: offsetY, widthScale } = getPawnOffset(sameTileIdx, sameTileCount);
              const isHopping = hoppingTeamId === tid;
              const safeZ =
                15 + Math.round(((tile.y + offsetY) / 100) * 18) + (offsetY > 0 ? 1 : 0);

              return (
                <div
                  key={tid}
                  style={{
                    left: `${tile.x + offsetX}%`,
                    top: `${tile.y + offsetY}%`,
                    width: `${currentMap.pawnWidthPct * widthScale}%`,
                    zIndex: safeZ,
                  }}
                  className={`absolute -translate-x-1/2 transition-all duration-200 ease-out flex flex-col items-center pointer-events-none ${
                    isHopping ? "-translate-y-[108%] scale-110" : "-translate-y-[78%] scale-100"
                  }`}
                >
                  <PawnVisual
                    pawnId={pawnId}
                    color={meta.hex}
                    filter={meta.filter}
                    name={team.name}
                  />
                </div>
              );
            })}

          {/* LEWY GÓRNY RÓG */}
          <div className="absolute top-2.5 left-3 z-40 flex items-center gap-2">
            <div className="px-3.5 py-1.5 rounded-2xl bg-[#FFFDF5]/95 border-2 border-amber-950 shadow-[3px_3px_0_#78350F] flex items-center gap-2">
              <span className="font-black text-sm md:text-base tracking-tight">DOPASOWANI</span>
              <span className="px-2 py-0.5 rounded-lg bg-[#FFF6BF] border border-amber-900 font-black text-xs">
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
              className="px-3 py-1.5 rounded-2xl bg-[#FFFDF5]/95 border-2 border-amber-950 shadow-[3px_3px_0_#78350F] text-xs font-black flex items-center gap-1 hover:bg-amber-100"
            >
              <HelpCircle className="w-4 h-4" /> Legenda
            </button>
          </div>

          {/* PRAWY GÓRNY RÓG */}
          <div className="absolute top-2.5 right-3 z-40 flex items-center gap-2">
            {isRealAdmin && previewAsGuest && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setPreviewAsGuest(false);
                }}
                className="px-3 py-1.5 rounded-2xl bg-amber-400 border-2 border-amber-950 shadow-[3px_3px_0_#78350F] text-xs font-black"
              >
                Wróć do Admina
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                returnToLobby();
              }}
              className="px-3 py-1.5 rounded-2xl bg-[#FFFDF5]/95 border-2 border-amber-950 shadow-[3px_3px_0_#78350F] text-xs font-black flex items-center gap-1.5 hover:bg-amber-100"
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
              className="px-3 py-1.5 rounded-2xl bg-[#FFFDF5]/95 border-2 border-amber-950 shadow-[3px_3px_0_#78350F] text-xs font-black flex items-center gap-1.5 hover:bg-amber-100"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{isFullscreen ? "Wyjdź" : "Pełny ekran"}</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMuted((m) => !m);
              }}
              className="p-2 rounded-2xl bg-[#FFFDF5]/95 border-2 border-amber-950 shadow-[3px_3px_0_#78350F] hover:bg-amber-100"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {effectiveAdmin && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDevOpen((d) => !d);
                }}
                className="px-3 py-1.5 rounded-2xl bg-amber-300 border-2 border-amber-950 shadow-[3px_3px_0_#78350F] text-xs font-black hover:bg-amber-200 flex items-center gap-1"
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

          {showLegend && !editorOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-14 left-3 z-50 bg-[#FFFDF5]/95 border-[3px] border-amber-950 rounded-2xl p-3 shadow-[4px_4px_0_#78350F] space-y-1.5 text-xs font-bold max-w-sm"
            >
              <div className="px-2 py-1.5 rounded-lg bg-blue-100 border-2 border-blue-700 text-blue-950">
                <b>5–8</b> = ilość słów do wpisania (losowo Słowo lub Obrazek)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {["TABOO", "FAST", "SHORTCUT", "TRAP", "REVERSE", "BATTLE"].map((k) => (
                  <div
                    key={k}
                    className="px-2 py-1 rounded-lg border-2 flex items-center gap-1.5"
                    style={{
                      backgroundColor: TILE_INFO[k].bg,
                      borderColor: TILE_INFO[k].color,
                      color: TILE_INFO[k].color,
                    }}
                  >
                    <span className="font-black">{TILE_INFO[k].short}</span>
                    <span>{TILE_INFO[k].label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {effectiveAdmin && devOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-14 right-3 z-50 bg-[#FFFDF5]/95 border-[3px] border-amber-950 rounded-2xl p-3 shadow-[4px_4px_0_#78350F] flex flex-col gap-2 text-xs font-bold w-64"
            >
              <button
                onClick={() => {
                  setEditorOpen(true);
                  setEditorMode("edit");
                  setEditingTileIdx(null);
                  setMovingTileIdx(null);
                  setDevOpen(false);
                }}
                className="px-3 py-2.5 rounded-xl bg-amber-300 border-2 border-amber-950 flex items-center gap-2 font-black"
              >
                <Sliders className="w-4 h-4" /> Edytuj pola mapy ({tiles.length})
              </button>
              <button
                onClick={() => openJsonModal("export")}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-amber-900 flex items-center gap-2 font-black hover:bg-amber-100"
              >
                <Copy className="w-4 h-4" /> Eksport / Import JSON pól
              </button>
              <button
                onClick={() => {
                  safeStorageRemove("local", `dopasowani_map_${currentMap.id}_v3`);
                  saveTilesForCurrentMap(currentMap.defaultTiles);
                }}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-amber-900 text-left"
              >
                Resetuj domyślne pola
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
              className="absolute top-14 left-1/2 -translate-x-1/2 z-40 bg-[#FFFDF5]/95 border-[3px] border-amber-950 rounded-2xl px-4 py-2.5 shadow-[5px_5px_0_#78350F] flex flex-wrap items-center justify-center gap-2 text-xs font-black max-w-[95%]"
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
                  editorMode === "add" ? "bg-green-400" : "bg-white"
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
                onClick={() => {
                  if (confirm("Wyczyścić wszystkie pola i wstawić je od zera?")) {
                    saveTilesForCurrentMap([]);
                    setEditorMode("add");
                    setEditingTileIdx(null);
                  }
                }}
                className="px-2.5 py-1.5 rounded-xl bg-red-100 border-2 border-red-700 text-red-900"
              >
                Od zera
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

          {effectiveAdmin && editorOpen && editorMode === "move" && movingTileIdx !== null && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-5 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white border-[3px] border-amber-950 rounded-2xl px-5 py-3 shadow-[5px_5px_0_#78350F] flex items-center gap-3 font-black text-sm"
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
                className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 w-full max-w-lg shadow-[8px_8px_0_#78350F] space-y-5 max-h-[90%] overflow-y-auto"
              >
                <div className="flex items-center justify-between border-b-2 border-amber-200 pb-3">
                  <div>
                    <h3 className="text-2xl font-black">Edycja pola #{editingTileIdx}</h3>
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
                        className={`py-3 rounded-2xl border-[3px] border-amber-950 font-black text-xl transition ${
                          (editingTile.wordLimit || 5) === cnt
                            ? "bg-blue-500 text-white shadow-[3px_3px_0_#78350F]"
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
                      { type: "BATTLE", title: "Bitwa Wszystkich", desc: "W kolejnej turze grają wszyscy naraz; każdy rusza się za trafienia" },
                      { type: "START", title: "Pole START", desc: "Początek trasy" },
                      { type: "FINISH", title: "Pole META", desc: "Koniec trasy (min. 2 trafienia)" },
                    ].map((opt) => {
                      const info = TILE_INFO[opt.type];
                      const active = editingTile.type === opt.type;
                      return (
                        <button
                          key={opt.type}
                          onClick={() => updateEditedTile({ type: opt.type })}
                          className={`p-3 rounded-2xl border-[3px] text-left flex items-start gap-2.5 transition ${
                            active
                              ? "border-amber-950 bg-amber-300 shadow-[3px_3px_0_#78350F]"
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
                        setEditorMode("move");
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
                    className="px-5 py-2.5 rounded-xl bg-green-400 border-2 border-amber-950 font-black text-sm shadow-[3px_3px_0_#78350F]"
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
                className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-5 w-full max-w-2xl shadow-[8px_8px_0_#78350F] space-y-3"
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
                        className="px-4 py-2 rounded-xl bg-green-400 border-2 border-amber-950 font-black text-xs flex items-center gap-1.5 shadow-[2px_2px_0_#78350F]"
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
                      className="px-4 py-2 rounded-xl bg-green-400 border-2 border-amber-950 font-black text-xs shadow-[2px_2px_0_#78350F]"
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

          {!editorOpen && !jsonModalOpen && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[90%] max-w-3xl bg-[#FFFDF5]/95 border-[3px] border-amber-950 rounded-2xl px-4 py-2 md:py-2.5 shadow-[4px_4px_0_#78350F] flex items-center justify-between gap-3 z-40">
              {room.phase === "READY" && activeTeam && (
                <>
                  <div>
                    <div className="text-[11px] font-black uppercase tracking-wider text-amber-800 leading-tight">
                      {currentTurn.tileType === "BATTLE"
                        ? `Tura drużyny ${activeTeam.name} · Pole ${activeTeam.position || 0}/${maxTileIdx}`
                        : `Następna tura · Pole ${activeTeam.position || 0}/${maxTileIdx}`}
                    </div>
                    <div className="text-lg md:text-xl font-black flex items-center gap-2 flex-wrap leading-tight">
                      <span
                        style={{
                          color: currentTurn.tileType === "BATTLE" ? "#B45309" : activeTeam.color,
                        }}
                      >
                        {currentTurn.tileType === "BATTLE" ? "BITWA WSZYSTKICH!" : activeTeam.name}
                      </span>
                      <span
                        className="text-xs px-2 py-0.5 rounded-full border-2 font-black"
                        style={{
                          backgroundColor: tileMeta.bg,
                          borderColor: tileMeta.color,
                          color: tileMeta.color,
                        }}
                      >
                        {currentTurn.tileType === "NORMAL"
                          ? `${currentTurn.wordLimit || 5} SŁÓW (Losowanie)`
                          : `${tileMeta.label} (${currentTurn.wordLimit || 5} słów)`}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-amber-900 leading-tight">{tileMeta.desc}</p>
                  </div>
                  <div className="text-right shrink-0 max-w-[48%]">
                    <div className="text-[11px] font-black text-amber-800 mb-0.5">
                      {currentTurn.tileType === "BATTLE" ? "Gotowość graczy:" : "Gotowość drużyny:"}
                    </div>
                    <div className="flex gap-1.5 justify-end flex-wrap">
                      {toArray(currentTurn.activePlayerIds).map((pid) => {
                        const p = playersObj[pid];
                        return (
                          <span
                            key={pid}
                            className={`px-2.5 py-0.5 rounded-xl border-2 border-amber-950 text-xs font-black ${
                              p?.ready ? "bg-green-400 text-amber-950" : "bg-amber-100"
                            }`}
                          >
                            {p?.name} {p?.ready ? "✓" : "…"}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {room.phase === "MOVE" && (
                <div className="w-full flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-black uppercase text-amber-800 leading-tight">
                      Ruch wykonany
                    </div>
                    <div className="text-sm md:text-lg font-black leading-tight">{room.lastMoveText}</div>
                  </div>
                  <div className="text-xs font-black bg-amber-300 px-3 py-1.5 rounded-xl border-2 border-amber-950 shrink-0">
                    Host klika „Następna tura” →
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // === POZOSTAŁE EKRANY TV ===
  const stats = room.stats || createEmptyStats();
  const totalAlerts = playersList.reduce((acc, p) => acc + (p.leftScreenCount || 0), 0);
  const topCheater = [...playersList].sort((a, b) => (b.leftScreenCount || 0) - (a.leftScreenCount || 0))[0];
  const promptTextLen = (currentTurn.prompt?.text || "").length;

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#FFF6BF] text-amber-950 flex flex-col select-none font-sans">
      <header className="shrink-0 px-4 py-1.5 flex items-center justify-between border-b-2 border-amber-300/70 bg-[#FFF2A6]/80 gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span className="text-xl md:text-2xl font-black tracking-tight text-amber-950">DOPASOWANI</span>
          <span className="px-3 py-0.5 rounded-full bg-white border-2 border-amber-900 font-black text-sm shadow-[2px_2px_0_#78350F]">
            POKÓJ: {roomCode}
          </span>
          {effectiveAdmin && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-amber-950 text-xs font-black flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" /> ADMIN · PREMIUM
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isRealAdmin && previewAsGuest && (
            <button
              onClick={() => setPreviewAsGuest(false)}
              className="px-3 py-1.5 rounded-xl bg-amber-400 border-2 border-amber-950 text-xs font-black"
            >
              Wróć do Admina
            </button>
          )}
          {room.phase !== "WELCOME" && room.phase !== "LOBBY" && (
            <button
              onClick={returnToLobby}
              className="px-3 py-1.5 rounded-xl bg-[#FFFDF5] border-2 border-amber-900 text-xs font-black shadow-[2px_2px_0_#78350F] flex items-center gap-1.5 hover:bg-amber-100"
              title="Wróć do Lobby"
            >
              <RotateCcw className="w-4 h-4" /> Lobby
            </button>
          )}
          {room.phase === "LOBBY" && (
            <button
              onClick={exitTvLobby}
              className="px-3 py-1.5 rounded-xl bg-[#FFFDF5] border-2 border-amber-900 text-xs font-black shadow-[2px_2px_0_#78350F] flex items-center gap-1.5 hover:bg-amber-100"
              title="Opuść Lobby"
            >
              <LogOut className="w-4 h-4" /> {playersList.length === 0 ? "Start" : "Nowy pokój"}
            </button>
          )}
          <button
            onClick={toggleFullscreen}
            className="px-3 py-1.5 rounded-xl bg-[#FFFDF5] border-2 border-amber-900 text-xs font-black shadow-[2px_2px_0_#78350F] flex items-center gap-1.5 hover:bg-amber-100"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            {isFullscreen ? "Wyjdź" : "Pełny ekran"}
          </button>
          <button
            onClick={() => setMuted((m) => !m)}
            className="p-2 rounded-xl bg-[#FFFDF5] border-2 border-amber-900 shadow-[2px_2px_0_#78350F] hover:bg-amber-100"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          {effectiveAdmin ? (
            <button
              onClick={() => setDevOpen((d) => !d)}
              className="px-3 py-1.5 rounded-xl bg-amber-300 border-2 border-amber-950 text-xs font-black shadow-[2px_2px_0_#78350F] flex items-center gap-1 hover:bg-amber-200"
            >
              <Shield className="w-3.5 h-3.5" /> Admin
            </button>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-3 py-1.5 rounded-xl bg-[#FFFDF5] border-2 border-amber-900 text-xs font-bold shadow-[2px_2px_0_#78350F] hover:bg-amber-100 flex items-center gap-1"
              title="Zaloguj / Zarejestruj"
            >
              <Lock className="w-3.5 h-3.5" /> {authUser ? "Konto" : "Zaloguj"}
            </button>
          )}
        </div>
      </header>

      {effectiveAdmin && devOpen && (
        <div className="bg-amber-100 border-b-2 border-amber-400 px-6 py-2 flex flex-wrap items-center gap-3 text-xs font-bold">
          <button
            onClick={() => {
              setPreviewAsGuest(true);
              setDevOpen(false);
            }}
            className="px-3 py-1 rounded-lg bg-blue-100 border-2 border-blue-800 text-blue-950 flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" /> Podgląd jako gracz
          </button>
          <button
            onClick={() => createNewRoom()}
            className="px-3 py-1 rounded-lg bg-white border-2 border-amber-900"
          >
            Nowy kod pokoju
          </button>
          <button
            onClick={() => {
              setDevOpen(false);
              signOut(auth);
            }}
            className="px-3 py-1 rounded-lg bg-red-100 border-2 border-red-700 text-red-900 flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Wyloguj
          </button>
          <span className="text-amber-800">
            Baza: {PROMPTS.WORD.length} słów · {PROMPTS.TABOO.length} Tabu · {PROMPTS.IMAGE.length} obrazków
          </span>
        </div>
      )}

      {isLocalhost && (room.phase === "WELCOME" || room.phase === "LOBBY") && (
        <div className="bg-orange-200 border-b-2 border-orange-500 px-6 py-2 text-center text-sm font-bold text-orange-950">
          Otworzyłeś grę przez <code>localhost</code> — otwórz adres <b>Network</b> z terminala (np.{" "}
          <code>http://192.168.0.29:5173</code>), żeby telefon połączył się z kodem QR!
        </div>
      )}

      <main className="flex-1 min-h-0 overflow-hidden flex items-center justify-center p-2 md:p-3">
        {activeAlert && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[75] w-[92vw] max-w-2xl bg-red-600 text-white border-4 border-amber-950 rounded-2xl p-4 flex items-center justify-center gap-3 text-xl md:text-2xl font-black animate-bounce shadow-[4px_4px_0_#78350F] pointer-events-none">
            <ShieldAlert className="w-8 h-8 shrink-0" />
            <span>ALARM! {activeAlert.playerName} wyszedł z ekranu gry!</span>
          </div>
        )}

        {/* === EKRAN 1: WELCOME === */}
        {room.phase === "WELCOME" && (
          <div className="w-full max-w-xl max-h-full overflow-y-auto bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-4 md:p-6 shadow-[6px_6px_0_#78350F] flex flex-col items-center text-center gap-2.5 md:gap-3.5">
            <h1 className="text-[clamp(1.85rem,4.8vh,3rem)] font-black tracking-tight leading-none">
              Dopasowani
            </h1>

            <div className="p-3 bg-white border-4 border-amber-950 rounded-2xl shadow-[4px_4px_0_#78350F]">
              <QRCodeSVG
                value={joinUrl}
                size={220}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#000000"
                style={{ width: "min(28vh, 200px)", height: "min(28vh, 200px)" }}
              />
            </div>

            <p className="text-xs md:text-sm font-bold max-w-md leading-snug">
              Zeskanuj kod QR telefonem, aby dołączyć jako Host — bez rejestracji i całkowicie za darmo!
            </p>
            <p className="text-[11px] text-amber-800 font-mono bg-amber-100 px-3 py-1 rounded-lg max-w-full truncate">
              {joinUrl}
            </p>

            <div className="w-full max-w-xs flex flex-col gap-2 pt-0.5">
              <button
                onClick={() => update(ref(db, `rooms/${roomCode}`), { phase: "LOBBY" })}
                className="w-full py-2.5 rounded-2xl bg-amber-400 border-[3px] border-amber-950 font-black text-lg shadow-[4px_4px_0_#78350F] hover:bg-amber-300"
              >
                Przejdź do Lobby →
              </button>
              <button
                onClick={() => setShowAuthModal(true)}
                className="w-full py-2 rounded-2xl bg-[#FFF6BF] border-2 border-amber-950 font-bold text-xs md:text-sm hover:bg-amber-200 flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                {authUser ? "Twoje konto" : "Zaloguj / Zarejestruj"}
              </button>

              {!manualJoinOpen ? (
                <button
                  type="button"
                  onClick={() => setManualJoinOpen(true)}
                  className="text-xs font-bold text-amber-900 underline pt-0.5"
                >
                  Otwierasz na telefonie? Wpisz kod pokoju ręcznie
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onManualJoin?.(manualCodeInput);
                  }}
                  className="flex gap-1.5 pt-1"
                >
                  <input
                    type="text"
                    maxLength={6}
                    value={manualCodeInput}
                    onChange={(e) => setManualCodeInput(e.target.value.toUpperCase())}
                    placeholder="Kod pokoju (np. K4WG)"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border-2 border-amber-950 font-black text-sm uppercase text-center"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-xl bg-green-400 border-2 border-amber-950 font-black text-xs"
                  >
                    Dołącz
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* === EKRAN 2: LOBBY === */}
        {room.phase === "LOBBY" && (
          <div className="w-full max-w-6xl max-h-full overflow-y-auto bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-4 md:p-5 shadow-[6px_6px_0_#78350F] grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5 flex flex-col items-center md:items-start gap-2.5 border-b-2 md:border-b-0 md:border-r-2 border-amber-200 pb-4 md:pb-0 md:pr-5">
              <div className="flex items-center gap-3.5">
                <div className="p-2.5 bg-white border-[3px] border-amber-950 rounded-2xl shadow-[3px_3px_0_#78350F] shrink-0">
                  <QRCodeSVG
                    value={joinUrl}
                    size={160}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                    style={{ width: "min(18vh, 135px)", height: "min(18vh, 135px)" }}
                  />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-black leading-tight">Dołącz do gry</h2>
                  <p className="text-sm font-black text-amber-900 mt-0.5">Kod: {roomCode}</p>
                  <p className="text-xs text-amber-700 mt-0.5">Zeskanuj aparatem w telefonie</p>
                </div>
              </div>

              <div className="w-full space-y-2 mt-0.5">
                <div className="p-2.5 rounded-2xl bg-[#FFF6BF] border-2 border-amber-900">
                  <div className="flex items-center justify-between text-xs font-black uppercase text-amber-900">
                    <span>Plansza</span>
                    {!isPremium && (
                      <span className="flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Premium
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex gap-2 flex-wrap">
                    {MAPS_CATALOG.map((m) => {
                      const locked = m.premium && !isPremium;
                      return (
                        <button
                          key={m.id}
                          disabled={locked}
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold border-2 border-amber-900 ${
                            selectedMapId === m.id
                              ? "bg-amber-400"
                              : locked
                              ? "bg-amber-100/60 opacity-50 cursor-not-allowed"
                              : "bg-white"
                          }`}
                        >
                          {locked ? "🔒 " : ""}
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-2.5 rounded-2xl bg-[#FFF6BF] border-2 border-amber-900">
                  <div className="flex items-center justify-between text-xs font-black uppercase text-amber-900 mb-1.5">
                    <span>Pionki</span>
                    {!isPremium && (
                      <span className="flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Premium
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {PAWNS_CATALOG.map((p) => {
                      const locked = p.premium && !isPremium;
                      return (
                        <button
                          key={p.id}
                          disabled={locked}
                          onClick={() => update(ref(db, `rooms/${roomCode}/settings`), { selectedPawnId: p.id })}
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold border-2 border-amber-900 flex items-center gap-1.5 ${
                            pawnId === p.id
                              ? "bg-amber-400"
                              : locked
                              ? "bg-amber-100/60 opacity-50 cursor-not-allowed"
                              : "bg-white hover:bg-amber-100"
                          }`}
                        >
                          {!locked && (
                            <span className="w-4 h-5 inline-flex">
                              <PawnVisual pawnId={p.id} color="#2563EB" filter="hue-rotate(0deg)" name={p.name} />
                            </span>
                          )}
                          {locked ? "🔒 " : ""}
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="text-xs font-bold text-amber-900 bg-amber-100 px-3 py-2 rounded-xl border border-amber-300">
                  Plansza: <b>{currentMap.name}</b> ({tiles.length} pól) · Czas:{" "}
                  <b>{room.settings?.roundTimeSec || 40}s</b>
                  {room.settings?.testSoloMode ? " · Tryb testowy: WŁ." : ""}
                </div>
              </div>
            </div>

            <div className="md:col-span-7 flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-xl md:text-2xl font-black flex items-center gap-2 mb-2">
                  <Users className="w-5 h-5" /> Gracze i Drużyny ({playersList.length})
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TEAMS_META.map((tm) => {
                    const members = playersList.filter((p) => p.team === tm.id);
                    return (
                      <div
                        key={tm.id}
                        className="p-2.5 rounded-2xl border-[3px] border-amber-950 shadow-[3px_3px_0_#78350F]"
                        style={{ backgroundColor: tm.light }}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-black text-sm" style={{ color: tm.hex }}>
                            {tm.name}
                          </span>
                          <span className="text-xs font-black bg-white px-2 py-0.5 rounded-full border border-amber-900">
                            {members.length}/2
                          </span>
                        </div>
                        <div className="space-y-1 min-h-[44px]">
                          {members.length === 0 ? (
                            <div className="text-xs text-amber-900/50 italic">Wolne miejsce…</div>
                          ) : (
                            members.map((m) => (
                              <div
                                key={m.id}
                                className="bg-white px-2 py-0.5 rounded-lg border border-amber-900 text-xs font-bold flex items-center gap-1"
                              >
                                {m.isHost && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                                <span className="truncate">{m.name}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="bg-amber-200/70 border-2 border-amber-900 rounded-2xl p-3 text-center font-bold text-sm">
                  Host ({playersList.find((p) => p.isHost)?.name || "pierwszy gracz"}) wybiera ustawienia i klika{" "}
                  <span className="font-black uppercase">START GRY</span> na swoim telefonie.
                </div>
                <button
                  onClick={exitTvLobby}
                  className="w-full py-2 rounded-xl bg-white border-2 border-amber-900 font-black text-xs hover:bg-amber-100 flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  {playersList.length === 0 ? "← Wróć na ekran startowy" : "Opuść Lobby i utwórz nowy pokój"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* === EKRAN 2B: LOSOWANIE SŁOWO / OBRAZEK === */}
        {room.phase === "ROLLING" && (
          <div className="w-full max-w-4xl max-h-full bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-5 md:p-8 shadow-[8px_8px_0_#78350F] flex flex-col items-center text-center gap-4 md:gap-6">
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              <span
                className="px-5 py-1.5 rounded-2xl text-white font-black text-2xl md:text-3xl border-[3px] border-amber-950"
                style={{
                  backgroundColor:
                    currentTurn.tileType === "BATTLE" ? "#B45309" : activeTeam?.color || "#2563EB",
                }}
              >
                {currentTurn.tileType === "BATTLE" ? "BITWA WSZYSTKICH!" : activeTeam?.name}
              </span>
              <span className="px-4 py-1.5 rounded-2xl bg-blue-100 border-[3px] border-blue-800 text-blue-950 font-black text-xl md:text-2xl">
                {currentTurn.wordLimit || 5} SŁÓW DO WPISANIA
              </span>
              {currentTurn.tileType === "TABOO" && (
                <span className="px-4 py-1.5 rounded-2xl bg-orange-100 border-[3px] border-orange-700 text-orange-950 font-black text-xl md:text-2xl">
                  TABU (ZAKAZANE SŁOWA)
                </span>
              )}
            </div>

            <div className="text-sm md:text-base font-black uppercase tracking-widest text-amber-800">
              {rollLocked ? "Wylosowano kategorię!" : "Losuję kategorię rundy…"}
            </div>

            <div className="grid grid-cols-2 gap-5 w-full max-w-2xl">
              <div
                className={`p-6 md:p-8 rounded-3xl border-4 border-amber-950 flex flex-col items-center gap-3 transition-all ${
                  rollPreview === "WORD"
                    ? "bg-amber-400 scale-105 shadow-[6px_6px_0_#78350F]"
                    : "bg-[#FFF6BF] opacity-40 scale-95"
                }`}
              >
                <Type className="w-14 h-14 md:w-16 md:h-16" />
                <span className="text-2xl md:text-4xl font-black">SŁOWO</span>
              </div>
              <div
                className={`p-6 md:p-8 rounded-3xl border-4 border-amber-950 flex flex-col items-center gap-3 transition-all ${
                  rollPreview === "IMAGE"
                    ? "bg-green-400 scale-105 shadow-[6px_6px_0_#78350F]"
                    : "bg-[#FFF6BF] opacity-40 scale-95"
                }`}
              >
                <ImageIcon className="w-14 h-14 md:w-16 md:h-16" />
                <span className="text-2xl md:text-4xl font-black">OBRAZEK</span>
              </div>
            </div>
          </div>
        )}

        {/* === EKRAN 2C: ODLICZANIE 3..2..1 === */}
        {room.phase === "COUNTDOWN" && (
          <div className="w-full max-w-3xl max-h-full bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 md:p-10 shadow-[8px_8px_0_#78350F] flex flex-col items-center text-center gap-4">
            <span
              className="px-6 py-2 rounded-2xl text-white font-black text-2xl md:text-3xl border-[3px] border-amber-950"
              style={{
                backgroundColor:
                  currentTurn.nextPhaseAfterCountdown === "ALL_BATTLE"
                    ? "#B45309"
                    : activeTeam?.color || "#2563EB",
              }}
            >
              {currentTurn.nextPhaseAfterCountdown === "ALL_BATTLE"
                ? `BITWA WSZYSTKICH · ${currentTurn.promptKind === "IMAGE" ? "OBRAZEK" : "SŁOWO"}`
                : `${activeTeam?.name} · ${
                    currentTurn.tileType === "TABOO"
                      ? `TABU (${currentTurn.promptKind === "IMAGE" ? "OBRAZEK" : "SŁOWO"})`
                      : currentTurn.promptKind === "IMAGE"
                      ? "OBRAZEK"
                      : "SŁOWO"
                  }`}
            </span>
            <div className="text-sm md:text-base font-black uppercase tracking-widest text-amber-800">
              Przygotujcie klawiatury! ({currentTurn.wordLimit || 5} słów)
            </div>
            <div className="text-[clamp(5rem,18vh,9rem)] leading-none font-black text-amber-950 animate-bounce">
              {countdownNum > 0 ? countdownNum : "START!"}
            </div>
          </div>
        )}

        {/* === EKRAN 3: AKCJA (DOPASOWANY 100% DO WYSOKOŚCI KAŻDEGO TV) === */}
        {(room.phase === "INPUT" || room.phase === "ALL_BATTLE") && (
          <div className="w-[96vw] max-w-[1650px] h-full bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-3 md:p-5 shadow-[6px_6px_0_#78350F] flex flex-col justify-between gap-2.5 md:gap-3 overflow-hidden">
            <div className="shrink-0 w-full flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className="px-5 py-1.5 rounded-2xl text-white font-black text-2xl md:text-3xl border-[3px] border-amber-950 shadow-[3px_3px_0_#78350F]"
                  style={{
                    backgroundColor: room.phase === "ALL_BATTLE" ? "#B45309" : activeTeam?.color || "#2563EB",
                  }}
                >
                  {room.phase === "ALL_BATTLE" ? "BITWA WSZYSTKICH!" : activeTeam?.name}
                </span>
                <span className="px-4 py-1.5 rounded-xl bg-blue-100 border-2 border-blue-800 text-blue-950 font-black text-base md:text-lg">
                  Limit: {currentTurn.wordLimit || 5} słów
                </span>
                {currentTurn.tileType !== "NORMAL" && (
                  <span
                    className="px-4 py-1.5 rounded-xl border-2 font-black text-base md:text-lg"
                    style={{ backgroundColor: tileMeta.bg, borderColor: tileMeta.color, color: tileMeta.color }}
                  >
                    {tileMeta.label}
                  </span>
                )}
              </div>

              <div
                className={`text-4xl md:text-6xl font-black px-5 py-1.5 rounded-2xl border-[3px] border-amber-950 shadow-[4px_4px_0_#78350F] leading-none ${
                  secondsLeft <= 5 ? "bg-red-500 text-white animate-pulse" : "bg-[#FFF6BF]"
                }`}
              >
                0:{String(secondsLeft).padStart(2, "0")}
              </div>
            </div>

            <div className="flex-1 min-h-0 w-full py-3 px-4 rounded-2xl bg-[#FFF6BF] border-4 border-amber-950 flex flex-col items-center justify-center text-center gap-2 overflow-hidden">
              {currentTurn.prompt?.slug ? (
                <>
                  <div className="flex-1 min-h-0 w-full flex items-center justify-center">
                    <div className="h-full max-h-[54vh] aspect-square max-w-full bg-white border-4 border-amber-950 rounded-3xl p-1 shadow-[6px_6px_0_#78350F] flex items-center justify-center overflow-hidden">
                      <SmartAsset
                        basePath={`/assets/images/${currentTurn.prompt.slug}`}
                        alt={currentTurn.prompt.label}
                        className="w-full h-full object-contain scale-[1.12] grayscale contrast-125 mix-blend-multiply"
                        fallback={
                          <div className="w-full h-full flex flex-col items-center justify-center border-4 border-dashed border-amber-950 rounded-2xl px-4 text-center">
                            <span className="text-3xl md:text-5xl font-black tracking-tight text-amber-950">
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
                  <div className="shrink-0 text-sm md:text-xl font-black uppercase tracking-widest text-amber-800">
                    Wpisujcie skojarzenia do obrazka!
                  </div>
                </>
              ) : (
                <div
                  className={`font-black tracking-wide text-amber-950 break-words max-w-full px-4 leading-[1.06] ${
                    promptTextLen > 14
                      ? "text-[clamp(2rem,5.5vw,5.5rem)]"
                      : "text-[clamp(2.8rem,7.8vw,7.8rem)]"
                  }`}
                >
                  {currentTurn.prompt?.text}
                </div>
              )}

              {currentTurn.tileType === "TABOO" && currentTurn.prompt?.forbidden && (
                <div className="shrink-0 px-5 py-1.5 md:py-2 rounded-2xl bg-red-100 border-[3px] border-red-600 text-red-900 font-black text-lg md:text-3xl">
                  ZAKAZANE SŁOWA: {toArray(currentTurn.prompt.forbidden).join(" · ")}
                </div>
              )}
            </div>

            <div className="shrink-0 w-full flex justify-center gap-2.5 flex-wrap">
              {(room.phase === "ALL_BATTLE" ? Object.keys(playersObj) : toArray(currentTurn.activePlayerIds)).map(
                (pid) => {
                  const p = playersObj[pid];
                  if (!p) return null;
                  const count = toArray(p.words).length;
                  const limit = currentTurn.wordLimit || 5;
                  const tMeta = TEAMS_META.find((t) => t.id === p.team) || TEAMS_META[0];
                  return (
                    <div
                      key={pid}
                      className="flex items-center gap-2.5 px-4 py-1.5 rounded-2xl border-2 border-amber-950"
                      style={{ backgroundColor: room.phase === "ALL_BATTLE" ? tMeta.light : "#FEF3C7" }}
                    >
                      <span
                        className="font-black text-base md:text-xl"
                        style={{ color: room.phase === "ALL_BATTLE" ? tMeta.hex : "#451A03" }}
                      >
                        {p.name}
                      </span>
                      <div className="flex gap-1">
                        {Array.from({ length: limit }).map((_, dot) => (
                          <span
                            key={dot}
                            className={`w-4 h-4 md:w-5 md:h-5 rounded-full border-2 border-amber-950 ${
                              dot < count ? "bg-green-500" : "bg-white"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* === EKRAN 3B: WYNIKI BITWY WSZYSTKICH (WSZYSTKIE ODPOWIEDZI) === */}
        {room.phase === "BATTLE_RESULT" && (
          <div className="w-[96vw] max-w-[1650px] h-full bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-3.5 md:p-5 shadow-[6px_6px_0_#78350F] flex flex-col gap-3 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between border-b-2 border-amber-200 pb-2 flex-wrap gap-2">
              <div>
                <h2 className="text-2xl md:text-3xl font-black leading-tight">WYNIKI BITWY WSZYSTKICH!</h2>
                <p className="text-xs md:text-sm font-bold text-amber-800">
                  Każda drużyna przesuwa pionek o liczbę swoich wspólnych trafień.
                </p>
              </div>
              <span className="text-sm md:text-base font-black bg-amber-200 px-4 py-1.5 rounded-xl border-2 border-amber-900 flex items-center gap-2">
                <Gavel className="w-4 h-4 md:w-5 md:h-5" /> Sędziuje:{" "}
                {playersObj[currentTurn.judgePlayerId]?.name || "Host"}
              </span>
            </div>

            {(() => {
              const results = currentTurn.battleResults || {};
              const entries = Object.entries(results);
              const limit = currentTurn.wordLimit || 6;
              const gridCols =
                entries.length <= 2
                  ? "grid-cols-1 md:grid-cols-2"
                  : entries.length <= 4
                  ? "grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3";

              return (
                <div className={`flex-1 min-h-0 overflow-y-auto pr-1 grid ${gridCols} gap-3 content-start`}>
                  {entries.map(([tid, r]) => {
                    const wordsA = toArray(r.wordsA);
                    const wordsB = toArray(r.wordsB);
                    const pairs = toArray(r.matchedPairs);
                    const matchedIdxA = new Set(pairs.map((p) => p.idxA));
                    const matchedIdxB = new Set(pairs.map((p) => p.idxB));

                    return (
                      <div
                        key={tid}
                        className="p-3 rounded-2xl border-[3px] border-amber-950 bg-[#FFF6BF] shadow-[3px_3px_0_#78350F] flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2 border-b-2 border-amber-300 pb-1.5">
                          <span
                            className="px-3 py-0.5 rounded-xl text-white font-black text-lg border-2 border-amber-950"
                            style={{ backgroundColor: r.color }}
                          >
                            {r.name}
                          </span>
                          <span className="text-xl md:text-2xl font-black text-amber-950">
                            +{pairs.length} PKT
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <div className="text-xs font-black text-center uppercase text-amber-900 truncate">
                              {r.playerAName}
                            </div>
                            {Array.from({ length: limit }).map((_, i) => {
                              const w = wordsA[i];
                              const isMatch = matchedIdxA.has(i);
                              return (
                                <div
                                  key={i}
                                  className={`px-2 py-0.5 rounded-lg border-2 text-xs md:text-sm font-bold flex items-center justify-between gap-1 ${
                                    isMatch
                                      ? "bg-green-200 border-green-700 text-green-950"
                                      : "bg-white border-amber-900/60"
                                  }`}
                                >
                                  <span className="truncate">
                                    {i + 1}. {w || "—"}
                                  </span>
                                  {isMatch && <Check className="w-3.5 h-3.5 text-green-700 shrink-0" />}
                                </div>
                              );
                            })}
                          </div>

                          <div className="space-y-1">
                            <div className="text-xs font-black text-center uppercase text-amber-900 truncate">
                              {r.playerBName}
                            </div>
                            {Array.from({ length: limit }).map((_, i) => {
                              const w = wordsB[i];
                              const isMatch = matchedIdxB.has(i);
                              return (
                                <div
                                  key={i}
                                  className={`px-2 py-0.5 rounded-lg border-2 text-xs md:text-sm font-bold flex items-center justify-between gap-1 ${
                                    isMatch
                                      ? "bg-green-200 border-green-700 text-green-950"
                                      : "bg-white border-amber-900/60"
                                  }`}
                                >
                                  <span className="truncate">
                                    {i + 1}. {w || "—"}
                                  </span>
                                  {isMatch && <Check className="w-3.5 h-3.5 text-green-700 shrink-0" />}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {pairs.length === 0 ? (
                            <span className="text-xs font-bold text-amber-800">Brak wspólnych trafień</span>
                          ) : (
                            pairs.map((pair, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-lg bg-white border-2 border-green-700 text-green-900 text-xs font-black"
                              >
                                {pair.wordA === pair.wordB ? pair.wordA : `${pair.wordA} = ${pair.wordB}`}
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

        {/* === EKRAN 4: WERYFIKACJA SŁÓW === */}
        {room.phase === "JUDGE" && (
          <div className="w-[96vw] max-w-6xl h-full bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-3.5 md:p-5 shadow-[6px_6px_0_#78350F] flex flex-col gap-3 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between border-b-2 border-amber-200 pb-2 flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="px-4 py-1 rounded-2xl text-white font-black text-xl md:text-2xl border-[3px] border-amber-950"
                  style={{ backgroundColor: activeTeam?.color || "#2563EB" }}
                >
                  {activeTeam?.name}
                </span>
                <span className="px-3 py-1 rounded-xl bg-blue-100 border-2 border-blue-800 text-blue-950 font-black text-xs md:text-sm">
                  Limit {currentTurn.wordLimit || 5} słów
                </span>
              </div>
              <span className="text-sm md:text-base font-black bg-amber-200 px-4 py-1.5 rounded-xl border-2 border-amber-900 flex items-center gap-2">
                <Gavel className="w-4 h-4 md:w-5 md:h-5" /> Sędziuje: {playersObj[currentTurn.judgePlayerId]?.name || "Host"}
              </span>
            </div>

            {(() => {
              const activeIds = toArray(currentTurn.activePlayerIds);
              const pA = playersObj[activeIds[0]];
              const pB = activeIds[1]
                ? playersObj[activeIds[1]]
                : { name: "Bot (Test)", words: toArray(currentTurn.soloMockWordsB) };
              const wordsA = toArray(pA?.words);
              const wordsB = toArray(pB?.words);
              const limit = currentTurn.wordLimit || 5;
              const pairs = toArray(currentTurn.matchedPairs);
              const matchedIdxA = new Set(pairs.map((p) => p.idxA));
              const matchedIdxB = new Set(pairs.map((p) => p.idxB));
              const forbidden =
                currentTurn.tileType === "TABOO" ? toArray(currentTurn.prompt?.forbidden) : [];
              const mult = currentTurn.tileType === "FAST" ? 2 : 1;
              const compactRow = limit > 6;
              const guessesObj = currentTurn.guesses || {};
              const guessesList = Object.entries(guessesObj);

              return (
                <>
                  <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch overflow-hidden">
                    <div className="md:col-span-4 bg-[#FFF6BF] border-[3px] border-amber-950 rounded-2xl p-3 flex flex-col min-h-0 overflow-hidden">
                      <h3 className="shrink-0 font-black text-xl md:text-2xl mb-2 text-center truncate">{pA?.name}</h3>
                      <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
                        {Array.from({ length: limit }).map((_, i) => {
                          const w = wordsA[i];
                          const isMatch = matchedIdxA.has(i);
                          const isForb = w && isWordForbidden(w, forbidden);
                          return (
                            <div
                              key={i}
                              className={`px-3 ${compactRow ? "py-1 text-sm md:text-base" : "py-1.5 text-base md:text-lg"} rounded-xl border-2 font-bold flex items-center justify-between gap-2 ${
                                isMatch
                                  ? "bg-green-200 border-green-700 text-green-950"
                                  : isForb
                                  ? "bg-red-200 border-red-700 text-red-950 line-through"
                                  : "bg-white border-amber-900"
                              }`}
                            >
                              <span className="truncate">
                                {i + 1}. {w || "—"}
                              </span>
                              {isMatch && <Check className="w-5 h-5 text-green-700 shrink-0" />}
                              {isForb && <span className="text-[10px] font-black no-underline shrink-0">TABU</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="md:col-span-4 flex flex-col items-center justify-center bg-amber-100 border-[3px] border-amber-950 rounded-2xl p-4 text-center gap-2.5 min-h-0 overflow-hidden">
                      <div className="shrink-0 w-12 h-12 rounded-full bg-green-500 border-[3px] border-amber-950 flex items-center justify-center text-white shadow-[3px_3px_0_#78350F]">
                        <Check className="w-7 h-7 stroke-[3]" />
                      </div>
                      <div className="space-y-1.5 w-full flex-1 min-h-0 overflow-y-auto flex flex-col justify-center">
                        {pairs.length === 0 ? (
                          <div className="text-base font-bold text-amber-800">Brak wspólnych trafień</div>
                        ) : (
                          pairs.map((pair, idx) => (
                            <div
                              key={idx}
                              className="bg-white border-2 border-green-700 rounded-xl py-1 px-3 font-black text-base md:text-lg text-green-900"
                            >
                              {pair.wordA === pair.wordB ? pair.wordA : `${pair.wordA} = ${pair.wordB}`}
                            </div>
                          ))
                        )}
                      </div>
                      <div className="shrink-0 text-[clamp(2.5rem,7vh,3.75rem)] leading-none font-black text-amber-950">
                        {pairs.length * mult} PKT
                      </div>
                      {mult > 1 && <span className="shrink-0 text-xs md:text-sm font-black text-amber-800">(Mnożnik x2 za Szybką Piłkę!)</span>}
                    </div>

                    <div className="md:col-span-4 bg-[#FFF6BF] border-[3px] border-amber-950 rounded-2xl p-3 flex flex-col min-h-0 overflow-hidden">
                      <h3 className="shrink-0 font-black text-xl md:text-2xl mb-2 text-center truncate">{pB?.name}</h3>
                      <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
                        {Array.from({ length: limit }).map((_, i) => {
                          const w = wordsB[i];
                          const isMatch = matchedIdxB.has(i);
                          const isForb = w && isWordForbidden(w, forbidden);
                          return (
                            <div
                              key={i}
                              className={`px-3 ${compactRow ? "py-1 text-sm md:text-base" : "py-1.5 text-base md:text-lg"} rounded-xl border-2 font-bold flex items-center justify-between gap-2 ${
                                isMatch
                                  ? "bg-green-200 border-green-700 text-green-950"
                                  : isForb
                                  ? "bg-red-200 border-red-700 text-red-950 line-through"
                                  : "bg-white border-amber-900"
                              }`}
                            >
                              <span className="truncate">
                                {i + 1}. {w || "—"}
                              </span>
                              {isMatch && <Check className="w-5 h-5 text-green-700 shrink-0" />}
                              {isForb && <span className="text-[10px] font-black no-underline shrink-0">TABU</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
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
                              hit ? "bg-green-300 border-green-800" : "bg-white border-amber-700"
                            }`}
                          >
                            {playersObj[pid]?.name}: {bucket} {hit ? "✓" : ""}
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

        {/* === EKRAN 6: ZWYCIĘZCY + STATYSTYKI === */}
        {room.phase === "FINISHED" && (
          <div className="w-full max-w-3xl max-h-full overflow-y-auto bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-5 md:p-6 shadow-[6px_6px_0_#78350F] text-center flex flex-col items-center gap-3.5">
            <Trophy className="w-14 h-14 md:w-16 md:h-16 text-amber-500 drop-shadow shrink-0" />
            <h1 className="text-2xl md:text-4xl font-black leading-tight">
              ZWYCIĘŻAJĄ: {teamsObj[room.winnerTeamId]?.name}!
            </h1>

            <div className="w-full space-y-1.5 text-left">
              {Object.entries(teamsObj)
                .sort((a, b) => (b[1].position || 0) - (a[1].position || 0))
                .map(([tid, t], idx) => (
                  <div
                    key={tid}
                    className="flex justify-between items-center bg-[#FFF6BF] border-2 border-amber-950 px-4 py-2 rounded-xl font-black text-base md:text-lg"
                  >
                    <span>
                      {idx + 1}. {t.name}
                    </span>
                    <span>
                      Pole {t.position || 0} / {maxTileIdx}
                    </span>
                  </div>
                ))}
            </div>

            <div className="w-full grid grid-cols-3 gap-2.5 text-center">
              <div className="bg-amber-100 border-2 border-amber-950 rounded-2xl p-2.5">
                <div className="text-[11px] font-black uppercase text-amber-800">Rozegrane rundy</div>
                <div className="text-2xl md:text-3xl font-black">{stats.roundsPlayed || 0}</div>
              </div>
              <div className="bg-green-100 border-2 border-green-800 rounded-2xl p-2.5">
                <div className="text-[11px] font-black uppercase text-green-900">Łącznie trafień</div>
                <div className="text-2xl md:text-3xl font-black">{stats.totalMatches || 0}</div>
              </div>
              <div className="bg-red-100 border-2 border-red-800 rounded-2xl p-2.5">
                <div className="text-[11px] font-black uppercase text-red-900">Alarmy anty-cheat</div>
                <div className="text-2xl md:text-3xl font-black">{totalAlerts}</div>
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

            <p className="text-xs md:text-sm font-bold text-amber-800">
              Host może rozpocząć rewanż tymi samymi składami na swoim telefonie!
            </p>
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

/* ============================================================================
   WIDOK TELEFONU (KONTROLER GRACZA / HOSTA / SĘDZIEGO)
   ============================================================================ */
function PhoneController({ roomCode, onChangeRoomCode, onBackToStart }) {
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
      setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    }, 200);
    return () => clearInterval(t);
  }, [room?.phase, room?.currentTurn?.endsAt]);

  // Anty-cheat (dwutorowy: wykrywanie na żywo przez TV + raport awaryjny po powrocie)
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
      setInputError("Już wpisałeś to słowo!");
      setTimeout(() => setInputError(""), 1800);
      return;
    }

    setInputError("");
    update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
      words: [...cur, clean],
    });
    setInputWord("");
    setTimeout(() => inputRef.current?.focus(), 20);
  }

  function removeWord(idxToRemove) {
    if (!me || secondsLeft <= 0) return;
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
      setJudgeError("Nie można połączyć zakazanego słowa (Tabu)!");
      setTimeout(() => setJudgeError(""), 2200);
      setPickA(null);
      setPickB(null);
      return;
    }
    setJudgeError("");
    const pairs = [...toArray(currentTurn.matchedPairs)];
    const filtered = pairs.filter((p) => p.idxA !== idxA && p.idxB !== idxB);
    filtered.push({ idxA, idxB, wordA, wordB, auto: false });
    update(ref(db, `rooms/${roomCode}/currentTurn`), { matchedPairs: filtered });
    setPickA(null);
    setPickB(null);
  }

  function removePair(index) {
    const pairs = [...toArray(currentTurn.matchedPairs)];
    pairs.splice(index, 1);
    update(ref(db, `rooms/${roomCode}/currentTurn`), { matchedPairs: pairs });
  }

  function toggleBattleManualLink(tid, idxA, idxB, wordA, wordB) {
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
    const curPairs = [...toArray(currentTurn.battleResults?.[tid]?.matchedPairs)];
    curPairs.splice(index, 1);
    update(ref(db, `rooms/${roomCode}/currentTurn/battleResults/${tid}`), {
      matchedPairs: curPairs,
    });
  }

  function judgeApproveAndMove() {
    if (!room || !currentTurn) return;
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
    const order = toArray(room.turnOrder).length > 0 ? toArray(room.turnOrder) : Object.keys(room.teams || {});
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
      tile.type === "START" || tile.type === "FINISH" || tile.type === "REVERSE" ? "NORMAL" : tile.type;
    const isBattleTurn = effectiveType === "BATTLE";

    const { prompt, promptKind, nextUsedWordCategories, nextLastWordCategory } =
      pickSmartPrompt(effectiveType, usedIds, usedWordCategories, lastWordCategory);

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
      <div className="min-h-screen bg-[#FFF6BF] flex items-center justify-center p-5 text-center text-amber-950 font-sans">
        <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 max-w-sm w-full shadow-[6px_6px_0_#78350F] space-y-4">
          <h1 className="text-2xl font-black">Dopasowani</h1>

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
              className="w-full py-2.5 rounded-2xl bg-amber-400 border-[3px] border-amber-950 font-black text-sm shadow-[3px_3px_0_#78350F]"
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
                className="px-3.5 py-2 rounded-xl bg-green-400 border-2 border-amber-950 font-black text-xs"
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
      <div className="min-h-screen bg-[#FFF6BF] p-5 flex flex-col justify-center max-w-md mx-auto text-amber-950">
        <form
          onSubmit={joinGame}
          className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 shadow-[6px_6px_0_#78350F] space-y-5"
        >
          <div className="text-center">
            <h1 className="text-3xl font-black">Dopasowani</h1>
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
                    onClick={() => setSelectedTeam(t.id)}
                    style={{ backgroundColor: selectedTeam === t.id ? t.hex : t.light }}
                    className={`p-3 rounded-2xl border-[3px] border-amber-950 font-black text-sm flex justify-between items-center ${
                      selectedTeam === t.id ? "text-white shadow-[3px_3px_0_#78350F]" : "text-amber-950"
                    } ${full ? "opacity-40" : ""}`}
                  >
                    <span>{t.name}</span>
                    <span>{cnt}/2</span>
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-amber-400 border-[3px] border-amber-950 font-black text-xl shadow-[4px_4px_0_#78350F] active:translate-y-0.5"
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
      className={`bg-[#FFF6BF] text-amber-950 flex flex-col max-w-md mx-auto w-full overscroll-none ${
        isInputScreen ? "" : "min-h-screen"
      }`}
    >
      <header
        className={`border-b-[3px] border-amber-950 flex items-center justify-between text-white font-black shrink-0 ${
          isInputScreen ? "px-3 py-1.5 text-xs" : "px-4 py-3 text-base"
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
        <div className="flex items-center gap-1.5 shrink-0">
          {isRealAdmin && !isInputScreen && (
            <span className="text-[10px] bg-amber-400 text-amber-950 px-2 py-0.5 rounded-full">
              ADMIN
            </span>
          )}
          <span className="text-[11px] bg-black/25 px-2 py-0.5 rounded-full">{roomCode}</span>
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
        className={`flex-1 min-h-0 flex flex-col ${
          isInputScreen ? "p-2 gap-1.5 overflow-hidden" : "p-4 justify-between gap-3"
        }`}
      >
        {isLobbyPhase && (
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-5 shadow-[5px_5px_0_#78350F] space-y-4 my-auto">
            <div className="text-center">
              <h2 className="text-2xl font-black">Jesteś w Lobby!</h2>
              <p className="text-sm font-bold text-amber-800 mt-1">
                {me.isHost ? "Masz koronę Hosta — ustaw parametry i zacznij grę." : "Czekamy aż Host uruchomi grę…"}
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
                        onClick={() => update(ref(db, `rooms/${roomCode}/settings`), { roundTimeSec: sec })}
                        className={`py-2.5 rounded-xl border-2 border-amber-950 font-black ${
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
                        onClick={() => update(ref(db, `rooms/${roomCode}/settings`), { selectedPawnId: p.id })}
                        className={`py-2 rounded-xl border-2 border-amber-950 font-black text-sm ${
                          (room.settings?.selectedPawnId || "klasyczny") === p.id ? "bg-amber-400" : "bg-white"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tryb testowy (1 os./drużyna) widoczny tylko dla zalogowanego Admina */}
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
                    <span className="text-xs font-black">
                      Tryb testowy Admina (1 os. w drużynie)
                    </span>
                  </label>
                )}

                <button
                  onClick={startMatchAsHost}
                  className="w-full py-4 rounded-2xl bg-green-400 border-[3px] border-amber-950 font-black text-xl shadow-[4px_4px_0_#78350F] flex items-center justify-center gap-2"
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
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 shadow-[5px_5px_0_#78350F] text-center space-y-4 my-auto">
            {isActivePlayer ? (
              <>
                <div className="text-xs font-black uppercase text-amber-800">
                  {currentTurn.tileType === "BATTLE" ? "Grają wszyscy naraz!" : "Wasza kolej!"}
                </div>
                <h2 className="text-3xl font-black">
                  {currentTurn.tileType === "NORMAL" ? `${wordLimit} słów` : TILE_INFO[currentTurn.tileType]?.label}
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
                  onClick={() => update(ref(db, `rooms/${roomCode}/players/${playerId}`), { ready: true })}
                  className={`w-full py-4 rounded-2xl border-[3px] border-amber-950 font-black text-xl shadow-[4px_4px_0_#78350F] ${
                    me.ready ? "bg-green-300 opacity-80" : "bg-amber-400"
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
                <h2 className="text-2xl font-black">Patrz na ekran TV</h2>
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
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-8 shadow-[5px_5px_0_#78350F] text-center space-y-3 my-auto">
            <h2 className="text-2xl font-black">Losowanie na TV!</h2>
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
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-8 shadow-[5px_5px_0_#78350F] text-center space-y-3 my-auto">
            <div className="text-sm font-black uppercase text-amber-800">Start za…</div>
            <div className="text-8xl font-black">{countdownNum > 0 ? countdownNum : "!"}</div>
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

        {/* === EKRAN WPISYWANIA (ZOPTYMALIZOWANY POD KLAWIATURĘ TELEFONU) === */}
        {(room.phase === "INPUT" || room.phase === "ALL_BATTLE") &&
          (isActivePlayer ? (
            <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
              <div className="flex-1 min-h-0 bg-[#FFFDF5] border-[3px] border-amber-950 rounded-2xl p-2.5 shadow-[3px_3px_0_#78350F] flex flex-col gap-1.5 overflow-hidden">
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
                      className={`px-2.5 py-0.5 rounded-lg border-2 border-amber-950 font-black text-sm leading-tight ${
                        secondsLeft <= 5 ? "bg-red-500 text-white" : "bg-[#FFF6BF]"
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

                {/* Stała siatka 2-kolumnowa: wszystkie 5–8 haseł mieści się nad klawiaturą */}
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
                            ? "bg-green-100 border-green-700 text-amber-950"
                            : "bg-[#FFF6BF] border-amber-900/50 text-amber-900/50"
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
                    className="px-4 rounded-2xl bg-amber-400 border-[3px] border-amber-950 font-black shadow-[2px_2px_0_#78350F] disabled:opacity-40 shrink-0"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 text-center my-auto space-y-4">
              <div className="text-4xl font-black">0:{String(secondsLeft).padStart(2, "0")}</div>
              <p className="font-bold">
                Drużyna {room.teams?.[currentTurn.teamId]?.name} wpisuje {wordLimit} skojarzeń…
              </p>

              <div className="bg-[#FFF6BF] border-2 border-amber-900 rounded-2xl p-3 space-y-2">
                <div className="text-xs font-black uppercase text-amber-800">
                  Ile trafią? (typ dla zabawy)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {["0-1", "2-3", "4+"].map((bucket) => (
                    <button
                      key={bucket}
                      onClick={() =>
                        update(ref(db, `rooms/${roomCode}/currentTurn/guesses`), { [playerId]: bucket })
                      }
                      className={`py-2 rounded-xl border-2 border-amber-950 font-black text-sm ${
                        myGuess === bucket ? "bg-green-400" : "bg-white"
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
                    className="w-full py-2.5 rounded-xl bg-amber-200 border-2 border-amber-950 font-black text-xs"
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
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-4 shadow-[5px_5px_0_#78350F] space-y-3 my-auto">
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
                      <h2 className="text-xl font-black">Sędziowanie Bitwy</h2>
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
                              setBattleJudgeTeamId(tid);
                              setPickA(null);
                              setPickB(null);
                            }}
                            style={{
                              backgroundColor: isSel ? r.color : "#FFF6BF",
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
                                className="flex items-center justify-between bg-green-200 border-2 border-green-800 px-3 py-1.5 rounded-xl text-xs font-black"
                              >
                                <span>
                                  {pair.wordA} = {pair.wordB}
                                </span>
                                <button
                                  onClick={() => removeBattlePair(activeTid, idx)}
                                  className="p-1 bg-white rounded-lg border border-green-900"
                                >
                                  <Unlink className="w-3.5 h-3.5 text-red-600" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto">
                          <div className="space-y-1.5">
                            <div className="text-xs font-black text-center truncate">{curRes.playerAName}</div>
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
                                    ? "bg-green-100 opacity-40"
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
                            <div className="text-xs font-black text-center truncate">{curRes.playerBName}</div>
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
                                    ? "bg-green-100 opacity-40"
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
                      className="w-full py-3.5 rounded-2xl bg-green-400 border-[3px] border-amber-950 font-black text-base shadow-[4px_4px_0_#78350F]"
                    >
                      ZATWIERDŹ WYNIKI BITWY →
                    </button>
                  </>
                );
              })()
            ) : (
              <div className="text-center py-5 space-y-2">
                <h2 className="text-xl font-black">Weryfikacja Bitwy Wszystkich…</h2>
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
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-4 shadow-[5px_5px_0_#78350F] space-y-3 my-auto">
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
                      <h2 className="text-xl font-black">Panel Sędziego</h2>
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
                            className="flex items-center justify-between bg-green-200 border-2 border-green-800 px-3 py-1.5 rounded-xl text-sm font-black"
                          >
                            <span>
                              {pair.wordA} = {pair.wordB}
                            </span>
                            <button
                              onClick={() => removePair(idx)}
                              className="p-1 bg-white rounded-lg border border-green-900"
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
                                  ? "bg-green-100 opacity-40"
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
                                  ? "bg-green-100 opacity-40"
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
                      className="w-full py-3.5 rounded-2xl bg-green-400 border-[3px] border-amber-950 font-black text-lg shadow-[4px_4px_0_#78350F]"
                    >
                      ZATWIERDŹ ({pairs.length * (currentTurn.tileType === "FAST" ? 2 : 1)} PKT) →
                    </button>
                  </>
                );
              })()
            ) : (
              <div className="text-center py-5 space-y-2">
                <h2 className="text-xl font-black">Trwa weryfikacja…</h2>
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
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 text-center space-y-4 my-auto">
            <h2 className="text-xl font-black">{room.lastMoveText}</h2>
            {me.isHost ? (
              <div className="space-y-2.5">
                <button
                  onClick={nextTurnAsHost}
                  className="w-full py-4 rounded-2xl bg-amber-400 border-[3px] border-amber-950 font-black text-xl shadow-[4px_4px_0_#78350F]"
                >
                  NASTĘPNA TURA →
                </button>
                <button
                  onClick={returnToLobbyAsHost}
                  className="w-full py-2.5 rounded-2xl bg-white border-2 border-amber-950 font-black text-sm flex items-center justify-center gap-1.5"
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
          <div className="bg-[#FFFDF5] border-4 border-amber-950 rounded-3xl p-6 text-center space-y-4 my-auto">
            <Trophy className="w-12 h-12 mx-auto text-amber-500" />
            <h2 className="text-2xl font-black">Wygrywają {room.teams?.[room.winnerTeamId]?.name}!</h2>
            {me.isHost && (
              <div className="space-y-2.5">
                <button
                  onClick={startMatchAsHost}
                  className="w-full py-3.5 rounded-2xl bg-green-400 border-[3px] border-amber-950 font-black flex items-center justify-center gap-2 shadow-[3px_3px_0_#78350F]"
                >
                  <RotateCcw className="w-5 h-5" /> ZAGRAJ PONOWNIE
                </button>
                <button
                  onClick={returnToLobbyAsHost}
                  className="w-full py-3 rounded-2xl bg-white border-[3px] border-amber-950 font-black"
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
