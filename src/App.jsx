import React, { useState } from "react";
import { getRoomCodeFromUrl, safeStorageGet, safeStorageRemove } from "./utils/storage";
import { AppErrorBoundary, useWakeLock } from "./components/CommonUI";
import LandingScreen from "./components/LandingScreen";
import TvHostApp from "./components/TvHostApp";
import PhoneController from "./components/phone/PhoneController";

function AppInner() {
  useWakeLock();

  const [joinRoomCode, setJoinRoomCode] = useState(() => getRoomCodeFromUrl());
  const [tvActive, setTvActive] = useState(
    () => !getRoomCodeFromUrl() && !!safeStorageGet("session", "dopasowani_tv_room")
  );

  function handleJoinByCode(code) {
    const clean = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!clean) return;
    try {
      const nextUrl = `${window.location.pathname}?room=${clean}`;
      window.history.replaceState({}, "", nextUrl);
    } catch {
      // ignore
    }
    setTvActive(false);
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

  function handleCreateTvRoom() {
    setJoinRoomCode("");
    setTvActive(true);
  }

  function handleExitTvToLanding() {
    safeStorageRemove("session", "dopasowani_tv_room");
    setTvActive(false);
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

  if (tvActive) {
    return (
      <TvHostApp
        onManualJoin={handleJoinByCode}
        onExitToLanding={handleExitTvToLanding}
      />
    );
  }

  return (
    <LandingScreen
      onCreateTvRoom={handleCreateTvRoom}
      onJoinRoom={handleJoinByCode}
    />
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppInner />
    </AppErrorBoundary>
  );
}
