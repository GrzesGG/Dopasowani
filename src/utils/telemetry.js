import { ref, update, increment } from "firebase/database";
import { db } from "../firebase";

// Prosta, w 100% anonimowa telemetria produktu (3 liczniki: roomsCreated, matchesStarted, matchesFinished)
export function trackTelemetry(metric) {
  if (!metric) return;
  try {
    update(ref(db, "telemetry"), {
      [metric]: increment(1),
      lastUpdatedAt: Date.now(),
    }).catch(() => {});
  } catch {
    // ignore
  }
}
