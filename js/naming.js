/* ============================================================
   CÚN VIP – js/naming.js
   Naming popup, suggestion system, coin deduction
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  const RENAME_COST_1 = 50;   // 2nd rename
  const RENAME_COST_2 = 100;  // 3rd+ in a month
  const MAX_CHARS = 16;
  const MIN_CHARS = 2;

  // ─── BAD WORD FILTER (light) ──────────────────────────────
  const BAD_WORDS = ['fuck','shit','ass','damn','bitch','cunt','faggot'];

  function filterName(name) {
    const lower = name.toLowerCase();
    return BAD_WORDS.some(w => lower.includes(w));
  }

  // ─── COST CALCULATOR ──────────────────────────────────────
  function getRenameCost(dog) {
    if (!dog.nameSetByUser)         return 0;   // First time = free
    const now       = Date.now();
    const thisMonth = new Date(now).getMonth();
    const renamedMonth = dog.lastRenamedAt ? new Date(dog.lastRenamedAt).getMonth() : -1;
    const renameCount  = dog.renameCount || 0;
    if (renameCount >= 3 && renamedMonth === thisMonth) return RENAME_COST_2;
    return RENAME_COST_1;
  }

  // ─── RANDOM NAME GENERATORS ────────────────────────────────
  const RANDOM_PREFIXES = ['Bé','Cún','Chú','Bé Cún','Nhóc','Bạn','Cậu'];
  const RANDOM_SUFFIXES = {
    pomeranian: ['Bông','Cam','Mơ','Trắng','Vàng','Xù','Nhỏ','Mịn'],
    shiba:      ['Nâu','Đỏ','Fox','Gâu','Sasa','Kuri','Chai','Momo'],
    corgi:      ['Mập','Béo','Tròn','Lắc','Waddle','Sausage','To','Cuộn']
  };

  function randomName(breedId) {
    const prefix = RANDOM_PREFIXES[Math.floor(Math.random() * RANDOM_PREFIXES.length)];
    const suffixes = RANDOM_SUFFIXES[breedId] || RANDOM_SUFFIXES.pomeranian;
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    // Sometimes add emoji
    const emojis = ['❤️','🐾','⭐','✨','🌟','💕','🎀','🐶'];
    const withEmoji = Math.random() > 0.5;
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    return withEmoji ? `${prefix} ${suffix} ${emoji}` : `${prefix} ${suffix}`;
  }

  // ─── AFFECTION BOOST FROM NAME ─────────────────────────────
  function getNameAffectionBoost(name) {
    let boost = 0;
    if (name.length >= 6)  boost += 3;   // Longer names
    if (/\p{Emoji}/u.test(name)) boost += 5; // Has emoji
    return boost;
  }

  // ─── SET NAME (validate + apply) ─────────────────────────
  function setName(state, breedId, newName, onResult) {
    const dog  = state.dogs[breedId];
    const name = newName.trim();

    // Validate length
    if (name.length < MIN_CHARS) {
      return onResult({ ok: false, msg: `Tên phải có ít nhất ${MIN_CHARS} ký tự nhé! 🐾` });
    }
    if (name.length > MAX_CHARS) {
      return onResult({ ok: false, msg: `Tên tối đa ${MAX_CHARS} ký tự thôi nha! 😅` });
    }
    if (filterName(name)) {
      return onResult({ ok: false, msg: `Ôi! Tên này không phù hợp rồi~ 😳` });
    }

    // Cost check
    const cost = getRenameCost(dog);
    if (cost > 0 && state.coins < cost) {
      return onResult({ ok: false, msg: `Cần ${cost} CúnCoin để đổi tên! 💰`, cost });
    }

    // Apply
    if (cost > 0) state.coins -= cost;
    if (!dog.nameSetByUser) {
      // First time naming = free + auto affection boost
      const boost = getNameAffectionBoost(name);
      if (boost > 0) {
        window.CunVip.Stats.addAffectionXP(dog, boost, breedId);
      }
    }
    dog.name         = name;
    dog.nameSetByUser = true;
    dog.renameCount  = (dog.renameCount || 0) + 1;
    dog.lastRenamedAt = Date.now();

    // Check achievements
    checkNamingAchievements(state);

    onResult({
      ok: true,
      msg: `Từ giờ gọi bé là "${name}" nha! 🐾❤️`,
      cost,
      affectionBoost: getNameAffectionBoost(name)
    });
  }

  function checkNamingAchievements(state) {
    const dogs  = Object.values(state.dogs);
    const hasEmoji = d => /\p{Emoji}/u.test(d.name);
    if (dogs.every(d => d.nameSetByUser && hasEmoji(d))) {
      window.CunVip.Achievements && window.CunVip.Achievements.unlock(state, 'ten_than_thanh');
    }
    const allGau = dogs.every(d => d.name && d.name.toLowerCase().includes('gâu'));
    if (allGau) {
      window.CunVip.Achievements && window.CunVip.Achievements.unlock(state, 'ten_chung_gau');
    }
  }

  // ─── CALL NAME (interaction) ──────────────────────────────
  function callName(state, breedId) {
    const dog  = state.dogs[breedId];
    const mood = dog.mood;
    const breed = window.CunVip.BREEDS[breedId];

    // XP for calling name
    window.CunVip.Stats.addAffectionXP(dog, window.CunVip.INTERACTION_XP.callName, breedId);

    // Happiness boost based on mood
    const happinessGain = mood === 'sad' ? 3 : 6;
    dog.stats.happiness = window.CunVip.Stats.clamp(dog.stats.happiness + happinessGain, 0, 100);

    const lines = breed.barkLines.call;
    const line  = lines[Math.floor(Math.random() * lines.length)];
    return { line, mood, dog };
  }

  // ─── EXPORT ───────────────────────────────────────────────
  window.CunVip.Naming = {
    setName, callName, randomName, getRenameCost,
    getNameAffectionBoost, MIN_CHARS, MAX_CHARS
  };

  console.log('✅ naming.js loaded');
})();
