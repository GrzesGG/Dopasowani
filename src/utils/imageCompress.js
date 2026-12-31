// Kompresuje zdjęcie z aparatu/galerii na telefonie do kwadratu 180x180 (~8-12 KB)
// Dzięki temu awatar drużyny leci w ułamku sekundy przez Firebase i znika z pokojem po 24h.

export function compressTeamPhoto(file, targetSize = 180) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("Nie wybrano pliku."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Nie udało się odczytać zdjęcia."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Nieprawidłowy format obrazu."));
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Brak wsparcia canvas."));
            return;
          }

          // Przycięcie środka w kwadrat (cover)
          const minSide = Math.min(img.width, img.height);
          const sx = Math.floor((img.width - minSide) / 2);
          const sy = Math.floor((img.height - minSide) / 2);

          ctx.fillStyle = "#FFF8E3";
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

          let dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          // Gdyby fotka była wyjątkowo szczegółowa (> 18 KB), zejdź delikatnie z jakością
          if (dataUrl.length > 24000) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.56);
          }
          if (dataUrl.length > 32000) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.42);
          }
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
