/* ============================================================
   CÚN VIP – js/kitchen.js
   Food mixing, recipe engine, nutrition calculator
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  const MAX_MEALS_PER_DAY = 3;
  const MAX_BOWL_SLOTS    = 5;

  // ─── INGREDIENTS ──────────────────────────────────────────
  const INGREDIENTS = [
    { id:'beef',     emoji:'🥩', name:'Thịt Bò',    protein:40, carb:0,  fat:10, vitamin:5,  calories:250 },
    { id:'salmon',   emoji:'🐟', name:'Cá Hồi',     protein:35, carb:0,  fat:15, vitamin:10, calories:220 },
    { id:'spinach',  emoji:'🥬', name:'Rau Bina',    protein:5,  carb:10, fat:0,  vitamin:30, calories:30  },
    { id:'kibble',   emoji:'🟤', name:'Kibble',      protein:20, carb:30, fat:10, vitamin:5,  calories:180 },
    { id:'bone',     emoji:'🦴', name:'Xương Treat', protein:15, carb:5,  fat:5,  vitamin:0,  calories:90  },
    { id:'fruit',    emoji:'🍎', name:'Trái Cây',    protein:0,  carb:25, fat:0,  vitamin:20, calories:80  },
    { id:'milk',     emoji:'🥛', name:'Sữa',         protein:10, carb:15, fat:20, vitamin:10, calories:120 },
    { id:'vitamin',  emoji:'💊', name:'Vitamin',     protein:0,  carb:0,  fat:0,  vitamin:50, calories:5   },
    { id:'rice',     emoji:'🍚', name:'Cơm',         protein:5,  carb:40, fat:1,  vitamin:3,  calories:200 },
    { id:'chicken',  emoji:'🍗', name:'Gà',          protein:38, carb:0,  fat:8,  vitamin:8,  calories:215 },
    { id:'egg',      emoji:'🥚', name:'Trứng',       protein:25, carb:2,  fat:15, vitamin:12, calories:155 },
    { id:'pumpkin',  emoji:'🎃', name:'Bí Đỏ',       protein:2,  carb:18, fat:0,  vitamin:25, calories:50  }
  ];

  // ─── RECIPE DEFINITIONS ────────────────────────────────────
  const RECIPES = [
    {
      id: 'balanced_meal',
      name: 'Bữa Cân Bằng ✨',
      emoji: '🥗',
      desc: 'Ngon và đủ dinh dưỡng!',
      match: n => n.protein >= 25 && n.carb >= 10 && n.fat >= 5 && n.vitamin >= 10,
      hungerGain:    20, healthGain:   15, happinessGain: 5,   energyGain: 10, calories: 300
    },
    {
      id: 'protein_boost',
      name: 'Bữa Protein 💪',
      emoji: '🥩',
      desc: 'Nhiều đạm, tốt cho sức khoẻ!',
      match: n => n.protein >= 40 && n.carb <= 10,
      hungerGain:    15, healthGain:   20, happinessGain: 3,   energyGain: 15, calories: 280
    },
    {
      id: 'vitamin_rich',
      name: 'Bữa Vitamin 🌿',
      emoji: '💊',
      desc: 'Tăng Cleanliness và sức đề kháng!',
      match: n => n.vitamin >= 35 && n.protein <= 20,
      hungerGain:    10, healthGain:   12, happinessGain: 5,   energyGain: 5,  calories: 120,
      extraEffect: d => { d.stats.cleanliness = window.CunVip.Stats.clamp(d.stats.cleanliness + 20, 0, 100); }
    },
    {
      id: 'happy_treat',
      name: 'Treat Đặc Biệt 🎉',
      emoji: '🦴',
      desc: 'Hạnh phúc tăng vọt!',
      match: n => n.fat >= 20 && n.carb >= 20,
      hungerGain:    10, healthGain:   2,  happinessGain: 25,  energyGain: 8,  calories: 350
    },
    {
      id: 'energy_bowl',
      name: 'Nồi Năng Lượng ⚡',
      emoji: '💛',
      desc: 'Phục hồi năng lượng nhanh!',
      match: n => n.carb >= 30 && n.protein >= 20 && n.fat >= 10,
      hungerGain:    18, healthGain:   5,  happinessGain: 8,   energyGain: 25, calories: 380
    },
    {
      id: 'junk_food',
      name: 'Đồ Ăn Vặt 😅',
      emoji: '🍕',
      desc: 'Ngon nhưng hay bị béo!',
      match: n => n.fat >= 30 && n.vitamin <= 5,
      hungerGain:    18, healthGain:  -5, happinessGain:  15,  energyGain: 5,  calories: 500
    },
    {
      id: 'mystery_mix',
      name: 'Hỗn Hợp Bí Ẩn 🤔',
      emoji: '🍲',
      desc: 'Không biết ngon hay dở!',
      match: n => true, // Fallback
      hungerGain:    12, healthGain:   0,  happinessGain: 2,   energyGain: 5,  calories: 200
    }
  ];

  // ─── NUTRITION CALCULATOR ─────────────────────────────────
  function calcNutrition(ingredientIds) {
    const totals = { protein:0, carb:0, fat:0, vitamin:0, calories:0 };
    ingredientIds.forEach(id => {
      const ing = INGREDIENTS.find(i => i.id === id);
      if (!ing) return;
      totals.protein  += ing.protein;
      totals.carb     += ing.carb;
      totals.fat      += ing.fat;
      totals.vitamin  += ing.vitamin;
      totals.calories += ing.calories;
    });
    return totals;
  }

  function matchRecipe(nutrition) {
    // Find best matching recipe (first one that matches, excluding fallback)
    for (const recipe of RECIPES) {
      if (recipe.id !== 'mystery_mix' && recipe.match(nutrition)) {
        return recipe;
      }
    }
    return RECIPES.find(r => r.id === 'mystery_mix');
  }

  function cookMeal(ingredientIds) {
    const nutrition = calcNutrition(ingredientIds);
    const recipe    = matchRecipe(nutrition);
    return { recipe, nutrition };
  }

  // ─── FEED DOG ─────────────────────────────────────────────
  function feedDog(state, breedId, ingredientIds) {
    const dog = state.dogs[breedId];

    // Meal limit
    if (dog.mealsToday >= MAX_MEALS_PER_DAY) {
      return { ok: false, msg: `${dog.name} đã ăn ${MAX_MEALS_PER_DAY} bữa hôm nay rồi! 😅`, overfed: true };
    }

    if (ingredientIds.length === 0) {
      return { ok: false, msg: 'Chọn ít nhất 1 nguyên liệu nha! 🥺' };
    }

    const { recipe, nutrition } = cookMeal(ingredientIds);

    // Apply to dog
    window.CunVip.Stats.applyFoodEffect(dog, breedId, recipe);
    if (recipe.extraEffect) recipe.extraEffect(dog);

    // Affection XP
    const affResult = window.CunVip.Stats.addAffectionXP(dog, window.CunVip.INTERACTION_XP.feed, breedId);

    // Quest tracking
    window.CunVip.Achievements.trackQuestProgress(state, 'mealsToday_any', 1);
    const fedAll = Object.values(state.dogs).every(d => d.mealsToday > 0);
    if (fedAll) window.CunVip.Achievements.trackQuestProgress(state, 'fed_all', 1);

    // Achievement check
    const newAch = window.CunVip.Achievements.checkAll(state);

    return {
      ok: true,
      recipe,
      nutrition,
      affResult,
      newAch,
      msg: `${dog.name} ăn "${recipe.name}" ngon lắm! 🐾`
    };
  }

  // ─── EXPORT ───────────────────────────────────────────────
  window.CunVip.Kitchen = {
    INGREDIENTS, RECIPES,
    calcNutrition, matchRecipe, cookMeal, feedDog,
    MAX_MEALS_PER_DAY, MAX_BOWL_SLOTS
  };

  console.log('✅ kitchen.js loaded');
})();
