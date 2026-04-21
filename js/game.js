/* ============================================================
   CÚN VIP – js/game.js
   Main game loop orchestrator
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  let _state        = null;
  let _activeBreed  = 'pomeranian';
  let _engineTimer  = null;
  let _saveTimer    = null;
  let _dogEls       = {};       // { breedId: domElement }
  let _particleContainer = null;

  // ─── INIT ─────────────────────────────────────────────────
  function init() {
    // Load / create save
    const { state, offlineInfo } = window.CunVip.Save.initSave();
    _state = state;

    // Grab DOM references
    _particleContainer = document.getElementById('particle-container');

    // Build dog elements
    buildDogSlots();

    // Render initial UI
    renderAll();

    // Show offline notification
    if (offlineInfo) {
      const hrs  = Math.floor(offlineInfo.gameMinutes / 60);
      const mins = Math.round(offlineInfo.gameMinutes % 60);
      const timeStr = hrs > 0 ? `${hrs}g ${mins}p` : `${mins} phút`;
      const cappedNote = offlineInfo.capped ? ' (tối đa 8h)' : '';
      window.CunVip.UI.showToast(`⏰ Offline ${timeStr}${cappedNote} – Stats đã được cập nhật!`, 'info', 4000);
    }

    // First-time naming check
    setTimeout(() => {
      const allNamed = Object.values(_state.dogs).every(d => d.nameSetByUser);
      if (!allNamed) {
        openFirstNaming();
      }
    }, 800);

    // Start stat engine
    _engineTimer = window.CunVip.Stats.startEngine(
      () => _state,
      onTick,
      onWarning
    );

    // Auto-save
    _saveTimer = window.CunVip.Save.startAutoSave(() => _state);

    // Achievement quest callback
    window._questCompletedCb = (q) => {
      window.CunVip.UI.showToast(`🎯 Quest xong: "${q.title}" +${q.reward}🪙`, 'success', 3200);
    };

    // Wire navigation
    wireNavigation();
    wireInteractions();

    console.log('🐾 Cún Vip Game initialized!');
  }

  // ─── BUILD DOG SLOTS ──────────────────────────────────────
  function buildDogSlots() {
    const breeds = ['pomeranian','shiba','corgi'];
    breeds.forEach((breedId, i) => {
      const dog   = _state.dogs[breedId];
      const breed = window.CunVip.BREEDS[breedId];
      const slot  = document.querySelector(`.dog-slot[data-slot="${i}"]`);
      if (!slot) return;

      slot.dataset.breed = breedId;

      // Name tag
      const tag = slot.querySelector('.dog-name-tag');
      if (tag) window.CunVip.UI.renderNameTag(dog, breedId, tag);

      // Dog sprite container
      _dogEls[breedId] = document.getElementById(`dog-sprite-${breedId}`);
      // Start idle animation
      if (_dogEls[breedId]) {
        _dogEls[breedId].classList.add('anim-idle');
      }
    });
  }

  // ─── RENDER ALL ───────────────────────────────────────────
  function renderAll() {
    const dog = _state.dogs[_activeBreed];
    // Mini stats panel
    window.CunVip.UI.renderMiniStats(dog, _activeBreed);
    // Dog tabs
    window.CunVip.UI.renderDogTabs(_state, _activeBreed,
      document.getElementById('dog-tabs'),
      switchDog
    );
    // Coins
    window.CunVip.UI.renderCoins(_state.coins);
    // Streak
    renderStreak();
    // Daily quests
    window.CunVip.UI.renderDailyQuests(_state, document.getElementById('quest-container'));
    // Update dog animations to match mood
    Object.keys(_state.dogs).forEach(id => updateDogMoodAnim(id));
  }

  // ─── TICK CALLBACK ─────────────────────────────────────────
  function onTick(state) {
    // Update mini stats for active dog
    window.CunVip.UI.renderMiniStats(state.dogs[_activeBreed], _activeBreed);
    // Update mood animations
    Object.keys(state.dogs).forEach(id => updateDogMoodAnim(id));
    // Save state reference
    _state = state;
  }

  function onWarning(breedId, dog, penalties) {
    // Only show warning for active dog to avoid spam
    if (breedId !== _activeBreed) return;
    const rule = penalties[0];
    window.CunVip.UI.showToast(rule.msg + ` ${dog.name} cần giúp đỡ!`, 'warning', 3000);
  }

  // ─── MOOD → SPRITE ANIMATION ────────────────────────────────────
  const MOOD_SPRITE = {
    happy:    { frame: 'happy',   anim: 'anim-happy' },
    excited:  { frame: 'happy',   anim: 'anim-excited' },
    sad:      { frame: 'sad',     anim: 'anim-sad' },
    sleeping: { frame: 'sad',     anim: 'anim-sleeping' },
    eating:   { frame: 'happy',   anim: 'anim-eating' },
    idle:     { frame: 'idle',    anim: 'anim-idle' }
  };

  function updateDogMoodAnim(breedId) {
    const spriteEl = document.getElementById(`dog-sprite-${breedId}`);
    if (!spriteEl) return;
    const dog  = _state.dogs[breedId];
    const mood = dog.mood || 'idle';
    const cfg  = MOOD_SPRITE[mood] || MOOD_SPRITE.idle;

    // Swap frame
    spriteEl.querySelectorAll('.sprite-frame').forEach(img => {
      const isTarget = img.dataset.mood === cfg.frame;
      img.classList.toggle('active', isTarget);
    });

    // Swap animation class
    const animClasses = ['anim-idle','anim-happy','anim-excited','anim-sad','anim-sleeping','anim-eating','anim-petted'];
    spriteEl.classList.remove(...animClasses);
    spriteEl.classList.add(cfg.anim);

    // Critical stat danger pulse
    const s = dog.stats;
    const isCritical = s.hunger < 15 || s.health < 20 || s.energy < 10;
    spriteEl.classList.toggle('stat-critical', isCritical);

    // Also update legacy _dogEls ref
    _dogEls[breedId] = spriteEl;
  }

  // ─── SWITCH ACTIVE DOG ────────────────────────────────────
  function switchDog(breedId) {
    _activeBreed = breedId;
    window.CunVip.UI.renderMiniStats(_state.dogs[breedId], breedId);
    window.CunVip.UI.renderDogTabs(_state, breedId, document.getElementById('dog-tabs'), switchDog);
    // Update full stats if open
    const statsContent = document.getElementById('stats-content');
    if (statsContent && !statsContent.closest('.overlay')?.classList.contains('visible') === false) {
      window.CunVip.UI.renderFullStats(_state.dogs[breedId], breedId, statsContent);
    }
    window.CunVip.UI.showToast(`Đang xem: ${_state.dogs[breedId].name} ${window.CunVip.BREEDS[breedId].emoji}`, 'info', 1500);
  }

  // ─── STREAK RENDER ─────────────────────────────────────────
  function renderStreak() {
    const el = document.getElementById('streak-count');
    if (el) el.textContent = _state.streakDays;
    // Day dots
    const dotsEl = document.getElementById('streak-days');
    if (!dotsEl) return;
    const days = ['CN','T2','T3','T4','T5','T6','T7'];
    const today = new Date().getDay();
    dotsEl.innerHTML = days.map((d, i) => {
      let cls = 'miss';
      if (i === today) cls = 'today';
      else if (_state.streakDays >= (today - i + 7) % 7 + 1) cls = 'done';
      return `<div class="streak-day ${cls}">${d}</div>`;
    }).join('');
  }

  // ─── WIRE NAVIGATION ──────────────────────────────────────
  function wireNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        const nav = item.dataset.nav;
        // Don't set active permanently – overlays handle visibility
        handleNavAction(nav);
      });
    });
  }

  function handleNavAction(nav) {
    // Close any open overlay first
    window.CunVip.UI.closeAllOverlays();
    if (nav === 'feed') {
      openFeedSheet();
    } else if (nav === 'play') {
      openPlaySheet();
    } else if (nav === 'interact') {
      openInteractSheet();
    } else if (nav === 'shop') {
      openShopSheet();
    } else if (nav === 'stats') {
      openStatsSheet();
    }
  }

  // ─── WIRE DOG INTERACTIONS ────────────────────────────────
  function wireInteractions() {
    document.querySelectorAll('.dog-slot').forEach(slot => {
      const breedId = slot.dataset.breed;
      if (!breedId) return;

      // Single tap = pet
      slot.addEventListener('click', (e) => {
        const dog = _state.dogs[breedId];
        // Switch active if different dog tapped
        if (breedId !== _activeBreed) {
          switchDog(breedId);
        }
        window.CunVip.Interactions.handlePet(
          _state, breedId,
          _dogEls[breedId] || slot,
          _particleContainer, e
        );
        // Jealousy from other dogs
        window.CunVip.Interactions.triggerJealousy(
          _state, breedId,
          () => _dogEls,
          _particleContainer
        );
        checkAndShowAchievements();
        window.CunVip.UI.renderMiniStats(_state.dogs[breedId], breedId);
        window.CunVip.Save.save(_state);
      });
    });
  }

  // ─── QUICK ACTIONS (in interact sheet) ────────────────────
  function handleQuickAction(action) {
    const dog     = _state.dogs[_activeBreed];
    const dogEl   = _dogEls[_activeBreed];
    const pc      = _particleContainer;

    if (action === 'belly') {
      window.CunVip.Interactions.handleBellyRub(_state, _activeBreed, dogEl, pc);
    } else if (action === 'stroke') {
      window.CunVip.Interactions.handleStroke(_state, _activeBreed, dogEl, pc);
    } else if (action === 'groom') {
      window.CunVip.Interactions.handleGroom(_state, _activeBreed, dogEl, pc);
      window.CunVip.Achievements.trackQuestProgress(_state, 'groomed_today', 1);
      window.CunVip.UI.showToast(`${dog.name} sạch sẽ rồi! 🛁✨`, 'success');
    } else if (action === 'sleep') {
      dog.isAsleep = !dog.isAsleep;
      window.CunVip.UI.showToast(dog.isAsleep ? `${dog.name} ngủ ngon nhé 💤` : `${dog.name} thức dậy rồi! 🌞`, 'info');
      updateDogMoodAnim(_activeBreed);
    } else if (action === 'callname') {
      const result = window.CunVip.Naming.callName(_state, _activeBreed);
      window.CunVip.Interactions.showReactionBubble(dogEl, result.line);
      window.CunVip.Interactions.spawnParticles(pc,
        dogEl.getBoundingClientRect().left + 32,
        dogEl.getBoundingClientRect().top,
        result.mood === 'sad' ? 'sad' : 'happy', 6
      );
      window.CunVip.Achievements.trackQuestProgress(_state, 'call_name_count', 1);
    }

    checkAndShowAchievements();
    window.CunVip.UI.renderMiniStats(_state.dogs[_activeBreed], _activeBreed);
  }

  // ─── FEED SHEET ───────────────────────────────────────────
  function openFeedSheet() {
    const sheet = document.getElementById('feed-overlay');
    if (!sheet) return;
    const dog = _state.dogs[_activeBreed];
    // Update feed button dog name
    const feedNameBtn = document.getElementById('feed-dog-name-btn');
    if (feedNameBtn) feedNameBtn.textContent = dog.name;
    // Render ingredient grid
    const grid = document.getElementById('ingredient-grid');
    if (grid) {
      grid.innerHTML = window.CunVip.Kitchen.INGREDIENTS.map(ing => `
        <div class="food-item" data-id="${ing.id}" onclick="CunVip.Game.toggleIngredient('${ing.id}', this)">
          <div class="food-emoji">${ing.emoji}</div>
          <div class="food-name">${ing.name}</div>
        </div>`).join('');
    }
    // Reset bowl
    resetBowl();
    // Meal counter
    const mealCounter = document.getElementById('meal-counter');
    if (mealCounter) {
      mealCounter.innerHTML = `<span class="meal-indicator">
        ${[0,1,2].map(i => `<div class="meal-dot ${i < dog.mealsToday ? 'used' : ''}">🍖</div>`).join('')}
        <span style="font-size:11px;color:var(--text-medium)">${dog.mealsToday}/3 bữa hôm nay</span>
      </span>`;
    }
    window.CunVip.UI.openOverlay('feed-overlay');
  }

  let _selectedIngredients = [];
  function toggleIngredient(ingId, el) {
    const idx = _selectedIngredients.indexOf(ingId);
    if (idx >= 0) {
      _selectedIngredients.splice(idx, 1);
      el.classList.remove('selected');
    } else {
      if (_selectedIngredients.length >= window.CunVip.Kitchen.MAX_BOWL_SLOTS) {
        window.CunVip.UI.showToast('Tối đa 5 nguyên liệu thôi nha! 🥣', 'warning');
        return;
      }
      _selectedIngredients.push(ingId);
      el.classList.add('selected');
    }
    updateBowlPreview();
  }

  function updateBowlPreview() {
    const bowl = document.getElementById('mixing-bowl');
    if (!bowl) return;
    if (_selectedIngredients.length === 0) {
      bowl.classList.remove('has-items');
      bowl.innerHTML = '<div class="bowl-placeholder">Kéo nguyên liệu vào đây 🥣</div>';
    } else {
      bowl.classList.add('has-items');
      bowl.innerHTML = _selectedIngredients.map(id => {
        const ing = window.CunVip.Kitchen.INGREDIENTS.find(i => i.id === id);
        return `<span class="bowl-ingredient" title="${ing.name}">${ing.emoji}</span>`;
      }).join('');
      // Show preview recipe
      const { recipe, nutrition } = window.CunVip.Kitchen.cookMeal(_selectedIngredients);
      const preview = document.getElementById('recipe-preview');
      if (preview) {
        preview.innerHTML = `<div class="recipe-result success">
          <span style="font-size:28px">${recipe.emoji}</span>
          <div class="recipe-info">
            <div class="recipe-name">${recipe.name}</div>
            <div class="recipe-effects">
              <span class="effect-tag" style="background:hsl(142,55%,92%);color:hsl(142,50%,30%)">+${recipe.hungerGain} No</span>
              <span class="effect-tag" style="background:hsl(340,80%,93%);color:hsl(340,60%,40%)">+${recipe.happinessGain} Vui</span>
              <span class="effect-tag" style="background:hsl(142,55%,92%);color:hsl(142,50%,30%)">+${recipe.healthGain} HP</span>
              <span class="effect-tag" style="background:hsl(210,80%,93%);color:hsl(210,60%,35%)">+${recipe.energyGain || 0} NL</span>
            </div>
            <div style="font-size:10px;color:var(--text-light);margin-top:2px">${recipe.desc}</div>
          </div>
        </div>`;
        preview.style.display = 'block';
      }
    }
  }

  function resetBowl() {
    _selectedIngredients = [];
    document.querySelectorAll('.food-item.selected').forEach(el => el.classList.remove('selected'));
    const bowl = document.getElementById('mixing-bowl');
    if (bowl) {
      bowl.classList.remove('has-items');
      bowl.innerHTML = '<div class="bowl-placeholder">Kéo nguyên liệu vào đây 🥣</div>';
    }
    const preview = document.getElementById('recipe-preview');
    if (preview) preview.style.display = 'none';
  }

  function cookAndFeed() {
    if (_selectedIngredients.length === 0) {
      window.CunVip.UI.showToast('Chọn nguyên liệu trước nha! 🥺', 'warning');
      return;
    }
    const result = window.CunVip.Kitchen.feedDog(_state, _activeBreed, _selectedIngredients);
    if (result.ok) {
      window.CunVip.UI.showToast(result.msg, 'success', 2800);
      // Dog eating animation
      const dogEl = _dogEls[_activeBreed];
      if (dogEl) {
        dogEl.className = dogEl.className.replace(/state-\w+/g, '').trim();
        dogEl.classList.add('state-eating');
        window.CunVip.Interactions.spawnParticles(
          _particleContainer,
          window.innerWidth / 2, window.innerHeight * 0.4,
          'feed', 8
        );
        setTimeout(() => {
          dogEl.classList.remove('state-eating');
          dogEl.classList.add('state-happy');
          setTimeout(() => { dogEl.classList.remove('state-happy'); dogEl.classList.add('state-idle'); }, 1500);
        }, 2000);
      }
      result.newAch.forEach(a => window.CunVip.UI.showAchievementToast(a));
      resetBowl();
      window.CunVip.UI.renderMiniStats(_state.dogs[_activeBreed], _activeBreed);
      window.CunVip.UI.renderDailyQuests(_state, document.getElementById('quest-container'));
      window.CunVip.UI.closeOverlay('feed-overlay');
      window.CunVip.Save.save(_state);
    } else {
      window.CunVip.UI.showToast(result.msg, result.overfed ? 'warning' : 'error');
      if (result.overfed) {
        // Funny overeat animation
        const dogEl = _dogEls[_activeBreed];
        if (dogEl) dogEl.animate([{transform:'rotate(-5deg)'},{transform:'rotate(5deg)'},{transform:'rotateY(0)'}], {duration:400, iterations:2});
      }
    }
  }

  // ─── PLAY SHEET ───────────────────────────────────────────
  function openPlaySheet() {
    window.CunVip.UI.openOverlay('play-overlay');
    const dog = _state.dogs[_activeBreed];
    const breed = window.CunVip.BREEDS[_activeBreed];
    // Update dog name in sheet
    const nameEl = document.getElementById('play-dog-name');
    if (nameEl) nameEl.textContent = `${dog.name} ${breed.emoji}`;
    const energyEl = document.getElementById('play-dog-energy');
    if (energyEl) energyEl.textContent = Math.round(dog.stats.energy) + '%';
  }

  function startMiniGame(gameId) {
    const container = document.getElementById('pg-game-area');
    if (!container) return;
    window.CunVip.UI.closeOverlay('play-overlay');
    window.CunVip.UI.openOverlay('minigame-overlay');
    window.CunVip.Playground.startGame(gameId, container, _state, _activeBreed, (result) => {
      setTimeout(() => {
        window.CunVip.UI.closeOverlay('minigame-overlay');
        window.CunVip.UI.renderMiniStats(_state.dogs[_activeBreed], _activeBreed);
        window.CunVip.UI.renderDailyQuests(_state, document.getElementById('quest-container'));
        window.CunVip.Save.save(_state);
      }, 1500);
    });
  }

  // ─── INTERACT SHEET ───────────────────────────────────────
  function openInteractSheet() {
    const dog   = _state.dogs[_activeBreed];
    const breed = window.CunVip.BREEDS[_activeBreed];
    const nameEl = document.getElementById('interact-dog-name');
    if (nameEl) nameEl.textContent = `${dog.name} ${breed.emoji}`;
    window.CunVip.UI.openOverlay('interact-overlay');
  }

  // ─── STATS SHEET ─────────────────────────────────────────
  function openStatsSheet() {
    const statsContent = document.getElementById('stats-content');
    window.CunVip.UI.renderFullStats(_state.dogs[_activeBreed], _activeBreed, statsContent);
    window.CunVip.UI.renderAchievements(_state, document.getElementById('achievements-content'));
    window.CunVip.UI.openOverlay('stats-overlay');
  }

  // ─── SHOP SHEET ───────────────────────────────────────────
  function openShopSheet() {
    renderShopTab('collars');
    window.CunVip.UI.openOverlay('shop-overlay');
  }

  function renderShopTab(category) {
    const container = document.getElementById('shop-grid');
    if (!container) return;
    const shopData = window.CunVip.Shop.getShopWithOwnership(_state);
    const items    = shopData[category] || [];
    const equipped = window.CunVip.Shop.getEquipped(_state, _activeBreed);

    container.innerHTML = items.map(item => {
      const isEquipped = equipped[item.category] === item.id;
      return `<div class="shop-item ${item.owned?'owned':''} ${isEquipped?'equipped':''}"
        onclick="CunVip.Game.shopAction('${item.id}', ${item.owned}, ${isEquipped})">
        ${isEquipped ? '<div class="shop-owned-badge">✅</div>' : item.owned ? '<div class="shop-owned-badge">📦</div>' : ''}
        <div class="shop-emoji">${item.emoji}</div>
        <div class="shop-name">${item.name}</div>
        ${item.owned ? `<div class="shop-price" style="background:hsl(142,55%,90%);color:hsl(142,50%,30%)">${isEquipped?'Đang Mặc':'Trang Bị'}</div>`
          : `<div class="shop-price">🪙 ${item.price}</div>`}
      </div>`;
    }).join('');

    // Active tab
    document.querySelectorAll('.shop-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === category);
    });
  }

  function shopAction(itemId, owned, isEquipped) {
    if (owned) {
      if (!isEquipped) {
        const result = window.CunVip.Shop.equipItem(_state, _activeBreed, itemId);
        window.CunVip.UI.showToast(result.msg, result.ok ? 'success' : 'error');
        renderShopTab(document.querySelector('.shop-tab.active')?.dataset.tab || 'collars');
        window.CunVip.Save.save(_state);
      }
    } else {
      const result = window.CunVip.Shop.buyItem(_state, itemId);
      window.CunVip.UI.showToast(result.msg, result.ok ? 'success' : 'error');
      window.CunVip.UI.renderCoins(_state.coins);
      renderShopTab(document.querySelector('.shop-tab.active')?.dataset.tab || 'collars');
      window.CunVip.Save.save(_state);
    }
  }

  // ─── NAMING ───────────────────────────────────────────────
  function openFirstNaming() {
    // Name the first unnamed dog
    const unnamed = Object.keys(_state.dogs).find(id => !_state.dogs[id].nameSetByUser);
    if (unnamed) window.CunVip.UI.openNamingModal(_state, unnamed, true);
  }

  function openNameEdit(breedId) {
    window.CunVip.UI.openNamingModal(_state, breedId, false);
  }

  // ─── ACHIEVEMENT CHECK ────────────────────────────────────
  function checkAndShowAchievements() {
    const newAch = window.CunVip.Achievements.checkAll(_state);
    newAch.forEach(a => window.CunVip.UI.showAchievementToast(a));
  }

  // ─── EXPOSE PUBLIC API ────────────────────────────────────
  window.CunVip.Game = {
    init, switchDog, handleQuickAction,
    toggleIngredient, cookAndFeed, resetBowl,
    startMiniGame, openNameEdit,
    shopAction, renderShopTab,
    getState: () => _state,
    getActiveBreed: () => _activeBreed
  };

  // Auto-init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  console.log('✅ game.js loaded');
})();
