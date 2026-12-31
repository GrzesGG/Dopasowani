import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { CHAOS_EVENTS } from "../gameData";
import { playSfx } from "../utils/sound";

export default function ChaosRouletteModal({ event, sfxMuted, onDone }) {
  const [idx, setIdx] = useState(0);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (!event) return;
    setLocked(false);
    const schedule = [65, 130, 200, 275, 360, 455, 565, 695, 845, 1020, 1225, 1455, 1715];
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
    timers.push(
      setTimeout(() => {
        setIdx(targetIdx);
        setLocked(true);
        playSfx("chaos_lock", sfxMuted);
        if (event.id === "golden_shield") {
          setTimeout(() => playSfx("shield", sfxMuted), 180);
        }
      }, 1960)
    );

    timers.push(
      setTimeout(() => {
        onDone?.();
      }, 4600)
    );

    return () => timers.forEach(clearTimeout);
  }, [event?.at]);

  if (!event) return null;
  const shown = locked ? event : CHAOS_EVENTS[idx] || CHAOS_EVENTS[0];

  return (
    <div className="fixed inset-0 z-[72] bg-purple-950/55 backdrop-blur-[3px] flex items-center justify-center p-6 pointer-events-none">
      <div
        className={`game-card-3d rounded-[2rem] p-6 md:p-8 max-w-xl w-full text-center space-y-4 border-4 border-amber-950 ${
          locked ? "reel-lock-pop ring-8 ring-purple-400/90" : ""
        }`}
        style={{ background: locked ? shown.bg : "linear-gradient(165deg,#FAF5FF,#FEF3C7)" }}
      >
        <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-purple-700 text-white border-2 border-amber-950 text-xs font-black uppercase tracking-widest">
          <Sparkles className="w-4 h-4" />
          {locked ? "WYDARZENIE CHAOSU!" : "SKRZYNIA CHAOSU LOSUJE…"}
          <Sparkles className="w-4 h-4" />
        </div>

        <div className="grid grid-cols-6 gap-1.5 px-2">
          {CHAOS_EVENTS.map((ev, i) => {
            const active = i === idx;
            return (
              <div
                key={ev.id}
                style={{ backgroundColor: active ? ev.bg : "#FFFFFF", borderColor: active ? ev.color : "#92400E" }}
                className={`py-2 rounded-xl border-2 flex flex-col items-center justify-center transition-transform ${
                  active ? "scale-110 shadow-[0_3px_0_#451A03] ring-2 ring-amber-400" : "opacity-45"
                }`}
              >
                <span className="text-xl leading-none">{ev.icon}</span>
              </div>
            );
          })}
        </div>

        <div className="py-3 space-y-1.5">
          <div className="text-6xl md:text-7xl leading-none drop-shadow">{shown.icon}</div>
          <div
            className="text-3xl md:text-4xl font-display font-bold leading-tight"
            style={{ color: shown.color || "#451A03" }}
          >
            {shown.title}
          </div>
          <div className="text-sm md:text-lg font-black text-amber-950/90 px-2">
            {locked ? event.summary : shown.desc}
          </div>
        </div>
      </div>
    </div>
  );
}
