/* ============================================================
   CÚN VIP – js/ui.js
   UI controller: render stats, modals, toasts, tabs, naming UI
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  // ─── TOAST ─────────────────────────────────────────────────
  let toastTimer = null;
  function showToast(msg, type, duration) {
    let toast = document.getElementById('game-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'game-toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.className = `toast ${type || 'info'}`;
    if (toastTimer) clearTimeout(toastTimer);
    // Force reflow for animation restart
    void toast.offsetWidth;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), duration || 2800);
  }

  // ─── OVERLAY / MODAL HELPERS ───────────────────────────────
  function openOverlay(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('visible');
    document.body.style.overflow = 'hidden';
  }
  function closeOverlay(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('visible');
    document.body.style.overflow = '';
  }
  function closeAllOverlays() {
    document.querySelectorAll('.overlay').forEach(el => {
      el.classList.remove('visible');
    });
    document.body.style.overflow = '';
  }

  // Close overlay on backdrop click
  document.addEventListener('click', e => {
    if (e.target.classList.contains('overlay')) {
      closeAllOverlays();
    }
  });

  // ─── STAT BAR RENDERER ─────────────────────────────────────
  function renderStatBar(fillEl, valueEl, value, type) {
    if (!fillEl) return;
    const pct = Math.round(Math.max(0, Math.min(100, value)));
    fillEl.style.width = pct + '%';

    // Color based on level
    const thresholds = window.CunVip.STAT_THRESHOLDS;
    fillEl.classList.remove('low-warning');
    if (pct <= thresholds.critical) {
      fillEl.classList.add('low-warning');
    }

    if (valueEl) valueEl.textContent = pct + '%';
  }

  function renderWeightBar(el, weight, breedId) {
    if (!el) return;
    const status = window.CunVip.Stats.getWeightStatus(breedId, weight);
    const effects = window.CunVip.WEIGHT_EFFECTS[status];
    el.textContent = weight.toFixed(1) + ' kg';
    el.dataset.status = status;
  }

  // ─── RENDER MINI STATS (on scene, top panel) ──────────────
  function renderMiniStats(dog, breedId) {
    const panel = document.getElementById('mini-stats-panel');
    if (!panel) return;
    const stats = dog.stats;

    const fills = {
      health:      { fillId:'fill-health',  valId:'val-health'  },
      happiness:   { fillId:'fill-happy',   valId:'val-happy'   },
      hunger:      { fillId:'fill-hunger',  valId:'val-hunger'  },
      energy:      { fillId:'fill-energy',  valId:'val-energy'  },
      cleanliness: { fillId:'fill-clean',   valId:'val-clean'   }
    };

    Object.entries(fills).forEach(([key, ids]) => {
      const fillEl = document.getElementById(ids.fillId);
      const valEl  = document.getElementById(ids.valId);
      renderStatBar(fillEl, valEl, stats[key], key);
    });
  }

  // ─── RENDER FULL STATS PANEL ──────────────────────────────
  function renderFullStats(dog, breedId, container) {
    if (!container) return;
    const s = dog.stats;
    const affProg = window.CunVip.Stats.getAffectionProgress(dog);
    const wtStatus = window.CunVip.Stats.getWeightStatus(breedId, s.weight);
    const wtEffects = window.CunVip.WEIGHT_EFFECTS[wtStatus];

    container.innerHTML = `
      <div class="stats-panel">
        ${renderStatRowHTML('health','❤️','Sức Khỏe','fill-health-full',s.health)}
        ${renderStatRowHTML('happy','😊','Tinh Thần','fill-happy-full',s.happiness)}
        ${renderStatRowHTML('hunger','🍖','No Bụng','fill-hunger-full',s.hunger)}
        ${renderStatRowHTML('energy','⚡','Năng Lượng','fill-energy-full',s.energy)}
        ${renderStatRowHTML('clean','🛁','Sạch Sẽ','fill-clean-full',s.cleanliness)}
        <div class="stat-row">
          <div class="stat-icon-wrap icon-weight">⚖️</div>
          <div class="stat-info">
            <div class="stat-label-row">
              <span class="stat-name">CÂN NẶNG</span>
              <div class="stat-weight-display">
                ${s.weight.toFixed(1)} kg
                <span class="weight-status weight-${wtStatus}">${wtEffects.emoji} ${wtEffects.label}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="affection-bar">
          <div class="affection-header">
            <span class="affection-label">AFFECTION</span>
            <span class="affection-level">${affProg.current.emoji} Level ${dog.affectionLevel} · ${affProg.current.label}</span>
          </div>
          <div style="width:100%;height:8px;background:hsla(250,20%,85%,0.5);border-radius:999px;overflow:hidden">
            <div style="width:${(affProg.progress*100).toFixed(1)}%;height:100%;background:linear-gradient(90deg,var(--accent-pink),var(--accent-lavender));border-radius:999px;transition:width 0.6s ease"></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:4px">
            <span style="font-size:10px;font-weight:700;color:var(--text-light)">${dog.affectionXP} XP</span>
            <span style="font-size:10px;font-weight:700;color:var(--text-light)">→ Level ${Math.min(dog.affectionLevel+1,10)}: ${affProg.next.xpRequired} XP</span>
          </div>
        </div>
      </div>`;
  }

  function renderStatRowHTML(type, iconEmoji, label, fillClass, value) {
    const pct = Math.round(Math.max(0, Math.min(100, value)));
    const warn = pct <= 20 ? 'low-warning' : '';
    return `
      <div class="stat-row">
        <div class="stat-icon-wrap icon-${type}">${iconEmoji}</div>
        <div class="stat-info">
          <div class="stat-label-row">
            <span class="stat-name">${label}</span>
            <span class="stat-value-text">${pct}%</span>
          </div>
          <div class="stat-bar-full">
            <div class="fill ${fillClass} ${warn}" style="width:${pct}%"></div>
          </div>
        </div>
      </div>`;
  }

  // ─── RENDER NAME TAG ──────────────────────────────────────
  function renderNameTag(dog, breedId, tagEl) {
    if (!tagEl) return;
    tagEl.innerHTML = `
      <span>${dog.name}</span>
      <span class="lvl-badge">Lv${dog.affectionLevel}</span>`;
  }

  // ─── RENDER DOG TAB ───────────────────────────────────────
  function renderDogTabs(state, activeBreedId, tabsContainer, onTabClick) {
    if (!tabsContainer) return;
    const breeds = ['pomeranian','shiba','corgi'];
    tabsContainer.innerHTML = breeds.map(id => {
      const dog   = state.dogs[id];
      const breed = window.CunVip.BREEDS[id];
      const active = id === activeBreedId ? `active-${breed.color}` : '';
      // Mood icon
      const moodIcons = { happy:'😊', excited:'🤩', sad:'😢', sleeping:'😴', eating:'😋', idle:'😐' };
      const moodIcon = moodIcons[dog.mood] || '😐';
      return `<div class="dog-tab ${active}" data-breed="${id}">
        <span class="tab-emoji">${breed.emoji}</span>
        <span>${dog.name}</span>
        <span style="font-size:14px">${moodIcon}</span>
      </div>`;
    }).join('');

    tabsContainer.querySelectorAll('.dog-tab').forEach(tab => {
      tab.addEventListener('click', () => onTabClick(tab.dataset.breed));
    });
  }

  // ─── COIN DISPLAY ─────────────────────────────────────────
  function renderCoins(coins) {
    const el = document.getElementById('coin-count');
    if (el) el.textContent = coins;
  }

  // ─── ACHIEVEMENT TOAST ─────────────────────────────────────
  function showAchievementToast(ach) {
    showToast(`🏆 ${ach.emoji} "${ach.name}" – +${ach.reward} 🪙`, 'success', 3500);
  }

  // ─── NAV ACTIVE STATE ─────────────────────────────────────
  function setActiveNav(navId) {
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.nav === navId);
    });
  }

  // ─── NAMING MODAL ─────────────────────────────────────────
  function openNamingModal(state, breedId, isFirstTime) {
    const overlay = document.getElementById('naming-overlay');
    const breed   = window.CunVip.BREEDS[breedId];
    const dog     = state.dogs[breedId];
    const cost    = window.CunVip.Naming.getRenameCost(dog);

    if (!overlay) return;

    // Fill modal
    document.getElementById('naming-dog-emoji').textContent  = breed.emoji;
    document.getElementById('naming-breed-tag').textContent  = breed.displayName;
    document.getElementById('naming-dog-name-input').value   = isFirstTime ? '' : dog.name;
    document.getElementById('naming-cost-badge').textContent = cost > 0 ? `💰 ${cost} CúnCoin` : '✨ Miễn phí';
    document.getElementById('naming-cost-badge').style.display = cost > 0 ? 'inline-flex' : 'none';

    // Suggestions
    renderNameSuggestions(breed, breedId, 'cute');

    // Char count
    updateNameCount();

    // Save button
    document.getElementById('naming-save-btn').onclick = () => {
      const newName = document.getElementById('naming-dog-name-input').value;
      window.CunVip.Naming.setName(state, breedId, newName, result => {
        if (result.ok) {
          showToast(result.msg, 'success');
          renderNameTag(dog, breedId, document.querySelector(`[data-slot="${getSlotIndex(breedId)}"] .dog-name-tag`));
          renderDogTabs(state, breedId, document.getElementById('dog-tabs'), id => {
            window.CunVip.Game && window.CunVip.Game.switchDog(id);
          });
          renderCoins(state.coins);
          closeOverlay('naming-overlay');
          // Particle celebration
          const container = document.getElementById('particle-container');
          if (container) {
            window.CunVip.Interactions.spawnParticles(container, window.innerWidth/2, window.innerHeight/3, 'levelUp', 15);
          }
        } else {
          showToast(result.msg, 'error');
          document.getElementById('naming-dog-name-input').animate([
            {transform:'translateX(-6px)'},{transform:'translateX(6px)'},
            {transform:'translateX(-4px)'},{transform:'translateX(4px)'},
            {transform:'translateX(0)'}
          ], {duration:300});
        }
      });
    };

    openOverlay('naming-overlay');

    setTimeout(() => document.getElementById('naming-dog-name-input').focus(), 400);
  }

  function renderNameSuggestions(breed, breedId, tabKey) {
    const container = document.getElementById('naming-chip-container');
    if (!container) return;
    const names = breed.nameSuggestions[tabKey] || [];
    container.innerHTML = names.map(n =>
      `<div class="name-chip">${n}</div>`
    ).join('');
    container.querySelectorAll('.name-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.getElementById('naming-dog-name-input').value = chip.textContent;
        updateNameCount();
      });
    });
  }

  function updateNameCount() {
    const input = document.getElementById('naming-dog-name-input');
    const count = document.getElementById('naming-char-count');
    if (!input || !count) return;
    const len = input.value.length;
    count.textContent = `${len}/${window.CunVip.Naming.MAX_CHARS}`;
    count.style.color = len > window.CunVip.Naming.MAX_CHARS * 0.85 ? 'var(--stat-red)' : 'var(--text-light)';
  }

  function getSlotIndex(breedId) {
    return ['pomeranian','shiba','corgi'].indexOf(breedId);
  }

  // ─── DAILY QUESTS RENDER ──────────────────────────────────
  function renderDailyQuests(state, container) {
    if (!container) return;
    const quests = window.CunVip.Achievements.getQuestProgress(state);
    container.innerHTML = quests.map(q => `
      <div class="quest-mini-card" style="opacity:${q.completed?0.6:1}">
        <div class="quest-mini-icon">${q.emoji}</div>
        <div class="quest-mini-info">
          <div class="quest-mini-title">${q.title} ${q.completed ? '✅' : ''}</div>
          <div class="quest-mini-progress">${q.current}/${q.target} − ${q.desc}</div>
        </div>
        <div class="quest-mini-reward">+${q.reward} 🪙</div>
      </div>`).join('');
  }

  // ─── ACHIEVEMENTS RENDER ───────────────────────────────────
  function renderAchievements(state, container) {
    if (!container) return;
    const achs = window.CunVip.Achievements.getAll(state);
    const groups = [
      { label:'Đã Mở Khóa 🏆', items: achs.filter(a => a.unlocked) },
      { label:'Chưa Mở 🔒',    items: achs.filter(a => !a.unlocked) }
    ];
    container.innerHTML = groups.map(g => `
      <div>
        <div style="font-size:13px;font-weight:800;color:var(--text-medium);margin:8px 0 6px;text-transform:uppercase;letter-spacing:.5px">${g.label}</div>
        ${g.items.map(a => `
          <div class="achievement-card ${a.unlocked ? 'unlocked' : 'locked'}" style="margin-bottom:8px">
            <div class="ach-icon">${a.emoji}</div>
            <div class="ach-info">
              <div class="ach-title">${a.name}</div>
              <div class="ach-desc">${a.desc}</div>
              <div class="ach-reward">+${a.reward} 🪙</div>
            </div>
            <div class="ach-check">${a.unlocked ? '✅' : '🔒'}</div>
          </div>`).join('')}
      </div>`).join('');
  }

  // ─── EXPORT ───────────────────────────────────────────────
  window.CunVip.UI = {
    showToast, openOverlay, closeOverlay, closeAllOverlays,
    renderMiniStats, renderFullStats, renderNameTag,
    renderDogTabs, renderCoins, showAchievementToast,
    setActiveNav, openNamingModal, renderNameSuggestions,
    updateNameCount, renderDailyQuests, renderAchievements
  };

  console.log('✅ ui.js loaded');
})();
