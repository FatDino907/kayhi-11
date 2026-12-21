// Kayhi #11: King of the Arc — Game Data & Persistent State
window.KayhiData = (() => {
  const DIFFICULTIES = [
    {
      id: "jv",
      label: "JV",
      short: "JV",
      badge: "JV · 1.0× PTS",
      mult: 1.0,
      sweetHalf: 0.095,
      meterSpeed: 0.92,
      shiftRange: 0.14,
      defSpeed: 0.22,
      blockChance: 0.35
    },
    {
      id: "varsity",
      label: "Varsity",
      short: "VARSITY",
      badge: "VARSITY · 1.5× PTS",
      mult: 1.5,
      sweetHalf: 0.072,
      meterSpeed: 1.18,
      shiftRange: 0.24,
      defSpeed: 0.31,
      blockChance: 0.68
    },
    {
      id: "finals",
      label: "Region V Finals",
      short: "REGION V",
      badge: "REGION V · 2.25× PTS",
      mult: 2.25,
      sweetHalf: 0.052,
      meterSpeed: 1.44,
      shiftRange: 0.34,
      defSpeed: 0.42,
      blockChance: 0.92
    }
  ];

  const COURTS = [
    {
      id: "ketchikan",
      city: "Ketchikan",
      gym: "Clarke Cochrane Gymnasium",
      team: "Kayhi Kings",
      mascot: "King Salmon",
      isHome: true,
      cost: 0,
      travelBadge: "🏠 HOME COURT",
      travelSub: "Ketchikan High School · Home of the Kings",
      usePhotoBackdrop: true,
      backdrop: "assets/gyms/ketchikan.jpg?v=5",
      pressure: { level: 0, label: "Home Advantage", clockPenalty: 0, buzzerPenalty: 0, bonusMult: 1.0, shake: 0.15 },
      colors: {
        primary: "#581224",
        secondary: "#f5b922",
        accent: "#faf6ef",
        outerPaint: "#581224",
        innerKey: "#e6b83a",
        keyText: "#581224",
        keyLabel: "KINGS",
        lineColor: "#faf6ef",
        woodLight: "#d79a52",
        woodMid: "#c28038",
        woodDark: "#a86927",
        wallTop: "#42271e",
        wallMid: "#7d6852",
        bleacher: "#c9a473",
        padColor: "#581224"
      },
      banners: ["GO KINGS!", "GET FIRED UP!", "TAKE IT TO THE HOOP!", "GIVE 'EM THE FIN!"],
      motif: "salmon"
    },
    {
      id: "klawock",
      city: "Klawock",
      gym: "Klawock High School",
      team: "Klawock Chieftains",
      mascot: "Chieftains",
      isHome: false,
      cost: 35,
      travelBadge: "⛴️ IFA Ferry · Clarence Strait",
      travelSub: "Inter-Island Ferry Authority to Prince of Wales Island",
      usePhotoBackdrop: true,
      backdrop: "assets/gyms/klawock.jpg?v=5",
      pressure: { level: 1, label: "Island Pressure · +10% PTS", clockPenalty: 3, buzzerPenalty: 0.15, bonusMult: 1.1, shake: 0.4 },
      colors: {
        primary: "#b91c1c",
        secondary: "#18181b",
        accent: "#f8fafc",
        outerPaint: "#18181b",
        innerKey: "#b91c1c",
        keyText: "#ffffff",
        keyLabel: "CHIEFTAINS",
        lineColor: "#ffffff",
        woodLight: "#d49854",
        woodMid: "#be7f3a",
        woodDark: "#9e6223",
        wallTop: "#241717",
        wallMid: "#5b4844",
        bleacher: "#b99262",
        padColor: "#991b1b"
      },
      banners: ["CHIEFTAINS!", "DEFEND THE ISLAND", "RED & BLACK PRIDE", "KLAWOCK HOOPS"],
      motif: "feather"
    },
    {
      id: "sitka",
      city: "Sitka",
      gym: "Sitka High School",
      team: "Sitka Wolves",
      mascot: "Wolves",
      isHome: false,
      cost: 75,
      travelBadge: "✈️ Alaska Airlines Jet to Sitka",
      travelSub: "Baranof Island · Home of the Wolves",
      usePhotoBackdrop: true,
      backdrop: "assets/gyms/sitka.jpg?v=5",
      pressure: { level: 2, label: "Loud Pack · +20% PTS", clockPenalty: 5, buzzerPenalty: 0.3, bonusMult: 1.2, shake: 0.6 },
      colors: {
        primary: "#102a5c",
        secondary: "#2563eb",
        accent: "#f8fafc",
        outerPaint: "#102a5c",
        innerKey: "#1d4ed8",
        keyText: "#ffffff",
        keyLabel: "WOLVES",
        lineColor: "#f8fafc",
        woodLight: "#d9a25e",
        woodMid: "#c28640",
        woodDark: "#a66c2a",
        wallTop: "#121f3a",
        wallMid: "#3c4f70",
        bleacher: "#c4a374",
        padColor: "#102a5c"
      },
      banners: ["SITKA WOLVES", "RUN WITH THE PACK", "DEFEND THE DEN", "BLUE & WHITE"],
      motif: "wolf"
    },
    {
      id: "petersburg",
      city: "Petersburg",
      gym: "Petersburg High School",
      team: "Petersburg Vikings",
      mascot: "Vikings",
      isHome: false,
      cost: 120,
      travelBadge: "🚢 Inside Passage to Petersburg",
      travelSub: "Mitkof Island · Home of the Vikings",
      usePhotoBackdrop: true,
      backdrop: "assets/gyms/petersburg.jpg?v=5",
      pressure: { level: 3, label: "Hostile Gym · +30% PTS", clockPenalty: 7, buzzerPenalty: 0.45, bonusMult: 1.3, shake: 0.8 },
      colors: {
        primary: "#1d4ed8",
        secondary: "#ffffff",
        accent: "#93c5fd",
        outerPaint: "#1e3a8a",
        innerKey: "#1d4ed8",
        keyText: "#ffffff",
        keyLabel: "VIKINGS",
        lineColor: "#ffffff",
        woodLight: "#dca765",
        woodMid: "#c68b44",
        woodDark: "#a86e2b",
        wallTop: "#162544",
        wallMid: "#445c85",
        bleacher: "#cba978",
        padColor: "#1d4ed8"
      },
      banners: ["PETERSBURG VIKINGS", "RAISE THE SAILS", "BLUE & WHITE", "VIKING STRONG"],
      motif: "viking"
    },
    {
      id: "juneau",
      city: "Juneau",
      gym: "George Houston Gymnasium",
      team: "Juneau-Douglas Crimson Bears",
      mascot: "Crimson Bears",
      isHome: false,
      cost: 180,
      travelBadge: "🏔️ Region V Rival Trip to Juneau",
      travelSub: "Juneau-Douglas High School · George Houston Gym",
      usePhotoBackdrop: true,
      backdrop: "assets/gyms/juneau.jpg?v=5",
      pressure: { level: 4, label: "Region V Rival · +50% PTS", clockPenalty: 10, buzzerPenalty: 0.6, bonusMult: 1.5, shake: 1.0 },
      specialLandmark: "george_houston",
      colors: {
        primary: "#991b1b",
        secondary: "#111113",
        accent: "#f8fafc",
        outerPaint: "#16161a",
        innerKey: "#991b1b",
        keyText: "#ffffff",
        keyLabel: "BEARS",
        lineColor: "#ffffff",
        woodLight: "#d5964e",
        woodMid: "#bd7c35",
        woodDark: "#9b5e1e",
        wallTop: "#2b1214",
        wallMid: "#623d39",
        bleacher: "#b98e5c",
        padColor: "#991b1b"
      },
      banners: ["CRIMSON BEARS", "REGION V RIVALS", "FEAR THE PAW", "JDHS CHAMPS"],
      motif: "bearpaw"
    }
  ];

  const KICKS = [
    {
      id: "violet-reign",
      photo: "assets/gear/shoe-violet-reign.jpg?v=5",
      name: "Violet Reign",
      cost: 0,
      tagline: "Shane's signature royal purple game kicks",
      upper: "#5b21b6",
      upperDark: "#3b0764",
      overlay: "#7c3aed",
      sole: "#ede9fe",
      airUnit: "#c4b5fd",
      laces: "#ddd6fe",
      accent: "#a855f7",
      glow: "#8b5cf6"
    },
    {
      id: "glacier-ice",
      photo: "assets/gear/shoe-glacier-ice.jpg?v=5",
      name: "Glacier Ice",
      cost: 30,
      tagline: "Icy blue, crisp white & pink court accents",
      upper: "#bae6fd",
      upperDark: "#38bdf8",
      overlay: "#ffffff",
      sole: "#f8fafc",
      airUnit: "#f472b6",
      laces: "#ffffff",
      accent: "#fb7185",
      glow: "#38bdf8"
    },
    {
      id: "kayhi-maroon",
      photo: "assets/gear/shoe-kayhi-maroon.jpg?v=5",
      name: "Kayhi Maroon PE",
      cost: 50,
      tagline: "Player Exclusive deep maroon, white & gold",
      upper: "#6b152c",
      upperDark: "#3b0916",
      overlay: "#faf6ef",
      sole: "#ffffff",
      airUnit: "#f5b922",
      laces: "#fde047",
      accent: "#f5b922",
      glow: "#eab308"
    },
    {
      id: "south-beach",
      photo: "assets/gear/shoe-south-beach.jpg?v=5",
      name: "South Beach",
      cost: 80,
      tagline: "Electric teal, hot pink & sleek obsidian",
      upper: "#14b8a6",
      upperDark: "#0f766e",
      overlay: "#18181b",
      sole: "#111827",
      airUnit: "#ec4899",
      laces: "#f43f5e",
      accent: "#ec4899",
      glow: "#2dd4bf"
    },
    {
      id: "kings-gold",
      photo: "assets/gear/shoe-kings-gold.jpg?v=5",
      name: "King's Gold",
      cost: 110,
      tagline: "Royal purple, championship gold & black",
      upper: "#4c1d95",
      upperDark: "#2e1065",
      overlay: "#f5b922",
      sole: "#18181b",
      airUnit: "#fde047",
      laces: "#f5b922",
      accent: "#facc15",
      glow: "#f59e0b"
    },
    {
      id: "bred-infrared",
      photo: "assets/gear/shoe-bred-infrared.jpg?v=5",
      name: "Bred Infrared",
      cost: 140,
      tagline: "Stealth matte black, crimson & icy sole",
      upper: "#1f2937",
      upperDark: "#09090b",
      overlay: "#dc2626",
      sole: "#bae6fd",
      airUnit: "#ef4444",
      laces: "#ef4444",
      accent: "#f87171",
      glow: "#ef4444"
    },
    {
      id: "volt-surge",
      photo: "assets/gear/shoe-volt-surge.jpg?v=5",
      name: "Volt Surge",
      cost: 175,
      tagline: "Electric neon volt & obsidian blackout",
      upper: "#a3e635",
      upperDark: "#65a30d",
      overlay: "#111827",
      sole: "#18181b",
      airUnit: "#bef264",
      laces: "#111827",
      accent: "#d9f99d",
      glow: "#84cc16"
    }
  ];

  const BOOSTS = [
    {
      id: "glacier-rush",
      photo: "assets/gear/boost-glacier-rush.jpg?v=5",
      name: "Glacier Rush Power Drink",
      type: "drink",
      cost: 15,
      effectTitle: "STEADY AIM",
      desc: "Widens the green SWISH sweet spot by +25% for the round.",
      colorMain: "#0ea5e9",
      colorDark: "#0369a1",
      colorAccent: "#bae6fd",
      badge: "+25% SWISH"
    },
    {
      id: "king-tide",
      photo: "assets/gear/boost-king-tide.jpg?v=5",
      name: "King Tide Energy Drink",
      type: "drink",
      cost: 20,
      effectTitle: "OVERTIME FUEL",
      desc: "Adds +10s in 3-Point Shootout (or +1.2s per shot in Buzzer-Beater).",
      colorMain: "#9f1239",
      colorDark: "#4c0519",
      colorAccent: "#f5b922",
      badge: "+10s / +1.2s"
    },
    {
      id: "alaskan-crunch",
      photo: "assets/gear/boost-alaskan-crunch.jpg?v=5",
      name: "Alaskan Crunch Power Bar",
      type: "bar",
      cost: 20,
      effectTitle: "INSTANT HEAT",
      desc: "Only 2 swishes in a row needed to ignite ON FIRE mode!",
      colorMain: "#d97706",
      colorDark: "#78350f",
      colorAccent: "#fde68a",
      badge: "2-SWISH FIRE"
    },
    {
      id: "honey-oat",
      photo: "assets/gear/boost-honey-oat.jpg?v=5",
      name: "Honey-Oat Clutch Bar",
      type: "bar",
      cost: 25,
      effectTitle: "SHOOTER'S ROLL",
      desc: "Forgiving soft-rim bounces + 2× King Points earned for the round!",
      colorMain: "#ca8a04",
      colorDark: "#713f12",
      colorAccent: "#fef08a",
      badge: "SOFT RIM + 2× PTS"
    }
  ];

  const RIVALS = [
    { name: "JUNEAU-DOUGLAS", short: "JDHS", jersey: "#991b1b", trim: "#ffffff", num: "24" },
    { name: "SITKA WOLVES", short: "SITKA", jersey: "#102a5c", trim: "#93c5fd", num: "14" },
    { name: "PETERSBURG", short: "PSG", jersey: "#1d4ed8", trim: "#ffffff", num: "32" },
    { name: "KLAWOCK", short: "KLW", jersey: "#b91c1c", trim: "#18181b", num: "10" },
    { name: "CRAIG PANTHERS", short: "CRAIG", jersey: "#0f766e", trim: "#facc15", num: "21" },
    { name: "THUNDER MTN", short: "TMHS", jersey: "#1e3a8a", trim: "#cbd5e1", num: "33" },
    { name: "COLONY KNIGHTS", short: "COLONY", jersey: "#14532d", trim: "#facc15", num: "15" }
  ];

  const STORAGE_KEY = "kayhi11_stahl_state_v1";

  const defaultState = {
    kingPoints: 0,
    unlockedCourts: ["ketchikan"],
    selectedCourt: "ketchikan",
    unlockedKicks: ["violet-reign"],
    equippedKick: "violet-reign",
    jerseyMode: "home",
    difficulty: "varsity", // "home" (White KINGS) | "away" (Maroon KETCHIKAN)
    boostStock: {}, // { boostId: count }
    equippedBoosts: [], // active for next round
    bestShootout: 0,
    bestBuzzer: 0,
    muted: false
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...parsed,
        unlockedCourts: Array.isArray(parsed.unlockedCourts) && parsed.unlockedCourts.length ? parsed.unlockedCourts : ["ketchikan"],
        unlockedKicks: Array.isArray(parsed.unlockedKicks) && parsed.unlockedKicks.length ? parsed.unlockedKicks : ["violet-reign"],
        boostStock: parsed.boostStock && typeof parsed.boostStock === "object" ? parsed.boostStock : {},
        equippedBoosts: Array.isArray(parsed.equippedBoosts) ? parsed.equippedBoosts : []
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }

  function resetState() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    state = structuredClone(defaultState);
    saveState();
    return state;
  }

  function getCourt(id = state.selectedCourt) {
    return COURTS.find((c) => c.id === id) || COURTS[0];
  }

  function getKick(id = state.equippedKick) {
    return KICKS.find((k) => k.id === id) || KICKS[0];
  }

  function getDifficulty(id = state.difficulty) {
    return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1];
  }

  return {
    DIFFICULTIES,
    COURTS,
    KICKS,
    BOOSTS,
    RIVALS,
    get state() { return state; },
    saveState,
    resetState,
    getCourt,
    getKick,
    getDifficulty
  };
})();
