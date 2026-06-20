/* =========================================================
   EMBER & VINE — app logic
   Sections: data, utils, menu+cart, booking floorplan,
             form validation, remembered details (localStorage), misc UI
   ========================================================= */
(function(){
  'use strict';

  /* ---------------------------------------------------------
     DATA
  --------------------------------------------------------- */
  const MENU = [
    { id:'m1', name:'Charred Padron Peppers', price:280, category:'starters', desc:'Blistered over the open flame, flaked sea salt, smoked lime.', tags:['Vegetarian','Spicy'] },
    { id:'m2', name:'Burrata & Fig Leaf Oil', price:420, category:'starters', desc:'Whole burrata, vine tomatoes, fig leaf oil, toasted sourdough.', tags:['Vegetarian'] },
    { id:'m3', name:'Smoked Beet Tartare', price:340, category:'starters', desc:'Wood-roasted beets, capers, rye crisp, horseradish cream.', tags:['Vegetarian'] },
    { id:'m4', name:'Whole Wood-fired Trout', price:780, category:'mains', desc:'River trout stuffed with herbs, charred lemon, brown butter.', tags:['Gluten-free'] },
    { id:'m5', name:'Embered Lamb Shoulder', price:980, category:'mains', desc:'Six-hour fire roast, pomegranate molasses, charred onion.', tags:['Signature'] },
    { id:'m6', name:'Vine-smoked Chicken', price:680, category:'mains', desc:'Spatchcocked over grapevine cuttings, salsa verde.', tags:['Gluten-free'] },
    { id:'m7', name:'Roasted Cauliflower Steak', price:560, category:'vegetarian', desc:'Whole-fired cauliflower, tahini, pickled chilli, dukkah.', tags:['Vegetarian','Vegan'] },
    { id:'m8', name:'Charcoal Mushroom Risotto', price:520, category:'vegetarian', desc:'Wild mushrooms, smoked stock, aged parmesan.', tags:['Vegetarian'] },
    { id:'m9', name:'Fire-blistered Aubergine', price:480, category:'vegetarian', desc:'Miso glaze, sesame, spring onion, chilli oil.', tags:['Vegetarian','Vegan','Spicy'] },
    { id:'m10', name:'Smoked Dark Chocolate Tart', price:340, category:'dessert', desc:'Bittersweet ganache, embered salt, crème fraîche.', tags:['Vegetarian'] },
    { id:'m11', name:'Grilled Stone Fruit', price:300, category:'dessert', desc:'Seasonal stone fruit, honeycomb, basil, mascarpone.', tags:['Vegetarian','Gluten-free'] },
    { id:'m12', name:'House Negroni', price:420, category:'drinks', desc:'Barrel-rested, orange oil, single block ice.', tags:['Alcohol'] },
    { id:'m13', name:'Smoked Old Fashioned', price:460, category:'drinks', desc:'Applewood smoke, bitters, charred orange.', tags:['Alcohol'] },
    { id:'m14', name:'Charred Citrus Soda', price:220, category:'drinks', desc:'Grilled citrus, soda, rosemary, honey.', tags:['Non-alcoholic'] },
  ];

  const TABLES = [
    { id:'T1', cap:2, x:8,  y:14, w:64, h:64 },
    { id:'T2', cap:2, x:8,  y:46, w:64, h:64 },
    { id:'T3', cap:4, x:24, y:14, w:80, h:80 },
    { id:'T4', cap:4, x:24, y:50, w:80, h:80 },
    { id:'T5', cap:4, x:44, y:14, w:80, h:80 },
    { id:'T6', cap:6, x:44, y:50, w:96, h:96 },
    { id:'T7', cap:6, x:66, y:14, w:96, h:96 },
    { id:'T8', cap:8, x:66, y:54, w:110, h:110 },
    { id:'T9', cap:2, x:88, y:14, w:64, h:64 },
  ];

  const STORAGE = {
    cart: 'ev_cart_v1',
    bookings: 'ev_bookings_v1',
    contact: 'ev_contact_v1'
  };

  /* ---------------------------------------------------------
     UTILS
  --------------------------------------------------------- */
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const formatRupee = n => '₹' + n.toLocaleString('en-IN');

  function debounce(fn, delay){
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  }

  function loadJSON(key, fallback){
    try{
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    }catch(e){ return fallback; }
  }
  function saveJSON(key, value){
    try{ localStorage.setItem(key, JSON.stringify(value)); }
    catch(e){ /* storage unavailable — fail silently, app still works in-memory */ }
  }

  let toastTimer;
  function showToast(message){
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
  }

  /* ---------------------------------------------------------
     STATE
  --------------------------------------------------------- */
  let cart = loadJSON(STORAGE.cart, {});         // { dishId: qty }
  let bookings = loadJSON(STORAGE.bookings, {}); // { "date|time": [tableId, ...] }
  let activeCategory = 'all';
  let searchTerm = '';
  let selectedTable = null;

  /* ---------------------------------------------------------
     NAV
  --------------------------------------------------------- */
  const navToggle = $('#navToggle');
  const navMenu = $('#navMenu');
  navToggle.addEventListener('click', () => {
    const open = navMenu.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  $$('#navMenu a').forEach(a => a.addEventListener('click', () => {
    navMenu.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  }));

  /* ---------------------------------------------------------
     MENU RENDER + FILTER + SEARCH
  --------------------------------------------------------- */
  const menuGrid = $('#menuGrid');
  const menuEmpty = $('#menuEmpty');

  function dishCardHTML(dish){
    const qty = cart[dish.id] || 0;
    return `
      <article class="dish" data-id="${dish.id}">
        <div class="dish__top">
          <h3 class="dish__name">${dish.name}</h3>
          <span class="dish__price">${formatRupee(dish.price)}</span>
        </div>
        <p class="dish__desc">${dish.desc}</p>
        <div class="dish__tags">${dish.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
        <div class="dish__bottom">
          ${qty > 0
            ? `<div class="qty">
                 <button type="button" class="qty-minus" aria-label="Decrease quantity">−</button>
                 <span>${qty}</span>
                 <button type="button" class="qty-plus" aria-label="Increase quantity">+</button>
               </div>`
            : `<button type="button" class="dish__add">Add to order</button>`
          }
        </div>
      </article>`;
  }

  function renderMenu(){
    const filtered = MENU.filter(d => {
      const inCategory = activeCategory === 'all' || d.category === activeCategory;
      const inSearch = !searchTerm || d.name.toLowerCase().includes(searchTerm) || d.desc.toLowerCase().includes(searchTerm);
      return inCategory && inSearch;
    });
    menuGrid.innerHTML = filtered.map(dishCardHTML).join('');
    menuEmpty.hidden = filtered.length !== 0;
  }

  menuGrid.addEventListener('click', e => {
    const card = e.target.closest('.dish');
    if(!card) return;
    const id = card.dataset.id;

    if(e.target.classList.contains('dish__add')){
      cart[id] = 1;
    } else if(e.target.classList.contains('qty-plus')){
      cart[id] = (cart[id] || 0) + 1;
    } else if(e.target.classList.contains('qty-minus')){
      cart[id] = (cart[id] || 0) - 1;
      if(cart[id] <= 0) delete cart[id];
    } else {
      return;
    }
    saveJSON(STORAGE.cart, cart);
    renderMenu();
    renderCart();
  });

  $('#categoryChips').addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if(!chip) return;
    $$('.chip').forEach(c => c.classList.remove('is-active'));
    chip.classList.add('is-active');
    activeCategory = chip.dataset.category;
    renderMenu();
  });

  $('#menuSearch').addEventListener('input', debounce(e => {
    searchTerm = e.target.value.trim().toLowerCase();
    renderMenu();
  }, 220));

  /* ---------------------------------------------------------
     CART DRAWER
  --------------------------------------------------------- */
  const cartDrawer = $('#cartDrawer');
  const cartScrim = $('#cartScrim');
  const cartBody = $('#cartBody');
  const cartTotalEl = $('#cartTotal');
  const navCartCount = $('#navCartCount');
  const fabCartCount = $('#fabCartCount');
  const cartCheckout = $('#cartCheckout');

  function cartLineHTML(dish, qty){
    return `
      <div class="cart-line" data-id="${dish.id}">
        <div>
          <p class="cart-line__name">${dish.name}</p>
          <p class="cart-line__meta">${qty} × ${formatRupee(dish.price)}</p>
          <button type="button" class="cart-line__remove">Remove</button>
        </div>
        <p class="cart-line__meta">${formatRupee(qty * dish.price)}</p>
      </div>`;
  }

  function renderCart(){
    const ids = Object.keys(cart);
    let total = 0;
    let count = 0;

    if(ids.length === 0){
      cartBody.innerHTML = `<p class="cart__empty" id="cartEmptyMsg">Your order is empty. Add a dish from the menu to start a pre-order.</p>`;
    } else {
      cartBody.innerHTML = ids.map(id => {
        const dish = MENU.find(d => d.id === id);
        const qty = cart[id];
        total += dish.price * qty;
        count += qty;
        return cartLineHTML(dish, qty);
      }).join('');
    }

    cartTotalEl.textContent = formatRupee(total);
    navCartCount.textContent = count;
    fabCartCount.textContent = count;
    cartCheckout.disabled = count === 0;
  }

  cartBody.addEventListener('click', e => {
    if(!e.target.classList.contains('cart-line__remove')) return;
    const line = e.target.closest('.cart-line');
    delete cart[line.dataset.id];
    saveJSON(STORAGE.cart, cart);
    renderCart();
    renderMenu();
  });

  function openCart(){
    cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartScrim.hidden = false;
  }
  function closeCart(){
    cartDrawer.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartScrim.hidden = true;
  }
  $('#cartFab').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  cartScrim.addEventListener('click', closeCart);
  cartCheckout.addEventListener('click', () => {
    closeCart();
    document.getElementById('booking').scrollIntoView({ behavior:'smooth' });
    showToast('Order ready — confirm your table below to attach it.');
  });

  /* ---------------------------------------------------------
     BOOKING — FLOOR PLAN
  --------------------------------------------------------- */
  const floorplan = $('#floorplan');
  const resDate = $('#resDate');
  const resTime = $('#resTime');
  const resGuests = $('#resGuests');
  const selectedTableInfo = $('#selectedTableInfo');
  const selectedTableText = $('#selectedTableText');

  // restrict date input to today..+60 days
  (function setDateBounds(){
    const today = new Date();
    const max = new Date();
    max.setDate(today.getDate() + 60);
    resDate.min = today.toISOString().split('T')[0];
    resDate.max = max.toISOString().split('T')[0];
  })();

  function bookingKey(date, time){ return `${date}|${time}`; }

  function getBookedTablesFor(date, time){
    if(!date || !time) return [];
    return bookings[bookingKey(date, time)] || [];
  }

  function renderFloorplan(){
    const date = resDate.value;
    const time = resTime.value;
    const guests = parseInt(resGuests.value, 10) || 0;
    const bookedIds = getBookedTablesFor(date, time);

    floorplan.innerHTML = TABLES.map(t => {
      const isBooked = bookedIds.includes(t.id);
      const isSelected = selectedTable === t.id;
      const fitsParty = guests === 0 || (guests <= t.cap && guests > t.cap - 4);
      const classes = ['table-seat'];
      if(isBooked) classes.push('is-booked');
      if(isSelected) classes.push('is-selected');
      if(!isBooked && guests > 0 && t.cap < guests) classes.push('is-unfit');
      return `
        <button type="button" class="${classes.join(' ')}"
          style="left:${t.x}%; top:${t.y}%; width:${t.w}px; height:${t.h}px;"
          data-id="${t.id}" data-cap="${t.cap}"
          ${isBooked ? 'disabled aria-disabled="true"' : ''}
          aria-pressed="${isSelected}"
          title="Table ${t.id.replace('T','')} · seats ${t.cap}">
          ${t.id}
          <span class="cap">seats ${t.cap}</span>
        </button>`;
    }).join('');
  }

  floorplan.addEventListener('click', e => {
    const btn = e.target.closest('.table-seat');
    if(!btn || btn.disabled) return;
    selectedTable = btn.dataset.id === selectedTable ? null : btn.dataset.id;
    renderFloorplan();
    updateSelectedTableInfo();
  });

  function updateSelectedTableInfo(){
    if(selectedTable){
      const t = TABLES.find(x => x.id === selectedTable);
      selectedTableText.textContent = `Table ${selectedTable.replace('T','')} selected — seats up to ${t.cap} guests.`;
      selectedTableInfo.classList.add('is-active');
    } else {
      selectedTableText.textContent = 'No table selected yet — pick one from the floor plan.';
      selectedTableInfo.classList.remove('is-active');
    }
  }

  [resDate, resTime, resGuests].forEach(el => {
    el.addEventListener('change', () => {
      selectedTable = null;
      updateSelectedTableInfo();
      renderFloorplan();
    });
  });

  /* ---------------------------------------------------------
     BOOKING — FORM VALIDATION
  --------------------------------------------------------- */
  const bookingForm = $('#bookingForm');
  const validators = {
    resName: v => v.trim().length >= 2 || 'Enter the name the table should be under.',
    resEmail: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email address.',
    resPhone: v => /^[0-9+\-\s]{7,15}$/.test(v) || 'Enter a valid phone number (7–15 digits).',
    resGuests: v => (v >= 1 && v <= 8) || 'Parties of 1–8 can book online — call us for larger groups.',
    resDate: v => !!v || 'Pick a date for your visit.',
    resTime: v => !!v || 'Pick a service time.',
  };

  function validateField(field){
    const rule = validators[field.name];
    if(!rule) return true;
    const result = rule(field.value);
    const errorEl = $(`[data-error-for="${field.name}"]`);
    const fieldWrap = field.closest('.field');
    if(result === true){
      errorEl.textContent = '';
      fieldWrap.classList.remove('has-error');
      return true;
    } else {
      errorEl.textContent = result;
      fieldWrap.classList.add('has-error');
      return false;
    }
  }

  $$('#bookingForm input, #bookingForm select').forEach(field => {
    if(!validators[field.name]) return;
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if(field.closest('.field').classList.contains('has-error')) validateField(field);
    });
  });

  bookingForm.addEventListener('submit', e => {
    e.preventDefault();

    let allValid = true;
    $$('#bookingForm input, #bookingForm select').forEach(field => {
      if(validators[field.name] && !validateField(field)) allValid = false;
    });

    if(!selectedTable){
      showToast('Please select a table on the floor plan first.');
      allValid = false;
    }

    if(!allValid) return;

    // commit booking
    const date = resDate.value, time = resTime.value;
    const key = bookingKey(date, time);
    bookings[key] = bookings[key] || [];
    bookings[key].push(selectedTable);
    saveJSON(STORAGE.bookings, bookings);
    saveContactToStorage();

    openConfirmation({
      name: $('#resName').value.trim(),
      date, time,
      guests: resGuests.value,
      table: selectedTable.replace('T',''),
    });

    bookingForm.reset();
    resGuests.value = 2;
    selectedTable = null;
    updateSelectedTableInfo();
    renderFloorplan();
  });

  /* ---------------------------------------------------------
     CONFIRMATION MODAL
  --------------------------------------------------------- */
  const modal = $('#confirmModal');
  const confirmDetails = $('#confirmDetails');

  function formatDisplayDate(iso){
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
  }
  function formatDisplayTime(t){
    const [h,m] = t.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(m).padStart(2,'0')} ${period}`;
  }

  function openConfirmation(details){
    const cartIds = Object.keys(cart);
    const orderLine = cartIds.length
      ? `${cartIds.reduce((n,id) => n + cart[id], 0)} items pre-ordered`
      : 'No pre-order attached';

    confirmDetails.innerHTML = `
      <dt>Name</dt><dd>${details.name}</dd>
      <dt>Date</dt><dd>${formatDisplayDate(details.date)}</dd>
      <dt>Time</dt><dd>${formatDisplayTime(details.time)}</dd>
      <dt>Guests</dt><dd>${details.guests}</dd>
      <dt>Table</dt><dd>No. ${details.table}</dd>
      <dt>Order</dt><dd>${orderLine}</dd>
    `;
    modal.hidden = false;
    $('#modalDone').focus();
  }

  function closeModal(){ modal.hidden = true; }
  $('#modalClose').addEventListener('click', closeModal);
  $('#modalDone').addEventListener('click', () => {
    if($('#notifyMe').checked && 'Notification' in window){
      if(Notification.permission === 'granted'){
        new Notification('Ember & Vine', { body:'Your table request has been received — we’ll confirm shortly.' });
      } else if(Notification.permission !== 'denied'){
        Notification.requestPermission().then(perm => {
          if(perm === 'granted'){
            new Notification('Ember & Vine', { body:'Notifications enabled — we’ll let you know here.' });
          }
        });
      }
    }
    closeModal();
    showToast('Reservation saved. See you by the fire.');
  });
  modal.addEventListener('click', e => { if(e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape'){
      if(!modal.hidden) closeModal();
      if(cartDrawer.classList.contains('is-open')) closeCart();
    }
  });

  /* ---------------------------------------------------------
     REMEMBER MY DETAILS (localStorage)
  --------------------------------------------------------- */
  const rememberCard = $('#rememberCard');
  const rememberStatus = $('#rememberStatus');
  const forgetMeBtn = $('#forgetMeBtn');

  function getSavedContact(){
    return loadJSON(STORAGE.contact, null);
  }

  function renderRememberCard(){
    const saved = getSavedContact();
    if(saved){
      rememberCard.classList.add('has-data');
      rememberStatus.textContent = `Saved: ${saved.name} · ${saved.email} · ${saved.phone}`;
      forgetMeBtn.hidden = false;
    } else {
      rememberCard.classList.remove('has-data');
      rememberStatus.textContent = 'No details saved on this device yet.';
      forgetMeBtn.hidden = true;
    }
  }

  function prefillContactFromStorage(){
    const saved = getSavedContact();
    if(!saved) return;
    $('#resName').value = saved.name || '';
    $('#resEmail').value = saved.email || '';
    $('#resPhone').value = saved.phone || '';
  }

  function saveContactToStorage(){
    saveJSON(STORAGE.contact, {
      name: $('#resName').value.trim(),
      email: $('#resEmail').value.trim(),
      phone: $('#resPhone').value.trim(),
    });
    renderRememberCard();
  }

  forgetMeBtn.addEventListener('click', () => {
    localStorage.removeItem(STORAGE.contact);
    renderRememberCard();
    showToast('Saved details cleared from this device.');
  });

  /* ---------------------------------------------------------
     SCROLL REVEAL
  --------------------------------------------------------- */
  function initReveal(){
    const targets = $$('.menu-section, .booking-section, .remember-section');
    targets.forEach(t => t.classList.add('reveal'));
    if(!('IntersectionObserver' in window)){
      targets.forEach(t => t.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting){
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    targets.forEach(t => io.observe(t));
  }

  /* ---------------------------------------------------------
     INIT
  --------------------------------------------------------- */
  renderMenu();
  renderCart();
  renderFloorplan();
  updateSelectedTableInfo();
  prefillContactFromStorage();
  renderRememberCard();
  initReveal();

})();