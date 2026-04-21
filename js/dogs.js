/* ============================================================
   CÚN VIP – js/dogs.js
   Breed definitions, personalities, base stats
   ============================================================ */
(function() {
  'use strict';

  window.CunVip = window.CunVip || {};

  // ─── BREED DEFINITIONS ────────────────────────────────────
  window.CunVip.BREEDS = {
    pomeranian: {
      id: 'pomeranian',
      displayName: 'Pomeranian',
      shortName: 'Pom',
      emoji: '🐕',
      cssClass: 'dog-pom',
      color: 'pom',
      defaultName: 'Pommy',
      tagline: 'Siêu năng động & thích chú ý!',
      personality: 'hyperactive',
      baseStats: {
        health: 80,
        happiness: 90,
        hunger: 50,
        energy: 70,
        weight: 2.5,
        cleanliness: 100,
        affection: 0
      },
      weightRange: { min: 1.5, max: 4.0 },
      // How fast stats decay per game-tick (every 5s real = 1 min game time, accelerated x5)
      decayRates: {
        hunger:      1.0 / 12,   // -1 per 5 min
        energy:      1.0 / 18,   // -1 per 8 min
        happiness:   1.0 / 30,   // -1 per 15 min
        cleanliness: 1.0 / 50    // -1 per 25 min
      },
      animations: {
        idle:    'state-idle',
        happy:   'state-happy',
        excited: 'state-excited',
        eating:  'state-eating',
        sleeping:'state-sleeping',
        sad:     'state-sad'
      },
      barkLines: {
        happy: ['Gâu gâu gâu! ❤️', 'Gâu! Gâu! 🐾', 'Gâu gâu! 🌟'],
        sad:   ['Gâu... 😢', 'Gâu gâu... 🥺'],
        eat:   ['Gâu! (Ăn ngon!) 😋', 'Gâu gâu~ 🍖'],
        call:  ['Gâu gâu gâu! (Chủ gọi!) 🏃', 'Gâu! Gâu! ❤️']
      },
      // Personality modifiers
      personality_fx: {
        petMultiplier: 1.3,   // Gets more happiness from petting
        playMultiplier: 1.2,
        jealousyLevel: 'high' // Reacts strongly when other dogs petted
      },
      nameSuggestions: {
        cute:  ['Bông', 'Momo', 'Kẹo', 'Nhím', 'Bé Cam', 'Táo'],
        breed: ['Pompom', 'Fluffy', 'Pom Pom', 'Fluff', 'Oreo'],
        silly: ['Bụng Phệ', 'Chồn Bông', 'Cục Cưng', 'Cún Nhí']
      }
    },

    shiba: {
      id: 'shiba',
      displayName: 'Shiba Inu',
      shortName: 'Shiba',
      emoji: '🦊',
      cssClass: 'dog-shiba',
      color: 'shiba',
      defaultName: 'Shiba-chan',
      tagline: 'Độc lập, tò mò, đôi khi "làm ngơ"',
      personality: 'independent',
      baseStats: {
        health: 90,
        happiness: 70,
        hunger: 50,
        energy: 85,
        weight: 8.0,
        cleanliness: 100,
        affection: 0
      },
      weightRange: { min: 6.0, max: 12.0 },
      decayRates: {
        hunger:      1.0 / 12,
        energy:      1.0 / 20,
        happiness:   1.0 / 40,   // Slower – less needy
        cleanliness: 1.0 / 60
      },
      animations: {
        idle:    'state-idle',
        happy:   'state-happy',
        excited: 'state-excited',
        eating:  'state-eating',
        sleeping:'state-sleeping',
        sad:     'state-sad'
      },
      barkLines: {
        happy: ['Gâu! 🦊', 'Gâu~~ (Vui đó!) ❤️', '...Gâu. 👀'],
        sad:   ['Gâu... (Buồn.) 😤', '...'],
        eat:   ['Gâu (Ngon vừa thôi.) 🎌', 'Ừm. Gâu.'],
        call:  ['...Gâu? (Gọi tao hả?) 👀', 'Hmm. Gâu! 🦊']
      },
      personality_fx: {
        petMultiplier: 0.8,   // Less affected by petting (tsundere)
        playMultiplier: 1.4,  // Loves playing
        jealousyLevel: 'medium'
      },
      nameSuggestions: {
        cute:  ['Đậu', 'Kitsune', 'Mikan', 'Yuzu', 'Sushi'],
        breed: ['Inu-chan', 'Shibu', 'Fox', 'Akita', 'Doge'],
        silly: ['Làm Ngơ', 'Bé Lạnh', 'Cáo Con', 'Chảnh']
      }
    },

    corgi: {
      id: 'corgi',
      displayName: 'Corgi',
      shortName: 'Corgi',
      emoji: '🐩',
      cssClass: 'dog-corgi',
      color: 'corgi',
      defaultName: 'Corgi-boi',
      tagline: 'Vui vẻ, trung thành, hay lăn!',
      personality: 'loyal',
      baseStats: {
        health: 85,
        happiness: 85,
        hunger: 50,
        energy: 75,
        weight: 10.0,
        cleanliness: 100,
        affection: 0
      },
      weightRange: { min: 8.0, max: 14.0 },
      decayRates: {
        hunger:      1.0 / 10,   // Gets hungry faster (chubby boi)
        energy:      1.0 / 16,
        happiness:   1.0 / 25,
        cleanliness: 1.0 / 40
      },
      animations: {
        idle:    'state-idle',
        happy:   'state-happy',
        excited: 'state-excited',
        eating:  'state-eating',
        sleeping:'state-sleeping',
        sad:     'state-sad'
      },
      barkLines: {
        happy: ['Gâu gâu! 🐾❤️', 'GÂUUUU! 🎉', 'Gâu gâu gâu~ 💕'],
        sad:   ['Gâu... gâu... 🥺', 'Gâu... (Buồn chủ ơi) 😢'],
        eat:   ['GÂUUU! (Ăn thôi!) 🍖🎉', 'Gâu gâu! Ngon!!'],
        call:  ['GÂU! GÂU! GÂU! (Chủ ơi!!!) 🏃💨', 'GÂUUU!! ❤️']
      },
      personality_fx: {
        petMultiplier: 1.5,    // Loves attention most
        playMultiplier: 1.1,
        jealousyLevel: 'very_high'  // Rolls around to get attention
      },
      nameSuggestions: {
        cute:  ['Bánh', 'Gấu', 'Mập', 'Béo', 'Chuối', 'Xúc Xích'],
        breed: ['Shorty', 'Corgo', 'Stumpy', 'Waddle', 'Butt'],
        silly: ['Chân Ngắn', 'Bụng To', 'Cuộn Tròn', 'Lăn Đi']
      }
    }
  };

  // ─── STAT THRESHOLDS ──────────────────────────────────────
  window.CunVip.STAT_THRESHOLDS = {
    critical: 20,   // Red, danger
    low:      40,   // Orange, warning
    good:     70,   // Yellow, ok
    great:    90    // Green, excellent
  };

  // ─── HEALTH PENALTY RULES ─────────────────────────────────
  window.CunVip.HEALTH_PENALTIES = [
    { stat: 'hunger',      below: 20, penalty: -0.5, msg: '🍖 Đói quá rồi!' },
    { stat: 'energy',      below: 10, penalty: -0.3, msg: '😴 Kiệt sức rồi!' },
    { stat: 'cleanliness', below: 20, penalty: -0.4, msg: '🛁 Cần tắm gấp!' },
    { stat: 'happiness',   below: 15, penalty: -0.2, msg: '💔 Buồn quá!' }
  ];

  // ─── WEIGHT EFFECTS ───────────────────────────────────────
  window.CunVip.WEIGHT_EFFECTS = {
    tooLow: {
      healthMod: -0.3,
      energyMod: -0.2,
      label: 'Quá gầy',
      emoji: '😰'
    },
    ideal: {
      healthMod: 0.1,
      energyMod: 0.1,
      label: 'Lý tưởng',
      emoji: '✨'
    },
    tooHigh: {
      healthMod: -0.2,
      energyMod: -0.3,
      label: 'Quá béo',
      emoji: '😅'
    }
  };

  // ─── AFFECTION LEVELS (0-10) ──────────────────────────────
  window.CunVip.AFFECTION_LEVELS = [
    { level: 0,  label: 'Lạ mặt',    emoji: '😐', xpRequired: 0 },
    { level: 1,  label: 'Quen biết',  emoji: '🙂', xpRequired: 50 },
    { level: 2,  label: 'Thân thiết', emoji: '😊', xpRequired: 150 },
    { level: 3,  label: 'Bạn bè',     emoji: '😄', xpRequired: 300 },
    { level: 4,  label: 'Tin tưởng',  emoji: '🥰', xpRequired: 500 },
    { level: 5,  label: 'Gắn kết',    emoji: '❤️',  xpRequired: 750 },
    { level: 6,  label: 'Thân yêu',   emoji: '💕', xpRequired: 1050 },
    { level: 7,  label: 'Tri kỷ',     emoji: '💖', xpRequired: 1400 },
    { level: 8,  label: 'Tâm hồn đôi', emoji: '💗', xpRequired: 1800 },
    { level: 9,  label: 'Không tách rời', emoji: '💝', xpRequired: 2250 },
    { level: 10, label: 'Cún VIP! 👑', emoji: '👑', xpRequired: 2750 }
  ];

  // ─── INTERACTION XP TABLE ─────────────────────────────────
  window.CunVip.INTERACTION_XP = {
    pet:      8,
    belly:    12,
    stroke:   10,
    feed:     15,
    play:     20,
    groom:    10,
    callName: 5,
    sleep:    3
  };

  console.log('✅ dogs.js loaded');
})();
