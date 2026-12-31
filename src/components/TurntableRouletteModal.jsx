import React, { useEffect, useState } from "react";
import { Compass } from "lucide-react";
import { ZAMEK_BRIDGE_CONFIG } from "../gameData";
import { playSfx } from "../utils/sound";

export default function TurntableRouletteModal({ event, sfxMuted, onPreviewAngle, onDone }) {
  const [shownMode, setShownMode] = useState("shortcut");
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (!event) return;
    setLocked(false);
    const timers = [];
    const targetAngle =
      event.chosenMode === "dungeon"
        ? ZAMEK_BRIDGE_CONFIG.angleDungeon
        : ZAMEK_BRIDGE_CONFIG.angleShortcut;

    if (event.modeKind === "roulette") {
      const schedule = [120, 300, 500, 720, 960, 1230, 1540, 1890];
      schedule.forEach((ms, step) => {
        timers.push(
          setTimeout(() => {
            const m = step % 2 === 0 ? "shortcut" : "dungeon";
            setShownMode(m);
            onPreviewAngle?.(
              m === "dungeon"
                ? ZAMEK_BRIDGE_CONFIG.angleDungeon
                : ZAMEK_BRIDGE_CONFIG.angleShortcut
            );
            playSfx("chaos_tick", sfxMuted, { step });
          }, ms)
        );
      });

      timers.push(
        setTimeout(() => {
          setShownMode(event.chosenMode);
          setLocked(true);
          onPreviewAngle?.(targetAngle);
          playSfx("bridge_turn", sfxMuted);
        }, 2250)
      );

      timers.push(
        setTimeout(() => {
          onPreviewAngle?.(null);
          onDone?.();
        }, 4200)
      );
    } else {
      setShownMode(event.chosenMode);
      onPreviewAngle?.(targetAngle);
      playSfx("bridge_turn", sfxMuted);
      timers.push(setTimeout(() => setLocked(true), 240));
      timers.push(
        setTimeout(() => {
          onPreviewAngle?.(null);
          onDone?.();
        }, 2600)
      );
    }

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [event?.at]);

  if (!event) return null;

  const isShortcut = shownMode === "shortcut";
  const headerText =
    event.modeKind === "guaranteed_shortcut"
      ? `4+ TRAFIENIA (${event.rawCount}) — 100% SKRÓT!`
      : event.modeKind === "forced_dungeon"
      ? `ZA MAŁO TRAFIEŃ (${event.rawCount}) — LOCHY!`
      : locked
      ? "ZWROTNICA ZATRZAŚNIĘTA!"
      : `ZWROTNICA LOSU 50/50 (${event.rawCount} traf.)…`;

  return (
    <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[70] pointer-events-none w-[92vw] max-w-md">
      <div
        className={`rounded-2xl px-4 py-2 text-center border-[3px] border-amber-950 shadow-[0_6px_0_#451A03] space-y-1.5 ${
          locked ? "reel-lock-pop ring-4 ring-cyan-300" : ""
        }`}
        style={{
          background: isShortcut
            ? "linear-gradient(165deg, #FEF9C3, #A5F3FC)"
            : "linear-gradient(165deg, #F3E8FF, #FECACA)",
        }}
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-950 text-amber-200 text-[11px] font-black uppercase tracking-wider">
          <Compass className="w-3.5 h-3.5" />
          <span>{headerText}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div
            className={`py-1 px-2 rounded-xl border-2 text-xs font-black transition-all ${
              isShortcut
                ? "bg-yellow-300 border-amber-950 scale-[1.03] shadow"
                : "bg-white/60 border-amber-900/25 opacity-40"
            }`}
          >
            👑 SKRÓT → KORONA
          </div>
          <div
            className={`py-1 px-2 rounded-xl border-2 text-xs font-black transition-all ${
              !isShortcut
                ? "bg-purple-300 border-amber-950 scale-[1.03] shadow"
                : "bg-white/60 border-amber-900/25 opacity-40"
            }`}
          >
            💀 PĘTLA LOCHÓW
          </div>
        </div>
      </div>
    </div>
  );
}
