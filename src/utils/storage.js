import { ADMIN_EMAIL } from "../firebase";

export const APP_VERSION = "v3.3-zaslona-fix";

export function safeStorageGet(kind, key) {
  try {
    const s = kind === "session" ? window.sessionStorage : window.localStorage;
    return s.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(kind, key, val) {
  try {
    const s = kind === "session" ? window.sessionStorage : window.localStorage;
    s.setItem(key, val);
  } catch {
    // Android WebView / tryb prywatny może blokować storage
  }
}

export function safeStorageRemove(kind, key) {
  try {
    const s = kind === "session" ? window.sessionStorage : window.localStorage;
    s.removeItem(key);
  } catch {
    // ignore
  }
}

export function getRoomCodeFromUrl() {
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

export function isMobileDevice() {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent || "";
  const mobileUa = /Android|iPhone|iPod|Mobile|Opera Mini|IEMobile/i.test(ua);
  const narrowViewport = window.innerWidth < 860;
  return mobileUa || narrowViewport;
}

export function toPlainUser(u) {
  return u ? { uid: u.uid, email: u.email, emailVerified: u.emailVerified } : null;
}

export function isMatchingAdminEmail(user) {
  if (!user || !user.email || !ADMIN_EMAIL || ADMIN_EMAIL === "twoj@email.pl") return false;
  return user.email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase();
}

export function isUserAdmin(user) {
  return isMatchingAdminEmail(user) && !!user?.emailVerified;
}

export function mapAuthError(code) {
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

export function createEmptyStats() {
  return {
    roundsPlayed: 0,
    totalMatches: 0,
    bestRoundScore: { teamName: "", points: 0, promptLabel: "" },
    antiCheatViolations: {},
  };
}


// Unikalne ID tej karty/przeglądarki — zapobiega jednoczesnemu graniu dwóch telefonów na jednym profilu!
export function getOrCreateDeviceSessionId() {
  const existing = safeStorageGet("session", "dopasowani_session_id");
  if (existing) return existing;
  const fresh = "dev_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
  safeStorageSet("session", "dopasowani_session_id", fresh);
  return fresh;
}

// Sprawdza, czy gracz jest obecnie aktywnie połączony (online + świeży heartbeat <= 25s)
export function isPlayerCurrentlyOnline(player, nowMs = Date.now()) {
  if (!player) return false;
  if (player.online === false) return false;
  if (player.lastSeen && nowMs - Number(player.lastSeen) > 25000) return false;
  return true;
}

// === GLOBALNA PROMOCJA: Zmień na false, gdy podepniesz płatności (BLIK / Stripe) ===
export const FREE_PRO_PROMO = true;

// Lokalny przełącznik testowy Beta PRO (na potrzeby testów / nagrywania rolek przed podpięciem Stripe/BLIK w Paczce 3)
export function hasLocalBetaPro() {
  return safeStorageGet("local", "dopasowani_beta_pro") === "1";
}

export function setLocalBetaPro(enabled) {
  if (enabled) safeStorageSet("local", "dopasowani_beta_pro", "1");
  else safeStorageRemove("local", "dopasowani_beta_pro");
}

// Sprawdza, czy ktokolwiek w pokoju ma PRO (lub aktywna jest otwarta promocja FREE_PRO_PROMO)
export function hasRoomPro(room = null, localHasPro = false) {
  if (FREE_PRO_PROMO) return true;
  if (localHasPro) return true;
  if (room?.settings?.betaProDemo) return true;
  const players = room?.players;
  if (players && typeof players === "object") {
    return Object.values(players).some(
      (p) => p && (p.hasPro === true || p.isAdmin === true)
    );
  }
  return false;
}

export function canUserUsePro(authUser, room = null) {
  if (FREE_PRO_PROMO) return true;
  if (isUserAdmin(authUser)) return true;
  if (hasLocalBetaPro()) return true;
  return hasRoomPro(room, false);
}

export function canUserSelectPrivatePawn(authUser) {
  return isUserAdmin(authUser);
}
