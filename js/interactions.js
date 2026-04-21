/* ============================================================
   CÚN VIP – js/interactions.js
   Touch/click interactions, particle system, reactions
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  // ─── PARTICLE CONFIG ───────────────────────────────────────
  const PARTICLE_SETS = {
    happy:    ['❤️','💕','✨','⭐','🌟'],
    belly:    ['💕','💖','😊','🐾','❤️'],
    stroke:   ['✨','⭐','💛','🌟','💫'],
    feed:     ['🍖','❤️','😋','⭐'],
    sad:      ['💧','😢','🥺'],
    play:     ['🎾','⭐','💪','✨'],
    sleep:    ['💤','😴','🌙'],
    levelUp:  ['🎉','🌟','👑','💖','✨','🎊']
  };

  // ─── CREATE PARTICLES ──────────────────────────────────────
  function spawnParticles(container, x, y, type, count) {
    const set = PARTICLE_SETS[type] || PARTICLE_SETS.happy;
    for (let i = 0; i < (count || 6); i++) {
      const el = document.createElement('div');
      el.className = 'particle';
      el.textContent = set[Math.floor(Math.random() * set.length)];
      const angle  = (Math.random() * 2 * Math.PI);
      const dist   = 30 + Math.random() * 50;
      const px     = Math.cos(angle) * dist;
      const py     = -(Math.random() * 60 + 30);
      el.style.cssText = `left:${x}px;top:${y}px;--px:${px}px;--py:${py}px;font-size:${14+Math.random()*10}px`;
      el.style.animationDelay = `${i * 60}ms`;
      container.appendChild(el);
      setTimeout(() => el.remove(), 1600);
    }
  }

  // ─── REACTION BUBBLE ──────────────────────────────────────
  function showReactionBubble(dogEl, text) {
    // Remove existing
    const old = dogEl.querySelector('.reaction-bubble');
    if (old) old.remove();

    const bubble = document.createElement('div');
    bubble.className = 'reaction-bubble';
    bubble.textContent = text;
    dogEl.style.position = 'relative';
    dogEl.appendChild(bubble);
    setTimeout(() => bubble.remove(), 2000);
  }

  // ─── PET INTERACTION ──────────────────────────────────────
  function handlePet(state, breedId, dogEl, particleContainer, e) {
    const dog    = state.dogs[breedId];
    const breed  = window.CunVip.BREEDS[breedId];
    const mood   = dog.stats.happiness;
    const result = window.CunVip.Stats.applyPetEffect(dog, breedId, 'pet');

    // Bounding box for particle center
    const rect = dogEl.getBoundingClientRect();
    const cx   = e ? (e.clientX - particleContainer.getBoundingClientRect().left)
                   : (rect.left + rect.width / 2 - particleContainer.getBoundingClientRect().left);
    const cy   = e ? (e.clientY - particleContainer.getBoundingClientRect().top)
                   : (rect.top + rect.height / 2  - particleContainer.getBoundingClientRect().top);

    // Reaction based on mood
    let reactionText, particleType, animClass;
    if (mood < 30) {
      // Low mood – resistant
      reactionText  = breed.barkLines.sad[Math.floor(Math.random() * breed.barkLines.sad.length)];
      particleType  = 'sad';
      animClass     = 'state-sad';
    } else {
      reactionText  = breed.barkLines.happy[Math.floor(Math.random() * breed.barkLines.happy.length)];
      particleType  = 'happy';
      animClass     = 'state-happy';
    }

    spawnParticles(particleContainer, cx, cy, particleType, 8);
    showReactionBubble(dogEl, reactionText);
    setDogAnimation(dogEl, animClass, 1200);

    // Quest tracking
    window.CunVip.Achievements.trackQuestProgress(state, 'pet_count', 1);

    // Achievement check
    const newAch = window.CunVip.Achievements.checkAll(state);

    return { result, newAch };
  }

  // ─── BELLY RUB ────────────────────────────────────────────
  function handleBellyRub(state, breedId, dogEl, particleContainer) {
    const dog   = state.dogs[breedId];
    const breed = window.CunVip.BREEDS[breedId];
    window.CunVip.Stats.applyPetEffect(dog, breedId, 'belly');

    const rect = dogEl.getBoundingClientRect();
    const cont = particleContainer.getBoundingClientRect();
    const cx   = rect.left + rect.width / 2 - cont.left;
    const cy   = rect.top  + rect.height / 2 - cont.top;

    spawnParticles(particleContainer, cx, cy, 'belly', 10);
    showReactionBubble(dogEl, '💕 Dễ chịu quá~');
    setDogAnimation(dogEl, 'state-excited', 1500);

    window.CunVip.Achievements.trackQuestProgress(state, 'pet_count', 1);
    return window.CunVip.Achievements.checkAll(state);
  }

  // ─── STROKE BACK ─────────────────────────────────────────
  function handleStroke(state, breedId, dogEl, particleContainer) {
    const dog   = state.dogs[breedId];
    const breed = window.CunVip.BREEDS[breedId];
    window.CunVip.Stats.applyPetEffect(dog, breedId, 'stroke');

    const rect = dogEl.getBoundingClientRect();
    const cont = particleContainer.getBoundingClientRect();
    const cx   = rect.left + rect.width / 2 - cont.left;
    const cy   = rect.top  + rect.height / 2 - cont.top;

    spawnParticles(particleContainer, cx, cy, 'stroke', 6);
    const mood = dog.stats.happiness;
    const line = mood > 60 ? '✨ Mịn quá~' : '...hmm.';
    showReactionBubble(dogEl, line);
    setDogAnimation(dogEl, 'state-happy', 1200);

    window.CunVip.Achievements.trackQuestProgress(state, 'pet_count', 1);
    return window.CunVip.Achievements.checkAll(state);
  }

  // ─── GROOM (bath) ─────────────────────────────────────────
  function handleGroom(state, breedId, dogEl, particleContainer) {
    const dog   = state.dogs[breedId];
    window.CunVip.Stats.applyGroomEffect(dog);

    const rect = dogEl.getBoundingClientRect();
    const cont = particleContainer.getBoundingClientRect();
    const cx   = rect.left + rect.width / 2 - cont.left;
    const cy   = rect.top  + rect.height / 2 - cont.top;

    spawnParticles(particleContainer, cx, cy, 'stroke', 8);
    showReactionBubble(dogEl, '🛁 Sạch sẽ rồi! ✨');
    setDogAnimation(dogEl, 'state-happy', 1400);

    window.CunVip.Achievements.trackQuestProgress(state, 'groomed_today', 1);
    return window.CunVip.Achievements.checkAll(state);
  }

  // ─── JEALOUSY REACTIONS (other 2 dogs) ─────────────────────
  function triggerJealousy(state, activeBreedId, getAllDogEls, particleContainer) {
    const allBreeds = ['pomeranian','shiba','corgi'];
    allBreeds.filter(id => id !== activeBreedId).forEach((breedId, i) => {
      const dog    = state.dogs[breedId];
      const dogEl  = getAllDogEls()[breedId];
      if (!dogEl) return;
      const breed  = window.CunVip.BREEDS[breedId];
      const level  = breed.personality_fx.jealousyLevel;
      const delay  = 500 + i * 300;

      setTimeout(() => {
        const reactions = {
          very_high: ['🥺 Chủ ơi!', '😢 Con đây!', 'GÂU!! 🐾'],
          high:      ['😮 Không công bằng!', '🥺 Con nữa!'],
          medium:    ['...👀', 'Hmm.'],
        };
        const lines = reactions[level] || reactions.medium;
        const line  = lines[Math.floor(Math.random() * lines.length)];
        showReactionBubble(dogEl, line);

        if (level === 'very_high') {
          setDogAnimation(dogEl, 'state-excited', 800);
          const rect = dogEl.getBoundingClientRect();
          const cont = particleContainer.getBoundingClientRect();
          spawnParticles(particleContainer,
            rect.left + rect.width/2 - cont.left,
            rect.top  + rect.height/2 - cont.top,
            'sad', 3);
        }
      }, delay);
    });
  }

  // ─── ANIMATION HELPER ─────────────────────────────────────
  function setDogAnimation(dogEl, animClass, durationMs) {
    // animClass may be old 'state-*' or new 'anim-*' — normalize
    const normalized = animClass.replace('state-', 'anim-');
    const allAnims = ['anim-idle','anim-happy','anim-excited','anim-sad','anim-sleeping','anim-eating','anim-petted'];

    // Find container: either the element itself or #dog-sprite-*
    const spriteEl = dogEl.id && dogEl.id.startsWith('dog-sprite')
      ? dogEl
      : (dogEl.closest('.dog-sprite') || dogEl);

    spriteEl.classList.remove(...allAnims);
    spriteEl.classList.add(normalized);

    // Also swap frame for happy reactions
    if (normalized === 'anim-happy' || normalized === 'anim-excited' || normalized === 'anim-petted') {
      spriteEl.querySelectorAll('.sprite-frame').forEach(img => {
        img.classList.toggle('active', img.dataset.mood === 'happy');
      });
    }

    setTimeout(() => {
      spriteEl.classList.remove(normalized);
      spriteEl.classList.add('anim-idle');
      // Revert frame to idle
      spriteEl.querySelectorAll('.sprite-frame').forEach(img => {
        img.classList.toggle('active', img.dataset.mood === 'idle');
      });
    }, durationMs || 1000);
  }

  // ─── DRAG DETECTION (belly rub) ───────────────────────────
  function setupDragInteraction(dogEl, onBellyRub, onStroke) {
    let startX, startY, startTime;
    let isDragging = false;

    function onStart(e) {
      const point = e.touches ? e.touches[0] : e;
      startX = point.clientX;
      startY = point.clientY;
      startTime = Date.now();
      isDragging = false;
    }

    function onMove(e) {
      if (!startX) return;
      const point = e.touches ? e.touches[0] : e;
      const dx = point.clientX - startX;
      const dy = point.clientY - startY;
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) isDragging = true;
      e.preventDefault();
    }

    function onEnd(e) {
      if (!startX) return;
      const point = e.changedTouches ? e.changedTouches[0] : e;
      const dx = point.clientX - startX;
      const dy = point.clientY - startY;
      const distance = Math.sqrt(dx*dx + dy*dy);

      if (distance > 30) {
        // Stroke gesture
        if (onStroke) onStroke();
      } else if (isDragging) {
        // Small drag = belly rub
        if (onBellyRub) onBellyRub();
      }
      startX = startY = null;
      isDragging = false;
    }

    dogEl.addEventListener('touchstart', onStart, { passive: true });
    dogEl.addEventListener('touchmove',  onMove,  { passive: false });
    dogEl.addEventListener('touchend',   onEnd);
    dogEl.addEventListener('mousedown',  onStart);
    dogEl.addEventListener('mousemove',  onMove);
    dogEl.addEventListener('mouseup',    onEnd);
  }

  // ─── EXPORT ───────────────────────────────────────────────
  window.CunVip.Interactions = {
    spawnParticles,
    showReactionBubble,
    handlePet, handleBellyRub, handleStroke, handleGroom,
    triggerJealousy, setDogAnimation, setupDragInteraction
  };

  console.log('✅ interactions.js loaded');
})();
