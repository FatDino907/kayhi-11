// Rich Painterly Canvas, Illustrated Sprite & SVG Artwork Engine for Kayhi #11: King of the Arc
window.KayhiArt = (() => {
  // ===== IMAGE ASSETS =====
  const gymPhotos = {};
  ["ketchikan", "klawock", "sitka", "petersburg", "juneau"].forEach((id) => {
    const img = new Image();
    img.src = `assets/gyms/${id}.jpg?v=5`;
    gymPhotos[id] = img;
  });

  // Pre-rendered photorealistic pebbled leather texture for realistic basketball grain
  const pebbleTex = (() => {
    const off = document.createElement("canvas");
    off.width = 128;
    off.height = 128;
    const pctx = off.getContext("2d");
    pctx.clearRect(0, 0, 128, 128);
    let s = 4242;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < 420; i++) {
      const px = rnd() * 128;
      const py = rnd() * 128;
      const rad = 0.8 + rnd() * 1.1;
      pctx.fillStyle = "rgba(45, 14, 2, 0.26)";
      pctx.beginPath();
      pctx.arc(px + 0.5, py + 0.6, rad, 0, Math.PI * 2);
      pctx.fill();
      pctx.fillStyle = "rgba(255, 224, 178, 0.18)";
      pctx.beginPath();
      pctx.arc(px - 0.3, py - 0.3, rad * 0.72, 0, Math.PI * 2);
      pctx.fill();
    }
    return off;
  })();

  const spriteSpecs = {
    homeSet: "assets/sprites/shane-home-set.png?v=5",
    homeJump: "assets/sprites/shane-home-jump.png?v=5",
    awaySet: "assets/sprites/shane-away-set.png?v=5",
    awayJump: "assets/sprites/shane-away-jump.png?v=5",
    defender: "assets/sprites/defender-contest.png?v=5"
  };

  const sprites = {};
  Object.entries(spriteSpecs).forEach(([key, src]) => {
    const img = new Image();
    img.src = src;
    sprites[key] = img;
  });

  // Cache for dynamically sneaker-tinted Shane sprites (preserves all painterly shading & laces!)
  const tintedCache = new Map();

  function getTintedShaneSprite(spriteKey, kick) {
    const img = sprites[spriteKey];
    if (!img || !img.complete || img.naturalWidth === 0) return null;
    const cacheKey = `${spriteKey}_${kick.id}`;
    if (tintedCache.has(cacheKey)) return tintedCache.get(cacheKey);

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");

    // 1. Draw full painterly sprite
    octx.drawImage(img, 0, 0);

    // 2. Build sneaker tint layer strictly in the shoe zone (bottom ~16% of sprite)
    //    masked to the sprite's own alpha so it never bleeds outside the sneaker silhouette!
    const shoeTopY = Math.round(h * (spriteKey.includes("Jump") ? 0.835 : 0.845));
    const tint = document.createElement("canvas");
    tint.width = w;
    tint.height = h;
    const tctx = tint.getContext("2d");
    tctx.drawImage(img, 0, 0);

    tctx.globalCompositeOperation = "source-atop";
    const shoeGrad = tctx.createLinearGradient(0, shoeTopY, 0, h);
    shoeGrad.addColorStop(0, kick.upper);
    shoeGrad.addColorStop(0.58, kick.upperDark);
    shoeGrad.addColorStop(0.78, kick.overlay);
    shoeGrad.addColorStop(1, kick.sole);
    tctx.fillStyle = shoeGrad;
    tctx.fillRect(0, shoeTopY, w, h - shoeTopY);

    // Subtle colored air-unit / midsole glow strip
    tctx.fillStyle = kick.airUnit;
    tctx.globalAlpha = 0.55;
    tctx.fillRect(0, Math.round(h * 0.93), w, Math.round(h * 0.035));

    // Composite tinted shoes back onto sprite using multiply + slight color pass so painterly folds stay razor-sharp
    octx.save();
    octx.beginPath();
    octx.rect(0, shoeTopY, w, h - shoeTopY);
    octx.clip();
    octx.globalCompositeOperation = "multiply";
    octx.globalAlpha = 0.86;
    octx.drawImage(tint, 0, 0);

    octx.globalCompositeOperation = "source-atop";
    octx.globalAlpha = 0.16;
    octx.fillStyle = kick.glow;
    octx.fillRect(0, shoeTopY, w, h - shoeTopY);
    octx.restore();

    tintedCache.set(cacheKey, off);
    return off;
  }

  // ===== HIGH-DETAIL OFFSCREEN MAPLE WOOD-GRAIN TEXTURE CACHE =====
  const woodPatternCache = new Map();
  function getWoodTexture(court) {
    if (woodPatternCache.has(court.id)) return woodPatternCache.get(court.id);
    const c = court.colors;
    const tw = 512;
    const th = 512;
    const off = document.createElement("canvas");
    off.width = tw;
    off.height = th;
    const wctx = off.getContext("2d");

    // Base honey-maple tone
    wctx.fillStyle = c.woodMid;
    wctx.fillRect(0, 0, tw, th);

    // Varied maple hardwood strip planks with subtle organic grain fibers
    const plankW = 32;
    const tones = [c.woodLight, c.woodMid, c.woodDark, "#cf9149", "#b7742d", "#dfa65e"];
    let seed = 1337;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    for (let x = 0; x < tw; x += plankW) {
      let y = -Math.floor(rand() * 90);
      while (y < th) {
        const len = 110 + Math.floor(rand() * 140);
        const tone = tones[Math.floor(rand() * tones.length)];
        wctx.fillStyle = tone;
        wctx.fillRect(x, y, plankW, len);

        // Subtle plank-to-plank lightness variation
        wctx.fillStyle = rand() > 0.5 ? `rgba(255,235,190,${0.04 + rand() * 0.08})` : `rgba(80,36,8,${0.04 + rand() * 0.08})`;
        wctx.fillRect(x, y, plankW, len);

        // Fine vertical wood-grain fibers inside each maple plank
        for (let g = 0; g < 5; g++) {
          const gx = x + 3 + rand() * (plankW - 6);
          wctx.strokeStyle = rand() > 0.5 ? "rgba(92, 46, 12, 0.14)" : "rgba(255, 232, 184, 0.11)";
          wctx.lineWidth = 0.8 + rand() * 1.1;
          wctx.beginPath();
          wctx.moveTo(gx, y);
          wctx.bezierCurveTo(gx + (rand() - 0.5) * 4, y + len * 0.35, gx + (rand() - 0.5) * 4, y + len * 0.7, gx, y + len);
          wctx.stroke();
        }

        // Crisp dark end-joint seam
        wctx.fillStyle = "rgba(68, 30, 6, 0.28)";
        wctx.fillRect(x, y + len - 1, plankW, 1.3);
        y += len;
      }
      // Vertical plank seam
      wctx.fillStyle = "rgba(72, 32, 8, 0.22)";
      wctx.fillRect(x, 0, 1.2, th);
    }

    woodPatternCache.set(court.id, off);
    return off;
  }

  // Pre-seed deterministic crowd members for away gyms
  const crowdSeeds = [];
  for (let i = 0; i < 160; i++) {
    crowdSeeds.push({
      x: (i * 0.6180339887) % 1,
      row: i % 5,
      h: 0.85 + ((i * 37) % 30) / 100,
      colorType: i % 4,
      phase: (i * 1.7) % (Math.PI * 2),
      hasPom: i % 7 === 0
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ===== 1. ARENA BACKDROP =====
  function drawArenaBackdrop(ctx, W, H, horizonY, court, camX, crowdExcitement, time) {
    const c = court.colors;

    const activeGymImg = gymPhotos[court.id];
    if (court.usePhotoBackdrop && activeGymImg && activeGymImg.complete && activeGymImg.naturalWidth > 0) {
      const imgAspect = activeGymImg.naturalWidth / activeGymImg.naturalHeight;
      const targetH = horizonY * 1.14;
      const targetW = Math.max(W * 1.18, targetH * imgAspect);
      const drawH = targetW / imgAspect;
      const panOffset = -camX * (targetW - W) * 0.42;
      const dx = (W - targetW) * 0.5 + panOffset;
      const dy = horizonY - drawH * (court.id === "ketchikan" ? 0.88 : 0.84);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, horizonY + 4);
      ctx.clip();
      ctx.drawImage(activeGymImg, dx, dy, targetW, drawH);

      // For Juneau's George Houston Gymnasium, render crisp vector balcony lettering + Crimson Bear paws onto the real wood balcony
      if (court.specialLandmark === "george_houston") {
        const balY = horizonY * 0.37;
        ctx.save();
        ctx.font = `700 ${Math.max(15, Math.min(30, W * 0.03))}px 'Oswald', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(0,0,0,0.65)";
        ctx.fillText("GEORGE HOUSTON GYMNASIUM", W * 0.5 + panOffset * 0.45 + 2, balY + 2);
        ctx.fillStyle = "#faf6ef";
        ctx.fillText("GEORGE HOUSTON GYMNASIUM", W * 0.5 + panOffset * 0.45, balY);
        drawBearPaw(ctx, W * 0.19 + panOffset * 0.45, balY, Math.min(18, horizonY * 0.048), "#dc2626");
        drawBearPaw(ctx, W * 0.81 + panOffset * 0.45, balY, Math.min(18, horizonY * 0.048), "#dc2626");
        ctx.restore();
      }

      const topGlow = ctx.createLinearGradient(0, 0, 0, horizonY);
      topGlow.addColorStop(0, "rgba(255, 226, 160, 0.10)");
      topGlow.addColorStop(0.55, "rgba(20, 8, 12, 0.08)");
      topGlow.addColorStop(1, "rgba(18, 6, 10, 0.42)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, W, horizonY);

      if (crowdExcitement > 0.05) {
        ctx.fillStyle = `rgba(245, 185, 34, ${Math.min(0.18, crowdExcitement * 0.14)})`;
        ctx.fillRect(0, 0, W, horizonY);
      }
      ctx.restore();
    } else {
      drawCustomGymBackdrop(ctx, W, H, horizonY, court, camX, crowdExcitement, time);
    }

    // Rich leather-padded baseline wall separating bleachers from hardwood floor
    const wallH = Math.max(22, H * 0.036);
    const padGrad = ctx.createLinearGradient(0, horizonY - wallH, 0, horizonY);
    padGrad.addColorStop(0, c.padColor);
    padGrad.addColorStop(0.55, c.primary);
    padGrad.addColorStop(1, "#120609");
    ctx.fillStyle = padGrad;
    ctx.fillRect(0, horizonY - wallH, W, wallH + 2);

    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 1.4;
    const segW = Math.max(38, W / 18);
    const shift = (-camX * 60) % segW;
    for (let x = shift - segW; x < W + segW; x += segW) {
      ctx.beginPath();
      ctx.moveTo(x, horizonY - wallH);
      ctx.lineTo(x, horizonY);
      ctx.stroke();
    }
    ctx.fillStyle = c.secondary;
    ctx.fillRect(0, horizonY - wallH, W, 3);
  }

  function drawCustomGymBackdrop(ctx, W, H, horizonY, court, camX, crowdExcitement, time) {
    const c = court.colors;
    const pan = -camX * W * 0.12;

    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, c.wallTop);
    wallGrad.addColorStop(0.45, c.wallMid);
    wallGrad.addColorStop(1, "#2a1c14");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, horizonY);

    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 3;
    for (let i = -1; i <= 7; i++) {
      const rx = (W / 6) * i + pan * 0.3;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 28, horizonY * 0.2);
      ctx.stroke();
    }

    for (let i = 0; i < 5; i++) {
      const lx = W * (0.14 + i * 0.18) + pan * 0.35;
      const ly = horizonY * 0.09;
      const beam = ctx.createRadialGradient(lx, ly, 4, lx, ly + 40, W * 0.22);
      beam.addColorStop(0, "rgba(255, 245, 210, 0.44)");
      beam.addColorStop(0.35, "rgba(255, 224, 150, 0.12)");
      beam.addColorStop(1, "rgba(255, 224, 150, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(lx, ly + 25, W * 0.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.ellipse(lx, ly, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (court.specialLandmark === "george_houston") {
      const balY = horizonY * 0.26;
      const balH = horizonY * 0.15;
      const woodGrad = ctx.createLinearGradient(0, balY, 0, balY + balH);
      woodGrad.addColorStop(0, "#7c4722");
      woodGrad.addColorStop(0.5, "#5c3216");
      woodGrad.addColorStop(1, "#3b1e0c");
      ctx.fillStyle = woodGrad;
      ctx.fillRect(0, balY, W, balH);
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(0, balY, W, 4);
      ctx.fillRect(0, balY + balH - 4, W, 4);

      ctx.save();
      ctx.font = `700 ${Math.max(15, Math.min(30, W * 0.032))}px 'Oswald', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillText("GEORGE HOUSTON GYMNASIUM", W * 0.5 + pan * 0.5 + 2, balY + balH * 0.52 + 2);
      ctx.fillStyle = "#faf6ef";
      ctx.fillText("GEORGE HOUSTON GYMNASIUM", W * 0.5 + pan * 0.5, balY + balH * 0.52);

      drawBearPaw(ctx, W * 0.16 + pan * 0.5, balY + balH * 0.5, Math.min(18, balH * 0.38), "#dc2626");
      drawBearPaw(ctx, W * 0.84 + pan * 0.5, balY + balH * 0.5, Math.min(18, balH * 0.38), "#dc2626");
      ctx.restore();
    } else {
      const bw = Math.min(130, W * 0.19);
      const bh = horizonY * 0.32;
      const bxStart = W * 0.5 - bw * 1.6 + pan * 0.45;
      for (let i = 0; i < 3; i++) {
        const bx = bxStart + i * (bw + 10);
        const by = horizonY * 0.11;
        ctx.fillStyle = "#f4efe6";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = c.primary;
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = c.primary;
        ctx.font = `700 ${Math.max(9, bw * 0.11)}px 'Oswald', sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(court.team.toUpperCase(), bx + bw * 0.5, by + bh * 0.2);
        ctx.fillStyle = "#444";
        ctx.font = `600 ${Math.max(8, bw * 0.09)}px 'Inter', sans-serif`;
        ctx.fillText("STATE CHAMPS", bx + bw * 0.5, by + bh * 0.34);
        for (let r = 0; r < 4; r++) {
          ctx.fillStyle = "rgba(0,0,0,0.25)";
          ctx.fillRect(bx + bw * 0.24, by + bh * (0.46 + r * 0.12), bw * 0.52, 2.5);
        }
      }
      for (let p = 0; p < 3; p++) {
        const px = W * 0.8 + p * 36 + pan * 0.45;
        const py = horizonY * 0.12;
        ctx.fillStyle = p % 2 === 0 ? c.primary : c.secondary;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 28, py);
        ctx.lineTo(px + 28, py + 44);
        ctx.lineTo(px + 14, py + 58);
        ctx.lineTo(px, py + 44);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    const bleacherTop = horizonY * 0.45;
    const rows = 5;
    const rowH = (horizonY - bleacherTop) / rows;
    for (let r = 0; r < rows; r++) {
      const ry = bleacherTop + r * rowH;
      const g = ctx.createLinearGradient(0, ry, 0, ry + rowH);
      g.addColorStop(0, c.bleacher);
      g.addColorStop(0.68, "#9c784c");
      g.addColorStop(1, "#5c4226");
      ctx.fillStyle = g;
      ctx.fillRect(0, ry, W, rowH);
      ctx.fillStyle = "rgba(0,0,0,0.26)";
      ctx.fillRect(0, ry + rowH - 3, W, 3);
    }

    for (let i = 0; i < crowdSeeds.length; i++) {
      const s = crowdSeeds[i];
      const fx = ((s.x * 1.24 - 0.12) * W) + pan * (0.55 + s.row * 0.08);
      if (fx < -20 || fx > W + 20) continue;
      const baseFy = bleacherTop + (s.row + 0.78) * rowH;
      const bounce = Math.sin(time * (4 + crowdExcitement * 7) + s.phase) * (1.2 + crowdExcitement * 5.5);
      const fy = baseFy - Math.abs(bounce);
      const scale = (0.78 + s.row * 0.09) * s.h * Math.min(1.1, W / 900 + 0.35);

      const shirtColor =
        s.colorType === 0 ? c.primary :
        s.colorType === 1 ? c.accent :
        s.colorType === 2 ? c.secondary : "#27272a";

      ctx.fillStyle = shirtColor;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 9 * scale, 11 * scale, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = s.colorType % 2 === 0 ? "#e7bfa0" : "#c89672";
      ctx.beginPath();
      ctx.arc(fx, fy - 13 * scale, 4.6 * scale, 0, Math.PI * 2);
      ctx.fill();

      if (s.hasPom || crowdExcitement > 0.25) {
        ctx.strokeStyle = shirtColor;
        ctx.lineWidth = 2.4 * scale;
        ctx.beginPath();
        ctx.moveTo(fx - 6 * scale, fy - 4 * scale);
        ctx.lineTo(fx - 10 * scale, fy - 18 * scale);
        ctx.moveTo(fx + 6 * scale, fy - 4 * scale);
        ctx.lineTo(fx + 10 * scale, fy - 18 * scale);
        ctx.stroke();

        if (s.hasPom) {
          ctx.fillStyle = c.secondary;
          ctx.beginPath();
          ctx.arc(fx - 10 * scale, fy - 20 * scale, 4.2 * scale, 0, Math.PI * 2);
          ctx.arc(fx + 10 * scale, fy - 20 * scale, 4.2 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const bannerY = bleacherTop - 10;
    const bannerW = Math.min(180, W * 0.22);
    const bannerH = Math.max(26, horizonY * 0.11);
    const spacing = W / 4;
    court.banners.forEach((text, idx) => {
      const bx = spacing * (idx + 0.5) - bannerW * 0.5 + pan * 0.65;
      const bg = idx % 2 === 0 ? c.primary : (idx === 1 ? c.secondary : "#f8fafc");
      const fg = bg === "#f8fafc" || bg === "#ffffff" || bg === "#f5b922" ? c.primary : "#ffffff";

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(bx, bannerY);
      ctx.lineTo(bx + bannerW, bannerY);
      ctx.lineTo(bx + bannerW - 3, bannerY + bannerH);
      ctx.quadraticCurveTo(bx + bannerW * 0.5, bannerY + bannerH + 4, bx + 3, bannerY + bannerH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = fg;
      ctx.font = `700 ${Math.max(10, Math.min(15, bannerW * 0.11))}px 'Oswald', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, bx + bannerW * 0.5, bannerY + bannerH * 0.52);
    });
  }

  function drawBearPaw(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.22, r * 0.55, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    [
      { dx: -0.58, dy: -0.25 },
      { dx: -0.22, dy: -0.52 },
      { dx: 0.22, dy: -0.52 },
      { dx: 0.58, dy: -0.25 }
    ].forEach((t) => {
      ctx.beginPath();
      ctx.ellipse(x + t.dx * r, y + t.dy * r, r * 0.18, r * 0.25, t.dx * 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // ===== 2. GLOSSY VARNISHED 2.5D MAPLE HARDWOOD COURT + REAL REFLECTIONS =====
  function drawCourt(ctx, W, H, horizonY, court, camX) {
    const c = court.colors;
    const courtH = H - horizonY;
    const vpX = W * 0.5 - camX * W * 0.28;

    // 1. Tile real organic maple wood-grain texture across floor with perspective depth shading
    const woodTex = getWoodTexture(court);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizonY, W, courtH);
    ctx.clip();

    const pat = ctx.createPattern(woodTex, "repeat");
    ctx.save();
    ctx.translate(vpX, horizonY);
    ctx.scale(1.15, 0.72);
    ctx.fillStyle = pat;
    ctx.fillRect(-W * 1.4, 0, W * 2.8, courtH * 1.6);
    ctx.restore();

    // Subtle perspective plank convergence lines overlaid on real wood grain
    const boardCount = 24;
    for (let i = -boardCount; i <= boardCount; i++) {
      const topX = vpX + i * (W * 0.042);
      const botX = vpX + i * (W * 0.115);
      ctx.strokeStyle = "rgba(74, 34, 8, 0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(botX, H);
      ctx.stroke();
    }

    // Warm depth gradient from horizon to foreground
    const depthGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    depthGrad.addColorStop(0, "rgba(42, 18, 6, 0.36)");
    depthGrad.addColorStop(0.22, "rgba(180, 110, 40, 0.06)");
    depthGrad.addColorStop(0.75, "rgba(255, 224, 158, 0.08)");
    depthGrad.addColorStop(1, "rgba(45, 20, 6, 0.22)");
    ctx.fillStyle = depthGrad;
    ctx.fillRect(0, horizonY, W, courtH);

    // Baseline out-of-bounds apron
    ctx.fillStyle = c.outerPaint;
    ctx.fillRect(0, horizonY, W, courtH * 0.055);
    ctx.fillStyle = c.lineColor;
    ctx.fillRect(0, horizonY + courtH * 0.055, W, 3);

    // Painted Key / Lane (Varnished into hardwood with semi-translucent wood gloss!)
    const keyTopY = horizonY + courtH * 0.055;
    const keyBotY = horizonY + courtH * 0.44;
    const outerTopHalf = W * 0.16;
    const outerBotHalf = W * 0.25;
    const innerTopHalf = W * 0.115;
    const innerBotHalf = W * 0.185;

    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = c.outerPaint;
    ctx.beginPath();
    ctx.moveTo(vpX - outerTopHalf, keyTopY);
    ctx.lineTo(vpX + outerTopHalf, keyTopY);
    ctx.lineTo(vpX + outerBotHalf, keyBotY);
    ctx.lineTo(vpX - outerBotHalf, keyBotY);
    ctx.closePath();
    ctx.fill();

    // Inner key with subtle varnished gradient
    const keyGrad = ctx.createLinearGradient(0, keyTopY, 0, keyBotY);
    keyGrad.addColorStop(0, c.innerKey);
    keyGrad.addColorStop(1, c.innerKey);
    ctx.fillStyle = keyGrad;
    ctx.beginPath();
    ctx.moveTo(vpX - innerTopHalf, keyTopY + 3);
    ctx.lineTo(vpX + innerTopHalf, keyTopY + 3);
    ctx.lineTo(vpX + innerBotHalf, keyBotY - 3);
    ctx.lineTo(vpX - innerBotHalf, keyBotY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Bold team label painted inside the key
    ctx.save();
    ctx.translate(vpX, (keyTopY + keyBotY) * 0.57);
    ctx.scale(1, 0.56);
    ctx.font = `700 ${Math.max(24, Math.min(48, W * 0.055))}px 'Bebas Neue', 'Oswald', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = c.keyText;
    ctx.globalAlpha = 0.9;
    ctx.fillText(c.keyLabel, 0, 0);
    ctx.restore();

    // Crisp white lane markings & hash blocks
    ctx.strokeStyle = c.lineColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(vpX - outerTopHalf, keyTopY);
    ctx.lineTo(vpX - outerBotHalf, keyBotY);
    ctx.lineTo(vpX + outerBotHalf, keyBotY);
    ctx.lineTo(vpX + outerTopHalf, keyTopY);
    ctx.stroke();

    // Free-throw circle
    ctx.beginPath();
    ctx.ellipse(vpX, keyBotY, innerBotHalf * 0.92, courtH * 0.085, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3-Point Arc
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(vpX, keyTopY + courtH * 0.12, W * 0.46, courtH * 0.56, 0, 0.1, Math.PI - 0.1);
    ctx.stroke();

    // Detailed Painted Center-Court Crest (King Salmon for Ketchikan!)
    drawCenterMotif(ctx, vpX, H - courtH * 0.065, Math.min(W * 0.17, 132), court);

    // ===== GLOSSY VARNISH SPECULAR REFLECTIONS (Matches real Clarke Cochrane Gym photos!) =====
    // Soft mirrored reflection of the hoop stanchion & backboard on the polished paint
    const hoopReflX = W * 0.5 - camX * W * 0.14;
    const hoopRefl = ctx.createLinearGradient(hoopReflX, horizonY, hoopReflX, horizonY + courtH * 0.34);
    hoopRefl.addColorStop(0, "rgba(255, 240, 200, 0.24)");
    hoopRefl.addColorStop(0.5, "rgba(255, 232, 180, 0.09)");
    hoopRefl.addColorStop(1, "rgba(255, 232, 180, 0)");
    ctx.fillStyle = hoopRefl;
    ctx.fillRect(hoopReflX - 42, horizonY, 84, courtH * 0.34);

    // Multiple overhead gym ceiling light gloss pools across the maple floor
    const lightSpots = [-0.34, 0, 0.34];
    lightSpots.forEach((off) => {
      const sx = vpX + off * W * 0.65;
      const sy = horizonY + courtH * 0.38;
      const pool = ctx.createRadialGradient(sx, sy, 8, sx, sy, W * 0.28);
      pool.addColorStop(0, "rgba(255, 248, 224, 0.22)");
      pool.addColorStop(0.45, "rgba(255, 232, 175, 0.08)");
      pool.addColorStop(1, "rgba(255, 225, 155, 0)");
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(sx, sy, W * 0.26, courtH * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Soft bleacher/banner warm tint reflection near baseline
    const baseRefl = ctx.createLinearGradient(0, horizonY, 0, horizonY + courtH * 0.18);
    baseRefl.addColorStop(0, "rgba(245, 185, 34, 0.12)");
    baseRefl.addColorStop(1, "rgba(245, 185, 34, 0)");
    ctx.fillStyle = baseRefl;
    ctx.fillRect(0, horizonY, W, courtH * 0.18);

    ctx.restore();
  }

  function drawCenterMotif(ctx, cx, cy, r, court) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.42);
    ctx.globalAlpha = 0.72;

    // Double varsity center-court ring
    ctx.strokeStyle = court.colors.primary;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = court.colors.secondary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    if (court.motif === "salmon") {
      // Richly illustrated painted Golden King Salmon emblem (Clarke Cochrane Gym!)
      // Dorsal & ventral fins
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = "#581224";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, -r * 0.32);
      ctx.quadraticCurveTo(r * 0.05, -r * 0.62, r * 0.28, -r * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r * 0.15, r * 0.28);
      ctx.quadraticCurveTo(r * 0.08, r * 0.54, r * 0.26, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main sculpted salmon body with metallic gold-to-bronze gradient
      const sGrad = ctx.createLinearGradient(0, -r * 0.4, 0, r * 0.4);
      sGrad.addColorStop(0, "#fde047");
      sGrad.addColorStop(0.45, "#eab308");
      sGrad.addColorStop(0.8, "#b45309");
      sGrad.addColorStop(1, "#78350f");
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.76, -r * 0.04);
      ctx.bezierCurveTo(-r * 0.45, -r * 0.48, r * 0.2, -r * 0.42, r * 0.56, -r * 0.12);
      ctx.lineTo(r * 0.86, -r * 0.38);
      ctx.quadraticCurveTo(r * 0.74, 0, r * 0.86, r * 0.38);
      ctx.lineTo(r * 0.56, r * 0.12);
      ctx.bezierCurveTo(r * 0.18, r * 0.42, -r * 0.42, r * 0.44, -r * 0.76, r * 0.06);
      ctx.quadraticCurveTo(-r * 0.64, 0, -r * 0.76, -r * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#581224";
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Gill plate curve & subtle scale hatchings
      ctx.strokeStyle = "#581224";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-r * 0.36, 0, r * 0.22, -0.75, 0.75);
      ctx.stroke();

      ctx.strokeStyle = "rgba(88, 18, 36, 0.38)";
      ctx.lineWidth = 1.4;
      for (let s = -2; s <= 3; s++) {
        ctx.beginPath();
        ctx.arc(s * r * 0.12, -r * 0.06, r * 0.08, -0.6, 0.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s * r * 0.12 + r * 0.05, r * 0.08, r * 0.08, -0.6, 0.6);
        ctx.stroke();
      }

      // Fierce King Salmon eye
      ctx.fillStyle = "#581224";
      ctx.beginPath();
      ctx.arc(-r * 0.54, -r * 0.08, r * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(-r * 0.55, -r * 0.09, r * 0.02, 0, Math.PI * 2);
      ctx.fill();

      // Varsity Crown resting above the salmon
      ctx.fillStyle = "#f5b922";
      ctx.strokeStyle = "#581224";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.28, -r * 0.42);
      ctx.lineTo(-r * 0.34, -r * 0.72);
      ctx.lineTo(-r * 0.14, -r * 0.56);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(r * 0.14, -r * 0.56);
      ctx.lineTo(r * 0.34, -r * 0.72);
      ctx.lineTo(r * 0.28, -r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (court.motif === "bearpaw") {
      drawBearPaw(ctx, 0, 0, r * 0.7, "#991b1b");
    } else if (court.motif === "wolf") {
      ctx.fillStyle = "#102a5c";
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.65);
      ctx.lineTo(r * 0.5, -r * 0.2);
      ctx.lineTo(r * 0.35, r * 0.55);
      ctx.lineTo(0, r * 0.72);
      ctx.lineTo(-r * 0.35, r * 0.55);
      ctx.lineTo(-r * 0.5, -r * 0.2);
      ctx.closePath();
      ctx.fill();
    } else if (court.motif === "viking") {
      ctx.fillStyle = "#1d4ed8";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${r * 0.9}px 'Bebas Neue', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("V", 0, 4);
    } else {
      ctx.fillStyle = "#b91c1c";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${r * 0.85}px 'Bebas Neue', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("K", 0, 4);
    }

    ctx.restore();
  }

  // ===== 3. BROADCAST-GRADE GLASS BACKBOARD, LED BUZZER, RIM & WOVEN NET =====
  function drawHoopBack(ctx, hoop, clockText, buzzerFlash, court) {
    const { x, y, rimR, boardW, boardH } = hoop;
    const bx = x - boardW * 0.5;
    const by = y - boardH * 0.76;

    ctx.save();
    // Steel ceiling truss mount
    const steelGrad = ctx.createLinearGradient(x - 12, 0, x + 12, 0);
    steelGrad.addColorStop(0, "#18181b");
    steelGrad.addColorStop(0.35, "#52525b");
    steelGrad.addColorStop(0.7, "#27272a");
    steelGrad.addColorStop(1, "#09090b");
    ctx.fillStyle = steelGrad;
    ctx.fillRect(x - 11, by - 64, 22, 68);

    // Padded baseline stanchion post with soft cylindrical shading
    const postGrad = ctx.createLinearGradient(x - 18, 0, x + 18, 0);
    postGrad.addColorStop(0, "#24060e");
    postGrad.addColorStop(0.3, court.colors.padColor);
    postGrad.addColorStop(0.55, court.colors.primary);
    postGrad.addColorStop(1, "#180409");
    ctx.fillStyle = postGrad;
    roundRectPath(ctx, x - 16, by + boardH - 4, 32, hoop.floorY - (by + boardH) + 10, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Mounted Digital Shot Clock with beveled casing
    const scW = boardW * 0.46;
    const scH = 28;
    const scX = x - scW * 0.5;
    const scY = by - scH - 8;
    ctx.fillStyle = "#0e0e11";
    roundRectPath(ctx, scX, scY, scW, scH, 5);
    ctx.fill();
    ctx.strokeStyle = buzzerFlash > 0 ? "#ef4444" : "#52525b";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Dark LED glass face
    ctx.fillStyle = "#050507";
    roundRectPath(ctx, scX + 3, scY + 3, scW - 6, scH - 6, 3);
    ctx.fill();
    const ledCol = buzzerFlash > 0 ? (Math.sin(buzzerFlash * 40) > 0 ? "#ff2a2a" : "#7f1d1d") : "#ff4a2a";
    drawSegText(ctx, clockText, x, scY + scH * 0.52, scH * 0.66, ledCol, { glow: 9 });
    // glass reflection across the LED face
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(scX + 3, scY + 3, scW - 6, (scH - 6) * 0.4);

    // Tempered Glass Backboard with layered blue-white reflections
    const glassGrad = ctx.createLinearGradient(bx, by, bx + boardW, by + boardH);
    glassGrad.addColorStop(0, "rgba(220, 238, 255, 0.36)");
    glassGrad.addColorStop(0.4, "rgba(255, 255, 255, 0.14)");
    glassGrad.addColorStop(0.7, "rgba(186, 222, 255, 0.25)");
    glassGrad.addColorStop(1, "rgba(255, 255, 255, 0.3)");
    ctx.fillStyle = glassGrad;
    roundRectPath(ctx, bx, by, boardW, boardH, 5);
    ctx.fill();

    // Diagonal glass specular reflection streaks
    ctx.save();
    roundRectPath(ctx, bx, by, boardW, boardH, 5);
    ctx.clip();
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    ctx.beginPath();
    ctx.moveTo(bx + boardW * 0.12, by);
    ctx.lineTo(bx + boardW * 0.28, by);
    ctx.lineTo(bx + boardW * 0.04, by + boardH);
    ctx.lineTo(bx - boardW * 0.12, by + boardH);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
    ctx.beginPath();
    ctx.moveTo(bx + boardW * 0.34, by);
    ctx.lineTo(bx + boardW * 0.4, by);
    ctx.lineTo(bx + boardW * 0.16, by + boardH);
    ctx.lineTo(bx + boardW * 0.1, by + boardH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Brushed aluminum outer frame + heavy corner brackets
    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 4.2;
    roundRectPath(ctx, bx, by, boardW, boardH, 5);
    ctx.stroke();

    ctx.fillStyle = "#52525b";
    [
      [bx - 1, by - 1],
      [bx + boardW - 11, by - 1],
      [bx - 1, by + boardH - 11],
      [bx + boardW - 11, by + boardH - 11]
    ].forEach(([cx, cy]) => ctx.fillRect(cx, cy, 12, 12));

    // Inner white border OR blazing Red LED Buzzer Strip!
    if (buzzerFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 36, 36, ${0.6 + buzzerFlash * 0.4})`;
      ctx.shadowColor = "#ff1e1e";
      ctx.shadowBlur = 24 * buzzerFlash;
      ctx.lineWidth = 5.5;
      roundRectPath(ctx, bx + 3, by + 3, boardW - 6, boardH - 6, 3);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, bx + 5, by + 5, boardW - 10, boardH - 10, 3);
      ctx.stroke();
    }

    // Thick bottom safety pad
    ctx.fillStyle = court.colors.primary;
    roundRectPath(ctx, bx - 2, by + boardH - 7, boardW + 4, 10, 3);
    ctx.fill();

    // Crisp white shooter's square
    const sqW = boardW * 0.34;
    const sqH = boardH * 0.38;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.strokeRect(x - sqW * 0.5, y - sqH + 6, sqW, sqH);

    // Spring-loaded breakaway rim mounting bracket + bolts
    ctx.fillStyle = "#b43408";
    roundRectPath(ctx, x - 12, y - 6, 24, 11, 2);
    ctx.fill();
    ctx.fillStyle = "#fdba74";
    ctx.beginPath();
    ctx.arc(x - 7, y - 1, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 7, y - 1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Back half of orange breakaway rim
    ctx.strokeStyle = "#c2410c";
    ctx.lineWidth = 5.8;
    ctx.beginPath();
    ctx.ellipse(x, y, rimR, rimR * 0.27, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // netState: { amp, kind: "swish" | "rim", t (seconds since impact), rimShake }
  function drawHoopFront(ctx, hoop, netState) {
    const { x, y, rimR } = hoop;
    const ns = typeof netState === "number" ? { amp: netState, kind: "swish", t: 0 } : (netState || { amp: 0, kind: "swish", t: 0 });
    const amp = Math.max(0, Math.min(1.2, ns.amp || 0));
    const tt = ns.t || 0;
    const isRim = ns.kind === "rim";
    const netH = rimR * 1.44;

    ctx.save();
    const hooks = 12;
    const ROWS = 5;
    const grid = [];
    for (let j = 0; j <= ROWS; j++) {
      const v = j / ROWS;
      const row = [];
      for (let i = 0; i <= hooks; i++) {
        const u = i / hooks;
        const angle = u * Math.PI;
        const nx = Math.cos(angle);
        // resting tapered net profile (front half)
        const width = rimR * (0.95 - 0.42 * v);
        let px = x - nx * width;
        let py = y + Math.sin(angle) * rimR * 0.24 * (1 - v) + netH * v;

        if (amp > 0.001) {
          if (!isRim) {
            // Clean swish: rope mesh ripples downward in a traveling wave, then snaps back up
            const travel = Math.sin(tt * 16 - v * 5.2);
            const snap = Math.cos(tt * 11);
            py += amp * v * (rimR * 0.30 * Math.max(0, snap) + rimR * 0.16 * travel);
            py -= amp * v * rimR * 0.14 * Math.max(0, -snap);
            const bulge = Math.sin(v * Math.PI) * amp * rimR * 0.20 * (0.6 + 0.4 * travel);
            px += -nx * bulge;
            px += Math.sin(tt * 19 + i * 1.3 + v * 3) * amp * 1.6 * v;
          } else {
            // Rim / bank shot: net rattles side to side and the rim kicks
            const ratt = Math.sin(tt * 34 + v * 2.0) * Math.exp(-tt * 2.2);
            px += ratt * amp * rimR * 0.22 * (0.35 + v);
            py += Math.abs(Math.sin(tt * 28 + i)) * amp * rimR * 0.06 * v;
          }
        }
        row.push({ x: px, y: py });
      }
      grid.push(row);
    }

    const drawMesh = (ox, oy) => {
      for (let j = 0; j < ROWS; j++) {
        const A = grid[j], B = grid[j + 1];
        // diamond rope mesh: alternating diagonals between rows
        for (let i = 0; i < hooks; i++) {
          ctx.beginPath();
          ctx.moveTo(A[i].x + ox, A[i].y + oy);
          ctx.lineTo(B[i + 1].x + ox, B[i + 1].y + oy);
          ctx.moveTo(A[i + 1].x + ox, A[i + 1].y + oy);
          ctx.lineTo(B[i].x + ox, B[i].y + oy);
          ctx.stroke();
        }
      }
      // knotted bottom loops
      const L = grid[ROWS];
      ctx.beginPath();
      for (let i = 0; i < hooks; i++) {
        const mx = (L[i].x + L[i + 1].x) / 2;
        ctx.moveTo(L[i].x + ox, L[i].y + oy);
        ctx.quadraticCurveTo(mx + ox, L[i].y + rimR * 0.16 + oy, L[i + 1].x + ox, L[i + 1].y + oy);
      }
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.26)";
    ctx.lineWidth = Math.max(2.2, rimR * 0.085);
    drawMesh(1, 1.6);
    ctx.strokeStyle = "rgba(252, 250, 246, 0.95)";
    ctx.lineWidth = Math.max(1.5, rimR * 0.058);
    drawMesh(0, 0);
    // subtle cord shading on the lit side
    ctx.strokeStyle = "rgba(214, 208, 198, 0.55)";
    ctx.lineWidth = Math.max(0.6, rimR * 0.02);
    drawMesh(-0.4, -0.4);

    // Front half of orange breakaway rim (rattles on rim/bank shots)
    const rimKick = isRim ? Math.sin(tt * 40) * amp * rimR * 0.05 : 0;
    ctx.strokeStyle = "#ea580c";
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.ellipse(x, y + rimKick, rimR, rimR * 0.27, 0, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = "#fed7aa";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y - 1.2 + rimKick, rimR * 0.96, rimR * 0.23, 0, 0.16, Math.PI - 0.16);
    ctx.stroke();
    ctx.restore();
  }

  // ===== 7-SEGMENT LED DIGITS =====
  const SEG_MAP = {
    "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
    "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg",
    "-": "g", " ": ""
  };
  function segPoly(ctx, pts) {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
  }
  function drawSegDigit(ctx, x, y, w, h, ch, on, off) {
    const t = Math.max(1.6, w * 0.2);
    const g = t * 0.18;
    const m = h / 2;
    const hw = t / 2;
    const horiz = (yy) => [[x + g, yy], [x + g + hw, yy - hw], [x + w - g - hw, yy - hw], [x + w - g, yy], [x + w - g - hw, yy + hw], [x + g + hw, yy + hw]];
    const vert = (xx, y0, y1) => [[xx, y0 + g], [xx + hw, y0 + g + hw], [xx + hw, y1 - g - hw], [xx, y1 - g], [xx - hw, y1 - g - hw], [xx - hw, y0 + g + hw]];
    const segs = {
      a: horiz(y + hw),
      g: horiz(y + m),
      d: horiz(y + h - hw),
      f: vert(x + hw, y, y + m),
      b: vert(x + w - hw, y, y + m),
      e: vert(x + hw, y + m, y + h),
      c: vert(x + w - hw, y + m, y + h)
    };
    const lit = SEG_MAP[ch] !== undefined ? SEG_MAP[ch] : "";
    for (const k of "abcdefg") {
      ctx.fillStyle = lit.includes(k) ? on : off;
      segPoly(ctx, segs[k]);
    }
  }
  // Draws a 7-seg string centered at cx; supports "."
  function drawSegText(ctx, text, cx, cy, h, color, opts = {}) {
    const str = String(text);
    const w = h * 0.56;
    const gap = h * 0.14;
    const dotW = h * 0.2;
    let total = 0;
    for (const ch of str) total += ch === "." ? dotW + gap : w + gap;
    total -= gap;
    let x = cx - total / 2;
    const y = cy - h / 2;
    const slant = opts.slant === undefined ? 0.06 : opts.slant;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, 0, -slant, 1, -cx, -cy);
    ctx.shadowColor = color;
    ctx.shadowBlur = opts.glow === undefined ? h * 0.35 : opts.glow;
    for (const ch of str) {
      if (ch === ".") {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x + dotW / 2, y + h - dotW * 0.45, dotW * 0.42, 0, Math.PI * 2);
        ctx.fill();
        x += dotW + gap;
      } else {
        drawSegDigit(ctx, x, y, w, h, ch, color, opts.off || "rgba(255,255,255,0.055)");
        x += w + gap;
      }
    }
    ctx.restore();
  }

  // ===== 4. PAINTERLY ILLUSTRATED SHANE STAHL #11 SPRITE RENDERER =====
  function drawShane(ctx, px, py, scale, anim, jerseyMode, kick, holdBall, isMoneyBall, onFire, holdStar = false) {
    const crouch = anim.crouch || 0;
    const jumpY = anim.jumpY || 0;
    const rel = anim.release || 0;

    const isJumping = jumpY > 6 || rel > 0.14;
    const prefix = jerseyMode === "home" ? "home" : "away";
    const spriteKey = isJumping ? `${prefix}Jump` : `${prefix}Set`;
    const sprite = getTintedShaneSprite(spriteKey, kick);

    ctx.save();
    ctx.translate(px, py);

    // Grounded soft contact shadow beneath Shane's kicks
    const shadowScale = Math.max(0.45, 1 - jumpY / 135);
    const shGrad = ctx.createRadialGradient(0, 2 * scale, 3, 0, 2 * scale, 48 * scale * shadowScale);
    shGrad.addColorStop(0, `rgba(16, 6, 2, ${0.52 * shadowScale})`);
    shGrad.addColorStop(0.65, `rgba(16, 6, 2, ${0.22 * shadowScale})`);
    shGrad.addColorStop(1, "rgba(16, 6, 2, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2 * scale, 52 * scale * shadowScale, 13 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      const targetH = (isJumping ? 248 : 226) * scale;
      const aspect = sprite.width / sprite.height;
      const targetW = targetH * aspect;

      // Subtle knee-bend compression while loading jumper
      const squashY = isJumping ? 1.0 : 1.0 - crouch * 0.065;
      const stretchX = isJumping ? 1.0 : 1.0 + crouch * 0.035;
      const drawW = targetW * stretchX;
      const drawH = targetH * squashY;

      // Soft mirrored reflection of Shane's actual sprite on the glossy maple hardwood!
      ctx.save();
      ctx.globalAlpha = 0.17 * shadowScale;
      ctx.translate(0, 4 * scale);
      ctx.scale(1, -0.34);
      ctx.drawImage(sprite, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();

      // Elevate by jumpY and draw Shane's painterly sprite
      ctx.translate(0, -jumpY * scale);
      ctx.drawImage(sprite, -drawW * 0.5, -drawH, drawW, drawH);

      // Hold ball near shooting pocket when crouched/set (hidden mid-release since ball is airborne)
      if (holdBall && !isJumping) {
        const bx = (jerseyMode === "home" ? 26 : -22) * scale;
        const by = -drawH * (0.68 + crouch * 0.05);
        drawBall(ctx, bx, by, 15 * scale, 0, isMoneyBall && !holdStar, onFire, !!holdStar);
      }
    }

    ctx.restore();
  }

  // ===== 5. PAINTERLY CLOSING-OUT RIVAL DEFENDER (#24) =====
  function drawDefender(ctx, dx, dy, scale, rival, jumpH) {
    const img = sprites.defender;
    ctx.save();
    ctx.translate(dx, dy);

    // Soft grounded shadow
    const shScale = Math.max(0.55, 1 - jumpH / 120);
    const shGrad = ctx.createRadialGradient(0, 2 * scale, 2, 0, 2 * scale, 40 * scale * shScale);
    shGrad.addColorStop(0, `rgba(16, 6, 2, ${0.46 * shScale})`);
    shGrad.addColorStop(1, "rgba(16, 6, 2, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2 * scale, 42 * scale * shScale, 11 * scale * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img && img.complete && img.naturalWidth > 0) {
      const targetH = 228 * scale;
      const targetW = targetH * (img.naturalWidth / img.naturalHeight);

      // Mirrored reflection on glossy maple court
      ctx.save();
      ctx.globalAlpha = 0.14 * shScale;
      ctx.translate(0, 4 * scale);
      ctx.scale(1, -0.32);
      ctx.drawImage(img, -targetW * 0.5, -targetH, targetW, targetH);
      ctx.restore();

      ctx.translate(0, -jumpH * scale);
      ctx.drawImage(img, -targetW * 0.5, -targetH, targetW, targetH);
    }

    ctx.restore();
  }

  // ===== 6. PEBBLED LEATHER BASKETBALL & KAYHI MONEY BALL =====
  function drawBall(ctx, x, y, r, rot, isMoney = false, onFire = false, isStar = false) {
    ctx.save();
    ctx.translate(x, y);

    if (onFire) {
      const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.2);
      aura.addColorStop(0, "rgba(255, 224, 71, 0.88)");
      aura.addColorStop(0.45, "rgba(234, 88, 12, 0.55)");
      aura.addColorStop(0.8, "rgba(125, 27, 53, 0.25)");
      aura.addColorStop(1, "rgba(125, 27, 53, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.save();
    ctx.clip();

    if (isStar) {
      // Deep Range Starry Ball: midnight-blue leather with crisp white stars (3 pts)
      const sg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.15);
      sg.addColorStop(0, "#3b5bd9");
      sg.addColorStop(0.5, "#1e3a8a");
      sg.addColorStop(1, "#0b1437");
      ctx.fillStyle = sg;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.drawImage(pebbleTex, -r, -r, r * 2, r * 2);
      ctx.rotate(rot);
      ctx.fillStyle = "#f8fafc";
      const star = (sx, sy, sr) => {
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          const rr = k % 2 === 0 ? sr : sr * 0.45;
          ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
      };
      star(0, -r * 0.5, r * 0.26);
      star(-r * 0.52, r * 0.28, r * 0.24);
      star(r * 0.52, r * 0.28, r * 0.24);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(-r, r * 0.72, r * 2, r * 0.16);
    } else if (isMoney) {
      // Classic red / white / blue All-Star Money Ball (2 pts)
      ctx.rotate(rot);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = "#b91c1c";
      ctx.beginPath();
      ctx.moveTo(-r, -r);
      ctx.lineTo(r, -r);
      ctx.lineTo(r, -r * 0.28);
      ctx.lineTo(-r, r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1d4ed8";
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.42);
      ctx.lineTo(r, -r * 0.04);
      ctx.lineTo(r, r);
      ctx.lineTo(-r, r);
      ctx.closePath();
      ctx.fill();
      ctx.rotate(-rot);
      ctx.drawImage(pebbleTex, -r, -r, r * 2, r * 2);
      // glossy clear-coat shading
      const shade = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
      shade.addColorStop(0, "rgba(255,255,255,0.18)");
      shade.addColorStop(0.6, "rgba(0,0,0,0)");
      shade.addColorStop(1, "rgba(0,0,0,0.45)");
      ctx.fillStyle = shade;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    } else {
      const bg = ctx.createRadialGradient(-r * 0.34, -r * 0.34, r * 0.08, 0, 0, r * 1.15);
      bg.addColorStop(0, "#fdba74");
      bg.addColorStop(0.28, "#ea6a1f");
      bg.addColorStop(0.72, "#b5420e");
      bg.addColorStop(1, "#5c1d06");
      ctx.fillStyle = bg;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.rotate(rot);

      // Photorealistic pebbled leather grain overlay rotating with the ball
      ctx.drawImage(pebbleTex, -r, -r, r * 2, r * 2);
    }

    // Recessed black channel seams
    ctx.strokeStyle = "rgba(22, 10, 6, 0.82)";
    ctx.lineWidth = Math.max(1.2, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-r * 0.85, 0, r * 0.82, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.85, 0, r * 0.82, Math.PI - 0.7, Math.PI + 0.7);
    ctx.stroke();

    // Warm overhead gym-light specular highlight
    ctx.rotate(-rot);
    ctx.fillStyle = "rgba(255, 248, 230, 0.3)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.32, r * 0.17, -0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.strokeStyle = isStar ? "#fde047" : isMoney ? "#1e3a8a" : "rgba(40, 14, 4, 0.62)";
    ctx.lineWidth = isMoney || isStar ? 1.8 : 1.1;
    ctx.stroke();
    ctx.restore();
  }

  // ===== 7. BRUSHED-CHROME 3-POINT BALL RACK WITH CASTER WHEELS =====
  function drawBallRack(ctx, rx, ry, scale, ballsLeft, opts = {}) {
    ctx.save();
    ctx.translate(rx, ry);

    // Soft grounded shadow
    const shGrad = ctx.createRadialGradient(0, 4 * scale, 2, 0, 4 * scale, 34 * scale);
    shGrad.addColorStop(0, "rgba(18, 6, 2, 0.38)");
    shGrad.addColorStop(1, "rgba(18, 6, 2, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4 * scale, 34 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rubber caster wheels
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.arc(-22 * scale, 1 * scale, 4.2 * scale, 0, Math.PI * 2);
    ctx.arc(22 * scale, 1 * scale, 4.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#71717a";
    ctx.beginPath();
    ctx.arc(-22 * scale, 1 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.arc(22 * scale, 1 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Brushed metallic chrome tubular frame
    const chrome = ctx.createLinearGradient(-24 * scale, 0, 24 * scale, 0);
    chrome.addColorStop(0, "#64748b");
    chrome.addColorStop(0.28, "#f8fafc");
    chrome.addColorStop(0.55, "#94a3b8");
    chrome.addColorStop(0.85, "#e2e8f0");
    chrome.addColorStop(1, "#475569");

    ctx.strokeStyle = chrome;
    ctx.lineWidth = 3.8 * scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-22 * scale, -3 * scale);
    ctx.lineTo(-19 * scale, -62 * scale);
    ctx.lineTo(23 * scale, -62 * scale);
    ctx.lineTo(22 * scale, -3 * scale);
    ctx.moveTo(-20 * scale, -36 * scale);
    ctx.lineTo(22 * scale, -36 * scale);
    ctx.moveTo(-21 * scale, -10 * scale);
    ctx.lineTo(22 * scale, -10 * scale);
    ctx.stroke();

    // Remaining balls resting on top rail
    for (let i = 0; i < ballsLeft; i++) {
      const isMoney = opts.star ? false : i === 0;
      const bx = (-15 + (ballsLeft - 1 - i) * 10) * scale;
      const by = -73 * scale;
      drawBall(ctx, bx, by, 11 * scale, i * 0.7, isMoney, false, !!opts.star);
    }
    ctx.restore();
  }

  // ===== 8. SLEEK BROADCAST-GRADE CURVED RELEASE ARC SHOT METER =====
  function drawShotMeter(ctx, x, y, scale, charge, sweetCenter, sweetHalf, active) {
    if (!active && charge <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);

    const radius = 64 * scale;
    const startA = Math.PI * 0.78;
    const endA = Math.PI * 1.38;
    const span = endA - startA;

    // Frosted dark glass housing
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(12, 6, 10, 0.72)";
    ctx.lineWidth = 11 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius, startA, endA);
    ctx.stroke();

    // Subtle metallic rim trim
    ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 6 * scale, startA, endA);
    ctx.stroke();

    // Broadcast tick marks along the outer edge
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.2 * scale;
    for (let i = 0; i <= 10; i++) {
      const a = startA + (i / 10) * span;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius + 6 * scale), Math.sin(a) * (radius + 6 * scale));
      ctx.lineTo(Math.cos(a) * (radius + 9.5 * scale), Math.sin(a) * (radius + 9.5 * scale));
      ctx.stroke();
    }

    // Glowing emerald SWISH zone
    const swStart = startA + Math.max(0, sweetCenter - sweetHalf) * span;
    const swEnd = startA + Math.min(1, sweetCenter + sweetHalf) * span;
    ctx.strokeStyle = "#22c55e";
    ctx.shadowColor = "rgba(34, 197, 94, 0.75)";
    ctx.shadowBlur = 10;
    ctx.lineWidth = 7.5 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius, swStart, swEnd);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Gold perfect center notch
    const perfA = startA + sweetCenter * span;
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 9 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius, perfA - 0.025, perfA + 0.025);
    ctx.stroke();

    // Luminous charge fill
    const fillEnd = startA + Math.min(1, charge) * span;
    const inSweet = Math.abs(charge - sweetCenter) <= sweetHalf;
    ctx.strokeStyle = inSweet ? "#86efac" : (charge > sweetCenter + sweetHalf ? "#f87171" : "#fbbf24");
    ctx.lineWidth = 4.2 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius, startA, fillEnd);
    ctx.stroke();

    // Crisp LED needle marker
    const nx = Math.cos(fillEnd) * radius;
    const ny = Math.sin(fillEnd) * radius;
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = inSweet ? "#4ade80" : "#fde047";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(nx, ny, 5.2 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ===== 5 REALISTIC 3-POINT CONTEST RACK STANDS SET ON THE HARDWOOD ARC =====
  // stands: [{ camX, ballsLeft, money, star, state: "done"|"current"|"todo", label }]
  function drawArcRackStands(ctx, W, H, horizonY, camX, stands, time) {
    const courtH = H - horizonY;
    const items = stands.map((st, i) => {
      const rel = st.camX - camX;
      const depth = 0.40 + Math.abs(st.camX) * 0.06; // corners slightly nearer camera
      const x = W * 0.5 + rel * W * 0.60 + camX * W * 0.05;
      const y = horizonY + courtH * depth;
      const sc = (0.62 + depth * 0.62) * Math.max(0.85, Math.min(1.2, W / 520));
      return { ...st, i, x, y, sc };
    }).sort((a, b) => a.y - b.y);

    items.forEach((st) => {
      const { x, y, sc } = st;
      if (x < -60 || x > W + 60) return;
      ctx.save();
      ctx.translate(x, y);

      // floor reflection + contact shadow on glossy hardwood
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.translate(0, 3 * sc);
      ctx.scale(1, -0.35);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(-20 * sc, -50 * sc, 40 * sc, 50 * sc);
      ctx.restore();
      const sh = ctx.createRadialGradient(0, 2 * sc, 1, 0, 2 * sc, 30 * sc);
      sh.addColorStop(0, "rgba(20, 8, 2, 0.45)");
      sh.addColorStop(1, "rgba(20, 8, 2, 0)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(0, 2 * sc, 30 * sc, 7 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      // current-rack spotlight ring
      if (st.state === "current") {
        const pulse = 0.55 + Math.sin(time * 5) * 0.2;
        ctx.strokeStyle = st.star ? "rgba(147, 197, 253," + pulse + ")" : "rgba(253, 224, 71," + pulse + ")";
        ctx.lineWidth = 2.2 * sc;
        ctx.beginPath();
        ctx.ellipse(0, 2 * sc, 32 * sc, 9 * sc, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // rubber feet
      ctx.fillStyle = "#111113";
      [[-19, 0], [19, 0]].forEach(([fx, fy]) => {
        ctx.beginPath();
        ctx.ellipse(fx * sc, fy, 4.5 * sc, 2.4 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // chrome A-frame stand with two ball cradles
      const chrome = ctx.createLinearGradient(-22 * sc, 0, 22 * sc, 0);
      chrome.addColorStop(0, "#52525b");
      chrome.addColorStop(0.3, "#f4f4f5");
      chrome.addColorStop(0.55, "#a1a1aa");
      chrome.addColorStop(0.8, "#e4e4e7");
      chrome.addColorStop(1, "#3f3f46");
      ctx.strokeStyle = chrome;
      ctx.lineWidth = 3.2 * sc;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-19 * sc, 0); ctx.lineTo(-17 * sc, -48 * sc);
      ctx.lineTo(17 * sc, -48 * sc); ctx.lineTo(19 * sc, 0);
      ctx.moveTo(-18 * sc, -24 * sc); ctx.lineTo(18 * sc, -24 * sc);
      ctx.stroke();
      // lower shelf lip
      ctx.strokeStyle = "rgba(30,30,35,0.7)";
      ctx.lineWidth = 1 * sc;
      ctx.beginPath();
      ctx.moveTo(-18 * sc, -22 * sc); ctx.lineTo(18 * sc, -22 * sc);
      ctx.stroke();

      // balls: lower shelf holds standard balls, top rail holds the money/star ball at the end
      const left = Math.max(0, st.ballsLeft);
      const positions = [
        [-11, -31], [0, -31], [11, -31], // lower shelf (front)
        [-6, -55], [6, -55]              // top rail
      ];
      // draw from back (top rail) to front
      const order = [3, 4, 0, 1, 2];
      let drawn = 0;
      order.forEach((pi) => {
        if (drawn >= left) return;
        drawn++;
        const [bx, by] = positions[pi];
        const isFeature = pi === 4; // last ball on the top rail is the Money / Starry ball
        drawBall(ctx, bx * sc, by * sc, 6.4 * sc, pi * 0.9, isFeature && !st.star && st.money !== false, false, isFeature && !!st.star);
      });

      // small rack number plate on the front leg
      ctx.fillStyle = st.state === "done" ? "#14532d" : st.star ? "#1e3a8a" : "#581224";
      roundRectPath(ctx, -8 * sc, -21 * sc, 16 * sc, 8 * sc, 1.5 * sc);
      ctx.fill();
      ctx.strokeStyle = "rgba(253, 224, 71, 0.8)";
      ctx.lineWidth = 0.8 * sc;
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.font = "700 " + Math.max(5, 6 * sc) + "px 'Oswald', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(st.star ? "★" : String(st.i + 1), 0, -17 * sc);
      ctx.restore();
    });
  }

  // ===== 9. RICH SVG ILLUSTRATIONS FOR LOCKER ROOM & ROAD TRIP =====
  function renderKickSVG(kick) {
    const id = kick.id.replace(/[^a-z0-9]/gi, "");
    return `
      <svg viewBox="0 0 220 110" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="up_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${kick.upper}"/>
            <stop offset="100%" stop-color="${kick.upperDark}"/>
          </linearGradient>
          <linearGradient id="sole_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="${kick.sole}"/>
            <stop offset="100%" stop-color="#94a3b8"/>
          </linearGradient>
          <radialGradient id="glow_${id}" cx="50%" cy="60%" r="50%">
            <stop offset="0%" stop-color="${kick.glow}" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="${kick.glow}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="86" rx="86" ry="18" fill="url(#glow_${id})"/>
        <path d="M28 74 C26 52, 34 28, 52 22 L66 18 C72 28, 86 30, 96 24 L118 36 C138 46, 168 48, 188 58 C198 63, 200 72, 194 78 L32 78 Z" fill="url(#up_${id})" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <path d="M44 74 C56 54, 92 48, 134 52 C158 54, 178 60, 190 70 L186 78 L42 78 Z" fill="${kick.overlay}" opacity="0.92"/>
        <path d="M58 64 L98 44 L106 48 L70 67 Z" fill="${kick.accent}" opacity="0.9"/>
        <path d="M84 68 L124 50 L132 53 L96 70 Z" fill="${kick.accent}" opacity="0.72"/>
        <g stroke="${kick.laces}" stroke-width="3.2" stroke-linecap="round">
          <line x1="106" y1="32" x2="117" y2="39"/>
          <line x1="118" y1="38" x2="129" y2="45"/>
          <line x1="130" y1="43" x2="141" y2="50"/>
          <line x1="142" y1="48" x2="152" y2="54"/>
        </g>
        <path d="M36 28 L46 18 L52 24 L42 33 Z" fill="${kick.accent}"/>
        <path d="M24 76 C24 71, 32 70, 44 71 L188 71 C198 71, 202 76, 198 83 C194 90, 176 92, 146 92 L46 91 C30 91, 24 85, 24 76 Z" fill="url(#sole_${id})" stroke="rgba(0,0,0,0.35)" stroke-width="1.2"/>
        <rect x="38" y="76" width="38" height="9" rx="4.5" fill="${kick.airUnit}" stroke="rgba(0,0,0,0.35)" stroke-width="1"/>
        <rect x="128" y="77" width="44" height="8" rx="4" fill="${kick.airUnit}" stroke="rgba(0,0,0,0.35)" stroke-width="1"/>
        <path d="M46 75 L182 75" stroke="rgba(255,255,255,0.45)" stroke-width="1.4" stroke-linecap="round"/>
      </svg>`;
  }

  function renderBoostSVG(boost) {
    const id = boost.id.replace(/[^a-z0-9]/gi, "");
    if (boost.type === "drink") {
      return `
        <svg viewBox="0 0 180 110" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="b_${id}" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="${boost.colorDark}"/>
              <stop offset="40%" stop-color="${boost.colorMain}"/>
              <stop offset="85%" stop-color="${boost.colorDark}"/>
            </linearGradient>
          </defs>
          <ellipse cx="90" cy="98" rx="34" ry="7" fill="rgba(0,0,0,0.45)"/>
          <rect x="78" y="8" width="24" height="10" rx="3" fill="${boost.colorAccent}"/>
          <rect x="74" y="16" width="32" height="8" rx="2" fill="#18181b"/>
          <path d="M76 24 L104 24 L114 38 L112 92 C112 97, 106 100, 90 100 C74 100, 68 97, 68 92 L66 38 Z" fill="url(#b_${id})" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/>
          <rect x="67" y="45" width="46" height="34" rx="4" fill="#111827" opacity="0.88"/>
          <path d="M67 51 L113 45 L113 53 L67 59 Z" fill="${boost.colorAccent}" opacity="0.9"/>
          <polygon points="93,50 83,64 90,64 87,76 98,61 91,61" fill="${boost.colorAccent}"/>
          <path d="M74 34 L74 88" stroke="rgba(255,255,255,0.38)" stroke-width="3.5" stroke-linecap="round"/>
        </svg>`;
    }
    return `
      <svg viewBox="0 0 180 110" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bar_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${boost.colorMain}"/>
            <stop offset="100%" stop-color="${boost.colorDark}"/>
          </linearGradient>
        </defs>
        <ellipse cx="90" cy="86" rx="66" ry="11" fill="rgba(0,0,0,0.42)"/>
        <polygon points="18,38 30,43 30,73 18,78" fill="${boost.colorAccent}" opacity="0.85"/>
        <polygon points="162,38 150,43 150,73 162,78" fill="${boost.colorAccent}" opacity="0.85"/>
        <rect x="28" y="34" width="124" height="46" rx="7" fill="url(#bar_${id})" stroke="${boost.colorAccent}" stroke-width="2"/>
        <polygon points="44,34 66,34 48,80 28,80" fill="${boost.colorAccent}" opacity="0.28"/>
        <rect x="46" y="43" width="88" height="28" rx="5" fill="rgba(18,8,6,0.72)"/>
        <text x="90" y="61" text-anchor="middle" fill="${boost.colorAccent}" font-family="Oswald, sans-serif" font-weight="700" font-size="13" letter-spacing="1.2">${boost.effectTitle}</text>
      </svg>`;
  }

  function renderCourtPreviewSVG(court) {
    const c = court.colors;
    return `
      <svg viewBox="0 0 260 100" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cp_${court.id}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="${c.wallTop}"/>
            <stop offset="52%" stop-color="${c.wallMid}"/>
            <stop offset="52%" stop-color="${c.woodMid}"/>
            <stop offset="100%" stop-color="${c.woodLight}"/>
          </linearGradient>
        </defs>
        <rect width="260" height="100" fill="url(#cp_${court.id})"/>
        <rect x="0" y="28" width="260" height="24" fill="${c.bleacher}" opacity="0.72"/>
        <rect x="0" y="46" width="260" height="6" fill="${c.padColor}"/>
        <polygon points="94,52 166,52 184,100 76,100" fill="${c.outerPaint}"/>
        <polygon points="106,54 154,54 166,98 94,98" fill="${c.innerKey}"/>
        <text x="130" y="83" text-anchor="middle" fill="${c.keyText}" font-family="Bebas Neue, Oswald, sans-serif" font-weight="700" font-size="15" letter-spacing="1">${c.keyLabel}</text>
        <rect x="114" y="20" width="32" height="22" rx="2" fill="rgba(255,255,255,0.28)" stroke="#fff" stroke-width="1.5"/>
        <rect x="124" y="30" width="12" height="9" fill="none" stroke="#fff" stroke-width="1.2"/>
        <ellipse cx="130" cy="40" rx="8" ry="2.2" fill="none" stroke="#ea580c" stroke-width="2"/>
      </svg>`;
  }

  return {
    drawArenaBackdrop,
    drawCourt,
    drawHoopBack,
    drawHoopFront,
    drawShane,
    drawDefender,
    drawBall,
    drawBallRack,
    drawArcRackStands,
    drawSegText,
    drawShotMeter,
    renderKickSVG,
    renderBoostSVG,
    renderCourtPreviewSVG
  };
})();
