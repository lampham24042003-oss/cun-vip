/* ============================================================
   CÚN VIP – js/playground.js
   3 Mini-games: Fetch, Tug-of-War, Agility
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  // ─── SHARED UTILS ─────────────────────────────────────────
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  // ─── GAME 1: FETCH BALL ────────────────────────────────────
  // Player taps to throw, dog chases, game lasts 30s
  const FetchGame = {
    active: false,
    score: 0,
    timeLeft: 30,
    timer: null,
    interval: null,

    start(container, state, breedId, onComplete) {
      this.active = true;
      this.score  = 0;
      this.timeLeft = 30;
      this.render(container, breedId);

      this.interval = setInterval(() => {
        this.timeLeft--;
        const timeEl = container.querySelector('.pg-timer');
        if (timeEl) timeEl.textContent = this.timeLeft + 's';
        if (this.timeLeft <= 0) this.end(container, state, breedId, onComplete);
      }, 1000);
    },

    throw(container, breedId) {
      if (!this.active) return;
      this.score++;
      const scoreEl = container.querySelector('.pg-score');
      if (scoreEl) scoreEl.textContent = this.score;

      // Animate ball throw
      const throwArea = container.querySelector('.pg-throw-area');
      if (!throwArea) return;

      const ball = document.createElement('div');
      ball.style.cssText = `position:absolute;font-size:28px;pointer-events:none;
        animation:fetchBallFly 0.8s ease-out forwards;z-index:10`;
      ball.textContent = '🎾';
      throwArea.appendChild(ball);
      setTimeout(() => ball.remove(), 900);

      // Dog runs after ball
      const dogDisplay = container.querySelector('.pg-dog-display');
      if (dogDisplay) {
        dogDisplay.textContent = window.CunVip.BREEDS[breedId].emoji + '🏃';
        setTimeout(() => {
          dogDisplay.textContent = window.CunVip.BREEDS[breedId].emoji + '🎾✨';
        }, 600);
        setTimeout(() => {
          dogDisplay.textContent = window.CunVip.BREEDS[breedId].emoji;
        }, 1200);
      }
    },

    end(container, state, breedId, onComplete) {
      clearInterval(this.interval);
      this.active = false;
      const score = this.score;
      const bonus = Math.min(score * 5, 50);
      if (onComplete) onComplete({ game: 'fetch', score, bonus, breedId });
    },

    render(container, breedId) {
      const breed = window.CunVip.BREEDS[breedId];
      container.innerHTML = `
        <div style="text-align:center;padding:20px;display:flex;flex-direction:column;align-items:center;gap:16px">
          <div style="display:flex;justify-content:space-between;width:100%;max-width:320px">
            <div style="background:white;border-radius:999px;padding:6px 16px;font-weight:800;font-size:14px">
              🎾 <span class="pg-score">0</span> lần
            </div>
            <div style="background:white;border-radius:999px;padding:6px 16px;font-weight:800;font-size:14px;color:var(--stat-red)">
              ⏱️ <span class="pg-timer">30</span>
            </div>
          </div>
          <div class="pg-throw-area" style="width:100%;max-width:320px;height:160px;background:linear-gradient(180deg,hsl(200,70%,88%),hsl(120,50%,72%));border-radius:20px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center">
            <div class="pg-dog-display" style="font-size:48px;transition:all .3s">${breed.emoji}</div>
          </div>
          <button onclick="window.CunVip.Playground.currentGame && window.CunVip.Playground.currentGame.throw && window.CunVip.Playground.currentGame.throw(document.getElementById('pg-game-area'), '${breedId}')"
            style="background:linear-gradient(135deg,var(--accent-mint),hsl(152,55%,50%));color:white;border:none;border-radius:999px;padding:18px 48px;font-size:18px;font-weight:800;cursor:pointer;transition:transform .1s;box-shadow:0 4px 16px hsla(162,55%,50%,.35)"
            onmousedown="this.style.transform='scale(0.95)'" onmouseup="this.style.transform=''" ontouchstart="this.style.transform='scale(0.95)'" ontouchend="this.style.transform=''">
            🎾 Ném Bóng!
          </button>
          <div style="font-size:12px;color:var(--text-medium);font-weight:600">Ném càng nhiều càng tốt! Còn ${30}s</div>
        </div>`;
    }
  };

  // ─── GAME 2: TUG OF WAR ────────────────────────────────────
  const TugGame = {
    active: false,
    power: 50, // 0=dog wins, 100=player wins
    timer: null,
    interval: null,
    clickInterval: null,

    start(container, state, breedId, onComplete) {
      this.active = true;
      this.power  = 50;
      this.timeLeft = 25;
      this.render(container, breedId);

      // Dog auto-pulls every 600ms
      this.interval = setInterval(() => {
        if (!this.active) return;
        this.power = Math.max(0, this.power - 4);
        this.updateBar(container);
        this.timeLeft--;
        const timeEl = container.querySelector('.pg-timer');
        if (timeEl) timeEl.textContent = this.timeLeft + 's';
        if (this.power <= 10 || this.timeLeft <= 0) {
          this.end(container, state, breedId, onComplete, this.power > 50);
        }
        if (this.power >= 90) {
          this.end(container, state, breedId, onComplete, true);
        }
      }, 600);
    },

    pull(container) {
      if (!this.active) return;
      this.power = Math.min(100, this.power + 8);
      this.updateBar(container);
      // Visual feedback
      const btn = container.querySelector('.tug-btn');
      if (btn) btn.animate([{transform:'scale(0.9)'},{transform:'scale(1.05)'}],{duration:150});
    },

    updateBar(container) {
      const fill = container.querySelector('.tug-fill');
      const dog  = container.querySelector('.tug-dog');
      const player = container.querySelector('.tug-player');
      if (fill)   fill.style.width  = this.power + '%';
      if (dog)    dog.style.transform = `translateX(${-(100-this.power)*0.3}px)`;
      if (player) player.style.transform = `translateX(${this.power*0.3}px)`;
    },

    end(container, state, breedId, onComplete, playerWon) {
      clearInterval(this.interval);
      this.active = false;
      const bonus = playerWon ? 40 : 15;
      const msg   = playerWon ? '💪 Bạn thắng!' : '🐾 Cún thắng!';
      if (onComplete) onComplete({ game:'tug', playerWon, bonus, msg, breedId });
    },

    render(container, breedId) {
      const breed = window.CunVip.BREEDS[breedId];
      container.innerHTML = `
        <div style="text-align:center;padding:20px;display:flex;flex-direction:column;align-items:center;gap:20px">
          <div style="display:flex;justify-content:space-between;width:100%;max-width:320px">
            <div style="font-size:13px;font-weight:700;color:var(--text-medium)">🐾 Cún</div>
            <div style="background:white;border-radius:999px;padding:6px 16px;font-weight:800;font-size:14px;color:var(--stat-red)">
              ⏱️ <span class="pg-timer">25</span>
            </div>
            <div style="font-size:13px;font-weight:700;color:var(--text-medium)">👤 Bạn</div>
          </div>
          <div style="width:100%;max-width:320px;display:flex;align-items:center;gap:8px">
            <span class="tug-dog" style="font-size:32px;transition:transform .2s">${breed.emoji}</span>
            <div style="flex:1;position:relative">
              <div style="height:20px;background:hsla(250,20%,85%,0.5);border-radius:999px;overflow:hidden;border:2px solid var(--border-soft)">
                <div class="tug-fill" style="width:50%;height:100%;background:linear-gradient(90deg,var(--accent-pink),var(--accent-lavender));border-radius:999px;transition:width .2s"></div>
              </div>
              <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:18px">🪢</div>
            </div>
            <span class="tug-player" style="font-size:32px;transition:transform .2s">💪</span>
          </div>
          <button class="tug-btn"
            onclick="window.CunVip.Playground.currentGame && window.CunVip.Playground.currentGame.pull(document.getElementById('pg-game-area'))"
            style="background:linear-gradient(135deg,var(--accent-lavender),var(--accent-pink));color:white;border:none;border-radius:999px;padding:20px 52px;font-size:20px;font-weight:800;cursor:pointer;box-shadow:0 4px 20px hsla(270,60%,60%,.4)">
            💪 KÉO!
          </button>
          <div style="font-size:12px;color:var(--text-medium);font-weight:600">Nhấn nhanh để thắng cún!</div>
        </div>`;
    }
  };

  // ─── GAME 3: AGILITY COURSE ────────────────────────────────
  const AgilityGame = {
    active: false,
    obstacles: 0,
    passed: 0,
    timer: null,

    start(container, state, breedId, onComplete) {
      this.active = true;
      this.obstacles = 0;
      this.passed    = 0;
      this.timeLeft  = 20;
      this.render(container, breedId);
      this.nextObstacle(container, state, breedId, onComplete);

      this.timer = setInterval(() => {
        this.timeLeft--;
        const t = container.querySelector('.pg-timer');
        if (t) t.textContent = this.timeLeft + 's';
        if (this.timeLeft <= 0) this.end(container, state, breedId, onComplete);
      }, 1000);
    },

    nextObstacle(container, state, breedId, onComplete) {
      if (!this.active) return;
      this.obstacles++;
      const types = ['🚧','🏁','🌊','⭐','🎯'];
      const obs   = types[Math.floor(Math.random() * types.length)];
      const timing = 2000 + Math.random() * 1000;

      const obsEl = container.querySelector('.pg-obstacle');
      if (obsEl) {
        obsEl.textContent = obs;
        obsEl.style.animation = 'none';
        void obsEl.offsetWidth;
        obsEl.style.animation = `obstacleSlide ${timing/1000}s linear forwards`;
      }

      // Auto next
      setTimeout(() => {
        if (!this.active) return;
        this.nextObstacle(container, state, breedId, onComplete);
      }, timing + 300);
    },

    jump(container, breedId) {
      if (!this.active) return;
      this.passed++;
      const dogEl = container.querySelector('.pg-dog-display');
      const scoreEl = container.querySelector('.pg-score');
      if (scoreEl) scoreEl.textContent = this.passed;
      if (dogEl) {
        dogEl.animate([
          {transform:'translateY(0) scale(1)'},
          {transform:'translateY(-40px) scale(1.1)'},
          {transform:'translateY(0) scale(1)'}
        ], {duration:400, easing:'ease-out'});
      }
    },

    end(container, state, breedId, onComplete) {
      clearInterval(this.timer);
      this.active = false;
      const rate  = this.obstacles > 0 ? this.passed / this.obstacles : 0;
      const bonus = Math.round(rate * 45);
      if (onComplete) onComplete({ game:'agility', passed:this.passed, bonus, breedId });
    },

    render(container, breedId) {
      const breed = window.CunVip.BREEDS[breedId];
      container.innerHTML = `
        <style>
          @keyframes obstacleSlide {
            from { transform:translateX(110%); }
            to   { transform:translateX(-110%); }
          }
          @keyframes fetchBallFly {
            0%  { top:70%;left:50%;transform:scale(1); opacity:1; }
            100%{ top:10%;left:80%;transform:scale(0.4); opacity:0; }
          }
        </style>
        <div style="text-align:center;padding:20px;display:flex;flex-direction:column;align-items:center;gap:16px">
          <div style="display:flex;justify-content:space-between;width:100%;max-width:320px">
            <div style="background:white;border-radius:999px;padding:6px 16px;font-weight:800;font-size:14px">
              ✅ <span class="pg-score">0</span> vượt
            </div>
            <div style="background:white;border-radius:999px;padding:6px 16px;font-weight:800;font-size:14px;color:var(--stat-red)">
              ⏱️ <span class="pg-timer">20</span>
            </div>
          </div>
          <div style="width:100%;max-width:320px;height:130px;background:linear-gradient(180deg,hsl(200,70%,88%),hsl(116,42%,68%));border-radius:20px;position:relative;overflow:hidden;display:flex;align-items:flex-end;padding:10px">
            <div class="pg-dog-display" style="font-size:44px;z-index:5">${breed.emoji}</div>
            <div class="pg-obstacle" style="position:absolute;right:0;bottom:10px;font-size:36px">🚧</div>
          </div>
          <button onclick="window.CunVip.Playground.currentGame && window.CunVip.Playground.currentGame.jump && window.CunVip.Playground.currentGame.jump(document.getElementById('pg-game-area'), '${breedId}')"
            style="background:linear-gradient(135deg,var(--corgi-primary),var(--pom-primary));color:white;border:none;border-radius:999px;padding:18px 48px;font-size:18px;font-weight:800;cursor:pointer;box-shadow:0 4px 16px hsla(35,90%,60%,.4)">
            🦘 NHẢY!
          </button>
          <div style="font-size:12px;color:var(--text-medium);font-weight:600">Nhấn đúng lúc khi chướng ngại đến!</div>
        </div>`;
    }
  };

  // ─── PLAYGROUND CONTROLLER ────────────────────────────────
  const Playground = {
    currentGame: null,
    currentBreedId: null,

    startGame(gameId, container, state, breedId, onComplete) {
      this.currentBreedId = breedId;
      const dog = state.dogs[breedId];

      if (dog.stats.energy < 15) {
        window.CunVip.UI.showToast(`${dog.name} mệt quá chưa chơi được! 😴`, 'warning');
        return;
      }

      const wrapper = (result) => {
        // Apply effects to dog
        window.CunVip.Stats.applyPlayEffect(dog, breedId, result.game);
        // Award bonus coins
        state.coins = (state.coins || 0) + (result.bonus || 0);
        // Quest tracking
        window.CunVip.Achievements.trackQuestProgress(state, 'play_today', 1);
        // Achievement check
        const newAch = window.CunVip.Achievements.checkAll(state);
        newAch.forEach(a => window.CunVip.UI.showAchievementToast(a));
        // Callback
        if (onComplete) onComplete(result);
        // Show result
        window.CunVip.UI.showToast(`🎮 ${result.msg || 'Trò chơi kết thúc!'} +${result.bonus}🪙`, 'success', 3000);
        window.CunVip.UI.renderCoins(state.coins);
      };

      if (gameId === 'fetch') {
        this.currentGame = Object.create(FetchGame);
        Object.assign(this.currentGame, FetchGame);
        this.currentGame.start(container, state, breedId, wrapper);
      } else if (gameId === 'tug') {
        this.currentGame = Object.create(TugGame);
        Object.assign(this.currentGame, TugGame);
        this.currentGame.start(container, state, breedId, wrapper);
      } else if (gameId === 'agility') {
        this.currentGame = Object.create(AgilityGame);
        Object.assign(this.currentGame, AgilityGame);
        this.currentGame.start(container, state, breedId, wrapper);
      }
    },

    stopCurrentGame() {
      if (this.currentGame) {
        this.currentGame.active = false;
        clearInterval(this.currentGame.interval);
        clearInterval(this.currentGame.timer);
        this.currentGame = null;
      }
    }
  };

  window.CunVip.Playground = Playground;
  console.log('✅ playground.js loaded');
})();
