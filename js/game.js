// Kayhi #11: King of the Arc — Core Engine, Physics, Modes & UI
window.KayhiGame = (() => {
  const Data = window.KayhiData;
  const Audio = window.KayhiAudio;
  const Art = window.KayhiArt;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI Elements
  const el = {
    hud: document.getElementById("hud"),
    titleScreen: document.getElementById("titleScreen"),
    roadTripModal: document.getElementById("roadTripModal"),
    lockerModal: document.getElementById("lockerModal"),
    summaryModal: document.getElementById("summaryModal"),
    hudCourtName: document.getElementById("hudCourtName"),
    hudPoints: document.getElementById("hudPoints"),
    titlePoints: document.getElementById("titlePoints"),
    roadTripPoints: document.getElementById("roadTripPoints"),
    lockerPoints: document.getElementById("lockerPoints"),
    sbScore: document.getElementById("sbScore"),
    sbClock: document.getElementById("sbClock"),
    sbStreak: document.getElementById("sbStreak"),
    sbRightLabel: document.getElementById("sbRightLabel"),
    rackBar: document.getElementById("rackBar"),
    rackName: document.getElementById("rackName"),
    rackPips: document.getElementById("rackPips"),
    rackCounter: document.getElementById("rackCounter"),
    buzzerBar: document.getElementById("buzzerBar"),
    rivalMatchup: document.getElementById("rivalMatchup"),
    buzzerRound: document.getElementById("buzzerRound"),
    activeBoostsBar: document.getElementById("activeBoostsBar"),
    callout: document.getElementById("callout"),
    controlHint: document.getElementById("controlHint"),
    bestShootout: document.getElementById("bestShootout"),
    bestBuzzer: document.getElementById("bestBuzzer"),
    titleCourtLabel: document.getElementById("titleCourtLabel"),
    titleGearLabel: document.getElementById("titleGearLabel"),
    courtsGrid: document.getElementById("courtsGrid"),
    kicksPanel: document.getElementById("kicksPanel"),
    boostsPanel: document.getElementById("boostsPanel"),
    icoSoundOn: document.getElementById("icoSoundOn"),
    icoSoundOff: document.getElementById("icoSoundOff"),
    summaryBadge: document.getElementById("summaryBadge"),
    summaryTitle: document.getElementById("summaryTitle"),
    summaryCourt: document.getElementById("summaryCourt"),
    sumScore: document.getElementById("sumScore"),
    sumSwishes: document.getElementById("sumSwishes"),
    sumStreak: document.getElementById("sumStreak"),
    sumEarned: document.getElementById("sumEarned"),
    summaryHint: document.getElementById("summaryHint")
  };

  const RACKS = [
    { name: "LEFT CORNER", camX: -0.78 },
    { name: "LEFT WING", camX: -0.42 },
    { name: "TOP OF THE KEY", camX: 0.0 },
    { name: "RIGHT WING", camX: 0.42 },
    { name: "RIGHT CORNER", camX: 0.78 }
  ];

  // Runtime state
  let W = 1280;
  let H = 800;
  let dpr = 1;
  let screen = "title"; // "title" | "playing" | "summary"
  let mode = "shootout"; // "shootout" | "buzzer"
  let activeBoosts = new Set();

  let score = 0;
  let swishes = 0;
  let makes = 0;
  let streak = 0;
  let bestStreak = 0;
  let onFire = false;
  let clock = 60.0;
  let clockRunning = false;
  let buzzerFlash = 0;
  let shakeTime = 0;
  let crowdExcitement = 0;
  let netWave = 0;
  let slowMo = 1.0;

  // Shootout tracking
  let rackIndex = 0;
  let ballInRack = 0; // 0..4 (4 is Money Ball)
  let rackResults = []; // "made" | "missed"

  // Buzzer-Beater tracking
  let buzzerRound = 1;
  let buzzerLives = 3;
  let currentRival = Data.RIVALS[0];
  let rivalScore = 70;
  let kayhiScore = 68;
  let defender = { active: false, progress: 0, jumpH: 0 };

  // Camera & Shane animation
  let camX = 0;
  let targetCamX = 0;
  let shaneAnim = { crouch: 0, jumpY: 0, release: 0, celebrate: 0 };
  let isCharging = false;
  let charge = 0;
  let chargeDir = 1;
  let sweetCenter = 0.74;
  let sweetHalf = 0.088;
  let pointerStartY = 0;
  let hasShotHintHidden = false;

  // Active flying basketballs & particles
  let balls = [];
  let particles = [];
  let simTime = 0;
  let lastTs = 0;
  let roundEnded = false;
  let waitingNextBuzzer = false;

  // ===== RESIZE =====
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // ===== GEOMETRY HELPERS =====
  function getLayout() {
    const horizonY = Math.round(H * 0.54);
    const scale = Math.max(0.76, Math.min(1.22, Math.min(W / 540, H / 720)));
    const hoopX = W * 0.5 - camX * W * 0.14;
    const hoopY = horizonY - Math.round(H * 0.145);
    const boardW = Math.round(Math.min(176, Math.max(118, W * 0.22)));
    const boardH = Math.round(boardW * 0.64);
    const rimR = Math.round(boardW * 0.175);
    const shaneX = W * 0.5 + camX * W * 0.09;
    const shaneY = H - Math.round(H * 0.07);
    return {
      horizonY,
      scale,
      hoop: { x: hoopX, y: hoopY, rimR, boardW, boardH, floorY: horizonY },
      shaneX,
      shaneY
    };
  }

  // ===== UI SYNC =====
  function syncUI() {
    const st = Data.state;
    const court = Data.getCourt();
    const kick = Data.getKick();

    el.hudPoints.textContent = st.kingPoints;
    el.titlePoints.textContent = st.kingPoints;
    el.roadTripPoints.textContent = st.kingPoints;
    el.lockerPoints.textContent = st.kingPoints;
    el.bestShootout.textContent = st.bestShootout;
    el.bestBuzzer.textContent = st.bestBuzzer;
    el.hudCourtName.textContent = court.gym.toUpperCase();
    el.titleCourtLabel.textContent = `${court.city} · ${court.isHome ? "Home" : "Away"}`;
    const boostCount = st.equippedBoosts.filter((id) => (st.boostStock[id] || 0) > 0).length;
    el.titleGearLabel.textContent = boostCount > 0 ? `${kick.name} +${boostCount}` : kick.name;

    // Jersey toggle state
    document.querySelectorAll(".seg-btn[data-jersey]").forEach((b) => {
      b.classList.toggle("active", b.dataset.jersey === st.jerseyMode);
    });

    // Mute icon
    el.icoSoundOn.classList.toggle("hidden", st.muted);
    el.icoSoundOff.classList.toggle("hidden", !st.muted);
  }

  function updateScoreboardHUD() {
    el.sbScore.textContent = score;
    el.sbClock.textContent = Math.max(0, clock).toFixed(1);
    if (mode === "shootout") {
      el.sbRightLabel.textContent = onFire ? "🔥 FIRE" : "STREAK";
      el.sbStreak.textContent = streak;
      el.rackBar.classList.remove("hidden");
      el.buzzerBar.classList.add("hidden");
      const rack = RACKS[Math.min(rackIndex, RACKS.length - 1)];
      el.rackName.textContent = rack.name;
      el.rackCounter.textContent = `RACK ${Math.min(rackIndex + 1, 5)}/5`;
      el.rackPips.innerHTML = "";
      for (let i = 0; i < 5; i++) {
        const pip = document.createElement("span");
        pip.className = "pip";
        if (i === 4) pip.classList.add("money");
        if (i < rackResults.length) pip.classList.add(rackResults[i]);
        else if (i === ballInRack && rackIndex < 5) pip.classList.add("current");
        el.rackPips.appendChild(pip);
      }
    } else {
      el.sbRightLabel.textContent = "CHANCES";
      el.sbStreak.textContent = "🏀".repeat(Math.max(0, buzzerLives));
      el.rackBar.classList.add("hidden");
      el.buzzerBar.classList.remove("hidden");
      el.rivalMatchup.textContent = `KAYHI ${kayhiScore} · ${currentRival.short} ${rivalScore}`;
      el.buzzerRound.textContent = `ROUND ${buzzerRound}`;
    }
  }

  function renderActiveBoostsHUD() {
    el.activeBoostsBar.innerHTML = "";
    activeBoosts.forEach((id) => {
      const b = Data.BOOSTS.find((x) => x.id === id);
      if (!b) return;
      const chip = document.createElement("span");
      chip.className = "boost-chip";
      chip.textContent = `⚡ ${b.badge}`;
      el.activeBoostsBar.appendChild(chip);
    });
  }

  let calloutTimer = null;
  function showCallout(text, cls = "") {
    el.callout.textContent = text;
    el.callout.className = "callout " + cls;
    // force reflow to restart animation
    void el.callout.offsetWidth;
    el.callout.classList.remove("hidden");
    clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => el.callout.classList.add("hidden"), 920);
  }

  // ===== START GAME =====
  function startGame(selectedMode) {
    Audio.unlock();
    mode = selectedMode;
    screen = "playing";
    roundEnded = false;
    waitingNextBuzzer = false;
    hasShotHintHidden = false;
    el.controlHint.classList.remove("hidden");

    // Consume equipped boosts from stock for this round
    activeBoosts = new Set();
    const st = Data.state;
    st.equippedBoosts.forEach((id) => {
      if ((st.boostStock[id] || 0) > 0) {
        activeBoosts.add(id);
        st.boostStock[id] -= 1;
      }
    });
    // Keep equipped list only for boosts that still have stock
    st.equippedBoosts = st.equippedBoosts.filter((id) => (st.boostStock[id] || 0) > 0);
    Data.saveState();

    score = 0;
    swishes = 0;
    makes = 0;
    streak = 0;
    bestStreak = 0;
    onFire = false;
    buzzerFlash = 0;
    crowdExcitement = 0.25;
    netWave = 0;
    slowMo = 1.0;
    balls = [];
    particles = [];
    isCharging = false;
    charge = 0;
    shaneAnim = { crouch: 0, jumpY: 0, release: 0, celebrate: 0 };

    sweetHalf = activeBoosts.has("glacier-rush") ? 0.112 : 0.088;

    if (mode === "shootout") {
      rackIndex = 0;
      ballInRack = 0;
      rackResults = [];
      clock = activeBoosts.has("king-tide") ? 70.0 : 60.0;
      clockRunning = true;
      targetCamX = RACKS[0].camX;
      camX = targetCamX;
      sweetCenter = 0.74;
      defender.active = false;
    } else {
      buzzerRound = 1;
      buzzerLives = 3;
      setupBuzzerRound();
    }

    el.titleScreen.classList.add("hidden");
    el.summaryModal.classList.add("hidden");
    el.roadTripModal.classList.add("hidden");
    el.lockerModal.classList.add("hidden");
    el.hud.classList.remove("hidden");

    syncUI();
    renderActiveBoostsHUD();
    updateScoreboardHUD();
    Audio.playDribble();
  }

  function setupBuzzerRound() {
    waitingNextBuzzer = false;
    currentRival = Data.RIVALS[(buzzerRound - 1) % Data.RIVALS.length];
    kayhiScore = 64 + buzzerRound * 2;
    rivalScore = kayhiScore + 2;
    const baseTime = Math.max(2.3, 4.0 - (buzzerRound - 1) * 0.22);
    clock = baseTime + (activeBoosts.has("king-tide") ? 1.2 : 0);
    clockRunning = true;
    buzzerFlash = 0;
    slowMo = 1.0;
    const spots = [-0.72, -0.38, 0.0, 0.38, 0.72];
    targetCamX = spots[(buzzerRound - 1) % spots.length];
    sweetCenter = 0.68 + ((buzzerRound * 17) % 15) / 100;
    defender = { active: true, progress: 0, jumpH: 0 };
    updateScoreboardHUD();
    showCallout(`DOWN 2 · ${clock.toFixed(1)}s!`);
  }

  // ===== SHOOTING CONTROLS =====
  function beginCharge() {
    if (screen !== "playing" || roundEnded || waitingNextBuzzer) return;
    if (mode === "shootout" && rackIndex >= 5) return;
    // Allow rapid fire in shootout once previous ball is past peak
    if (balls.some((b) => b.phase === "flight" && b.t < 0.32)) return;
    if (mode === "buzzer" && balls.some((b) => b.phase === "flight")) return;

    Audio.unlock();
    isCharging = true;
    charge = 0.05;
    chargeDir = 1;
    Audio.playSqueak();
    if (!hasShotHintHidden) {
      hasShotHintHidden = true;
      setTimeout(() => el.controlHint.classList.add("hidden"), 1200);
    }
  }

  function releaseShot() {
    if (!isCharging) return;
    isCharging = false;
    if (screen !== "playing" || roundEnded) return;

    const layout = getLayout();
    const isMoney = mode === "shootout" && ballInRack === 4;
    const err = Math.abs(charge - sweetCenter);
    const softRim = activeBoosts.has("honey-oat");

    let outcome = "miss";
    if (err <= sweetHalf) {
      outcome = "swish";
    } else if (err <= sweetHalf * (softRim ? 2.05 : 1.6)) {
      outcome = "roll";
    }

    // Defender contest check in buzzer mode
    let contested = false;
    if (mode === "buzzer" && defender.active) {
      contested = defender.progress > 0.68;
      defender.jumpH = 42;
    }

    const startX = layout.shaneX + 22 * layout.scale;
    const startY = layout.shaneY - 216 * layout.scale;
    const missOffset = (charge < sweetCenter ? -1 : 1) * (layout.hoop.rimR * (0.95 + Math.min(0.8, err * 2.2)));

    balls.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX: outcome === "miss" ? layout.hoop.x + missOffset : layout.hoop.x + (outcome === "roll" ? (charge < sweetCenter ? -8 : 8) : 0),
      targetY: layout.hoop.y,
      t: 0,
      duration: mode === "buzzer" ? 0.92 : 0.78,
      peakLift: Math.max(150, H * 0.24),
      rot: 0,
      rStart: 15.5 * layout.scale,
      rEnd: 11.2 * layout.scale,
      isMoney,
      onFire,
      outcome,
      contested,
      phase: "flight", // "flight" | "drop" | "rebound"
      vx: 0,
      vy: 0,
      bounces: 0,
      scored: false,
      shotRackIndex: rackIndex
    });

    // Trigger Shane jump & release follow-through
    shaneAnim.jumpY = 46;
    shaneAnim.release = 1.0;
    shaneAnim.crouch = 0;
    Audio.playRelease();

    // Advance shootout rack ball immediately so he grabs the next ball smoothly
    if (mode === "shootout") {
      ballInRack++;
      if (ballInRack >= 5) {
        // Wait until rack switches cleanly after a tiny beat
        setTimeout(() => {
          if (screen !== "playing" || mode !== "shootout") return;
          rackIndex++;
          ballInRack = 0;
          rackResults = [];
          if (rackIndex < 5) {
            targetCamX = RACKS[rackIndex].camX;
            sweetCenter = 0.72 + (rackIndex % 2 === 0 ? 0.02 : -0.02);
            Audio.playDribble();
          }
          updateScoreboardHUD();
        }, 320);
      }
      updateScoreboardHUD();
    }
  }

  // Pointer & Keyboard events on canvas
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    pointerStartY = e.clientY;
    beginCharge();
  });
  window.addEventListener("pointerup", () => {
    if (isCharging) releaseShot();
  });
  window.addEventListener("pointercancel", () => {
    if (isCharging) releaseShot();
  });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !e.repeat && screen === "playing") {
      e.preventDefault();
      beginCharge();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" && isCharging) {
      e.preventDefault();
      releaseShot();
    }
  });

  // ===== PARTICLES =====
  function spawnParticles(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 90,
        size: 3 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.1
      });
    }
  }

  // ===== SCORE RESOLUTION =====
  function handleBallAtHoop(b, layout) {
    const fireThreshold = activeBoosts.has("alaskan-crunch") ? 2 : 3;

    if (b.outcome === "swish" || b.outcome === "roll") {
      b.phase = "drop";
      b.scored = true;
      b.x = layout.hoop.x;
      b.y = layout.hoop.y + 4;
      b.vx = (Math.random() - 0.5) * 28;
      b.vy = 180;
      netWave = 1.0;

      makes++;
      streak++;
      if (streak > bestStreak) bestStreak = streak;
      if (b.outcome === "swish") swishes++;
      if (streak >= fireThreshold && !onFire) {
        onFire = true;
        showCallout("🔥 STAHL IS ON FIRE!", "fire");
        Audio.playPepStinger(true);
      }

      const pts =
        mode === "shootout"
          ? (b.isMoney ? 2 : 1) + (onFire ? 1 : 0)
          : 3 + (b.contested ? 1 : 0) + (onFire ? 1 : 0);
      score += pts;
      crowdExcitement = Math.min(1.0, crowdExcitement + 0.55);
      shaneAnim.celebrate = 1.0;

      if (b.outcome === "roll") Audio.playRimClank();
      Audio.playSwish(b.isMoney, onFire);
      Audio.playCrowdCheer(b.isMoney || onFire || mode === "buzzer");

      spawnParticles(layout.hoop.x, layout.hoop.y + 10, b.isMoney || mode === "buzzer" ? 28 : 16, [
        "#fde047", "#f5b922", "#faf6ef", "#7d1b35"
      ]);

      if (mode === "shootout") {
        if (b.shotRackIndex === rackIndex) rackResults.push("made");
        if (!onFire || streak > fireThreshold) {
          if (b.isMoney) showCallout(`💰 MONEY BALL +${pts}!`);
          else if (b.outcome === "swish") showCallout(`SWISH! +${pts}`);
          else showCallout(`SHOOTER'S ROLL! +${pts}`);
        }
      } else {
        // Buzzer-beater make!
        kayhiScore += 3;
        shakeTime = 0.25;
        clockRunning = false;
        waitingNextBuzzer = true;
        const beatBuzzer = clock <= 0.05;
        showCallout(beatBuzzer ? "🚨 BUZZER BEATER!! +3" : (b.contested ? "🔥 CLUTCH DAGGER! +4" : "❄️ ICE COLD 3!!"), "fire");
        setTimeout(() => {
          if (screen !== "playing" || mode !== "buzzer") return;
          buzzerRound++;
          setupBuzzerRound();
        }, 1250);
      }
    } else {
      // Rim clank miss
      b.phase = "rebound";
      b.vx = (b.x < layout.hoop.x ? -1 : 1) * (95 + Math.random() * 80);
      b.vy = -165 - Math.random() * 60;
      streak = 0;
      onFire = false;
      Audio.playRimClank();

      if (mode === "shootout") {
        if (b.shotRackIndex === rackIndex) rackResults.push("missed");
        showCallout("RIM OUT!", "miss");
      } else {
        clockRunning = false;
        buzzerLives--;
        waitingNextBuzzer = true;
        if (buzzerLives <= 0) {
          showCallout("GAME OVER!", "miss");
          setTimeout(() => finishRound(), 1000);
        } else {
          showCallout(`OFF IRON! ${buzzerLives} LEFT`, "miss");
          setTimeout(() => {
            if (screen !== "playing" || mode !== "buzzer") return;
            setupBuzzerRound();
          }, 1100);
        }
      }
    }
    updateScoreboardHUD();
  }

  // ===== END OF ROUND & KING POINTS =====
  function finishRound() {
    if (roundEnded) return;
    roundEnded = true;
    clockRunning = false;
    isCharging = false;
    screen = "summary";
    Audio.playBuzzer();

    const st = Data.state;
    if (mode === "shootout" && score > st.bestShootout) st.bestShootout = score;
    if (mode === "buzzer" && score > st.bestBuzzer) st.bestBuzzer = score;

    // Generous King Points reward
    let earned = Math.round(score * 1.8 + swishes * 2 + bestStreak * 2);
    if (makes > 0 && earned < 10) earned = 10;
    if (activeBoosts.has("honey-oat")) earned *= 2;
    st.kingPoints += earned;
    Data.saveState();

    const court = Data.getCourt();
    el.summaryBadge.textContent = mode === "shootout" ? "3-POINT SHOOTOUT COMPLETE" : "BUZZER-BEATER FINAL";
    el.summaryTitle.textContent =
      score >= 25 ? "STAHL #11 OWNS THE ARC!" :
      score >= 12 ? "HOT SHOOTING, SHANE!" : "KEEP SHOOTING, #11!";
    el.summaryCourt.textContent = `${court.gym} · ${court.city}, AK`;
    el.sumScore.textContent = score;
    el.sumSwishes.textContent = swishes;
    el.sumStreak.textContent = bestStreak;
    el.sumEarned.textContent = `+${earned}${activeBoosts.has("honey-oat") ? " (2×!)" : ""}`;

    // Helpful next-unlock nudge
    const nextCourt = Data.COURTS.find((c) => !st.unlockedCourts.includes(c.id));
    const nextKick = Data.KICKS.find((k) => !st.unlockedKicks.includes(k.id));
    if (nextKick && st.kingPoints >= nextKick.cost) {
      el.summaryHint.textContent = `👟 You have enough King Points to unlock ${nextKick.name} kicks in the Locker Room!`;
    } else if (nextCourt && st.kingPoints >= nextCourt.cost) {
      el.summaryHint.textContent = `⛴️ Ready to travel! Unlock ${nextCourt.city} (${nextCourt.gym}) in Road Trip!`;
    } else if (nextKick) {
      el.summaryHint.textContent = `${nextKick.cost - st.kingPoints} more King Points to unlock ${nextKick.name} kicks!`;
    } else {
      el.summaryHint.textContent = "♛ Legend of Southeast Alaska!";
    }

    syncUI();
    el.summaryModal.classList.remove("hidden");
  }

  // ===== MAIN LOOP =====
  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05) * slowMo;
    simTime += dt;

    // Smooth camera pan
    camX += (targetCamX - camX) * Math.min(1, rawDt * 6.5);

    // Decay effects
    if (buzzerFlash > 0) buzzerFlash = Math.max(0, buzzerFlash - rawDt * 1.1);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - rawDt);
    if (crowdExcitement > 0.12) crowdExcitement = Math.max(0.12, crowdExcitement - rawDt * 0.25);
    if (netWave > 0) netWave = Math.max(0, netWave - rawDt * 2.1);

    // Shane procedural animation
    if (isCharging) {
      shaneAnim.crouch = Math.min(1, shaneAnim.crouch + rawDt * 5.5);
      const speed = mode === "buzzer" ? 1.18 : 1.02;
      charge += chargeDir * rawDt * speed;
      if (charge >= 1.0) { charge = 1.0; chargeDir = -1; }
      if (charge <= 0.05) { charge = 0.05; chargeDir = 1; }
    } else {
      shaneAnim.crouch = Math.max(0, shaneAnim.crouch - rawDt * 7);
    }
    if (shaneAnim.jumpY > 0) shaneAnim.jumpY = Math.max(0, shaneAnim.jumpY - rawDt * 135);
    if (shaneAnim.release > 0) shaneAnim.release = Math.max(0, shaneAnim.release - rawDt * 2.4);
    if (shaneAnim.celebrate > 0) shaneAnim.celebrate = Math.max(0, shaneAnim.celebrate - rawDt * 1.6);

    // Clock & Defender
    if (screen === "playing" && clockRunning) {
      clock -= rawDt;
      if (mode === "buzzer" && defender.active) {
        defender.progress = Math.min(1, defender.progress + rawDt * (0.28 + buzzerRound * 0.035));
        if (defender.jumpH > 0) defender.jumpH = Math.max(0, defender.jumpH - rawDt * 110);
      }

      if (clock <= 0) {
        clock = 0;
        clockRunning = false;
        buzzerFlash = 1.0;
        Audio.playBuzzer();

        const hasFlyingBall = balls.some((b) => b.phase === "flight");
        if (hasFlyingBall) {
          // Dramatic buzzer-beater slow-mo!
          slowMo = 0.44;
        } else if (mode === "shootout") {
          finishRound();
        } else if (!waitingNextBuzzer) {
          // Shot clock violation in buzzer mode
          buzzerLives--;
          waitingNextBuzzer = true;
          if (buzzerLives <= 0) {
            showCallout("BUZZER! GAME OVER", "miss");
            setTimeout(() => finishRound(), 1000);
          } else {
            showCallout(`TOO LATE! ${buzzerLives} LEFT`, "miss");
            setTimeout(() => {
              if (screen !== "playing" || mode !== "buzzer") return;
              setupBuzzerRound();
            }, 1100);
          }
        }
      }
      updateScoreboardHUD();
    }

    // Update flying & bouncing balls
    const layout = getLayout();
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      if (b.phase === "flight") {
        b.t += dt / b.duration;
        b.rot += dt * 11;
        const p = Math.min(1, b.t);
        b.x = b.startX + (b.targetX - b.startX) * p;
        const linearY = b.startY + (b.targetY - b.startY) * p;
        b.y = linearY - Math.sin(p * Math.PI) * b.peakLift;

        if (b.onFire && Math.random() < 0.7) {
          particles.push({
            x: b.x + (Math.random() - 0.5) * 8,
            y: b.y + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 35,
            vy: -20 - Math.random() * 40,
            size: 3 + Math.random() * 4,
            color: Math.random() < 0.5 ? "#fde047" : "#ea580c",
            life: 0.35,
            maxLife: 0.35
          });
        }

        if (b.t >= 1) {
          handleBallAtHoop(b, layout);
        }
      } else {
        b.vy += 880 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vx * dt * 0.04;
        const floorBounceY = layout.horizonY + (H - layout.horizonY) * 0.34;
        if (b.y > floorBounceY) {
          b.y = floorBounceY;
          b.vy = -b.vy * 0.54;
          b.vx *= 0.82;
          b.bounces++;
          if (b.bounces === 1) Audio.playDribble();
        }
        if (b.bounces >= 3 || b.x < -80 || b.x > W + 80) {
          balls.splice(i, 1);
        }
      }
    }

    // Check shootout end when all 25 shots have resolved or clock expired with no airborne balls
    if (screen === "playing" && mode === "shootout" && !roundEnded) {
      const noFlying = !balls.some((b) => b.phase === "flight");
      if ((rackIndex >= 5 && noFlying) || (clock <= 0 && noFlying)) {
        slowMo = 1.0;
        finishRound();
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= rawDt;
      p.x += p.vx * rawDt;
      p.y += p.vy * rawDt;
      p.vy += 320 * rawDt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function render() {
    const court = Data.getCourt();
    const kick = Data.getKick();
    const layout = getLayout();

    ctx.save();
    if (shakeTime > 0) {
      const mag = shakeTime * 16;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Arena Backdrop (Clarke Cochrane photo or rich custom SE Alaska gym)
    Art.drawArenaBackdrop(ctx, W, H, layout.horizonY, court, camX, crowdExcitement, simTime);

    // 2. 2.5D Glossy Hardwood Court with Reflections & Team Key
    Art.drawCourt(ctx, W, H, layout.horizonY, court, camX);

    // 3. Hoop Back (Stanchion, Tempered Glass Backboard, Shot Clock, Red LED Buzzer, Back Rim)
    Art.drawHoopBack(ctx, layout.hoop, Math.max(0, clock).toFixed(1), buzzerFlash, court);

    // 4. Balls currently behind rim (descending into hoop)
    balls.forEach((b) => {
      if (b.phase === "drop" || (b.phase === "flight" && b.t > 0.78)) {
        const r = b.phase === "flight" ? b.rStart + (b.rEnd - b.rStart) * b.t : b.rEnd;
        Art.drawBall(ctx, b.x, b.y, r, b.rot, b.isMoney, b.onFire);
      }
    });

    // 5. Hoop Front (Front Breakaway Rim + Physics Animated Nylon Net)
    Art.drawHoopFront(ctx, layout.hoop, netWave);

    // 6. Buzzer-Beater Closing-Out Rival Defender
    if (mode === "buzzer" && defender.active && screen === "playing") {
      const defStartX = layout.hoop.x + (camX > 0 ? -30 : 30);
      const defStartY = layout.horizonY + (H - layout.horizonY) * 0.3;
      const defEndX = layout.shaneX + (camX >= 0 ? -48 : 48) * layout.scale;
      const defEndY = layout.shaneY - 46 * layout.scale;
      const t = defender.progress;
      const dx = defStartX + (defEndX - defStartX) * t;
      const dy = defStartY + (defEndY - defStartY) * t;
      const dScale = (0.58 + t * 0.34) * layout.scale;
      Art.drawDefender(ctx, dx, dy, dScale, currentRival, defender.jumpH);
    }

    // 7. Wheeled Ball Rack beside Shane in 3-Point Shootout
    if (mode === "shootout" && screen === "playing" && rackIndex < 5) {
      const rackSide = camX > 0.2 ? -1 : 1;
      const remaining = Math.max(0, 5 - ballInRack - 1);
      Art.drawBallRack(ctx, layout.shaneX + rackSide * 86 * layout.scale, layout.shaneY - 8 * layout.scale, layout.scale, remaining);
    }

    // 8. Shane Stahl #11!
    const isHolding = screen === "playing" && !balls.some((b) => b.phase === "flight" && b.t < 0.35) && !(mode === "shootout" && rackIndex >= 5);
    const holdingMoney = mode === "shootout" && ballInRack === 4;
    Art.drawShane(
      ctx,
      layout.shaneX,
      layout.shaneY,
      layout.scale,
      shaneAnim,
      Data.state.jerseyMode,
      kick,
      isHolding,
      holdingMoney,
      onFire
    );

    // 9. Curved Release Arc Shot Meter beside Shane
    if (screen === "playing") {
      Art.drawShotMeter(
        ctx,
        layout.shaneX + 114 * layout.scale,
        layout.shaneY - 148 * layout.scale,
        layout.scale,
        charge,
        sweetCenter,
        sweetHalf,
        isCharging
      );
    }

    // 10. Airborne / Rebounding Balls in foreground
    balls.forEach((b) => {
      if (b.phase === "rebound" || (b.phase === "flight" && b.t <= 0.78)) {
        const r = b.phase === "flight" ? b.rStart + (b.rEnd - b.rStart) * b.t : b.rEnd * 1.05;
        Art.drawBall(ctx, b.x, b.y, r, b.rot, b.isMoney, b.onFire);
      }
    });

    // 11. Particles (gold sparks, swish bursts, ON FIRE flames)
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    update(rawDt);
    render();
    requestAnimationFrame(loop);
  }

  // ===== ROAD TRIP MODAL =====
  function renderRoadTrip() {
    const st = Data.state;
    el.courtsGrid.innerHTML = "";
    Data.COURTS.forEach((court) => {
      const unlocked = st.unlockedCourts.includes(court.id);
      const selected = st.selectedCourt === court.id;
      const canAfford = st.kingPoints >= court.cost;

      const card = document.createElement("div");
      card.className = "court-card" + (selected ? " selected" : "");
      card.innerHTML = `
        <div class="court-preview">
          <img src="${court.backdrop}" alt="${court.gym}" class="court-photo" /><div class="court-color-bar" style="background:linear-gradient(90deg,${court.colors.primary},${court.colors.secondary});"></div>
          <span class="travel-pill">${court.travelBadge}</span>
        </div>
        <div class="court-body">
          <div class="court-city">${court.city.toUpperCase()}</div>
          <div class="court-gym">${court.gym}</div>
          <div class="court-team">${court.team}</div>
          <button class="card-btn ${selected ? "equipped" : unlocked ? "select" : canAfford ? "unlock" : "locked"}">
            ${selected ? "✓ SELECTED COURT" : unlocked ? "PLAY HERE" : `♛ UNLOCK · ${court.cost} PTS`}
          </button>
        </div>
      `;

      const btn = card.querySelector("button");
      btn.addEventListener("click", () => {
        Audio.unlock();
        if (unlocked) {
          st.selectedCourt = court.id;
          // Auto-equip Away Maroon jersey on away courts, Home White at Ketchikan
          st.jerseyMode = court.isHome ? "home" : "away";
          Data.saveState();
          Audio.playDribble();
          syncUI();
          renderRoadTrip();
        } else if (canAfford) {
          st.kingPoints -= court.cost;
          st.unlockedCourts.push(court.id);
          st.selectedCourt = court.id;
          st.jerseyMode = court.isHome ? "home" : "away";
          Data.saveState();
          Audio.playUnlock();
          syncUI();
          renderRoadTrip();
        }
      });

      el.courtsGrid.appendChild(card);
    });
  }

  // ===== LOCKER ROOM & GEAR SHOP MODAL =====
  function renderLockerRoom() {
    const st = Data.state;

    // 1. Kicks Panel
    el.kicksPanel.innerHTML = "";
    Data.KICKS.forEach((kick) => {
      const unlocked = st.unlockedKicks.includes(kick.id);
      const equipped = st.equippedKick === kick.id;
      const canAfford = st.kingPoints >= kick.cost;

      const card = document.createElement("div");
      card.className = "shop-card" + (equipped ? " equipped" : "");
      card.innerHTML = `
        <div class="shop-art photo-art"><img src="${kick.photo}" alt="${kick.name}" class="gear-photo" /></div>
        <div class="shop-name">${kick.name}</div>
        <div class="shop-desc">${kick.tagline}</div>
        <button class="card-btn ${equipped ? "equipped" : unlocked ? "select" : canAfford ? "unlock" : "locked"}">
          ${equipped ? "✓ EQUIPPED ON COURT" : unlocked ? "EQUIP KICKS" : `♛ UNLOCK · ${kick.cost} PTS`}
        </button>
      `;

      card.querySelector("button").addEventListener("click", () => {
        Audio.unlock();
        if (unlocked) {
          st.equippedKick = kick.id;
          Data.saveState();
          Audio.playSqueak();
          syncUI();
          renderLockerRoom();
        } else if (canAfford) {
          st.kingPoints -= kick.cost;
          st.unlockedKicks.push(kick.id);
          st.equippedKick = kick.id;
          Data.saveState();
          Audio.playUnlock();
          syncUI();
          renderLockerRoom();
        }
      });
      el.kicksPanel.appendChild(card);
    });

    // 2. Power Drinks & Power Bars Panel
    el.boostsPanel.innerHTML = "";
    Data.BOOSTS.forEach((boost) => {
      const owned = st.boostStock[boost.id] || 0;
      const equipped = st.equippedBoosts.includes(boost.id) && owned > 0;
      const canAfford = st.kingPoints >= boost.cost;

      const card = document.createElement("div");
      card.className = "shop-card" + (equipped ? " equipped" : "");
      card.innerHTML = `
        <div class="shop-art photo-art"><img src="${boost.photo}" alt="${boost.name}" class="gear-photo" /></div>
        <div class="shop-meta-row">
          <span>${boost.badge}</span>
          <span>OWNED: ${owned}</span>
        </div>
        <div class="shop-name">${boost.name}</div>
        <div class="shop-desc">${boost.desc}</div>
        <div style="display:flex;gap:6px;margin-top:auto;">
          <button class="card-btn ${canAfford ? "unlock" : "locked"}" data-act="buy">♛ BUY · ${boost.cost}</button>
          ${owned > 0 ? `<button class="card-btn ${equipped ? "equipped" : "select"}" data-act="toggle">${equipped ? "✓ ACTIVE" : "EQUIP"}</button>` : ""}
        </div>
      `;

      card.querySelector('[data-act="buy"]').addEventListener("click", () => {
        Audio.unlock();
        if (!canAfford) return;
        st.kingPoints -= boost.cost;
        st.boostStock[boost.id] = (st.boostStock[boost.id] || 0) + 1;
        if (!st.equippedBoosts.includes(boost.id)) st.equippedBoosts.push(boost.id);
        Data.saveState();
        Audio.playUnlock();
        syncUI();
        renderLockerRoom();
      });

      const toggleBtn = card.querySelector('[data-act="toggle"]');
      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
          Audio.unlock();
          if (st.equippedBoosts.includes(boost.id)) {
            st.equippedBoosts = st.equippedBoosts.filter((id) => id !== boost.id);
          } else {
            st.equippedBoosts.push(boost.id);
          }
          Data.saveState();
          Audio.playDribble();
          syncUI();
          renderLockerRoom();
        });
      }

      el.boostsPanel.appendChild(card);
    });
  }

  // ===== BUTTON WIRING =====
  document.getElementById("btnPlayShootout").addEventListener("click", () => startGame("shootout"));
  document.getElementById("btnPlayBuzzer").addEventListener("click", () => startGame("buzzer"));

  document.querySelectorAll(".seg-btn[data-jersey]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Audio.unlock();
      Data.state.jerseyMode = btn.dataset.jersey;
      Data.saveState();
      syncUI();
    });
  });

  document.getElementById("btnOpenRoadTrip").addEventListener("click", () => {
    renderRoadTrip();
    el.roadTripModal.classList.remove("hidden");
  });
  document.getElementById("btnCloseRoadTrip").addEventListener("click", () => {
    el.roadTripModal.classList.add("hidden");
  });

  document.getElementById("btnOpenLocker").addEventListener("click", () => {
    renderLockerRoom();
    el.lockerModal.classList.remove("hidden");
  });
  document.getElementById("btnCloseLocker").addEventListener("click", () => {
    el.lockerModal.classList.add("hidden");
  });

  document.getElementById("tabKicks").addEventListener("click", (e) => {
    e.currentTarget.classList.add("active");
    document.getElementById("tabBoosts").classList.remove("active");
    el.kicksPanel.classList.remove("hidden");
    el.boostsPanel.classList.add("hidden");
  });
  document.getElementById("tabBoosts").addEventListener("click", (e) => {
    e.currentTarget.classList.add("active");
    document.getElementById("tabKicks").classList.remove("active");
    el.boostsPanel.classList.remove("hidden");
    el.kicksPanel.classList.add("hidden");
  });

  document.getElementById("btnMenu").addEventListener("click", () => {
    screen = "title";
    clockRunning = false;
    isCharging = false;
    el.hud.classList.add("hidden");
    el.summaryModal.classList.add("hidden");
    el.titleScreen.classList.remove("hidden");
    syncUI();
  });

  document.getElementById("btnMute").addEventListener("click", () => {
    Data.state.muted = !Data.state.muted;
    Data.saveState();
    syncUI();
  });

  document.getElementById("btnPlayAgain").addEventListener("click", () => startGame(mode));
  document.getElementById("btnSumLocker").addEventListener("click", () => {
    renderLockerRoom();
    el.lockerModal.classList.remove("hidden");
  });
  document.getElementById("btnSumRoadTrip").addEventListener("click", () => {
    renderRoadTrip();
    el.roadTripModal.classList.remove("hidden");
  });
  document.getElementById("btnSumHome").addEventListener("click", () => {
    screen = "title";
    el.summaryModal.classList.add("hidden");
    el.hud.classList.add("hidden");
    el.titleScreen.classList.remove("hidden");
    syncUI();
  });

  syncUI();
  requestAnimationFrame(loop);

  return {
    startGame,
    getState: () => ({ screen, mode, score, swishes, makes, streak, clock, rackIndex, ballInRack, kingPoints: Data.state.kingPoints })
  };
})();
