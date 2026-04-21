/* ============================================================
   CÚN VIP – js/save.js
   LocalStorage save/load + offline calculation
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  const SAVE_KEY   = 'cunvip_save_v1';
  const AUTO_SAVE_INTERVAL = 30000; // 30s

  // ─── DEFAULT GAME STATE ────────────────────────────────────
  function createDefaultState() {
    const now = Date.now();
    return {
      version: 1,
      lastSave: now,
      coins: 200,
      totalDays: 1,
      streakDays: 1,
      lastLoginDate: new Date(now).toDateString(),
      dogs: {
        pomeranian: createDogState('pomeranian'),
        shiba:      createDogState('shiba'),
        corgi:      createDogState('corgi')
      },
      shop: {
        owned: ['collar_basic'],
        equipped: {
          pomeranian: { collar: 'collar_basic', accessory: null, background: 'default' },
          shiba:      { collar: 'collar_basic', accessory: null, background: 'default' },
          corgi:      { collar: 'collar_basic', accessory: null, background: 'default' }
        }
      },
      achievements: {},
      dailyQuests: {
        date: new Date(now).toDateString(),
        completed: [],
        progress: {}
      },
      settings: {
        soundEnabled: true,
        notificationsEnabled: true
      }
    };
  }

  function createDogState(breedId) {
    const breed = window.CunVip.BREEDS[breedId];
    return {
      breedId,
      name: breed.defaultName,
      nameSetByUser: false,
      renameCount: 0,
      lastRenamedAt: null,
      stats: { ...breed.baseStats },
      affectionXP: 0,
      affectionLevel: 0,
      mealsToday: 0,
      lastMealReset: new Date().toDateString(),
      totalInteractions: 0,
      totalMeals: 0,
      totalPlaySessions: 0,
      mood: 'idle',    // idle | happy | sad | excited | eating | sleeping
      isAsleep: false
    };
  }

  // ─── OFFLINE CALCULATION ───────────────────────────────────
  function applyOfflineTime(state, deltaMs) {
    // Convert ms to game-minutes (1 real second = 1 game minute when accelerated ×60)
    // But for offline we cap at 8 hours to avoid killing the dog
    const maxOfflineMs  = 8 * 60 * 60 * 1000; // 8 hours
    const cappedDeltaMs = Math.min(deltaMs, maxOfflineMs);
    const gameMinutes   = cappedDeltaMs / 60000; // real minutes offline

    Object.keys(state.dogs).forEach(breedId => {
      const dog   = state.dogs[breedId];
      const breed = window.CunVip.BREEDS[breedId];
      const rates = breed.decayRates;

      // Apply decay per real-minute offline
      dog.stats.hunger  = Math.max(0, dog.stats.hunger      - rates.hunger      * gameMinutes);
      dog.stats.energy  = Math.max(0, dog.stats.energy      - rates.energy      * gameMinutes);
      dog.stats.happiness=Math.max(0, dog.stats.happiness   - rates.happiness   * gameMinutes);
      dog.stats.cleanliness=Math.max(0,dog.stats.cleanliness- rates.cleanliness * gameMinutes);

      // Health penalties
      applyHealthPenalties(dog, gameMinutes);
    });

    return { gameMinutes, capped: deltaMs > maxOfflineMs };
  }

  function applyHealthPenalties(dog, minutes) {
    const penalties = window.CunVip.HEALTH_PENALTIES;
    penalties.forEach(rule => {
      if (dog.stats[rule.stat] < rule.below) {
        dog.stats.health = Math.max(0, dog.stats.health + rule.penalty * minutes * 0.1);
      }
    });
    dog.stats.health = Math.min(100, dog.stats.health);
  }

  // ─── SAVE ─────────────────────────────────────────────────
  function save(state) {
    state.lastSave = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch(e) {
      console.warn('Save failed:', e);
    }
  }

  // ─── LOAD ─────────────────────────────────────────────────
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch(e) {
      console.warn('Load failed:', e);
      return null;
    }
  }

  // ─── INIT (called at game start) ──────────────────────────
  function initSave() {
    let state = load();
    let offlineInfo = null;

    if (!state) {
      // Brand new game
      state = createDefaultState();
    } else {
      // Returning player – calculate offline time
      const delta = Date.now() - state.lastSave;
      if (delta > 60000) { // Only if >1 min  
        offlineInfo = applyOfflineTime(state, delta);
      }

      // Check daily login streak
      const todayStr   = new Date().toDateString();
      const lastLogin  = state.lastLoginDate;
      const yesterday  = new Date(Date.now() - 86400000).toDateString();

      if (lastLogin !== todayStr) {
        if (lastLogin === yesterday) {
          state.streakDays++;
        } else {
          state.streakDays = 1; // Reset streak
        }
        state.lastLoginDate = todayStr;
        state.totalDays++;
        // Reset daily quests
        state.dailyQuests = {
          date: todayStr,
          completed: [],
          progress: {}
        };
        // Reset meals
        Object.keys(state.dogs).forEach(id => {
          state.dogs[id].mealsToday       = 0;
          state.dogs[id].lastMealReset = todayStr;
        });
      }
    }

    // Ensure all dogs exist (in case new breed added)
    ['pomeranian','shiba','corgi'].forEach(id => {
      if (!state.dogs[id]) state.dogs[id] = createDogState(id);
    });

    save(state);
    return { state, offlineInfo };
  }

  // ─── AUTO SAVE ────────────────────────────────────────────
  function startAutoSave(getState) {
    return setInterval(() => {
      const state = getState();
      if (state) save(state);
    }, AUTO_SAVE_INTERVAL);
  }

  // ─── RESET (dev helper) ───────────────────────────────────
  function resetSave() {
    localStorage.removeItem(SAVE_KEY);
    return createDefaultState();
  }

  // ─── EXPORT ───────────────────────────────────────────────
  window.CunVip.Save = { save, load, initSave, startAutoSave, resetSave, createDogState };

  console.log('✅ save.js loaded');
})();
