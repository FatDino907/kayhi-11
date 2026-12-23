// Kayhi #11: King of the Arc — Core Engine, Physics, Challenge Tiers, Pump Fake & UI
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
    scoreboardPlate: document.getElementById("scoreboardPlate"),
    hudCourtName: document.getElementById("hudCourtName"),
    hudPoints: document.getElementById("hudPoints"),
    hudDiffBadge: document.getElementById("hudDiffBadge"),
    clutchBadge: document.getElementById("clutchBadge"),
    btnPumpFake: document.getElementById("btnPumpFake"),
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
    summaryDiff: document.getElementById("summaryDiff"),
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
  let clutchActive = false;
  let buzzerFlash = 0;
  let shakeTime = 0;
  let crowdExcitement = 0;
  let netWave = 0;
  let netKind = "swish"; // "swish" ripple | "rim" rattle
  let netT = 0;
  let slowMo = 1.0;
  let shotClock = 24; // LED shot clock shown on the backboard unit

  // Shootout tracking
  let rackIndex = 0;
  let ballInRack = 0;
  let rackResults = [];
  let bonusRack = false; // Deep Range Starry Money Rack unlocked by clearing all 5 racks
  let starMakes = 0;
  const TOTAL_RACKS = 6; // 5 arc racks + bonus Deep Range Money Rack

  function isStarShot() {
    return mode === "shootout" && rackIndex === 5;
  }
  function isMoneyShot() {
    return mode === "shootout" && rackIndex < 5 && ballInRack === 4;
  }
  function rackLabel(i) {
    return i >= 5 ? "DEEP RANGE · MONEY RACK" : RACKS[Math.min(i, 4)].name;
  }

  // Buzzer-Beater tracking
  let buzzerRound = 1;
  let buzzerLives = 3;
  let currentRival = Data.RIVALS[0];
  let rivalScore = 70;
  let kayhiScore = 68;
  let defender = { active: false, progress: 0, jumpH: 0, fakedTimer: 0, flyOffset: 0 };

  // Camera & Shane animation
  let camX = 0;
  let targetCamX = 0;
  let shaneAnim = { crouch: 0, jumpY: 0, release: 0, celebrate: 0 };
  let isCharging = false;
  let chargeStartMs = 0;
  let charge = 0;
  let chargeDir = 1;
  let sweetCenter = 0.72;
  let targetSweetCenter = 0.72;
  let sweetHalf = 0.072;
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

  // ===== SHIFTING SWEET SPOT & DYNAMIC DIFFICULTY =====
  function computeSweetHalf() {
    const diff = Data.getDifficulty();
    let half = diff.sweetHalf;
    if (activeBoosts.has("glacier-rush")) half *= 1.25;
    // Slight tightening on Money Balls or hot streaks for real skill ceiling
    const isMoney = isMoneyShot();
    if (isMoney || onFire) half *= 0.91;
    if (isStarShot()) half *= 0.86; // deep range is tougher
    // Wide-open bonus window after pump-faking #24!
    if (mode === "buzzer" && defender.fakedTimer > 0) half *= 1.22;
    return Math.max(0.036, half);
  }

  function shiftSweetSpot(immediate = false) {
    const diff = Data.getDifficulty();
    const minC = Math.max(0.46, 0.70 - diff.shiftRange * 0.65);
    const maxC = Math.min(0.88, 0.70 + diff.shiftRange * 0.55);
    let next = targetSweetCenter;
    for (let tries = 0; tries < 8; tries++) {
      const candidate = minC + Math.random() * (maxC - minC);
      if (Math.abs(candidate - targetSweetCenter) >= 0.075) {
        next = candidate;
        break;
      }
    }
    targetSweetCenter = Number(next.toFixed(3));
    if (immediate) sweetCenter = targetSweetCenter;
    sweetHalf = computeSweetHalf();
  }

  // ===== UI SYNC =====
  function syncUI() {
    const st = Data.state;
    const court = Data.getCourt();
    const kick = Data.getKick();
    const diff = Data.getDifficulty();

    el.hudPoints.textContent = st.kingPoints;
    el.titlePoints.textContent = st.kingPoints;
    el.roadTripPoints.textContent = st.kingPoints;
    el.lockerPoints.textContent = st.kingPoints;
    el.bestShootout.textContent = st.bestShootout;
    el.bestBuzzer.textContent = st.bestBuzzer;
    el.hudCourtName.textContent = court.gym.toUpperCase();
    el.hudDiffBadge.textContent = diff.badge;
    el.titleCourtLabel.textContent = `${court.city} · ${court.isHome ? "Home" : "Away"}`;
    const boostCount = st.equippedBoosts.filter((id) => (st.boostStock[id] || 0) > 0).length;
    el.titleGearLabel.textContent = boostCount > 0 ? `${kick.name} +${boostCount}` : kick.name;

    // Jersey toggle state
    document.querySelectorAll(".seg-btn[data-jersey]").forEach((b) => {
      b.classList.toggle("active", b.dataset.jersey === st.jerseyMode);
    });

    // Difficulty selector state
    document.querySelectorAll(".diff-btn[data-diff]").forEach((b) => {
      b.classList.toggle("active", b.dataset.diff === st.difficulty);
    });

    // Mute icon
    el.icoSoundOn.classList.toggle("hidden", st.muted);
    el.icoSoundOff.classList.toggle("hidden", !st.muted);
  }

  function updateScoreboardHUD() {
    el.sbScore.textContent = score;
    el.sbClock.textContent = Math.max(0, clock).toFixed(1);
    el.scoreboardPlate.classList.toggle("on-fire", onFire && screen === "playing");
    el.scoreboardPlate.classList.toggle("horn-flash", buzzerFlash > 0);

    // Clutch Time glow
    el.scoreboardPlate.classList.toggle("clutch-active", clutchActive);
    el.clutchBadge.classList.toggle("hidden", !clutchActive);

    if (mode === "shootout") {
      el.sbRightLabel.textContent = onFire ? "🔥 FIRE" : "STREAK";
      el.sbStreak.textContent = streak;
      el.rackBar.classList.remove("hidden");
      el.buzzerBar.classList.add("hidden");
      el.btnPumpFake.classList.add("hidden");
      el.rackName.textContent = rackLabel(rackIndex);
      el.rackCounter.textContent = rackIndex >= 5 ? "★ 3 PTS" : `RACK ${Math.min(rackIndex + 1, 5)}/5`;
      el.rackBar.classList.toggle("bonus-rack", rackIndex >= 5);
      el.rackPips.innerHTML = "";
      for (let i = 0; i < 5; i++) {
        const pip = document.createElement("span");
        pip.className = "pip";
        if (i === 4 && rackIndex < 5) pip.classList.add("money");
        if (rackIndex >= 5) pip.classList.add("star");
        if (i < rackResults.length) pip.classList.add(rackResults[i]);
        else if (i === ballInRack && rackIndex < 5) pip.classList.add("current");
        el.rackPips.appendChild(pip);
      }
    } else {
      el.sbRightLabel.textContent = "CHANCES";
      el.sbStreak.textContent = "🏀".repeat(Math.max(0, buzzerLives));
      el.rackBar.classList.add("hidden");
      el.buzzerBar.classList.remove("hidden");
      el.btnPumpFake.classList.remove("hidden");
      el.btnPumpFake.disabled = defender.fakedTimer > 0 || waitingNextBuzzer || roundEnded;
      el.rivalMatchup.textContent = `KAYHI ${kayhiScore} · ${currentRival.short} ${rivalScore}`;
      el.buzzerRound.textContent = `ROUND ${buzzerRound}`;
    }
    paintLedScoreboard();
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
    void el.callout.offsetWidth;
    el.callout.classList.remove("hidden");
    clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => el.callout.classList.add("hidden"), 960);
  }

  // ===== START GAME =====
  function startGame(selectedMode) {
    Audio.unlock();
    mode = selectedMode;
    screen = "playing";
    roundEnded = false;
    waitingNextBuzzer = false;
    clutchActive = false;
    hasShotHintHidden = false;
    el.controlHint.classList.remove("hidden");

    const st = Data.state;
    const court = Data.getCourt();
    const pressure = court.pressure || { clockPenalty: 0, buzzerPenalty: 0, bonusMult: 1.0, shake: 0 };

    // Consume equipped boosts from stock for this round
    activeBoosts = new Set();
    st.equippedBoosts.forEach((id) => {
      if ((st.boostStock[id] || 0) > 0) {
        activeBoosts.add(id);
        st.boostStock[id] -= 1;
      }
    });
    st.equippedBoosts = st.equippedBoosts.filter((id) => (st.boostStock[id] || 0) > 0);
    Data.saveState();

    score = 0;
    swishes = 0;
    makes = 0;
    streak = 0;
    bestStreak = 0;
    onFire = false;
    buzzerFlash = 0;
    crowdExcitement = 0.25 + (pressure.level || 0) * 0.08;
    netWave = 0;
    slowMo = 1.0;
    balls = [];
    particles = [];
    isCharging = false;
    charge = 0;
    shaneAnim = { crouch: 0, jumpY: 0, release: 0, celebrate: 0 };

    if (mode === "shootout") {
      rackIndex = 0;
      ballInRack = 0;
      rackResults = [];
      bonusRack = false;
      starMakes = 0;
      shotClock = 24;
      const baseClock = 60.0 - (pressure.clockPenalty || 0);
      clock = baseClock + (activeBoosts.has("king-tide") ? 10.0 : 0);
      clockRunning = true;
      targetCamX = RACKS[0].camX;
      camX = targetCamX;
      defender = { active: false, progress: 0, jumpH: 0, fakedTimer: 0, flyOffset: 0 };
      el.controlHint.textContent = "HOLD ANYWHERE (or SPACE) & RELEASE IN THE SHIFTING GREEN ZONE";
      shiftSweetSpot(true);
    } else {
      buzzerRound = 1;
      buzzerLives = 3;
      el.controlHint.textContent = "Quick tap or PUMP FAKE (F) to send #24 flying — then hold & release!";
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
    const court = Data.getCourt();
    const pressure = court.pressure || { buzzerPenalty: 0 };
    currentRival = Data.RIVALS[(buzzerRound - 1) % Data.RIVALS.length];
    kayhiScore = 64 + buzzerRound * 2;
    rivalScore = kayhiScore + 2;
    const baseTime = Math.max(2.3, 4.3 - (buzzerRound - 1) * 0.22 - (pressure.buzzerPenalty || 0));
    clock = baseTime + (activeBoosts.has("king-tide") ? 1.2 : 0);
    clockRunning = true;
    clutchActive = clock <= 2.5;
    buzzerFlash = 0;
    slowMo = 1.0;
    const spots = [-0.72, -0.38, 0.0, 0.38, 0.72];
    targetCamX = spots[(buzzerRound - 1) % spots.length];
    defender = { active: true, progress: 0, jumpH: 0, fakedTimer: 0, flyOffset: 0 };
    shiftSweetSpot(true);
    updateScoreboardHUD();
    showCallout(`DOWN 2 · ${clock.toFixed(1)}s!`);
  }

  // ===== PUMP FAKE (BUZZER-BEATER ARCADE) =====
  function triggerPumpFake() {
    if (screen !== "playing" || mode !== "buzzer" || roundEnded || waitingNextBuzzer) return false;
    if (!defender.active || defender.fakedTimer > 0) return false;

    Audio.unlock();
    isCharging = false;
    charge = 0;
    shaneAnim.crouch = 0.85;
    defender.fakedTimer = 1.25;
    defender.jumpH = 74;
    defender.flyOffset = 1;
    sweetHalf = computeSweetHalf();
    Audio.playPumpFake();
    showCallout("⚡ PUMP FAKE! WIDE OPEN!");
    updateScoreboardHUD();
    return true;
  }

  // ===== SHOOTING CONTROLS =====
  function beginCharge() {
    if (screen !== "playing" || roundEnded || waitingNextBuzzer) return;
    if (mode === "shootout" && rackIndex >= TOTAL_RACKS) return;
    if (balls.some((b) => b.phase === "flight" && b.t < 0.32)) return;
    if (mode === "buzzer" && balls.some((b) => b.phase === "flight")) return;

    Audio.unlock();
    isCharging = true;
    chargeStartMs = performance.now();
    charge = 0.05;
    chargeDir = 1;
    sweetHalf = computeSweetHalf();
    Audio.playSqueak();
    if (!hasShotHintHidden) {
      hasShotHintHidden = true;
      setTimeout(() => el.controlHint.classList.add("hidden"), 2400);
    }
  }

  function releaseShot() {
    if (!isCharging) return;
    const heldMs = performance.now() - chargeStartMs;
    isCharging = false;
    if (screen !== "playing" || roundEnded) return;

    // Quick tap (< 170ms) in Buzzer-Beater triggers a Pump Fake if #24 hasn't bitten yet!
    if (mode === "buzzer" && heldMs < 170 && defender.active && defender.fakedTimer <= 0 && defender.progress > 0.15) {
      triggerPumpFake();
      return;
    }

    const layout = getLayout();
    const diff = Data.getDifficulty();
    const isMoney = isMoneyShot();
    const isStar = isStarShot();
    const err = Math.abs(charge - sweetCenter);
    const softRim = activeBoosts.has("honey-oat");

    let outcome = "miss";
    if (err <= sweetHalf) {
      outcome = "swish";
    } else if (err <= sweetHalf * (softRim ? 2.05 : 1.55)) {
      outcome = "roll";
    }

    // Real Defender Closeout & Block Logic in Buzzer-Beater!
    let contested = false;
    let wideOpen = false;
    if (mode === "buzzer" && defender.active) {
      if (defender.fakedTimer > 0) {
        wideOpen = true;
      } else if (defender.progress >= 0.65) {
        contested = true;
        defender.jumpH = 56;
        // Shooting right into #24's leaping contest window risks a real SWAT / BLOCK!
        const blockProb = diff.blockChance * (0.65 + (defender.progress - 0.65) * 1.1);
        if (Math.random() < blockProb) {
          outcome = "blocked";
        }
      } else {
        defender.jumpH = 34;
      }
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
      isStar,
      onFire,
      outcome,
      contested,
      wideOpen,
      phase: "flight",
      vx: 0,
      vy: 0,
      bounces: 0,
      scored: false,
      shotRackIndex: rackIndex
    });

    shaneAnim.jumpY = 46;
    shaneAnim.release = 1.0;
    shaneAnim.crouch = 0;
    Audio.playRelease();

    // Advance shootout rack & shift sweet spot for next shot!
    if (mode === "shootout") {
      ballInRack++;
      shiftSweetSpot(false);
      if (ballInRack >= 5) {
        setTimeout(() => {
          if (screen !== "playing" || mode !== "shootout") return;
          rackIndex++;
          ballInRack = 0;
          rackResults = [];
          if (rackIndex === 5 && clock > 0.5) {
            // All 5 arc racks cleared with time left: bonus Deep Range Starry Money Rack!
            bonusRack = true;
            targetCamX = 0.0;
            shiftSweetSpot(false);
            Audio.playUnlock();
            showCallout("★ BONUS DEEP RANGE MONEY RACK · 3 PTS!", "fire");
          } else if (rackIndex === 5) {
            rackIndex = TOTAL_RACKS;
          } else if (rackIndex < 5) {
            targetCamX = RACKS[rackIndex].camX;
            shiftSweetSpot(false);
            Audio.playDribble();
          }
          updateScoreboardHUD();
        }, 320);
      }
      updateScoreboardHUD();
    }
  }

  // Pointer & Keyboard events
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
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
    } else if (e.code === "KeyF" && !e.repeat && screen === "playing" && mode === "buzzer") {
      e.preventDefault();
      triggerPumpFake();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" && isCharging) {
      e.preventDefault();
      releaseShot();
    }
  });

  el.btnPumpFake.addEventListener("click", (e) => {
    e.stopPropagation();
    triggerPumpFake();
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

  // ===== DEFENDER BLOCK RESOLUTION =====
  function handleBlockedShot(b) {
    b.phase = "rebound";
    b.vx = (camX >= 0 ? -1 : 1) * (220 + Math.random() * 90);
    b.vy = -120;
    streak = 0;
    onFire = false;
    shakeTime = 0.28;
    Audio.playBlock();
    spawnParticles(b.x, b.y, 14, ["#ef4444", "#fca5a5", "#ffffff"]);

    clockRunning = false;
    buzzerLives--;
    waitingNextBuzzer = true;
    if (buzzerLives <= 0) {
      showCallout("✋ BLOCKED! GAME OVER", "miss");
      setTimeout(() => finishRound(), 1050);
    } else {
      showCallout(`✋ BLOCKED BY #24! ${buzzerLives} LEFT`, "miss");
      setTimeout(() => {
        if (screen !== "playing" || mode !== "buzzer") return;
        setupBuzzerRound();
      }, 1150);
    }
    updateScoreboardHUD();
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
      netWave = b.outcome === "swish" ? 1.0 : 0.8;
      netKind = b.outcome === "swish" ? "swish" : "rim";
      netT = 0;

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
          ? (b.isStar ? 3 : b.isMoney ? 2 : 1) + (onFire ? 1 : 0)
          : 3 + (b.wideOpen || b.contested ? 1 : 0) + (onFire ? 1 : 0);
      score += pts;
      crowdExcitement = Math.min(1.0, crowdExcitement + (clutchActive ? 0.75 : 0.55));
      shaneAnim.celebrate = 1.0;

      if (b.outcome === "roll") Audio.playRimClank();
      Audio.playSwish(b.isMoney, onFire);
      Audio.playCrowdCheer(b.isMoney || onFire || clutchActive || mode === "buzzer");

      spawnParticles(layout.hoop.x, layout.hoop.y + 10, b.isStar ? 36 : b.isMoney || mode === "buzzer" ? 28 : 16,
        b.isStar ? ["#93c5fd", "#f8fafc", "#fde047", "#dc2626"] : ["#fde047", "#f5b922", "#faf6ef", "#7d1b35"]);
      if (onFire && streak % 3 === 0) Audio.playCrowdRoar();

      if (mode === "shootout") {
        if (b.shotRackIndex === rackIndex) rackResults.push("made");
        if (b.isStar) starMakes++;
        if (!onFire || streak > fireThreshold) {
          if (b.isStar) { showCallout(`★ STARRY BALL +${pts}!`, "fire"); }
          else if (b.isMoney) showCallout(`MONEY BALL +${pts}!`);
          else if (b.outcome === "swish") showCallout(`SWISH! +${pts}`);
          else showCallout(`SHOOTER'S ROLL! +${pts}`);
        }
      } else {
        kayhiScore += 3;
        shakeTime = 0.25;
        clockRunning = false;
        waitingNextBuzzer = true;
        const beatBuzzer = clock <= 0.05;
        showCallout(
          beatBuzzer ? "🚨 BUZZER BEATER!! +3" :
          b.wideOpen ? `⚡ WIDE OPEN DAGGER! +${pts}` :
          b.contested ? `🔥 CONTESTED 3!! +${pts}` : "❄️ ICE COLD 3!!",
          "fire"
        );
        setTimeout(() => {
          if (screen !== "playing" || mode !== "buzzer") return;
          buzzerRound++;
          setupBuzzerRound();
        }, 1250);
      }
    } else {
      b.phase = "rebound";
      b.vx = (b.x < layout.hoop.x ? -1 : 1) * (95 + Math.random() * 80);
      b.vy = -165 - Math.random() * 60;
      streak = 0;
      onFire = false;
      Audio.playRimClank();
      netWave = 0.7;
      netKind = "rim";
      netT = 0;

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
    clutchActive = false;
    isCharging = false;
    screen = "summary";
    Audio.playBuzzer();

    const st = Data.state;
    const court = Data.getCourt();
    const diff = Data.getDifficulty();
    const awayMult = (court.pressure && court.pressure.bonusMult) || 1.0;

    if (mode === "shootout" && score > st.bestShootout) st.bestShootout = score;
    if (mode === "buzzer" && score > st.bestBuzzer) st.bestBuzzer = score;

    // King Points scaled by Difficulty Multiplier + Away Gym Pressure Bonus + Honey-Oat 2x!
    let baseEarned = score * 1.8 + swishes * 2 + bestStreak * 2;
    if (makes > 0 && baseEarned < 10) baseEarned = 10;
    let earned = Math.round(baseEarned * diff.mult * awayMult);
    if (activeBoosts.has("honey-oat")) earned *= 2;
    st.kingPoints += earned;
    Data.saveState();

    el.summaryBadge.textContent = mode === "shootout" ? "3-POINT CONTEST COMPLETE" : "BUZZER-BEATER FINAL";
    el.summaryTitle.textContent =
      score >= 25 ? "STAHL #11 OWNS THE ARC!" :
      score >= 12 ? "HOT SHOOTING, SHANE!" : "KEEP SHOOTING, #11!";
    el.summaryCourt.textContent = `${court.gym} · ${court.city}, AK`;
    el.summaryDiff.textContent = awayMult > 1
      ? `${diff.badge} · AWAY BONUS ${awayMult.toFixed(1)}×`
      : diff.badge;
    el.sumScore.textContent = score;
    el.sumSwishes.textContent = swishes;
    el.sumStreak.textContent = bestStreak;
    el.sumEarned.textContent = `+${earned}${activeBoosts.has("honey-oat") ? " (2×!)" : ""}`;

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
    if (mode === "shootout" && bonusRack) {
      el.summaryHint.textContent = `★ Bonus Deep Range Money Rack: ${starMakes} Starry Ball${starMakes === 1 ? "" : "s"} made! ` + el.summaryHint.textContent;
    }

    syncUI();
    updateScoreboardHUD();
    el.summaryModal.classList.remove("hidden");
  }

  // ===== LED 7-SEGMENT OVERHEAD SCOREBOARD DIGITS =====
  const ledCanvases = {};
  ["sbScore", "sbClock", "sbStreak"].forEach((id) => {
    const span = el[id];
    const c = document.createElement("canvas");
    c.className = "led-digits";
    c.setAttribute("aria-hidden", "true");
    span.appendChild(c);
    ledCanvases[id] = c;
  });
  function paintLed(id, color) {
    const span = el[id];
    const c = ledCanvases[id];
    if (c.parentNode !== span) span.appendChild(c);
    const first = span.childNodes[0];
    const text = (first && first.nodeType === 3 ? first.nodeValue : span.textContent).trim();
    const fs = parseFloat(getComputedStyle(span).fontSize) || 26;
    const h = Math.round(fs * 0.92);
    const chars = text.length || 1;
    const w = Math.round(chars * h * 0.62 + h * 0.3);
    const d = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * 1.25 * d)) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * 1.25 * d);
      c.style.width = w + "px";
      c.style.height = Math.round(h * 1.25) + "px";
    }
    const g = c.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h * 1.25);
    if (/^[0-9.\- ]+$/.test(text)) {
      Art.drawSegText(g, text, w / 2, h * 0.625, h, color, { glow: h * 0.3 });
      c.style.display = "";
      span.classList.add("led-on");
    } else {
      c.style.display = "none";
      span.classList.remove("led-on");
    }
  }
  function paintLedScoreboard() {
    const flash = buzzerFlash > 0 && Math.sin(buzzerFlash * 40) < 0;
    paintLed("sbScore", "#ffb703");
    paintLed("sbClock", flash ? "#5a0d0d" : clock <= 10 && mode === "shootout" ? "#ff3b30" : "#ff4530");
    paintLed("sbStreak", onFire ? "#ff7a18" : "#ffc233");
  }

  // ===== MAIN LOOP =====
  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05) * slowMo;
    simTime += dt;

    // Smooth camera pan & smooth shifting sweet spot glide
    camX += (targetCamX - camX) * Math.min(1, rawDt * 6.5);
    sweetCenter += (targetSweetCenter - sweetCenter) * Math.min(1, rawDt * 11);

    // Decay effects
    if (buzzerFlash > 0) buzzerFlash = Math.max(0, buzzerFlash - rawDt * 1.1);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - rawDt);
    if (crowdExcitement > 0.14) crowdExcitement = Math.max(0.14, crowdExcitement - rawDt * 0.25);
    if (netWave > 0) netWave = Math.max(0, netWave - rawDt * (netKind === "rim" ? 1.5 : 1.25));
    if (netWave > 0) netT += rawDt;

    const diff = Data.getDifficulty();
    const court = Data.getCourt();

    // Shane procedural animation & Shot Meter speed (scaled by Difficulty + Clutch Time!)
    if (isCharging) {
      shaneAnim.crouch = Math.min(1, shaneAnim.crouch + rawDt * 5.5);
      const clutchBoost = clutchActive ? 1.12 : 1.0;
      const modeMult = mode === "buzzer" ? 1.08 : 1.0;
      const speed = diff.meterSpeed * clutchBoost * modeMult;
      charge += chargeDir * rawDt * speed;
      if (charge >= 1.0) { charge = 1.0; chargeDir = -1; }
      if (charge <= 0.05) { charge = 0.05; chargeDir = 1; }
    } else {
      shaneAnim.crouch = Math.max(0, shaneAnim.crouch - rawDt * 7);
    }
    if (shaneAnim.jumpY > 0) shaneAnim.jumpY = Math.max(0, shaneAnim.jumpY - rawDt * 135);
    if (shaneAnim.release > 0) shaneAnim.release = Math.max(0, shaneAnim.release - rawDt * 2.4);
    if (shaneAnim.celebrate > 0) shaneAnim.celebrate = Math.max(0, shaneAnim.celebrate - rawDt * 1.6);

    // Clock, Clutch Pressure & Defender Closeout
    if (screen === "playing" && clockRunning) {
      clock -= rawDt;
      shotClock -= rawDt;
      if (shotClock <= 0) shotClock += 24;

      // Detect CLUTCH TIME (final 10s Shootout, final 2.5s Buzzer-Beater)
      const nowClutch = mode === "shootout" ? clock <= 10.0 : clock <= 2.5;
      if (nowClutch && !clutchActive) {
        clutchActive = true;
        crowdExcitement = Math.min(1.0, crowdExcitement + 0.45);
        Audio.playCrowdCheer(true);
        if (mode === "shootout") showCallout("🔥 CLUTCH TIME!", "fire");
      }

      if (mode === "buzzer" && defender.active) {
        if (defender.fakedTimer > 0) {
          defender.fakedTimer = Math.max(0, defender.fakedTimer - rawDt);
          defender.jumpH = Math.max(0, defender.jumpH - rawDt * 95);
          if (defender.fakedTimer === 0) defender.flyOffset = 0;
        } else {
          const closeRate = diff.defSpeed + (buzzerRound - 1) * 0.032 + ((court.pressure && court.pressure.level) || 0) * 0.015;
          defender.progress = Math.min(1, defender.progress + rawDt * closeRate);
          if (defender.jumpH > 0) defender.jumpH = Math.max(0, defender.jumpH - rawDt * 110);
        }
      }

      if (clock <= 0) {
        clock = 0;
        shotClock = 0;
        clockRunning = false;
        buzzerFlash = 1.0;
        Audio.playBuzzer();

        const hasFlyingBall = balls.some((b) => b.phase === "flight");
        if (hasFlyingBall) {
          slowMo = 0.44;
        } else if (mode === "shootout") {
          finishRound();
        } else if (!waitingNextBuzzer) {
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

        // Real mid-air defender SWAT / BLOCK interception!
        if (b.outcome === "blocked" && b.t >= 0.34) {
          handleBlockedShot(b);
          continue;
        }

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

    if (screen === "playing" && mode === "shootout" && !roundEnded) {
      const noFlying = !balls.some((b) => b.phase === "flight");
      if ((rackIndex >= TOTAL_RACKS && noFlying) || (clock <= 0 && noFlying)) {
        slowMo = 1.0;
        finishRound();
      }
    }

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
    // Impact shake + subtle away-gym clutch crowd-noise camera shake!
    let shakeMag = shakeTime > 0 ? shakeTime * 16 : 0;
    if (screen === "playing" && clutchActive && court.pressure) {
      shakeMag = Math.max(shakeMag, court.pressure.shake * (isCharging ? 2.6 : 1.3));
    }
    if (shakeMag > 0.05) {
      ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }

    // 1. Arena Backdrop
    Art.drawArenaBackdrop(ctx, W, H, layout.horizonY, court, camX, crowdExcitement, simTime);

    // 2. Glossy Hardwood Court
    Art.drawCourt(ctx, W, H, layout.horizonY, court, camX);

    // 3. Hoop Back
    const shotClockText = mode === "buzzer" ? Math.max(0, clock).toFixed(1) : String(Math.max(0, Math.ceil(shotClock - 0.0001)));
    Art.drawHoopBack(ctx, layout.hoop, shotClockText, buzzerFlash, court);

    // 4. Descending Balls
    balls.forEach((b) => {
      if (b.phase === "drop" || (b.phase === "flight" && b.t > 0.78)) {
        const r = b.phase === "flight" ? b.rStart + (b.rEnd - b.rStart) * b.t : b.rEnd;
        Art.drawBall(ctx, b.x, b.y, r, b.rot, b.isMoney, b.onFire, b.isStar);
      }
    });

    // 5. Hoop Front (animated rope-mesh net: swish ripple vs rim rattle)
    Art.drawHoopFront(ctx, layout.hoop, { amp: netWave, kind: netKind, t: netT });

    // 6. Buzzer-Beater Closing-Out Rival Defender (#24) — flies past when pump-faked!
    if (mode === "buzzer" && defender.active && screen === "playing") {
      const defStartX = layout.hoop.x + (camX > 0 ? -30 : 30);
      const defStartY = layout.horizonY + (H - layout.horizonY) * 0.3;
      const defEndX = layout.shaneX + (camX >= 0 ? -48 : 48) * layout.scale;
      const defEndY = layout.shaneY - 46 * layout.scale;
      const t = defender.progress;
      const flyShift = defender.flyOffset ? (camX >= 0 ? -95 : 95) * layout.scale * Math.min(1, 1.3 - defender.fakedTimer) : 0;
      const dx = defStartX + (defEndX - defStartX) * t + flyShift;
      const dy = defStartY + (defEndY - defStartY) * t;
      const dScale = (0.58 + t * 0.34) * layout.scale;
      Art.drawDefender(ctx, dx, dy, dScale, currentRival, defender.jumpH);
    }

    // 6b. Five realistic rack stands set along the 3-point arc (shootout)
    if (mode === "shootout" && (screen === "playing" || screen === "summary")) {
      const stands = RACKS.map((rk, i) => {
        let state = i < rackIndex ? "done" : i === rackIndex ? "current" : "todo";
        let left = i < rackIndex ? 0 : i === rackIndex ? Math.max(0, 5 - ballInRack) : 5;
        if (rackIndex >= 5) { state = "done"; left = 0; }
        return { camX: rk.camX, ballsLeft: left, money: true, star: false, state };
      });
      Art.drawArcRackStands(ctx, W, H, layout.horizonY, camX, stands, simTime);
    }

    // 7. Chrome Ball Rack beside Shane (Money Ball / Starry Balls waiting)
    if (mode === "shootout" && screen === "playing" && rackIndex < TOTAL_RACKS) {
      const rackSide = camX > 0.2 ? -1 : 1;
      const remaining = Math.max(0, 5 - ballInRack - 1);
      Art.drawBallRack(ctx, layout.shaneX + rackSide * 86 * layout.scale, layout.shaneY - 8 * layout.scale, layout.scale, remaining, { star: rackIndex === 5 });
    }

    // 8. Shane Stahl #11
    const isHolding = screen === "playing" && !balls.some((b) => b.phase === "flight" && b.t < 0.35) && !(mode === "shootout" && rackIndex >= TOTAL_RACKS);
    const holdingMoney = isMoneyShot();
    Art.drawShane(ctx, layout.shaneX, layout.shaneY, layout.scale, shaneAnim, Data.state.jerseyMode, kick, isHolding, holdingMoney, onFire, isStarShot());

    // 9. Broadcast Shot Meter (always gently previewed when charging, with shifting green zone!)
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

    // 10. Foreground Balls
    balls.forEach((b) => {
      if (b.phase === "rebound" || (b.phase === "flight" && b.t <= 0.78)) {
        const r = b.phase === "flight" ? b.rStart + (b.rEnd - b.rStart) * b.t : b.rEnd * 1.05;
        Art.drawBall(ctx, b.x, b.y, r, b.rot, b.isMoney, b.onFire, b.isStar);
      }
    });

    // 11. Particles
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 12. Subtle red arena vignette pulse during CLUTCH TIME!
    if (screen === "playing" && clutchActive) {
      const pulse = 0.12 + Math.sin(simTime * 8) * 0.06;
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
      vig.addColorStop(0, "rgba(220, 38, 38, 0)");
      vig.addColorStop(1, `rgba(220, 38, 38, ${pulse})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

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
      const pLabel = court.pressure ? court.pressure.label : "Home Advantage";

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
          <div class="court-pressure ${court.isHome ? "home" : ""}">${court.isHome ? "🏠 " : "🔥 "}${pLabel}</div>
          <button class="card-btn ${selected ? "equipped" : unlocked ? "select" : canAfford ? "unlock" : "locked"}">
            ${selected ? "✓ SELECTED COURT" : unlocked ? "PLAY HERE" : `♛ UNLOCK · ${court.cost} PTS`}
          </button>
        </div>
      `;

      card.querySelector("button").addEventListener("click", () => {
        Audio.unlock();
        if (unlocked) {
          st.selectedCourt = court.id;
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

  document.querySelectorAll(".diff-btn[data-diff]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Audio.unlock();
      Data.state.difficulty = btn.dataset.diff;
      Data.saveState();
      Audio.playDribble();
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

  // Reset Progress button (2-tap confirm so nobody wipes progress accidentally)
  const btnResetProgress = document.getElementById("btnResetProgress");
  let resetArmedTimer = null;
  if (btnResetProgress) {
    btnResetProgress.addEventListener("click", () => {
      if (!btnResetProgress.classList.contains("armed")) {
        btnResetProgress.classList.remove("done");
        btnResetProgress.classList.add("armed");
        btnResetProgress.textContent = "Tap again to reset all progress";
        clearTimeout(resetArmedTimer);
        resetArmedTimer = setTimeout(() => {
          btnResetProgress.classList.remove("armed");
          btnResetProgress.textContent = "↺ Reset Progress";
        }, 4000);
        return;
      }
      clearTimeout(resetArmedTimer);
      Data.resetState();
      btnResetProgress.classList.remove("armed");
      btnResetProgress.classList.add("done");
      btnResetProgress.textContent = "✓ Fresh start!";
      syncUI();
      setTimeout(() => {
        btnResetProgress.classList.remove("done");
        btnResetProgress.textContent = "↺ Reset Progress";
      }, 2200);
    });
  }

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
    clutchActive = false;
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
    triggerPumpFake,
    getState: () => ({
      screen,
      mode,
      difficulty: Data.state.difficulty,
      score,
      swishes,
      makes,
      streak,
      clock,
      clutchActive,
      charge,
      chargeDir,
      sweetCenter,
      sweetHalf,
      rackIndex,
      ballInRack,
      bonusRack,
      starMakes,
      defender: { ...defender },
      kingPoints: Data.state.kingPoints
    })
  };
})();
