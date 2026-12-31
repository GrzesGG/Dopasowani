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
      // Ekscytująca ruletka 50/50: fizyczny most huśta się między Koroną a Lochami!
      const schedule = [100, 260, 440, 640, 860, 1110, 1390, 1710];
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
        }, 2020)
      );

      timers.push(
        setTimeout(() => {
          onPreviewAngle?.(null);
          onDone?.();
        }, 3550)
      );
    } else {
      // Gwarantowany Skrót (4+ trafienia!) albo wymuszone Lochy (1 trafienie)
      setShownMode(event.chosenMode);
      onPreviewAngle?.(targetAngle);
      playSfx("bridge_turn", sfxMuted);
      timers.push(setTimeout(() => setLocked(true), 240));
      timers.push(
        setTimeout(() => {
          onPreviewAngle?.(null);
          onDone?.();
        }, 2150)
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
      ? `CZYSTA TELEPATIA (${event.rawCount} TRAFIEŃ) — 100% SKRÓT!`
      : event.modeKind === "forced_dungeon"
      ? `ZA MAŁO TRAFIEŃ (${event.rawCount}) — KIERUNEK LOCHY!`
      : locked
      ? "ZWROTNICA ZATRZAŚNIĘTA!"
      : `ZWROTNICA LOSU 50/50 (${event.rawCount} TRAFIENIA)…`;

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none flex items-start justify-center pt-16 px-6">
      <div
        className={`game-card-3d rounded-3xl px-7 py-4 max-w-lg w-full text-center space-y-2.5 border-4 border-amber-950 transition-transform ${
          locked ? "reel-lock-pop ring-8 ring-cyan-300/90" : ""
        }`}
        style={{
          background: isShortcut
            ? "linear-gradient(165deg, #FEF9C3, #A5F3FC)"
            : "linear-gradient(165deg, #F3E8FF, #FECACA)",
        }}
      >
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-950 text-amber-200 text-xs font-black uppercase tracking-wider">
          <Compass className="w-4 h-4" />
          <span>{headerText}</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div
            className={`py-2.5 px-3 rounded-2xl border-[3px] transition-all ${
              isShortcut
                ? "bg-yellow-300 border-amber-950 scale-105 shadow-[0_4px_0_#78350F]"
                : "bg-white/60 border-amber-900/30 opacity-45"
            }`}
          >
            <div className="text-3xl leading-none">👑</div>
            <div className="font-display font-bold text-lg text-amber-950 mt-0.5">
              SKRÓT DO KORONY
            </div>
          </div>

          <div
            className={`py-2.5 px-3 rounded-2xl border-[3px] transition-all ${
              !isShortcut
                ? "bg-purple-300 border-amber-950 scale-105 shadow-[0_4px_0_#451A03]"
                : "bg-white/60 border-amber-900/30 opacity-45"
            }`}
          >
            <div className="text-3xl leading-none">💀</div>
            <div className="font-display font-bold text-lg text-purple-950 mt-0.5">
              PĘTLA LOCHÓW
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
