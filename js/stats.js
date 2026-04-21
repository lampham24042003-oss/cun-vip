/* ============================================================
   CÚN VIP – js/stats.js
   Real-time stat engine, tick system, health logic
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  // Game tick: every 5 real seconds = ~1 game minute (×12 speed)
  const TICK_INTERVAL = 5000;
  let tickTimer = null;

  // ─── WEIGHT HELPERS ────────────────────────────────────────
  function getWeightStatus(breedId, weight) {
    const range = window.CunVip.BREEDS[breedId].weightRange;
    const mid   = (range.min + range.max) / 2;
    const idealLow  = range.min + (range.max - range.min) * 0.25;
    const idealHigh = range.min + (range.max - range.min) * 0.75;
    if (weight < idealLow)  return 'tooLow';
    if (weight > idealHigh) return 'tooHigh';
    return 'ideal';
  }

  function applyWeightEffects(dog) {
    const status = getWeightStatus(dog.breedId, dog.stats.weight);
    const effects = window.CunVip.WEIGHT_EFFECTS[status];
    // Small passive health/energy mod per tick (very gentle)
    dog.stats.health = clamp(dog.stats.health + effects.healthMod * 0.1, 0, 100);
    dog.stats.energy = clamp(dog.stats.energy + effects.energyMod * 0.1, 0, 100);
    return status;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ─── APPLY HEALTH PENALTIES ────────────────────────────────
  function applyHealthPenalties(dog) {
    const penalties = window.CunVip.HEALTH_PENALTIES;
    const triggered = [];
    penalties.forEach(rule => {
      if (dog.stats[rule.stat] !== undefined && dog.stats[rule.stat] < rule.below) {
        dog.stats.health = clamp(dog.stats.health + rule.penalty * 0.05, 0, 100);
        triggered.push(rule);
      }
    });
    return triggered;
  }

  // ─── AFFECTION XP ─────────────────────────────────────────
  function addAffectionXP(dog, xpAmount, breedId) {
    dog.affectionXP = (dog.affectionXP || 0) + xpAmount;
    const levels = window.CunVip.AFFECTION_LEVELS;
    let newLevel  = 0;
    for (let i = levels.length - 1; i >= 0; i--) {
      if (dog.affectionXP >= levels[i].xpRequired) {
        newLevel = levels[i].level;
        break;
      }
    }
    const leveledUp = newLevel > (dog.affectionLevel || 0);
    dog.affectionLevel = newLevel;
    return { leveledUp, newLevel, levels };
  }

  function getAffectionProgress(dog) {
    const levels = window.CunVip.AFFECTION_LEVELS;
    const current = levels[dog.affectionLevel];
    const next    = levels[Math.min(dog.affectionLevel + 1, levels.length - 1)];
    const xpCurrent = current.xpRequired;
    const xpNext    = next.xpRequired;
    const progress  = xpNext === xpCurrent ? 1 :
      (dog.affectionXP - xpCurrent) / (xpNext - xpCurrent);
    return { progress: clamp(progress, 0, 1), current, next };
  }

  // ─── STAT MODIFICATIONS (from actions) ────────────────────
  function applyFoodEffect(dog, breedId, recipe) {
    const s = dog.stats;
    s.hunger  = clamp(s.hunger      + recipe.hungerGain, 0, 100);
    s.health  = clamp(s.health      + recipe.healthGain, 0, 100);
    s.happiness = clamp(s.happiness + recipe.happinessGain, 0, 100);
    s.energy  = clamp(s.energy      + (recipe.energyGain || 0), 0, 100);

    // Weight change: calories above normal increase weight
    const calorieImpact = (recipe.calories - 300) / 1000; // baseline 300 cal
    const range = window.CunVip.BREEDS[breedId].weightRange;
    const maxGain = (range.max - range.min) * 0.02;
    s.weight = clamp(s.weight + calorieImpact * maxGain, range.min * 0.8, range.max * 1.3);

    dog.mealsToday++;
    dog.totalMeals = (dog.totalMeals || 0) + 1;
  }

  function applyPetEffect(dog, breedId, type) {
    const breed = window.CunVip.BREEDS[breedId];
    const mult  = breed.personality_fx.petMultiplier;
    const xpKey = type; // 'pet' | 'belly' | 'stroke'
    const xp    = window.CunVip.INTERACTION_XP[xpKey] || 8;

    const happinessGain = 5 * mult;
    const energyDrain   = 1;
    dog.stats.happiness = clamp(dog.stats.happiness + happinessGain, 0, 100);
    dog.stats.energy    = clamp(dog.stats.energy    - energyDrain,   0, 100);
    dog.totalInteractions = (dog.totalInteractions || 0) + 1;

    return addAffectionXP(dog, xp, breedId);
  }

  function applyPlayEffect(dog, breedId, gameName) {
    const breed = window.CunVip.BREEDS[breedId];
    const mult  = breed.personality_fx.playMultiplier;
    dog.stats.happiness  = clamp(dog.stats.happiness  + 20 * mult, 0, 100);
    dog.stats.energy     = clamp(dog.stats.energy     - 18,         0, 100);
    dog.stats.hunger     = clamp(dog.stats.hunger     - 10,         0, 100);
    dog.stats.cleanliness= clamp(dog.stats.cleanliness- 8,          0, 100);

    // Weight loss from exercise
    const range = window.CunVip.BREEDS[breedId].weightRange;
    dog.stats.weight = clamp(dog.stats.weight - 0.02, range.min * 0.8, range.max * 1.3);

    dog.totalPlaySessions = (dog.totalPlaySessions || 0) + 1;
    return addAffectionXP(dog, window.CunVip.INTERACTION_XP.play, breedId);
  }

  function applyGroomEffect(dog) {
    dog.stats.cleanliness = clamp(dog.stats.cleanliness + 40, 0, 100);
    dog.stats.happiness   = clamp(dog.stats.happiness   + 8,  0, 100);
  }

  function applySleepEffect(dog) {
    dog.stats.energy    = clamp(dog.stats.energy + 0.8, 0, 100); // Recover per tick while sleeping
    dog.stats.happiness = clamp(dog.stats.happiness - 0.2, 0, 100);
  }

  // ─── GET MOOD FROM STATS ───────────────────────────────────
  function computeMood(dog) {
    const s = dog.stats;
    if (dog.isAsleep) return 'sleeping';
    const avg = (s.happiness + s.health + s.energy) / 3;
    if (s.hunger < 20)       return 'sad';
    if (s.energy < 15)       return 'sad';
    if (avg >= 80)            return 'excited';
    if (avg >= 55)            return 'happy';
    if (avg >= 35)            return 'idle';
    return 'sad';
  }

  // ─── TICK FUNCTION ─────────────────────────────────────────
  function tick(state, onWarning) {
    Object.keys(state.dogs).forEach(breedId => {
      const dog   = state.dogs[breedId];
      const breed = window.CunVip.BREEDS[breedId];
      const rates = breed.decayRates;

      if (dog.isAsleep) {
        // Sleeping: recover energy
        applySleepEffect(dog);
        return;
      }

      // Decay stats (per tick = 5 real sec ≈ 1 game-min)
      dog.stats.hunger      = clamp(dog.stats.hunger      - rates.hunger,      0, 100);
      dog.stats.energy      = clamp(dog.stats.energy      - rates.energy,      0, 100);
      dog.stats.happiness   = clamp(dog.stats.happiness   - rates.happiness,   0, 100);
      dog.stats.cleanliness = clamp(dog.stats.cleanliness - rates.cleanliness, 0, 100);

      // Health regeneration when stats are good
      const goodStats = dog.stats.hunger > 60 && dog.stats.happiness > 60 && dog.stats.cleanliness > 60;
      if (goodStats && dog.stats.health < 100) {
        dog.stats.health = clamp(dog.stats.health + 0.05, 0, 100);
      }

      // Apply health penalties
      const penalties = applyHealthPenalties(dog);
      if (penalties.length > 0 && onWarning) {
        onWarning(breedId, dog, penalties);
      }

      // Weight effects
      applyWeightEffects(dog);

      // Update mood
      dog.mood = computeMood(dog);
    });
  }

  // ─── START/STOP ENGINE ────────────────────────────────────
  function startEngine(getState, onTick, onWarning) {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(() => {
      const state = getState();
      if (!state) return;
      tick(state, onWarning);
      if (onTick) onTick(state);
    }, TICK_INTERVAL);
    return tickTimer;
  }

  function stopEngine() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = null;
  }

  // ─── EXPORT ───────────────────────────────────────────────
  window.CunVip.Stats = {
    tick, startEngine, stopEngine,
    applyFoodEffect, applyPetEffect, applyPlayEffect,
    applyGroomEffect, applySleepEffect,
    addAffectionXP, getAffectionProgress,
    computeMood, getWeightStatus, clamp
  };

  console.log('✅ stats.js loaded');
})();
