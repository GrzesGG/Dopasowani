import React, { useEffect, useState } from "react";
import { Sparkles, Check } from "lucide-react";
import { CHAOS_EVENTS } from "../gameData";
import { playSfx } from "../utils/sound";

const RESULT_HOLD_MS = 6500;

export default function ChaosRouletteModal({ event, sfxMuted, onDone }) {
  const [idx, setIdx] = useState(0);
  const [locked, setLocked] = useState(false);
  const [barPct, setBarPct] = useState(100);

  useEffect(() => {
    if (!event) return;
    setLocked(false);
    setBarPct(100);

    // Wolniejsza, bardziej czytelna ruletka (~2,85 s zwalniającego losowania!)
    const schedule = [95, 195, 305, 425, 555, 700, 860, 1040, 1245, 1480, 1750, 2060, 2410];
    const timers = [];

    schedule.forEach((ms, step) => {
      timers.push(
        setTimeout(() => {
          setIdx(step % CHAOS_EVENTS.length);
          playSfx("chaos_tick", sfxMuted, { step });
        }, ms)
      );
    });

    const targetIdx = Math.max(
      0,
      CHAOS_EVENTS.findIndex((e) => e.id === event.id)
    );

    const lockAt = 2820;
    timers.push(
      setTimeout(() => {
        setIdx(targetIdx);
        setLocked(true);
        playSfx("chaos_lock", sfxMuted);
        if (event.id === "golden_shield") {
          setTimeout(() => playSfx("shield", sfxMuted), 220);
        }
        // Start płynnego paska czasu na czytanie wyniku
        requestAnimationFrame(() => setBarPct(0));
      }, lockAt)
    );

    timers.push(
      setTimeout(() => {
        onDone?.();
      }, lockAt + RESULT_HOLD_MS)
    );

    return () => timers.forEach(clearTimeout);
  }, [event?.at]);

  if (!event) return null;
  const shown = locked ? event : CHAOS_EVENTS[idx] || CHAOS_EVENTS[0];
  const isGlobal =
    locked &&
    (event.id === "sabotage_timer" ||
      event.id === "double_taboo" ||
      event.id === "double_points" ||
      event.id === "tailwind");

  return (
    <div className="fixed inset-0 z-[72] bg-purple-950/75 backdrop-blur-sm flex items-center justify-center p-5">
      <div
        className={`game-card-3d rounded-[2.2rem] p-6 md:p-8 max-w-2xl w-full text-center space-y-5 border-[5px] border-amber-950 relative overflow-hidden ${
          locked ? "reel-lock-pop ring-8 ring-yellow-300/95 shadow-[0_16px_60px_rgba(0,0,0,0.65)]" : ""
        }`}
        style={{ background: locked ? shown.bg : "linear-gradient(165deg,#FAF5FF,#FEF3C7)" }}
      >
        {/* Górna etykieta */}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bg-purple-800 text-white border-2 border-amber-950 text-xs md:text-sm font-black uppercase tracking-widest shadow">
            <Sparkles className="w-4 h-4 text-yellow-300" />
            {locked ? "WYLOSOWANO ZE SKRZYNI CHAOSU!" : "SKRZYNIA CHAOSU LOSUJE…"}
            <Sparkles className="w-4 h-4 text-yellow-300" />
          </div>
          {isGlobal && (
            <span className="px-3.5 py-1.5 rounded-full bg-red-600 text-white border-2 border-amber-950 text-xs font-black uppercase tracking-wider animate-pulse shadow">
              Dotyczy WSZYSTKICH!
            </span>
          )}
        </div>

        {/* Pasek 6 ikon z wyraźnym podświetleniem */}
        <div className="grid grid-cols-6 gap-2 px-1">
          {CHAOS_EVENTS.map((ev, i) => {
            const active = i === idx;
            return (
              <div
                key={ev.id}
                style={{
                  backgroundColor: active ? ev.bg : "#FFFFFF",
                  borderColor: active ? ev.color : "#92400E",
                }}
                className={`py-2.5 px-1 rounded-2xl border-[3px] flex flex-col items-center justify-center gap-1 transition-all duration-150 ${
                  active
                    ? "scale-110 shadow-[0_4px_0_#451A03] ring-4 ring-amber-400 z-10"
                    : "opacity-35 scale-95"
                }`}
              >
                <span className="text-2xl leading-none">{ev.icon}</span>
                <span className="text-[9px] font-black uppercase leading-none text-amber-950 truncate max-w-full">
                  {ev.short}
                </span>
              </div>
            );
          })}
        </div>

        {/* Główny wynik — ogromny, bardzo wyraźny */}
        <div className="py-3 px-4 rounded-3xl bg-white/85 border-[3px] border-amber-950/20 space-y-2.5 shadow-inner">
          <div className="text-7xl md:text-8xl leading-none drop-shadow">{shown.icon}</div>
          <div
            className="text-3xl md:text-5xl font-display font-bold leading-tight drop-shadow-[0_2px_0_rgba(255,255,255,0.9)]"
            style={{ color: shown.color || "#451A03" }}
          >
            {shown.title}
          </div>
          <div className="text-base md:text-2xl font-black text-amber-950 leading-snug px-2">
            {locked ? event.summary : shown.desc}
          </div>
        </div>

        {/* Pasek czasu + przycisk ręcznego zamknięcia */}
        {locked && (
          <div className="space-y-3 pt-1">
            <div className="w-full h-3 rounded-full bg-amber-950/20 border-2 border-amber-950 overflow-hidden">
              <div
                style={{
                  width: `${barPct}%`,
                  transition: `width ${RESULT_HOLD_MS}ms linear`,
                }}
                className="h-full bg-purple-700"
              />
            </div>
            <button
              type="button"
              onClick={() => onDone?.()}
              className="px-6 py-2.5 rounded-2xl bg-emerald-400 btn-3d-sm font-display font-bold text-base md:text-lg text-amber-950 inline-flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-5 h-5 stroke-[3]" /> Rozumiem — pokaż planszę!
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
