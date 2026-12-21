// Rich Painterly Canvas & SVG Artwork Engine for Kayhi #11: King of the Arc
window.KayhiArt = (() => {
  const gymImg = new Image();
  let gymImgReady = false;
  gymImg.onload = () => { gymImgReady = true; };
  gymImg.src = "assets/gym-backdrop.jpg";

  // Pre-seed deterministic crowd members for non-photo away gyms so they don't flicker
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

    if (court.usePhotoBackdrop && gymImgReady) {
      // Composite the painterly Clarke Cochrane Gymnasium backdrop with smooth parallax
      const imgAspect = gymImg.naturalWidth / gymImg.naturalHeight;
      const targetH = horizonY * 1.14;
      const targetW = Math.max(W * 1.18, targetH * imgAspect);
      const drawH = targetW / imgAspect;
      const panOffset = -camX * (targetW - W) * 0.42;
      const dx = (W - targetW) * 0.5 + panOffset;
      const dy = horizonY - drawH * 0.88;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, horizonY + 4);
      ctx.clip();
      ctx.drawImage(gymImg, dx, dy, targetW, drawH);

      // Warm stadium light atmosphere + depth glaze
      const topGlow = ctx.createLinearGradient(0, 0, 0, horizonY);
      topGlow.addColorStop(0, "rgba(255, 226, 160, 0.10)");
      topGlow.addColorStop(0.55, "rgba(20, 8, 12, 0.08)");
      topGlow.addColorStop(1, "rgba(18, 6, 10, 0.42)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, W, horizonY);

      // Subtle excited arena flash when scoring / on fire
      if (crowdExcitement > 0.05) {
        ctx.fillStyle = `rgba(245, 185, 34, ${Math.min(0.18, crowdExcitement * 0.14)})`;
        ctx.fillRect(0, 0, W, horizonY);
      }
      ctx.restore();
    } else {
      drawCustomGymBackdrop(ctx, W, H, horizonY, court, camX, crowdExcitement, time);
    }

    // Rich padded baseline wall separating bleachers from hardwood floor
    const wallH = Math.max(22, H * 0.036);
    const padGrad = ctx.createLinearGradient(0, horizonY - wallH, 0, horizonY);
    padGrad.addColorStop(0, c.padColor);
    padGrad.addColorStop(0.5, c.primary);
    padGrad.addColorStop(1, "#14080b");
    ctx.fillStyle = padGrad;
    ctx.fillRect(0, horizonY - wallH, W, wallH + 2);

    // Padded wall vertical cushion seams
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = 1.2;
    const segW = Math.max(36, W / 18);
    const shift = (-camX * 60) % segW;
    for (let x = shift - segW; x < W + segW; x += segW) {
      ctx.beginPath();
      ctx.moveTo(x, horizonY - wallH);
      ctx.lineTo(x, horizonY);
      ctx.stroke();
    }

    // Top gold/white trim stripe along padding
    ctx.fillStyle = c.secondary;
    ctx.fillRect(0, horizonY - wallH, W, 3);
  }

  function drawCustomGymBackdrop(ctx, W, H, horizonY, court, camX, crowdExcitement, time) {
    const c = court.colors;
    const pan = -camX * W * 0.12;

    // 1. Ceiling & upper gym wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, c.wallTop);
    wallGrad.addColorStop(0.45, c.wallMid);
    wallGrad.addColorStop(1, "#2a1c14");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, horizonY);

    // Architectural ceiling trusses
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 3;
    for (let i = -1; i <= 7; i++) {
      const rx = (W / 6) * i + pan * 0.3;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 28, horizonY * 0.2);
      ctx.stroke();
    }

    // Overhead glowing gym lights + volumetric light beams
    const lightCount = 5;
    for (let i = 0; i < lightCount; i++) {
      const lx = W * (0.14 + i * 0.18) + pan * 0.35;
      const ly = horizonY * 0.09;
      const beam = ctx.createRadialGradient(lx, ly, 4, lx, ly + 40, W * 0.22);
      beam.addColorStop(0, "rgba(255, 245, 210, 0.42)");
      beam.addColorStop(0.35, "rgba(255, 224, 150, 0.11)");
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

    // 2. State Champs Boards & Special Landmarks (Juneau George Houston Gymnasium!)
    if (court.specialLandmark === "george_houston") {
      // Iconic wooden balcony fascia across upper wall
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

      // Bold GEORGE HOUSTON GYMNASIUM sign
      ctx.save();
      ctx.font = `700 ${Math.max(15, Math.min(30, W * 0.032))}px 'Oswald', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillText("GEORGE HOUSTON GYMNASIUM", W * 0.5 + pan * 0.5 + 2, balY + balH * 0.52 + 2);
      ctx.fillStyle = "#faf6ef";
      ctx.fillText("GEORGE HOUSTON GYMNASIUM", W * 0.5 + pan * 0.5, balY + balH * 0.52);

      // Red bear paw prints flanking the sign
      drawBearPaw(ctx, W * 0.16 + pan * 0.5, balY + balH * 0.5, Math.min(18, balH * 0.38), "#dc2626");
      drawBearPaw(ctx, W * 0.84 + pan * 0.5, balY + balH * 0.5, Math.min(18, balH * 0.38), "#dc2626");
      ctx.restore();
    } else {
      // Championship boards & hanging pennants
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

      // Hanging team pennants on right side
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

    // 3. Multi-tiered Wooden Bleachers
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

    // 4. Layered Cheering Fans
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

      // Torso
      ctx.fillStyle = shirtColor;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 9 * scale, 11 * scale, 0, Math.PI, 0);
      ctx.fill();

      // Head
      ctx.fillStyle = s.colorType % 2 === 0 ? "#e7bfa0" : "#c89672";
      ctx.beginPath();
      ctx.arc(fx, fy - 13 * scale, 4.6 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Raised cheering arms or pom-poms on excitement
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

    // 5. Hand-Painted Spirit Banners along the bleacher railing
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
    const toes = [
      { dx: -0.58, dy: -0.25 },
      { dx: -0.22, dy: -0.52 },
      { dx: 0.22, dy: -0.52 },
      { dx: 0.58, dy: -0.25 }
    ];
    toes.forEach((t) => {
      ctx.beginPath();
      ctx.ellipse(x + t.dx * r, y + t.dy * r, r * 0.18, r * 0.25, t.dx * 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // ===== 2. GLOSSY 2.5D PERSPECTIVE HARDWOOD COURT =====
  function drawCourt(ctx, W, H, horizonY, court, camX) {
    const c = court.colors;
    const courtH = H - horizonY;
    const vpX = W * 0.5 - camX * W * 0.28;

    // Base honey-maple gradient
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    floorGrad.addColorStop(0, c.woodDark);
    floorGrad.addColorStop(0.28, c.woodMid);
    floorGrad.addColorStop(0.75, c.woodLight);
    floorGrad.addColorStop(1, c.woodMid);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, W, courtH);

    // Perspective hardwood floorboards
    const boardCount = 28;
    for (let i = -boardCount; i <= boardCount; i++) {
      const topX = vpX + i * (W * 0.036);
      const botX = vpX + i * (W * 0.105);
      ctx.fillStyle =
        Math.abs(i) % 3 === 0 ? "rgba(255, 232, 185, 0.09)" :
        Math.abs(i) % 3 === 1 ? "rgba(95, 48, 12, 0.09)" : "rgba(0,0,0,0)";
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(topX + W * 0.036, horizonY);
      ctx.lineTo(botX + W * 0.105, H);
      ctx.lineTo(botX, H);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(88, 42, 10, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(botX, H);
      ctx.stroke();
    }

    // Horizontal plank cross-seams
    for (let r = 1; r <= 12; r++) {
      const t = Math.pow(r / 12, 1.55);
      const y = horizonY + t * courtH;
      ctx.strokeStyle = `rgba(90, 44, 10, ${0.08 + t * 0.12})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Baseline out-of-bounds apron
    ctx.fillStyle = c.outerPaint;
    ctx.fillRect(0, horizonY, W, courtH * 0.055);
    ctx.fillStyle = c.lineColor;
    ctx.fillRect(0, horizonY + courtH * 0.055, W, 3);

    // Painted Key / Lane (Outer paint + Inner key in perspective)
    const keyTopY = horizonY + courtH * 0.055;
    const keyBotY = horizonY + courtH * 0.44;
    const outerTopHalf = W * 0.16;
    const outerBotHalf = W * 0.25;
    const innerTopHalf = W * 0.115;
    const innerBotHalf = W * 0.185;

    // Outer paint
    ctx.fillStyle = c.outerPaint;
    ctx.beginPath();
    ctx.moveTo(vpX - outerTopHalf, keyTopY);
    ctx.lineTo(vpX + outerTopHalf, keyTopY);
    ctx.lineTo(vpX + outerBotHalf, keyBotY);
    ctx.lineTo(vpX - outerBotHalf, keyBotY);
    ctx.closePath();
    ctx.fill();

    // Inner key (e.g. golden yellow KINGS key for Ketchikan!)
    ctx.fillStyle = c.innerKey;
    ctx.beginPath();
    ctx.moveTo(vpX - innerTopHalf, keyTopY + 3);
    ctx.lineTo(vpX + innerTopHalf, keyTopY + 3);
    ctx.lineTo(vpX + innerBotHalf, keyBotY - 3);
    ctx.lineTo(vpX - innerBotHalf, keyBotY - 3);
    ctx.closePath();
    ctx.fill();

    // Bold team label painted inside the key
    ctx.save();
    ctx.translate(vpX, (keyTopY + keyBotY) * 0.56);
    ctx.scale(1, 0.58);
    ctx.font = `700 ${Math.max(24, Math.min(48, W * 0.055))}px 'Bebas Neue', 'Oswald', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = c.keyText;
    ctx.globalAlpha = 0.88;
    ctx.fillText(c.keyLabel, 0, 0);
    ctx.restore();

    // Crisp white key outline & lane blocks
    ctx.strokeStyle = c.lineColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(vpX - outerTopHalf, keyTopY);
    ctx.lineTo(vpX - outerBotHalf, keyBotY);
    ctx.lineTo(vpX + outerBotHalf, keyBotY);
    ctx.lineTo(vpX + outerTopHalf, keyTopY);
    ctx.stroke();

    // Free throw circle
    ctx.beginPath();
    ctx.ellipse(vpX, keyBotY, innerBotHalf * 0.92, courtH * 0.085, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3-Point Arc
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(vpX, keyTopY + courtH * 0.12, W * 0.46, courtH * 0.56, 0, 0.1, Math.PI - 0.1);
    ctx.stroke();

    // Center-court emblem peeking near bottom foreground!
    drawCenterMotif(ctx, vpX, H - courtH * 0.07, Math.min(W * 0.16, 120), court);

    // Glossy overhead stadium light reflections on varnished maple floor
    const gloss = ctx.createRadialGradient(vpX, horizonY + courtH * 0.25, 10, vpX, horizonY + courtH * 0.35, W * 0.55);
    gloss.addColorStop(0, "rgba(255, 245, 215, 0.22)");
    gloss.addColorStop(0.5, "rgba(255, 230, 175, 0.07)");
    gloss.addColorStop(1, "rgba(255, 220, 150, 0)");
    ctx.fillStyle = gloss;
    ctx.fillRect(0, horizonY, W, courtH);
  }

  function drawCenterMotif(ctx, cx, cy, r, court) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.42);
    ctx.globalAlpha = 0.55;

    // Outer center circle
    ctx.strokeStyle = court.colors.primary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    if (court.motif === "salmon") {
      // Golden King Salmon emblem (Clarke Cochrane Gym!)
      ctx.fillStyle = "#e6b83a";
      ctx.strokeStyle = "#581224";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, 0);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.52, r * 0.58, -r * 0.12);
      ctx.lineTo(r * 0.85, -r * 0.38);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(r * 0.85, r * 0.38);
      ctx.lineTo(r * 0.58, r * 0.12);
      ctx.quadraticCurveTo(-r * 0.1, r * 0.48, -r * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crown above salmon
      ctx.fillStyle = "#f5b922";
      ctx.beginPath();
      ctx.moveTo(-r * 0.25, -r * 0.35);
      ctx.lineTo(-r * 0.18, -r * 0.65);
      ctx.lineTo(0, -r * 0.46);
      ctx.lineTo(r * 0.18, -r * 0.65);
      ctx.lineTo(r * 0.25, -r * 0.35);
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

  // ===== 3. 3D GLASS BACKBOARD, LED BUZZER FRAME, RIM & ANIMATED NET =====
  function drawHoopBack(ctx, hoop, clockText, buzzerFlash, court) {
    const { x, y, rimR, boardW, boardH } = hoop;
    const bx = x - boardW * 0.5;
    const by = y - boardH * 0.76;

    // Heavy steel ceiling/wall support stanchion behind glass
    ctx.save();
    ctx.fillStyle = "#242428";
    ctx.fillRect(x - 10, by - 58, 20, 62);
    ctx.fillStyle = "#3f3f46";
    ctx.fillRect(x - 6, by - 58, 5, 62);
    // Support post down to baseline padding
    ctx.fillStyle = court.colors.padColor;
    roundRectPath(ctx, x - 14, by + boardH - 4, 28, hoop.floorY - (by + boardH) + 8, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Mounted Digital Shot Clock above backboard
    const scW = boardW * 0.44;
    const scH = 26;
    const scX = x - scW * 0.5;
    const scY = by - scH - 7;
    ctx.fillStyle = "#111114";
    roundRectPath(ctx, scX, scY, scW, scH, 5);
    ctx.fill();
    ctx.strokeStyle = buzzerFlash > 0 ? "#ef4444" : "#52525b";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = buzzerFlash > 0 ? "#ff3b3b" : "#ff5a36";
    ctx.font = "700 18px 'Bebas Neue', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(clockText, x, scY + scH * 0.54);

    // Tempered Glass Backboard
    const glassGrad = ctx.createLinearGradient(bx, by, bx + boardW, by + boardH);
    glassGrad.addColorStop(0, "rgba(226, 240, 255, 0.34)");
    glassGrad.addColorStop(0.45, "rgba(255, 255, 255, 0.14)");
    glassGrad.addColorStop(0.7, "rgba(186, 220, 255, 0.24)");
    glassGrad.addColorStop(1, "rgba(255, 255, 255, 0.28)");
    ctx.fillStyle = glassGrad;
    roundRectPath(ctx, bx, by, boardW, boardH, 5);
    ctx.fill();

    // Diagonal glass specular sheen
    ctx.save();
    roundRectPath(ctx, bx, by, boardW, boardH, 5);
    ctx.clip();
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    ctx.beginPath();
    ctx.moveTo(bx + boardW * 0.14, by);
    ctx.lineTo(bx + boardW * 0.32, by);
    ctx.lineTo(bx + boardW * 0.08, by + boardH);
    ctx.lineTo(bx - boardW * 0.08, by + boardH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Outer metallic frame
    ctx.strokeStyle = "#d4d4d8";
    ctx.lineWidth = 4;
    roundRectPath(ctx, bx, by, boardW, boardH, 5);
    ctx.stroke();

    // Inner white border + red LED buzzer strip!
    if (buzzerFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 38, 38, ${0.55 + buzzerFlash * 0.45})`;
      ctx.shadowColor = "#ff1e1e";
      ctx.shadowBlur = 22 * buzzerFlash;
      ctx.lineWidth = 5;
      roundRectPath(ctx, bx + 3, by + 3, boardW - 6, boardH - 6, 3);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, bx + 4, by + 4, boardW - 8, boardH - 8, 3);
      ctx.stroke();
    }

    // Bottom safety padding on backboard
    ctx.fillStyle = court.colors.primary;
    ctx.fillRect(bx - 1, by + boardH - 6, boardW + 2, 8);

    // White shooter's square
    const sqW = boardW * 0.34;
    const sqH = boardH * 0.38;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.8;
    ctx.strokeRect(x - sqW * 0.5, y - sqH + 6, sqW, sqH);

    // Rim bracket + back half of orange breakaway rim
    ctx.fillStyle = "#c2410c";
    ctx.fillRect(x - 10, y - 5, 20, 9);
    ctx.strokeStyle = "#c2410c";
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(x, y, rimR, rimR * 0.27, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawHoopFront(ctx, hoop, netWave) {
    const { x, y, rimR } = hoop;
    const netH = rimR * 1.42;

    ctx.save();
    // Multi-segment animated nylon twine net
    const hooks = 9;
    const topPts = [];
    const mid1Pts = [];
    const mid2Pts = [];
    const botPts = [];

    for (let i = 0; i <= hooks; i++) {
      const t = i / hooks;
      const angle = t * Math.PI;
      const nx = Math.cos(angle); // 1 to -1
      const flare = Math.sin(netWave * Math.PI) * 7 * (i % 2 === 0 ? 1 : -0.6);
      const lift = Math.sin(netWave * Math.PI) * 6;
      const sway = Math.sin(netWave * Math.PI * 2.5 + i) * 5 * netWave;

      topPts.push({ x: x - nx * rimR * 0.94, y: y + Math.sin(angle) * rimR * 0.22 });
      mid1Pts.push({ x: x - nx * (rimR * 0.78 + flare * 0.4) + sway * 0.5, y: y + netH * 0.36 - lift * 0.4 });
      mid2Pts.push({ x: x - nx * (rimR * 0.64 + flare * 0.8) + sway, y: y + netH * 0.72 - lift * 0.7 });
      botPts.push({ x: x - nx * (rimR * 0.54 + flare) + sway * 1.3, y: y + netH - lift });
    }

    ctx.strokeStyle = "rgba(250, 248, 244, 0.92)";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";

    const drawRow = (rowA, rowB) => {
      for (let i = 0; i < hooks; i++) {
        ctx.beginPath();
        ctx.moveTo(rowA[i].x, rowA[i].y);
        ctx.lineTo(rowB[i + 1].x, rowB[i + 1].y);
        ctx.moveTo(rowA[i + 1].x, rowA[i + 1].y);
        ctx.lineTo(rowB[i].x, rowB[i].y);
        ctx.stroke();
      }
    };
    drawRow(topPts, mid1Pts);
    drawRow(mid1Pts, mid2Pts);
    drawRow(mid2Pts, botPts);

    // Front half of orange breakaway rim with bright metallic highlight
    ctx.strokeStyle = "#ea580c";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(x, y, rimR, rimR * 0.27, 0, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = "#fdba74";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y - 1, rimR * 0.97, rimR * 0.24, 0, 0.18, Math.PI - 0.18);
    ctx.stroke();
    ctx.restore();
  }

  // ===== 4. RICHLY DETAILED SHANE STAHL #11 =====
  function drawShane(ctx, px, py, scale, anim, jerseyMode, kick, holdBall, isMoneyBall, onFire) {
    const isHome = jerseyMode === "home";
    const jerseyMain = isHome ? "#fbf8f3" : "#611328";
    const jerseyMid = isHome ? "#ede6db" : "#4a0d1e";
    const jerseyShade = isHome ? "#d4c9b8" : "#2f0712";
    const jerseyTrim = isHome ? "#581224" : "#faf6ef";
    const textCol = isHome ? "#581224" : "#ffffff";

    const crouch = anim.crouch || 0;
    const jumpY = anim.jumpY || 0;
    const rel = anim.release || 0;

    ctx.save();
    ctx.translate(px, py);

    // Rich grounded contact shadow + glossy hardwood floor reflection
    const shadowScale = Math.max(0.45, 1 - jumpY / 135);
    const shGrad = ctx.createRadialGradient(0, 4 * scale, 2, 0, 4 * scale, 38 * scale * shadowScale);
    shGrad.addColorStop(0, `rgba(18, 7, 3, ${0.48 * shadowScale})`);
    shGrad.addColorStop(1, "rgba(18, 7, 3, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4 * scale, 40 * scale * shadowScale, 12 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle colored reflection on varnished maple floor
    ctx.save();
    ctx.globalAlpha = 0.2 * shadowScale;
    ctx.scale(1, -0.38);
    ctx.fillStyle = kick.upper;
    ctx.beginPath();
    ctx.ellipse(-14 * scale, -14 * scale, 12 * scale, 16 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(14 * scale, -14 * scale, 12 * scale, 16 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.translate(0, -jumpY * scale);

    const kneeBend = crouch * 17 * scale;
    const hipY = -78 * scale + kneeBend;
    const shoulderY = -144 * scale + kneeBend * 1.1;
    const headY = -170 * scale + kneeBend * 1.1;

    // ---- ATHLETIC LEGS, CREW SOCKS & DETAILED SIGNATURE KICKS ----
    const drawLeg = (side) => {
      const lx = side * 14 * scale;
      const footX = side * (16 - rel * 2.5) * scale;
      const footY = (jumpY > 5 ? 7 : 0) * scale;
      const kneeX = lx + side * (5 + crouch * 4) * scale;
      const kneeY = hipY + 42 * scale;

      // Sculpted calf with directional rim lighting
      const legGrad = ctx.createLinearGradient(lx - 8 * scale, hipY, lx + 10 * scale, footY);
      legGrad.addColorStop(0, "#eec5a4");
      legGrad.addColorStop(0.55, "#d8a47e");
      legGrad.addColorStop(1, "#b87f5a");
      ctx.strokeStyle = legGrad;
      ctx.lineWidth = 13.5 * scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lx, hipY + 22 * scale);
      ctx.quadraticCurveTo(kneeX, kneeY, footX, footY - 22 * scale);
      ctx.stroke();

      // White athletic crew socks with ribbed top & maroon band
      const sockGrad = ctx.createLinearGradient(footX - 6 * scale, 0, footX + 6 * scale, 0);
      sockGrad.addColorStop(0, "#ffffff");
      sockGrad.addColorStop(1, "#cbd5e1");
      ctx.strokeStyle = sockGrad;
      ctx.lineWidth = 12 * scale;
      ctx.beginPath();
      ctx.moveTo(footX, footY - 29 * scale);
      ctx.lineTo(footX, footY - 8 * scale);
      ctx.stroke();

      ctx.strokeStyle = "#581224";
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.moveTo(footX - 5.5 * scale, footY - 26 * scale);
      ctx.lineTo(footX + 5.5 * scale, footY - 26 * scale);
      ctx.stroke();

      // Equipped LeBron-inspired Signature Kicks (sculpted & gleaming!)
      ctx.save();
      ctx.translate(footX, footY - 4 * scale);
      // Outsole
      ctx.fillStyle = kick.sole;
      roundRectPath(ctx, -12.5 * scale, 1 * scale, 25 * scale, 7 * scale, 3.5 * scale);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1 * scale;
      ctx.stroke();
      // Visible air unit
      ctx.fillStyle = kick.airUnit;
      roundRectPath(ctx, -6 * scale, 2.5 * scale, 12 * scale, 3.5 * scale, 1.5 * scale);
      ctx.fill();
      // Sculpted sneaker upper
      const shoeGrad = ctx.createLinearGradient(-11 * scale, -11 * scale, 11 * scale, 4 * scale);
      shoeGrad.addColorStop(0, kick.upper);
      shoeGrad.addColorStop(1, kick.upperDark);
      ctx.fillStyle = shoeGrad;
      roundRectPath(ctx, -11.5 * scale, -10 * scale, 23 * scale, 12.5 * scale, 5 * scale);
      ctx.fill();
      // Heel armor overlay & accent stripe
      ctx.fillStyle = kick.overlay;
      ctx.beginPath();
      ctx.ellipse(0, -3.5 * scale, 8.5 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = kick.accent;
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.moveTo(-8 * scale, -6 * scale);
      ctx.lineTo(8 * scale, -6 * scale);
      ctx.stroke();
      ctx.restore();
    };
    drawLeg(-1);
    drawLeg(1);

    // ---- BASKETBALL SHORTS (tapered, folded fabric shading) ----
    const shortGrad = ctx.createLinearGradient(-26 * scale, hipY, 26 * scale, hipY + 36 * scale);
    shortGrad.addColorStop(0, jerseyMain);
    shortGrad.addColorStop(0.65, jerseyMid);
    shortGrad.addColorStop(1, jerseyShade);
    ctx.fillStyle = shortGrad;
    ctx.beginPath();
    ctx.moveTo(-21 * scale, hipY - 4 * scale);
    ctx.lineTo(21 * scale, hipY - 4 * scale);
    ctx.quadraticCurveTo(28 * scale, hipY + 12 * scale, 26 * scale, hipY + 34 * scale);
    ctx.lineTo(4 * scale, hipY + 34 * scale);
    ctx.lineTo(0, hipY + 18 * scale);
    ctx.lineTo(-4 * scale, hipY + 34 * scale);
    ctx.lineTo(-26 * scale, hipY + 34 * scale);
    ctx.quadraticCurveTo(-28 * scale, hipY + 12 * scale, -21 * scale, hipY - 4 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 1.2 * scale;
    ctx.stroke();

    // Shorts side trim & bottom hem accent
    ctx.fillStyle = jerseyTrim;
    ctx.beginPath();
    ctx.moveTo(-25 * scale, hipY + 4 * scale);
    ctx.lineTo(-20 * scale, hipY + 4 * scale);
    ctx.lineTo(-21 * scale, hipY + 33 * scale);
    ctx.lineTo(-26 * scale, hipY + 33 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20 * scale, hipY + 4 * scale);
    ctx.lineTo(25 * scale, hipY + 4 * scale);
    ctx.lineTo(26 * scale, hipY + 33 * scale);
    ctx.lineTo(21 * scale, hipY + 33 * scale);
    ctx.closePath();
    ctx.fill();

    // ---- NATURAL SHOOTING ARMS & WHITE SHORT-SLEEVE UNDERSHIRT ----
    // Arms tuck naturally forward toward shooting pocket rather than sticking out sideways!
    const armLift = crouch * 0.55 + rel * 1.15;
    const drawArm = (side) => {
      const sx = side * 22 * scale;
      const sy = shoulderY + 10 * scale;
      const elbowX = side * (25 - armLift * 7) * scale;
      const elbowY = sy + (18 - armLift * 44) * scale;
      const handX = side * (12 - armLift * 6) * scale + (side === 1 ? -2 * scale : 2 * scale);
      const handY = sy + (2 - armLift * 64) * scale;

      // Crisp white short-sleeve undershirt sleeve
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 13.5 * scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (elbowX - sx) * 0.52, sy + (elbowY - sy) * 0.52);
      ctx.stroke();

      // Athletic forearm with warm skin shading
      ctx.strokeStyle = "#dfa983";
      ctx.lineWidth = 9 * scale;
      ctx.beginPath();
      ctx.moveTo(sx + (elbowX - sx) * 0.45, sy + (elbowY - sy) * 0.45);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(handX, handY);
      ctx.stroke();
    };
    drawArm(-1);
    drawArm(1);

    // ---- ATHLETIC TAPERED JERSEY TORSO (STAHL #11!) ----
    const torsoGrad = ctx.createLinearGradient(-26 * scale, shoulderY, 26 * scale, hipY);
    torsoGrad.addColorStop(0, jerseyMain);
    torsoGrad.addColorStop(0.55, jerseyMid);
    torsoGrad.addColorStop(1, jerseyShade);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.moveTo(-24 * scale, shoulderY + 3 * scale);
    ctx.quadraticCurveTo(0, shoulderY - 6 * scale, 24 * scale, shoulderY + 3 * scale);
    ctx.quadraticCurveTo(25 * scale, shoulderY + 30 * scale, 20 * scale, hipY + 1 * scale);
    ctx.lineTo(-20 * scale, hipY + 1 * scale);
    ctx.quadraticCurveTo(-25 * scale, shoulderY + 30 * scale, -24 * scale, shoulderY + 3 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 1.3 * scale;
    ctx.stroke();

    // Collar & armhole varsity piping
    ctx.strokeStyle = jerseyTrim;
    ctx.lineWidth = 3.2 * scale;
    ctx.beginPath();
    ctx.arc(0, shoulderY - 1 * scale, 10.5 * scale, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-24 * scale, shoulderY + 3 * scale);
    ctx.lineTo(-22 * scale, shoulderY + 23 * scale);
    ctx.moveTo(24 * scale, shoulderY + 3 * scale);
    ctx.lineTo(22 * scale, shoulderY + 23 * scale);
    ctx.stroke();

    // Subtle draped fabric crease highlights
    ctx.strokeStyle = isHome ? "rgba(88, 18, 36, 0.08)" : "rgba(255, 255, 255, 0.09)";
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.moveTo(-11 * scale, hipY - 16 * scale);
    ctx.quadraticCurveTo(0, hipY - 9 * scale, 12 * scale, hipY - 17 * scale);
    ctx.stroke();

    // STAHL nameplate & bold 11 on back of jersey!
    ctx.fillStyle = textCol;
    ctx.font = `700 ${Math.round(10.5 * scale)}px 'Oswald', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STAHL", 0, shoulderY + 19 * scale);

    ctx.font = `700 ${Math.round(29 * scale)}px 'Bebas Neue', 'Oswald', sans-serif`;
    ctx.fillText("11", 0, shoulderY + 42 * scale);

    // ---- HEAD & WAVY FROSTED-BLONDE CURLS WITH DARK BROWN ROOTS ----
    ctx.fillStyle = "#d9a47e";
    ctx.fillRect(-5.5 * scale, headY + 10 * scale, 11 * scale, 13 * scale);

    ctx.fillStyle = "#e3b592";
    ctx.beginPath();
    ctx.arc(-13 * scale, headY + 2 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.arc(13 * scale, headY + 2 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Dark brown root base at nape & sides
    ctx.fillStyle = "#332218";
    ctx.beginPath();
    ctx.ellipse(0, headY + 1 * scale, 14 * scale, 15.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layered wavy frosted-blonde hair curls with warm sunlit highlights
    const curls = [
      { x: -11, y: -6, rx: 6.8, ry: 5.5, col: "#cbb06a" },
      { x: 11, y: -6, rx: 6.8, ry: 5.5, col: "#cbb06a" },
      { x: -8, y: -11, rx: 7.5, ry: 6.2, col: "#e8d292" },
      { x: 0, y: -14, rx: 8.5, ry: 6.5, col: "#f5e6b8" },
      { x: 8, y: -11, rx: 7.5, ry: 6.2, col: "#ecd89c" },
      { x: -3, y: -6, rx: 8, ry: 5.5, col: "#f2e1aa" },
      { x: 5, y: -5, rx: 7.5, ry: 5.2, col: "#e5cc88" },
      { x: 0, y: -9, rx: 6.5, ry: 4.5, col: "#fbf1cf" }
    ];
    curls.forEach((t) => {
      ctx.fillStyle = t.col;
      ctx.beginPath();
      ctx.ellipse(t.x * scale, headY + t.y * scale, t.rx * scale, t.ry * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Ball held cleanly above shooting pocket when loaded
    if (holdBall) {
      const bx = 5 * scale;
      const by = shoulderY + (6 - armLift * 54) * scale;
      drawBall(ctx, bx, by, 14 * scale, 0, isMoneyBall, onFire);
    }

    ctx.restore();
  }

  // ===== 5. CLOSING-OUT RIVAL DEFENDER (BUZZER-BEATER MODE) =====
  function drawDefender(ctx, dx, dy, scale, rival, jumpH) {
    ctx.save();
    ctx.translate(dx, dy);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(0, 3 * scale, 26 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -jumpH * scale);

    // Legs
    ctx.strokeStyle = "#d9a47e";
    ctx.lineWidth = 10 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-10 * scale, -44 * scale);
    ctx.lineTo(-14 * scale, -6 * scale);
    ctx.moveTo(10 * scale, -44 * scale);
    ctx.lineTo(14 * scale, -6 * scale);
    ctx.stroke();

    // Sneakers
    ctx.fillStyle = "#18181b";
    roundRectPath(ctx, -22 * scale, -8 * scale, 16 * scale, 9 * scale, 4 * scale);
    ctx.fill();
    roundRectPath(ctx, 6 * scale, -8 * scale, 16 * scale, 9 * scale, 4 * scale);
    ctx.fill();

    // Shorts
    ctx.fillStyle = rival.jersey;
    ctx.fillRect(-18 * scale, -66 * scale, 36 * scale, 26 * scale);

    // Jersey
    ctx.fillStyle = rival.jersey;
    roundRectPath(ctx, -19 * scale, -118 * scale, 38 * scale, 54 * scale, 8 * scale);
    ctx.fill();
    ctx.strokeStyle = rival.trim;
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();

    ctx.fillStyle = rival.trim;
    ctx.font = `700 ${Math.round(22 * scale)}px 'Bebas Neue', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(rival.num, 0, -90 * scale);

    // Outstretched contest arm!
    ctx.strokeStyle = "#d9a47e";
    ctx.lineWidth = 8.5 * scale;
    ctx.beginPath();
    ctx.moveTo(16 * scale, -112 * scale);
    ctx.lineTo(24 * scale, -162 * scale);
    ctx.moveTo(-16 * scale, -112 * scale);
    ctx.lineTo(-26 * scale, -138 * scale);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#d9a47e";
    ctx.beginPath();
    ctx.arc(0, -132 * scale, 12 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1f1a17";
    ctx.beginPath();
    ctx.arc(0, -136 * scale, 11.5 * scale, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ===== 6. PEBBLED LEATHER BASKETBALL & KAYHI MONEY BALL =====
  function drawBall(ctx, x, y, r, rot, isMoney = false, onFire = false) {
    ctx.save();
    ctx.translate(x, y);

    if (onFire) {
      const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
      aura.addColorStop(0, "rgba(255, 224, 71, 0.85)");
      aura.addColorStop(0.45, "rgba(234, 88, 12, 0.55)");
      aura.addColorStop(0.8, "rgba(125, 27, 53, 0.25)");
      aura.addColorStop(1, "rgba(125, 27, 53, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.save();
    ctx.clip();

    if (isMoney) {
      // Kayhi Maroon / Gold / Cream 3-panel Money Ball!
      const mg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.1);
      mg.addColorStop(0, "#fffbeb");
      mg.addColorStop(0.45, "#f5b922");
      mg.addColorStop(1, "#581224");
      ctx.fillStyle = mg;
      ctx.fillRect(-r, -r, r * 2, r * 2);

      ctx.rotate(rot);
      ctx.fillStyle = "#6b152c";
      ctx.fillRect(-r, -r * 0.36, r * 2, r * 0.72);
      ctx.fillStyle = "#faf6ef";
      ctx.fillRect(-r * 0.32, -r, r * 0.64, r * 2);
    } else {
      // Classic pebbled leather orange basketball
      const bg = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.1, 0, 0, r * 1.1);
      bg.addColorStop(0, "#fb923c");
      bg.addColorStop(0.55, "#d95b16");
      bg.addColorStop(1, "#7c2d12");
      ctx.fillStyle = bg;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.rotate(rot);
    }

    // Channel seams
    ctx.strokeStyle = "rgba(24, 12, 8, 0.78)";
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

    // Specular rim gloss
    ctx.rotate(-rot);
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.32, r * 0.18, -0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.strokeStyle = isMoney ? "#fde047" : "rgba(40, 14, 4, 0.55)";
    ctx.lineWidth = isMoney ? 1.8 : 1.1;
    ctx.stroke();
    ctx.restore();
  }

  // ===== 7. WHEELED CHROME BALL RACK (3-POINT SHOOTOUT) =====
  function drawBallRack(ctx, rx, ry, scale, ballsLeft) {
    ctx.save();
    ctx.translate(rx, ry);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 4 * scale, 28 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chrome rack frame
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.moveTo(-22 * scale, 0);
    ctx.lineTo(-18 * scale, -56 * scale);
    ctx.lineTo(22 * scale, -56 * scale);
    ctx.lineTo(22 * scale, 0);
    ctx.moveTo(-18 * scale, -34 * scale);
    ctx.lineTo(22 * scale, -34 * scale);
    ctx.stroke();

    // Remaining balls sitting on the rack
    for (let i = 0; i < ballsLeft; i++) {
      const isMoney = i === 0; // last ball on rack is the Money Ball
      const bx = (-14 + (ballsLeft - 1 - i) * 9.5) * scale;
      const by = -66 * scale;
      drawBall(ctx, bx, by, 10.5 * scale, i * 0.7, isMoney, false);
    }
    ctx.restore();
  }

  // ===== 8. CURVED RELEASE ARC SHOT METER =====
  function drawShotMeter(ctx, x, y, scale, charge, sweetCenter, sweetHalf, active) {
    if (!active && charge <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);

    const radius = 58 * scale;
    const startA = Math.PI * 0.78;
    const endA = Math.PI * 1.38;
    const span = endA - startA;

    // Dark translucent backing track
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(15, 6, 10, 0.78)";
    ctx.lineWidth = 14 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius, startA, endA);
    ctx.stroke();

    // Outer subtle gold border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 7 * scale, startA, endA);
    ctx.stroke();

    // Green/Gold SWISH Sweet Spot zone
    const swStart = startA + Math.max(0, sweetCenter - sweetHalf) * span;
    const swEnd = startA + Math.min(1, sweetCenter + sweetHalf) * span;
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 10 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius, swStart, swEnd);
    ctx.stroke();

    // Center perfect gold pip
    const perfA = startA + sweetCenter * span;
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 11 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius, perfA - 0.035, perfA + 0.035);
    ctx.stroke();

    // Active fill bar up to charge
    const fillEnd = startA + Math.min(1, charge) * span;
    const inSweet = Math.abs(charge - sweetCenter) <= sweetHalf;
    ctx.strokeStyle = inSweet ? "#4ade80" : (charge > sweetCenter + sweetHalf ? "#ef4444" : "#f5b922");
    ctx.lineWidth = 6 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius, startA, fillEnd);
    ctx.stroke();

    // Glowing needle pointer
    const nx = Math.cos(fillEnd) * radius;
    const ny = Math.sin(fillEnd) * radius;
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = inSweet ? "#4ade80" : "#fde047";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(nx, ny, 6.5 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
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
        <!-- Sculpted high-top basketball sneaker upper -->
        <path d="M28 74 C26 52, 34 28, 52 22 L66 18 C72 28, 86 30, 96 24 L118 36 C138 46, 168 48, 188 58 C198 63, 200 72, 194 78 L32 78 Z" fill="url(#up_${id})" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <!-- Sculpted dynamic side armor panel (LeBron-inspired, original, zero brand logos) -->
        <path d="M44 74 C56 54, 92 48, 134 52 C158 54, 178 60, 190 70 L186 78 L42 78 Z" fill="${kick.overlay}" opacity="0.92"/>
        <!-- Crown / wing energy rib accents -->
        <path d="M58 64 L98 44 L106 48 L70 67 Z" fill="${kick.accent}" opacity="0.9"/>
        <path d="M84 68 L124 50 L132 53 L96 70 Z" fill="${kick.accent}" opacity="0.72"/>
        <!-- Laces -->
        <g stroke="${kick.laces}" stroke-width="3.2" stroke-linecap="round">
          <line x1="106" y1="32" x2="117" y2="39"/>
          <line x1="118" y1="38" x2="129" y2="45"/>
          <line x1="130" y1="43" x2="141" y2="50"/>
          <line x1="142" y1="48" x2="152" y2="54"/>
        </g>
        <!-- Heel pull tab -->
        <path d="M36 28 L46 18 L52 24 L42 33 Z" fill="${kick.accent}"/>
        <!-- Sculpted midsole -->
        <path d="M24 76 C24 71, 32 70, 44 71 L188 71 C198 71, 202 76, 198 83 C194 90, 176 92, 146 92 L46 91 C30 91, 24 85, 24 76 Z" fill="url(#sole_${id})" stroke="rgba(0,0,0,0.35)" stroke-width="1.2"/>
        <!-- Visible heel & forefoot air cushion pods -->
        <rect x="38" y="76" width="38" height="9" rx="4.5" fill="${kick.airUnit}" stroke="rgba(0,0,0,0.35)" stroke-width="1"/>
        <rect x="128" y="77" width="44" height="8" rx="4" fill="${kick.airUnit}" stroke="rgba(0,0,0,0.35)" stroke-width="1"/>
        <!-- Gloss highlight -->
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
          <!-- Sport cap -->
          <rect x="78" y="8" width="24" height="10" rx="3" fill="${boost.colorAccent}"/>
          <rect x="74" y="16" width="32" height="8" rx="2" fill="#18181b"/>
          <!-- Bottle body -->
          <path d="M76 24 L104 24 L114 38 L112 92 C112 97, 106 100, 90 100 C74 100, 68 97, 68 92 L66 38 Z" fill="url(#b_${id})" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/>
          <!-- Wrap label -->
          <rect x="67" y="45" width="46" height="34" rx="4" fill="#111827" opacity="0.88"/>
          <path d="M67 51 L113 45 L113 53 L67 59 Z" fill="${boost.colorAccent}" opacity="0.9"/>
          <!-- Lightning bolt emblem -->
          <polygon points="93,50 83,64 90,64 87,76 98,61 91,61" fill="${boost.colorAccent}"/>
          <!-- Specular gloss -->
          <path d="M74 34 L74 88" stroke="rgba(255,255,255,0.38)" stroke-width="3.5" stroke-linecap="round"/>
        </svg>`;
    }
    // Power Bar wrapper illustration
    return `
      <svg viewBox="0 0 180 110" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bar_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${boost.colorMain}"/>
            <stop offset="100%" stop-color="${boost.colorDark}"/>
          </linearGradient>
        </defs>
        <ellipse cx="90" cy="86" rx="66" ry="11" fill="rgba(0,0,0,0.42)"/>
        <!-- Crimp wrapper ends -->
        <polygon points="18,38 30,43 30,73 18,78" fill="${boost.colorAccent}" opacity="0.85"/>
        <polygon points="162,38 150,43 150,73 162,78" fill="${boost.colorAccent}" opacity="0.85"/>
        <!-- Main foil wrapper -->
        <rect x="28" y="34" width="124" height="46" rx="7" fill="url(#bar_${id})" stroke="${boost.colorAccent}" stroke-width="2"/>
        <!-- Diagonal metallic stripe -->
        <polygon points="44,34 66,34 48,80 28,80" fill="${boost.colorAccent}" opacity="0.28"/>
        <!-- Label badge -->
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
        <!-- Mini bleachers -->
        <rect x="0" y="28" width="260" height="24" fill="${c.bleacher}" opacity="0.72"/>
        <rect x="0" y="46" width="260" height="6" fill="${c.padColor}"/>
        <!-- Mini painted key -->
        <polygon points="94,52 166,52 184,100 76,100" fill="${c.outerPaint}"/>
        <polygon points="106,54 154,54 166,98 94,98" fill="${c.innerKey}"/>
        <text x="130" y="83" text-anchor="middle" fill="${c.keyText}" font-family="Bebas Neue, Oswald, sans-serif" font-weight="700" font-size="15" letter-spacing="1">${c.keyLabel}</text>
        <!-- Mini backboard -->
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
    drawShotMeter,
    renderKickSVG,
    renderBoostSVG,
    renderCourtPreviewSVG
  };
})();
