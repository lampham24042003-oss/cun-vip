/* ============================================================
   CÚN VIP – js/shop.js
   Shop items, purchase logic, cosmetic system
   ============================================================ */
(function() {
  'use strict';
  window.CunVip = window.CunVip || {};

  // ─── SHOP ITEMS ────────────────────────────────────────────
  const SHOP_ITEMS = {
    collars: [
      { id:'collar_basic',   emoji:'⭕', name:'Vòng Cơ Bản',    price:0,   category:'collar' },
      { id:'collar_bow',     emoji:'🎀', name:'Nơ Đáng Yêu',    price:80,  category:'collar' },
      { id:'collar_star',    emoji:'⭐', name:'Vòng Ngôi Sao',  price:120, category:'collar' },
      { id:'collar_flower',  emoji:'🌸', name:'Vòng Hoa',        price:150, category:'collar' },
      { id:'collar_royal',   emoji:'👑', name:'Vòng Hoàng Gia', price:300, category:'collar', special:true },
      { id:'collar_seasonal',emoji:'🎄', name:'Giáng Sinh',      price:200, category:'collar', seasonal:true }
    ],
    accessories: [
      { id:'acc_glasses',  emoji:'🕶️', name:'Kính Mát',          price:100, category:'accessory' },
      { id:'acc_hat',      emoji:'🎩', name:'Mũ Lịch Sự',        price:120, category:'accessory' },
      { id:'acc_bow_head', emoji:'🎀', name:'Nơ Trên Đầu',       price:80,  category:'accessory' },
      { id:'acc_hoodie',   emoji:'👕', name:'Áo Hoodie',          price:200, category:'accessory' },
      { id:'acc_scarf',    emoji:'🧣', name:'Khăn Quàng Cổ',     price:160, category:'accessory' },
      { id:'acc_crown',    emoji:'👑', name:'Vương Miện',         price:400, category:'accessory', special:true }
    ],
    backgrounds: [
      { id:'bg_default',   emoji:'🏡', name:'Ngôi Nhà',           price:0,   category:'background' },
      { id:'bg_summer',    emoji:'🌊', name:'Mùa Hè',             price:120, category:'background' },
      { id:'bg_winter',    emoji:'❄️', name:'Mùa Đông',           price:150, category:'background' },
      { id:'bg_halloween', emoji:'🎃', name:'Halloween',          price:180, category:'background', seasonal:true },
      { id:'bg_spring',    emoji:'🌸', name:'Mùa Xuân',           price:120, category:'background' },
      { id:'bg_night',     emoji:'🌙', name:'Đêm Yên Tĩnh',       price:160, category:'background' },
      { id:'bg_cafe',      emoji:'☕', name:'Quán Cà Phê',        price:200, category:'background', special:true }
    ],
    food_packs: [
      { id:'food_premium',emoji:'✨', name:'Gói Thức Ăn Premium', price:150, category:'consumable', effect: 'unlock_premium_food' },
      { id:'food_birthday',emoji:'🎂', name:'Bánh Sinh Nhật',     price:100, category:'consumable', effect: 'instant_happiness_100' },
      { id:'meal_ticket', emoji:'🎟️', name:'Vé Ăn Thêm (×5)',    price:80,  category:'consumable', effect: 'extra_meals_5' }
    ]
  };

  const ALL_ITEMS = Object.values(SHOP_ITEMS).flat();

  // ─── PURCHASE LOGIC ────────────────────────────────────────
  function buyItem(state, itemId) {
    const item = ALL_ITEMS.find(i => i.id === itemId);
    if (!item) return { ok: false, msg: 'Không tìm thấy sản phẩm!' };

    const owned = state.shop.owned || [];
    if (owned.includes(itemId)) {
      return { ok: false, msg: `Bạn đã có "${item.name}" rồi! 😊` };
    }
    if (state.coins < item.price) {
      return { ok: false, msg: `Cần ${item.price} CúnCoin, bạn chỉ có ${state.coins}! 😅`, needMore: item.price - state.coins };
    }

    state.coins -= item.price;
    state.shop.owned.push(itemId);

    // Apply consumable effects immediately
    if (item.category === 'consumable') {
      applyConsumable(state, item);
    }

    return { ok: true, item, msg: `Mua "${item.name}" thành công! 🎉` };
  }

  function applyConsumable(state, item) {
    if (item.effect === 'instant_happiness_100') {
      Object.values(state.dogs).forEach(d => {
        d.stats.happiness = 100;
      });
    } else if (item.effect === 'extra_meals_5') {
      // Grant extra meal allowance (store as special field)
      state.extraMeals = (state.extraMeals || 0) + 5;
    }
    // Remove from owned (consumed)
    state.shop.owned = state.shop.owned.filter(id => id !== item.id);
  }

  // ─── EQUIP LOGIC ──────────────────────────────────────────
  function equipItem(state, breedId, itemId) {
    const item = ALL_ITEMS.find(i => i.id === itemId);
    if (!item) return { ok: false, msg: 'Không tìm thấy vật phẩm!' };
    if (!state.shop.owned.includes(itemId) && item.price > 0) {
      return { ok: false, msg: 'Chưa mua vật phẩm này!' };
    }

    const cat = item.category; // collar | accessory | background
    if (!state.shop.equipped[breedId]) state.shop.equipped[breedId] = {};
    state.shop.equipped[breedId][cat] = itemId;

    // Small happiness boost from new outfit
    state.dogs[breedId].stats.happiness = window.CunVip.Stats.clamp(
      state.dogs[breedId].stats.happiness + 5, 0, 100
    );

    return { ok: true, item, msg: `Đã trang bị "${item.name}" cho ${state.dogs[breedId].name}! 💕` };
  }

  function getEquipped(state, breedId) {
    return state.shop.equipped[breedId] || { collar:'collar_basic', accessory:null, background:'bg_default' };
  }

  function getShopWithOwnership(state) {
    const owned = state.shop.owned || [];
    const result = {};
    Object.entries(SHOP_ITEMS).forEach(([cat, items]) => {
      result[cat] = items.map(item => ({
        ...item,
        owned: owned.includes(item.id) || item.price === 0
      }));
    });
    return result;
  }

  // ─── EXPORT ───────────────────────────────────────────────
  window.CunVip.Shop = {
    SHOP_ITEMS, ALL_ITEMS,
    buyItem, equipItem, getEquipped, getShopWithOwnership
  };

  console.log('✅ shop.js loaded');
})();
