import { getTeamDisplayName, getAvatarEmoji } from "../gameData";
import { computeEndgameAwards } from "./gameEngine";

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export async function generateRecapCardBlob(room, maxTileIdx = 27) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Brak wsparcia canvas.");

  const playersObj = room?.players || {};
  const teamsObj = room?.teams || {};
  const winnerId = room?.winnerTeamId;
  const winnerTeam = teamsObj[winnerId];
  const winnerName = getTeamDisplayName(winnerId, winnerTeam, playersObj);
  const stats = room?.stats || {};
  const awards = computeEndgameAwards(room);

  // 1. Tło: ciepły słoneczny radialny gradient + delikatne promienie
  const bgGrad = ctx.createRadialGradient(W / 2, H * 0.36, 60, W / 2, H * 0.45, W * 0.85);
  bgGrad.addColorStop(0, "#FFFDF2");
  bgGrad.addColorStop(0.55, "#FDE8A7");
  bgGrad.addColorStop(1, "#D99B43");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Promienie teleturnieju
  ctx.save();
  ctx.translate(W / 2, H * 0.36);
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-42, -950);
    ctx.lineTo(42, -950);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Zewnętrzna drewniano-czekoladowa rama
  ctx.lineWidth = 26;
  ctx.strokeStyle = "#5C2C0E";
  ctx.strokeRect(13, 13, W - 26, H - 26);
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#F59E0B";
  ctx.strokeRect(30, 30, W - 60, H - 60);

  // 2. Nagłówek: Logo lub stylizowany tytuł
  const logoImg = await loadImage("/assets/logo.png");
  if (logoImg) {
    const logoW = 460;
    const logoH = (logoImg.height / logoImg.width) * logoW;
    ctx.drawImage(logoImg, (W - logoW) / 2, 54, logoW, logoH);
  } else {
    ctx.font = "900 76px Fredoka, Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#451A03";
    ctx.strokeText("DOPASOWANI", W / 2, 138);
    ctx.fillStyle = "#FBBF24";
    ctx.fillText("DOPASOWANI", W / 2, 138);
  }

  const today = new Date().toLocaleDateString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  ctx.font = "800 24px Nunito, sans-serif";
  ctx.fillStyle = "#78350F";
  ctx.textAlign = "center";
  ctx.fillText(`KARTA WSPOMNIEŃ  ·  ${today}  ·  POKÓJ ${room?.roomCode || ""}`, W / 2, 224);

  // 3. Karta Zwycięzców (z selfie w okrągłej podwójnej ramce!)
  roundRectPath(ctx, 74, 254, W - 148, 305, 36);
  ctx.fillStyle = "#FFFDF7";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#451A03";
  ctx.stroke();

  const winnerPhoto = await loadImage(winnerTeam?.photo);
  const cx = W / 2;
  const cy = 360;
  const r = 74;

  if (winnerPhoto) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
    ctx.fillStyle = winnerTeam?.color || "#2563EB";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(winnerPhoto, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  } else {
    ctx.font = "88px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🏆", cx, cy + 30);
  }

  ctx.font = "800 24px Nunito, sans-serif";
  ctx.fillStyle = "#B45309";
  ctx.textAlign = "center";
  ctx.fillText("ZWYCIĘZCY WIECZORU", cx, 476);

  ctx.font = "800 50px Fredoka, Nunito, sans-serif";
  ctx.fillStyle = winnerTeam?.color || "#451A03";
  ctx.fillText(winnerName.slice(0, 26), cx, 532);

  // 4. Podium (Top 3)
  const sortedTeams = Object.entries(teamsObj)
    .sort((a, b) => (b[1].position || 0) - (a[1].position || 0))
    .slice(0, 3);

  let yCursor = 588;
  sortedTeams.forEach(([tid, t], idx) => {
    const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉";
    roundRectPath(ctx, 74, yCursor, W - 148, 66, 20);
    ctx.fillStyle = idx === 0 ? "#FEF3C7" : "#FFFDF7";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#451A03";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.font = "800 30px Fredoka, Nunito, sans-serif";
    ctx.fillStyle = "#451A03";
    ctx.fillText(`${medal}  ${getTeamDisplayName(tid, t, playersObj).slice(0, 24)}`, 104, yCursor + 44);

    ctx.textAlign = "right";
    ctx.font = "800 26px Nunito, sans-serif";
    ctx.fillStyle = "#78350F";
    ctx.fillText(`Pole ${t.position || 0}/${maxTileIdx}`, W - 104, yCursor + 43);
    yCursor += 78;
  });

  // 5. Pasek statystyk
  const statsY = yCursor + 14;
  const boxW = (W - 148 - 32) / 3;
  const statItems = [
    { label: "ROZEGRANE RUNDY", value: String(stats.roundsPlayed || 0), bg: "#FEF3C7" },
    { label: "WSPÓLNE TRAFIENIA", value: String(stats.totalMatches || 0), bg: "#D1FAE5" },
    {
      label: "REKORD RUNDY",
      value: stats.bestRoundScore?.points ? `${stats.bestRoundScore.points} PKT` : "—",
      bg: "#DBEAFE",
    },
  ];
  statItems.forEach((st, i) => {
    const bx = 74 + i * (boxW + 16);
    roundRectPath(ctx, bx, statsY, boxW, 110, 22);
    ctx.fillStyle = st.bg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#451A03";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "800 18px Nunito, sans-serif";
    ctx.fillStyle = "#78350F";
    ctx.fillText(st.label, bx + boxW / 2, statsY + 36);

    ctx.font = "800 44px Fredoka, Nunito, sans-serif";
    ctx.fillStyle = "#451A03";
    ctx.fillText(st.value, bx + boxW / 2, statsY + 88);
  });

  // 6. Gala Nagród Indywidualnych
  const galaY = statsY + 136;
  const awardCards = [
    awards.clairvoyant && {
      icon: "🔮",
      title: "JASNOWIDZ WIECZORU",
      name: `${getAvatarEmoji(awards.clairvoyant.avatarId)} ${awards.clairvoyant.name}`,
      detail: `${awards.clairvoyant.hits}/${awards.clairvoyant.total} trafionych typów`,
      bg: "#F3E8FF",
    },
    awards.miss && {
      icon: "🤡",
      title: "PUDŁO WIECZORU",
      name: `${getAvatarEmoji(awards.miss.avatarId)} ${awards.miss.name}`,
      detail: `${awards.miss.misses} pudłowanych typów`,
      bg: "#FFEDD5",
    },
    awards.fastest && {
      icon: "⚡",
      title: "NAJSZYBSZE PALCE",
      name: `${getAvatarEmoji(awards.fastest.avatarId)} ${awards.fastest.name}`,
      detail: `śr. ${awards.fastest.avgWords} słów / rundę`,
      bg: "#FEF9C3",
    },
    awards.cheater && {
      icon: "🚨",
      title: "CICHY KOMBINATOR",
      name: `${getAvatarEmoji(awards.cheater.avatarId)} ${awards.cheater.name}`,
      detail: `${awards.cheater.alerts} alarm(y) anty-cheat`,
      bg: "#FEE2E2",
    },
  ].filter(Boolean);

  if (awardCards.length > 0) {
    const colW = (W - 148 - 18) / 2;
    awardCards.slice(0, 4).forEach((aw, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ax = 74 + col * (colW + 18);
      const ay = galaY + row * 124;

      roundRectPath(ctx, ax, ay, colW, 110, 22);
      ctx.fillStyle = aw.bg;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#451A03";
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.font = "800 18px Nunito, sans-serif";
      ctx.fillStyle = "#78350F";
      ctx.fillText(`${aw.icon} ${aw.title}`, ax + 20, ay + 34);

      ctx.font = "800 30px Fredoka, Nunito, sans-serif";
      ctx.fillStyle = "#451A03";
      ctx.fillText(aw.name.slice(0, 20), ax + 20, ay + 72);

      ctx.font = "700 18px Nunito, sans-serif";
      ctx.fillStyle = "#5C2C0E";
      ctx.fillText(aw.detail, ax + 20, ay + 98);
    });
  }

  // 7. Stopka wiralowa pod polecenia
  ctx.textAlign = "center";
  ctx.font = "800 24px Nunito, sans-serif";
  ctx.fillStyle = "#451A03";
  ctx.fillText("Zagraj ze znajomymi za darmo  ·  dopasowani.vercel.app", W / 2, H - 56);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Nie udało się wygenerować pliku PNG."));
      },
      "image/png",
      0.95
    );
  });
}

export async function shareOrDownloadRecapCard(room, maxTileIdx = 27, preferShare = false) {
  const blob = await generateRecapCardBlob(room, maxTileIdx);
  const fileName = `dopasowani-podsumowanie-${room?.roomCode || "gra"}.png`;

  if (preferShare && typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const file = new File([blob], fileName, { type: "image/png" });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Dopasowani — Karta Wspomnień!",
          text: "Sprawdź nasz wynik z gry Dopasowani! dopasowani.vercel.app",
        });
        return { ok: true, method: "share" };
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        return { ok: false, method: "cancelled" };
      }
      // fallback do pobrania pliku
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { ok: true, method: "download" };
}
