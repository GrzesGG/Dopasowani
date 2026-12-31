import React, { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "../firebase";
import { QRCodeSVG } from "qrcode.react";
import { X } from "lucide-react";
import { getPawnById, getTeamMeta, getAvatarEmoji, REACTIONS_CATALOG, toArray } from "../gameData";
import { APP_VERSION } from "../utils/storage";

export class AppErrorBoundary extends React.Component {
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
        <div className="min-h-screen stage-bg text-amber-950 flex items-center justify-center p-5 font-sans">
          <div className="relative z-10 game-panel rounded-3xl p-6 max-w-md w-full text-center space-y-4">
            <h2 className="text-2xl font-display font-bold">Coś poszło nie tak</h2>
            <p className="text-xs font-bold text-red-800 bg-red-100 border-2 border-red-400 rounded-xl p-3 break-words">
              {String(this.state.error?.message || this.state.error || "Nieznany błąd")}
            </p>
            <p className="text-xs font-bold text-amber-800">
              Jeśli otworzyłeś link w skanerze aparatu, wybierz w menu przeglądarki „Otwórz w Chrome”.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-3 rounded-2xl bg-amber-400 btn-3d font-display font-bold text-lg"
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

export function SmartAsset({ basePath, alt, className, style, fallback }) {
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

// Preloading obrazka rundy w tle (0 ms opóźnienia, kiedy zegar rusza!)
export function usePreloadPromptImage(prompt) {
  useEffect(() => {
    const slug = prompt?.slug;
    if (!slug || typeof Image === "undefined") return;
    [".png", ".jpg", ".jpeg", ".webp"].forEach((ext) => {
      const img = new Image();
      img.src = `/assets/images/${slug}${ext}`;
    });
  }, [prompt?.slug]);
}

// Status połączenia z Firebase (.info/connected) — na wypadek przełączenia Wi-Fi -> 5G
export function useFirebaseConnected() {
  const [connected, setConnected] = useState(true);
  useEffect(() => {
    try {
      const unsub = onValue(ref(db, ".info/connected"), (snap) => {
        setConnected(snap.val() !== false);
      });
      return () => unsub();
    } catch {
      return undefined;
    }
  }, []);
  return connected;
}

// Logo 3D „DOPASOWANI”
export function GameLogo({ size = "lg", className = "" }) {
  const sizeClass =
    size === "xs"
      ? "h-8 md:h-9"
      : size === "sm"
      ? "h-11 md:h-14"
      : size === "md"
      ? "h-16 md:h-20"
      : "h-24 md:h-36";

  const fallbackTextClass =
    size === "xs"
      ? "text-xl"
      : size === "sm"
      ? "text-2xl md:text-3xl"
      : size === "md"
      ? "text-4xl md:text-5xl"
      : "text-5xl md:text-7xl";

  return (
    <SmartAsset
      basePath="/assets/logo"
      alt="DOPASOWANI"
      className={`${sizeClass} w-auto object-contain select-none drop-shadow-[0_6px_12px_rgba(69,26,3,0.32)] ${className}`}
      fallback={
        <div
          className={`font-display font-black tracking-tight select-none leading-none text-amber-400 ${fallbackTextClass} ${className}`}
          style={{
            WebkitTextStroke: size === "xs" || size === "sm" ? "2px #451A03" : "3px #451A03",
            textShadow: "0 5px 0 #78350F, 0 10px 20px rgba(69,26,3,0.28)",
          }}
        >
          DOPASOWANI
        </div>
      }
    />
  );
}

// Pełnoekranowa scena TV 16:9 (stage_bg.jpg + dynamiczne światło faz + winieta 10s)
export function StageBackdrop({ phase, tileType, urgentLevel = 0, finalLap = false, children, className = "" }) {
  let tintOverlay = "bg-transparent";
  let fallbackBg = "stage-bg";

  if (phase === "ALL_BATTLE" || (phase === "COUNTDOWN" && tileType === "BATTLE")) {
    tintOverlay = "bg-gradient-to-b from-amber-500/20 via-transparent to-orange-600/30";
    fallbackBg = "stage-bg stage-bg-battle";
  } else if (phase === "INPUT" || phase === "ROLLING" || phase === "COUNTDOWN") {
    if (tileType === "FAST") {
      tintOverlay = "bg-gradient-to-b from-yellow-400/20 via-transparent to-amber-500/25";
      fallbackBg = "stage-bg stage-bg-fast";
    } else if (tileType === "TABOO") {
      tintOverlay = "bg-gradient-to-b from-orange-500/18 via-transparent to-red-600/28";
      fallbackBg = "stage-bg stage-bg-taboo";
    } else if (tileType === "VA_BANQUE") {
      tintOverlay = "bg-gradient-to-b from-amber-400/22 via-transparent to-amber-800/25";
      fallbackBg = "stage-bg stage-bg-vabanque";
    }
  }

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden ${fallbackBg} text-amber-950 font-sans select-none ${className}`}
    >
      <SmartAsset
        basePath="/assets/stage_bg"
        alt=""
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0"
        fallback={null}
      />
      <div
        className={`absolute inset-0 pointer-events-none transition-colors duration-500 z-0 ${tintOverlay}`}
      />
      {finalLap && urgentLevel === 0 && <div className="final-lap-vignette" />}
      {urgentLevel > 0 && (
        <div
          className={`urgent-vignette ${urgentLevel >= 2 ? "urgent-vignette-critical" : ""}`}
        />
      )}
      <div className="relative z-10 w-full h-full flex flex-col">{children}</div>
    </div>
  );
}

// Pionowa scena na telefony 9:16 (mobile_bg.jpg + opcjonalne przyciemnienie podczas wpisywania)
export function MobileStageBackdrop({ dimForTyping = false, style, className = "", children }) {
  return (
    <div
      style={style}
      className={`relative stage-bg text-amber-950 font-sans flex flex-col max-w-md mx-auto w-full overscroll-none ${className}`}
    >
      <SmartAsset
        basePath="/assets/mobile_bg"
        alt=""
        className="fixed inset-0 w-full h-full object-cover pointer-events-none select-none z-0"
        fallback={null}
      />
      <div
        className={`fixed inset-0 pointer-events-none z-0 transition-colors duration-300 ${
          dimForTyping ? "bg-amber-950/22" : "bg-amber-50/10"
        }`}
      />
      <div className="relative z-10 flex-1 min-h-0 flex flex-col w-full">{children}</div>
    </div>
  );
}

// Kompaktowy podgląd hasła / obrazka (hideImageLabel=true ukrywa podpis obrazka podczas rundy na telefonie!)
export function PromptMiniCard({ prompt, tileType, compact = false, hideImageLabel = false }) {
  if (!prompt) return null;
  const forbidden = tileType === "TABOO" ? toArray(prompt.forbidden) : [];
  const isImageOnly = !!prompt.slug && hideImageLabel;

  if (isImageOnly) {
    return (
      <div className="inline-flex items-center gap-2.5 bg-white/95 border-2 border-amber-950 rounded-2xl shadow-[0_3px_0_#78350F] px-2.5 py-1.5">
        <div className="w-16 h-16 bg-amber-50 border-2 border-amber-900 rounded-xl overflow-hidden flex items-center justify-center shrink-0">
          <SmartAsset
            basePath={`/assets/images/${prompt.slug}`}
            alt="Obrazek rundy"
            className="w-full h-full object-contain scale-[1.08] grayscale contrast-125 mix-blend-multiply"
            fallback={<span className="text-[10px] font-black px-1 text-center">{prompt.label}</span>}
          />
        </div>
        {forbidden.length > 0 && (
          <div className="text-left min-w-0 max-w-[155px]">
            <div className="text-[10px] font-black uppercase text-red-700 leading-none">
              Zakazane (Tabu):
            </div>
            <div className="text-xs font-black text-red-900 leading-tight mt-0.5 break-words">
              {forbidden.join(" · ")}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2.5 bg-white/95 border-2 border-amber-950 rounded-2xl shadow-[0_3px_0_#78350F] ${
        compact ? "px-2.5 py-1.5" : "px-3.5 py-2"
      }`}
    >
      {prompt.slug ? (
        <div
          className={`bg-amber-50 border-2 border-amber-900 rounded-xl overflow-hidden flex items-center justify-center shrink-0 ${
            compact ? "w-10 h-10" : "w-12 h-12"
          }`}
        >
          <SmartAsset
            basePath={`/assets/images/${prompt.slug}`}
            alt={prompt.label}
            className="w-full h-full object-contain grayscale contrast-125 mix-blend-multiply"
            fallback={<span className="text-[10px] font-black px-1">{prompt.label}</span>}
          />
        </div>
      ) : null}
      <div className="text-left min-w-0">
        <div className="text-[10px] font-black uppercase tracking-wider text-amber-700 leading-none">
          Hasło rundy
        </div>
        <div
          className={`font-display font-bold text-amber-950 leading-tight truncate ${
            compact ? "text-sm max-w-[180px]" : "text-lg max-w-[280px]"
          }`}
        >
          {prompt.slug ? prompt.label : prompt.text}
        </div>
        {forbidden.length > 0 && (
          <div className="text-[10px] font-black text-red-700 truncate">
            TABU: {forbidden.join(", ")}
          </div>
        )}
      </div>
    </div>
  );
}

// Śledzi dokładny obszar nad wirtualną klawiaturą (iOS Safari + Android Chrome)
export function useVisualViewport(enabled = true) {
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
    if (vv) {
      vv.addEventListener("resize", updateVp);
      vv.addEventListener("scroll", updateVp);
    }
    window.addEventListener("resize", updateVp);
    return () => {
      if (vv) {
        vv.removeEventListener("resize", updateVp);
        vv.removeEventListener("scroll", updateVp);
      }
      window.removeEventListener("resize", updateVp);
    };
  }, [enabled]);

  return vp;
}

export function useWakeLock() {
  useEffect(() => {
    let lock = null;
    async function acquire() {
      try {
        if ("wakeLock" in navigator) lock = await navigator.wakeLock.request("screen");
      } catch {
        // ignore
      }
    }
    acquire();
    const onVis = () => {
      if (document.visibilityState === "visible") acquire();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (lock) lock.release().catch(() => {});
    };
  }, []);
}

export function ClassicPawnSvg({ color = "#2563EB", className = "" }) {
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
    </svg>
  );
}

// Lakierowany pionek 3D z automatycznym kolorowaniem dla wszystkich 6 drużyn
export function PawnVisual({ pawnId, teamId, color, filter, name, showTeamRing = false, className = "w-full aspect-square" }) {
  const meta = teamId ? getTeamMeta(teamId) : null;
  const resolvedColor = color || meta?.hex || "#2563EB";
  const resolvedFilter = filter !== undefined ? filter : meta?.filter;
  const pawnDef = getPawnById(pawnId || meta?.defaultPawnId || "klasyczny");

  const fxClass =
    pawnDef.fx === "float"
      ? "pawn-fx-float"
      : pawnDef.fx === "pulse"
      ? "pawn-fx-pulse"
      : pawnDef.fx === "glow_gold"
      ? "pawn-fx-glow-gold"
      : pawnDef.fx === "glow_green"
      ? "pawn-fx-glow-green"
      : "drop-shadow-[0_6px_6px_rgba(0,0,0,0.42)]";

  return (
    <div className={`relative flex items-end justify-center ${className}`}>
      {showTeamRing && !pawnDef.useFilter && (
        <span
          style={{
            borderColor: resolvedColor,
            backgroundColor: `${resolvedColor}40`,
            boxShadow: `0 0 10px ${resolvedColor}aa`,
          }}
          className="absolute bottom-[4%] left-1/2 -translate-x-1/2 w-[82%] h-[22%] rounded-full border-[2.5px] pointer-events-none"
        />
      )}
      <SmartAsset
        basePath={pawnDef.assetBase}
        alt={name || pawnDef.name}
        className={`w-full h-full object-contain relative z-10 ${fxClass}`}
        style={pawnDef.useFilter && resolvedFilter ? { filter: resolvedFilter } : undefined}
        fallback={
          <ClassicPawnSvg
            color={resolvedColor}
            className="w-full h-full drop-shadow-[0_4px_4px_rgba(0,0,0,0.3)]"
          />
        }
      />
    </div>
  );
}

// Symetryczne rozstawienie pionków stojących na tym samym polu (1–6 drużyn)
export function getPawnOffset(index, total) {
  if (total <= 1) return { x: 0, y: 0, widthScale: 1 };
  if (total === 2) {
    return {
      x: index === 0 ? -2.2 : 2.2,
      y: index === 0 ? -0.8 : 0.8,
      widthScale: 0.82,
    };
  }
  if (total === 3) {
    const pts = [
      { x: -2.3, y: -1.2 },
      { x: 2.3, y: -1.2 },
      { x: 0, y: 1.3 },
    ];
    return { ...(pts[index] || pts[0]), widthScale: 0.74 };
  }
  if (total === 4) {
    const pts = [
      { x: -2.2, y: -1.4 },
      { x: 2.2, y: -1.4 },
      { x: -2.2, y: 1.4 },
      { x: 2.2, y: 1.4 },
    ];
    return { ...(pts[index] || pts[0]), widthScale: 0.68 };
  }
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: (col - 1) * 2.4,
    y: row === 0 ? -1.5 : 1.5,
    widthScale: 0.62,
  };
}


// Medalion z selfie drużyny (podwójna ramka: biała + kolor drużyny + cień -> nigdy nie zlewa się z tłem!)
export function TeamPhotoMedallion({ photo, teamId, color, pawnId, size = "md", className = "" }) {
  const meta = teamId ? getTeamMeta(teamId) : null;
  const ringColor = color || meta?.hex || "#2563EB";
  const szClass =
    size === "xs"
      ? "w-7 h-7"
      : size === "sm"
      ? "w-9 h-9"
      : size === "lg"
      ? "w-16 h-16"
      : "w-11 h-11";

  if (!photo) {
    return (
      <div className={`${szClass} shrink-0 ${className}`}>
        <PawnVisual pawnId={pawnId} teamId={teamId} color={ringColor} />
      </div>
    );
  }

  return (
    <div
      style={{ borderColor: ringColor }}
      className={`${szClass} shrink-0 rounded-full border-[3px] team-medallion overflow-hidden ${className}`}
    >
      <img
        src={photo}
        alt="Zdjęcie drużyny"
        className="w-full h-full object-cover rounded-full"
      />
    </div>
  );
}

// Karta Polaroid dla Lobby na TV (lekki obrót, biała ramka i pasek koloru drużyny)
export function TeamPhotoPolaroid({ photo, teamId, color, pawnId, label, tilt = -2 }) {
  const meta = teamId ? getTeamMeta(teamId) : null;
  const ringColor = color || meta?.hex || "#2563EB";

  return (
    <div
      style={{ transform: `rotate(${tilt}deg)` }}
      className="polaroid-frame rounded-xl w-20 sm:w-22 shrink-0 flex flex-col items-center gap-1 transition-transform hover:rotate-0"
    >
      <div
        style={{ borderColor: ringColor }}
        className="w-full aspect-square rounded-lg border-2 overflow-hidden bg-amber-50 flex items-center justify-center"
      >
        {photo ? (
          <img src={photo} alt={label || "Drużyna"} className="w-full h-full object-cover" />
        ) : (
          <div className="w-4/5 h-4/5">
            <PawnVisual pawnId={pawnId} teamId={teamId} color={ringColor} />
          </div>
        )}
      </div>
      {label && (
        <div
          style={{ color: ringColor }}
          className="text-[9px] font-display font-bold leading-none truncate max-w-full px-0.5"
        >
          {label}
        </div>
      )}
    </div>
  );
}

// Stały modal QR w trakcie gry (dołącz jako Widz lub przejmij gracza po rozładowaniu baterii)
export function QrOverlayModal({ roomCode, joinUrl, onClose }) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-amber-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="game-card-3d rounded-3xl p-6 max-w-sm w-full text-center space-y-4"
      >
        <div className="flex items-center justify-between border-b-2 border-amber-200 pb-2">
          <h3 className="text-xl font-display font-bold">Dołącz lub przejmij gracza</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-amber-100 border-2 border-amber-950 hover:bg-amber-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 bg-white border-4 border-amber-950 rounded-2xl inline-block shadow-[0_5px_0_#78350F]">
          <QRCodeSVG value={joinUrl} size={210} level="M" bgColor="#FFFFFF" fgColor="#000000" />
        </div>

        <div className="space-y-1">
          <div className="inline-block px-4 py-1 rounded-xl bg-amber-300 border-2 border-amber-950 font-display font-bold text-2xl tracking-widest">
            {roomCode}
          </div>
          <p className="text-xs font-bold text-amber-800 pt-1">
            Padła Ci bateria albo chcesz dołączyć jako <b>Widz</b>? Zeskanuj kod i wybierz{" "}
            <b>„Przejmij gracza”</b> lub <b>„Widz”</b>.
          </p>
        </div>
      </div>
    </div>
  );
}


// Latające reakcje emoji na bokach ekranu TV (VIP Złote Reakcje dla lidera Jasnowidza!)
export function FloatingReactionsLayer({ reactions = [] }) {
  if (!reactions || reactions.length === 0) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-[62] overflow-hidden">
      {reactions.map((r) => (
        <div
          key={r.id}
          style={{ left: `${r.leftPct}%` }}
          className="reaction-bubble flex flex-col items-center"
        >
          <span
            className={
              r.isVip
                ? "text-5xl md:text-6xl drop-shadow-[0_0_16px_rgba(250,204,21,0.95)]"
                : "text-4xl md:text-5xl drop-shadow-[0_4px_6px_rgba(69,26,3,0.35)]"
            }
          >
            {r.emoji}
          </span>
          {r.isVip && (
            <span className="mt-0.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 border-2 border-amber-950 text-[11px] font-black text-amber-950 shadow-md whitespace-nowrap">
              🔮 {r.senderName}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

// Pasek szybkich reakcji emoji dla czekających graczy i Widzów na telefonie
export function ReactionSenderBar({ onSend, isVip = false, cooldown = false }) {
  return (
    <div
      className={`rounded-2xl border-2 p-2 space-y-1.5 ${
        isVip
          ? "bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-200 border-amber-950 shadow-[0_3px_0_#78350F]"
          : "bg-amber-50/95 border-amber-900/45"
      }`}
    >
      <div className="text-[10px] font-black uppercase tracking-wider text-amber-900 text-center">
        {isVip ? "🔮 Złote Reakcje VIP (Lider Jasnowidza!)" : "Rzuć reakcję na ekran TV"}
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {REACTIONS_CATALOG.map((emoji) => (
          <button
            key={emoji}
            type="button"
            disabled={cooldown}
            onClick={() => onSend(emoji)}
            className={`py-1.5 rounded-xl border-2 text-2xl leading-none flex items-center justify-center transition active:scale-90 disabled:opacity-50 ${
              isVip
                ? "bg-white border-amber-950 shadow-[0_2px_0_#78350F]"
                : "bg-white border-amber-900/50 hover:bg-amber-100"
            }`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

// Gala Nagród Indywidualnych (TV i Telefon)
export function GalaAwardsGrid({ awards, compact = false }) {
  if (!awards) return null;
  const items = [
    awards.clairvoyant && {
      icon: "🔮",
      title: "Jasnowidz Wieczoru",
      name: `${getAvatarEmoji(awards.clairvoyant.avatarId)} ${awards.clairvoyant.name}`,
      detail: `${awards.clairvoyant.hits}/${awards.clairvoyant.total} trafień`,
      cls: "bg-purple-100 border-purple-800 text-purple-950",
    },
    awards.miss && {
      icon: "🤡",
      title: "Pudło Wieczoru",
      name: `${getAvatarEmoji(awards.miss.avatarId)} ${awards.miss.name}`,
      detail: `${awards.miss.misses} pudłowanych`,
      cls: "bg-orange-100 border-orange-800 text-orange-950",
    },
    awards.fastest && {
      icon: "⚡",
      title: "Najszybsze Palce",
      name: `${getAvatarEmoji(awards.fastest.avatarId)} ${awards.fastest.name}`,
      detail: `śr. ${awards.fastest.avgWords} sł./rundę`,
      cls: "bg-yellow-100 border-amber-800 text-amber-950",
    },
    awards.cheater && {
      icon: "🚨",
      title: "Cichy Kombinator",
      name: `${getAvatarEmoji(awards.cheater.avatarId)} ${awards.cheater.name}`,
      detail: `${awards.cheater.alerts} alarm(y)`,
      cls: "bg-red-100 border-red-800 text-red-950",
    },
  ].filter(Boolean);

  if (items.length === 0) return null;

  return (
    <div className={`w-full grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 md:grid-cols-4"}`}>
      {items.map((it) => (
        <div
          key={it.title}
          className={`rounded-2xl border-2 p-2.5 text-center shadow-[0_3px_0_rgba(69,26,3,0.22)] ${it.cls}`}
        >
          <div className="text-[10px] font-black uppercase tracking-wider opacity-85">
            {it.icon} {it.title}
          </div>
          <div className="font-display font-bold text-sm md:text-base truncate mt-0.5">
            {it.name}
          </div>
          <div className="text-[11px] font-bold opacity-80">{it.detail}</div>
        </div>
      ))}
    </div>
  );
}


export function BuildBadge({ className = "" }) {
  return (
    <div
      className={`fixed bottom-1.5 right-2.5 z-[95] pointer-events-none select-none px-2 py-0.5 rounded-md bg-amber-950/75 text-amber-100 text-[10px] font-mono font-bold tracking-tight shadow ${className}`}
    >
      {APP_VERSION}
    </div>
  );
}
