/* ============================================================
   CÚN VIP – js/achievements.js
   Achievement & Daily Quest system
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  // ─── ACHIEVEMENT DEFINITIONS ──────────────────────────────
  const ACHIEVEMENTS = [
    // Beginner
    { id:'first_feed',      emoji:'🍖', name:'Bước Đầu',          desc:'Cho chó ăn lần đầu tiên',                 reward:20,   condition: s => s.dogs.pomeranian.totalMeals > 0 || s.dogs.shiba.totalMeals > 0 || s.dogs.corgi.totalMeals > 0 },
    { id:'first_pet',       emoji:'🤚', name:'Cái Xoa Đầu Tiên',   desc:'Xoa đầu một chú chó',                     reward:10,   condition: s => Object.values(s.dogs).some(d => d.totalInteractions > 0) },
    { id:'first_play',      emoji:'🎾', name:'Chơi Đùa!',          desc:'Chơi playground lần đầu',                 reward:30,   condition: s => Object.values(s.dogs).some(d => d.totalPlaySessions > 0) },

    // Naming
    { id:'named_first',     emoji:'📛', name:'Có Tên Rồi!',        desc:'Đặt tên cho con chó đầu tiên',            reward:25,   condition: s => Object.values(s.dogs).some(d => d.nameSetByUser) },
    { id:'ten_than_thanh',  emoji:'✨', name:'Tên Thần Thánh',     desc:'Đặt tên có emoji cho cả 3 con',           reward:100,  condition: s => Object.values(s.dogs).every(d => d.nameSetByUser && /\p{Emoji}/u.test(d.name)) },
    { id:'ten_chung_gau',   emoji:'🐶', name:'Đội Quân Gâu',       desc:'Cả 3 con có chữ "gâu" trong tên',         reward:80,   condition: s => Object.values(s.dogs).every(d => d.name && d.name.includes('gâu')) },

    // Feeding
    { id:'meals_10',        emoji:'🍽️', name:'Đầu Bếp Nghiệp Dư',  desc:'Cho ăn tổng cộng 10 bữa',                 reward:30,   condition: s => Object.values(s.dogs).reduce((t,d)=>t+d.totalMeals,0) >= 10 },
    { id:'meals_100',       emoji:'👨‍🍳', name:'Master Chef Cún',    desc:'Cho ăn tổng cộng 100 bữa',                reward:150,  condition: s => Object.values(s.dogs).reduce((t,d)=>t+d.totalMeals,0) >= 100 },

    // Affection
    { id:'affection_3',     emoji:'💕', name:'Bạn Bè Rồi',         desc:'Đạt Affection Level 3 với bất kỳ chó nào', reward:50,  condition: s => Object.values(s.dogs).some(d => d.affectionLevel >= 3) },
    { id:'affection_max',   emoji:'👑', name:'Cún VIP!',            desc:'Đạt Affection Level 10 với bất kỳ chó nào',reward:500, condition: s => Object.values(s.dogs).some(d => d.affectionLevel >= 10) },
    { id:'all_affection_5', emoji:'💖', name:'Tất Cả Đều Yêu Tôi', desc:'Cả 3 con đạt Affection Level 5+',         reward:300,  condition: s => Object.values(s.dogs).every(d => d.affectionLevel >= 5) },

    // Weight
    { id:'weight_ideal',    emoji:'⚖️', name:'Cân Bằng Hoàn Hảo',  desc:'Giữ cân nặng lý tưởng cho 1 con',         reward:60,   condition: s => Object.values(s.dogs).some((d,_,arr) => { const b = arr; return window.CunVip.Stats.getWeightStatus(d.breedId,d.stats.weight)==='ideal'; }) },

    // Streak
    { id:'streak_3',        emoji:'🔥', name:'3 Ngày Liên Tiếp!',  desc:'Đăng nhập 3 ngày liên tiếp',              reward:40,   condition: s => s.streakDays >= 3 },
    { id:'streak_7',        emoji:'🌟', name:'Một Tuần Rồi!',       desc:'Đăng nhập 7 ngày liên tiếp',              reward:120,  condition: s => s.streakDays >= 7 },
    { id:'streak_30',       emoji:'🏆', name:'Trung Thành Tuyệt Đối',desc:'Đăng nhập 30 ngày liên tiếp',            reward:500,  condition: s => s.streakDays >= 30 },

    // Interactions
    { id:'interactions_50', emoji:'🤝', name:'Bạn Thân Của Cún',   desc:'Tương tác tổng cộng 50 lần',              reward:80,   condition: s => Object.values(s.dogs).reduce((t,d)=>t+d.totalInteractions,0) >= 50 },
    { id:'play_10',         emoji:'🎮', name:'Vận Động Viên Nhí',   desc:'Chơi playground 10 lần',                  reward:100,  condition: s => Object.values(s.dogs).reduce((t,d)=>t+d.totalPlaySessions,0) >= 10 },
  ];

  // ─── DAILY QUESTS POOL ─────────────────────────────────────
  const DAILY_QUEST_POOL = [
    { id:'feed_once',    emoji:'🍖', title:'Bữa Sáng Cho Cún',         desc:'Cho ít nhất 1 con ăn',           target:1,  trackKey:'mealsToday_any', reward:15 },
    { id:'feed_all',     emoji:'🍽️', title:'Bữa No Cho Cả Nhà',        desc:'Cho cả 3 con ăn hôm nay',       target:3,  trackKey:'fed_all',        reward:40 },
    { id:'pet_5',        emoji:'🤚', title:'Xoa Đầu 5 Lần',             desc:'Xoa đầu bất kỳ chó nào 5 lần', target:5,  trackKey:'pet_count',      reward:20 },
    { id:'play_once',    emoji:'🎾', title:'Giờ Vui Chơi',              desc:'Chơi playground ít nhất 1 lần', target:1,  trackKey:'play_today',     reward:30 },
    { id:'groom_one',    emoji:'🛁', title:'Tắm Cho Cún',               desc:'Tắm ít nhất 1 con',             target:1,  trackKey:'groomed_today',  reward:20 },
    { id:'call_name',    emoji:'📣', title:'Gọi Tên Cún',               desc:'Gọi tên 3 lần bất kỳ con',      target:3,  trackKey:'call_name_count',reward:15 },
    { id:'happiness_all',emoji:'💛', title:'Hạnh Phúc Cả Nhà',          desc:'Giữ Happiness >70 cả 3 con',    target:3,  trackKey:'happy_all',      reward:50 },
  ];

  function getDailyQuests(state) {
    // Deterministic quest selection based on day number (3 quests/day)
    const seed = state.totalDays || 1;
    const shuffled = [...DAILY_QUEST_POOL].sort((a,b) => {
      const h = (str) => str.split('').reduce((h,c) => h*31+c.charCodeAt(0),seed);
      return h(a.id) - h(b.id);
    });
    return shuffled.slice(0, 3);
  }

  // ─── UNLOCK / CHECK ────────────────────────────────────────
  function unlock(state, achId) {
    if (state.achievements[achId]) return false; // Already unlocked
    const ach = ACHIEVEMENTS.find(a => a.id === achId);
    if (!ach) return false;
    state.achievements[achId] = { unlockedAt: Date.now() };
    state.coins = (state.coins || 0) + ach.reward;
    return ach;
  }

  function checkAll(state) {
    const newlyUnlocked = [];
    ACHIEVEMENTS.forEach(ach => {
      if (!state.achievements[ach.id]) {
        try {
          if (ach.condition(state)) {
            const result = unlock(state, ach.id);
            if (result) newlyUnlocked.push(result);
          }
        } catch(e) { /* condition check failed, skip */ }
      }
    });
    return newlyUnlocked;
  }

  function getAll(state) {
    return ACHIEVEMENTS.map(ach => ({
      ...ach,
      unlocked: !!state.achievements[ach.id],
      unlockedAt: state.achievements[ach.id]?.unlockedAt
    }));
  }

  // ─── QUEST PROGRESS TRACKING ──────────────────────────────
  function trackQuestProgress(state, action, amount) {
    if (!state.dailyQuests.progress) state.dailyQuests.progress = {};
    const prog = state.dailyQuests.progress;
    prog[action] = (prog[action] || 0) + amount;

    // Check if quests now complete
    const quests  = getDailyQuests(state);
    const completed = state.dailyQuests.completed || [];
    quests.forEach(q => {
      if (!completed.includes(q.id)) {
        const val = prog[q.trackKey] || 0;
        if (val >= q.target) {
          completed.push(q.id);
          state.coins = (state.coins || 0) + q.reward;
          state.dailyQuests.completed = completed;
          // Return newly completed quest for notification
          if (typeof window !== 'undefined' && window._questCompletedCb) {
            window._questCompletedCb(q);
          }
        }
      }
    });
  }

  function getQuestProgress(state) {
    const quests = getDailyQuests(state);
    const prog   = state.dailyQuests.progress || {};
    const completed = state.dailyQuests.completed || [];
    return quests.map(q => ({
      ...q,
      current:   Math.min(prog[q.trackKey] || 0, q.target),
      completed: completed.includes(q.id)
    }));
  }

  // ─── EXPORT ───────────────────────────────────────────────
  window.CunVip.Achievements = {
    unlock, checkAll, getAll,
    getDailyQuests, trackQuestProgress, getQuestProgress,
    ACHIEVEMENTS
  };

  console.log('✅ achievements.js loaded');
})();
