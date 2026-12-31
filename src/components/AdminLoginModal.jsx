import React, { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import { Shield, X, LogOut } from "lucide-react";
import { auth } from "../firebase";
import { isMatchingAdminEmail, isUserAdmin, mapAuthError } from "../utils/storage";

export default function AdminLoginModal({ authUser, isAdmin, onRefresh, onClose }) {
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
      className="fixed inset-0 bg-amber-950/55 backdrop-blur-[2px] flex items-center justify-center p-4 z-[80]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="game-panel rounded-3xl p-6 max-w-sm w-full space-y-4 text-amber-950 animate-pop-in"
      >
        <div className="flex justify-between items-center border-b-2 border-amber-200 pb-2">
          <h3 className="text-xl font-display font-bold flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-600" />{" "}
            {authUser ? "Twoje konto" : mode === "login" ? "Logowanie" : "Rejestracja"}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-amber-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {authUser ? (
          <div className="space-y-3 text-sm">
            <div className="bg-amber-50 border-2 border-amber-900 rounded-2xl p-3 space-y-1">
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
                    className="flex-1 py-2 rounded-xl bg-emerald-400 btn-3d-sm font-black disabled:opacity-50"
                  >
                    Sprawdź potwierdzenie
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResendVerification}
                    className="px-3 py-2 rounded-xl bg-white btn-3d-sm font-black disabled:opacity-50"
                  >
                    Wyślij ponownie
                  </button>
                </div>
              </div>
            )}

            {info && (
              <div className="text-xs font-black text-emerald-900 bg-emerald-100 border border-emerald-600 p-2 rounded-xl">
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
              <div className="text-xs font-black text-emerald-900 bg-emerald-100 border border-emerald-600 p-2 rounded-xl">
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
              className="w-full py-3 rounded-2xl bg-amber-400 btn-3d font-display font-bold text-lg disabled:opacity-50"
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
