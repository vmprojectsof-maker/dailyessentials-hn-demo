/* Daily Essentials HN · tienda demo
 * Los productos vienen de catalogo.js (window.DE): los de fábrica + lo que se cambió en admin.html. */
(() => {
'use strict';

const WA_NUMBER = '50492089364';
const SHIP = { tgu: { label: 'Tegucigalpa', cost: 90 }, nac: { label: 'Resto del país', cost: 150 } };

/* ---------- Catálogo ---------- */
const { PH } = window.DE;
let TODOS = window.DE.catalogo(window.DE.leer());          // copia local; se reemplaza al llegar la base de datos
let PRODUCTS = TODOS.filter(p => !p.oculto);              // lo que se ve en la tienda
const byId = id => PRODUCTS.find(p => p.id === id);
const vendible = id => { const p = byId(id); return !!p && !p.agotado; };

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const L = n => 'L ' + n.toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const img = (ph, alt = '', cls = '') => `<img src="${ph.url || ph.src}" alt="${esc(alt)}" class="${cls}" draggable="false">`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ?preview salta la intro (para revisar secciones) */
const quickIntro = new URLSearchParams(location.search).has('preview');

/* Recorta las fotos (quita precios y textos de publicaciones) en el navegador */
const prepare = () => window.DE.prepare();

/* ---------- Producto 3D (fuera de la caja) ---------- */
function prodHTML(o, alt) {
  const cls = ['prod', o.boost && 'boost', o.mask && (o.mask === 'soft' ? 'mask-soft' : 'mask')].filter(Boolean).join(' ');
  return `<div class="obj3d"><div class="${cls}"${o.pad ? ` style="padding:${o.pad}%"` : ''}>${img(o, alt)}</div></div>`;
}

/* rotación con arrastre */
function rotator(el, target, opts = {}) {
  const st = { rx: opts.rx ?? -12, ry: opts.ry ?? -28, drag: false, last: 0, px: 0, py: 0 };
  const apply = () => { const t = target(); if (!t) return; t.style.setProperty('--rx', st.rx + 'deg'); t.style.setProperty('--ry', st.ry + 'deg'); };
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (!target()) return;
    st.drag = true; st.px = e.clientX; st.py = e.clientY; st.moved = 0;
    target().classList.remove('smooth');
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if (!st.drag) return;
    const dx = e.clientX - st.px, dy = e.clientY - st.py;
    st.px = e.clientX; st.py = e.clientY; st.moved += Math.abs(dx) + Math.abs(dy);
    st.ry += dx * 0.5; st.rx = clamp(st.rx - dy * 0.35, -40, 40);
    st.last = performance.now(); apply();
  });
  const end = () => { st.drag = false; st.last = performance.now(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  st.snap = (ry, rx = st.rx) => {
    st.ry = ry + 360 * Math.round((st.ry - ry) / 360); st.rx = rx;
    target()?.classList.add('smooth'); apply(); st.last = performance.now();
  };
  st.apply = apply;
  st.auto = !!opts.auto;
  if (!reduce) {
    // en reposo: se mece suave de lado a lado y vuelve de frente
    const tick = now => {
      if (st.auto && !st.drag && now - st.last > 1800 && target()) {
        target().classList.remove('smooth');
        const base = 360 * Math.round(st.ry / 360);
        st.ry += (base + Math.sin(now / 1500) * 32 - st.ry) * 0.04;
        st.rx += ((opts.rx ?? -6) + Math.sin(now / 2100) * 5 - st.rx) * 0.04;
        apply();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  apply();
  return st;
}

/* ---------- Portada: mesa con productos sueltos (arrastrar / tocar) ---------- */
const DESK = [
  // x, y = esquina superior izquierda (%); w = ancho; r = giro. *m = celular
  { id: 'airpods-max',     ph: 'dMax',      x: '5%',  y: '12%', w: 'clamp(220px,22vw,380px)', r: -14, xm: '-8%', ym: '11%', wm: '50vw' },
  { id: 'bateria-magsafe', ph: 'dBat',      x: '73%', y: '9%',  w: 'clamp(150px,15vw,250px)', r: 10,  xm: '66%', ym: '12%', wm: '32vw' },
  { id: 'airpods-pro-3',   ph: 'dPro',      x: '75%', y: '48%', w: 'clamp(170px,17vw,290px)', r: -8,  xm: '58%', ym: '71%', wm: '40vw' },
  { id: 'airpods-4',       ph: 'dA4',       x: '17%', y: '70%', w: 'clamp(130px,12vw,210px)', r: 12,  xm: '4%',  ym: '73%', wm: '28vw' },
  { id: 'cubo-apple-20w',  ph: 'dCubo',     x: '4%',  y: '56%', w: 'clamp(110px,10vw,170px)', r: -16, xm: '34%', ym: '81%', wm: '20vw' },
  { id: 'cable-apple-lightning', ph: 'dCable',    x: '55%', y: '75%', w: 'clamp(160px,15vw,260px)', r: 6, xm: '-4%', ym: '86%', wm: '34vw' },
];
function initDesk() {
  const desk = $('#desk'); if (!desk) return;
  const tip = $('#deskTip');
  DESK.forEach((it, k) => {
    const p = byId(it.id); if (!p) return;   // oculto en el panel: no sale en la mesa
    const el = document.createElement('button');
    el.className = 'item'; el.type = 'button';
    el.setAttribute('aria-label', `Ver ${p.name}, ${L(p.price)}`);
    const vars = { '--x': it.x, '--y': it.y, '--w': it.w, '--r': it.r + 'deg', '--xm': it.xm, '--ym': it.ym, '--wm': it.wm, '--d': (-k * 1.3) + 's' };
    Object.entries(vars).forEach(([k2, v]) => el.style.setProperty(k2, v));
    el.innerHTML = img(PH[it.ph], p.name);
    desk.appendChild(el);

    const showTip = () => {
      const r = el.getBoundingClientRect(), d = desk.getBoundingClientRect();
      tip.innerHTML = `${esc(p.name)}<b>${p.agotado ? 'Agotado' : L(p.price)}</b>`;
      tip.style.left = (r.left + r.width / 2 - d.left) + 'px';
      tip.style.top = Math.max(70, r.top - d.top - 14) + 'px';
      tip.classList.add('show');
    };
    const hideTip = () => tip.classList.remove('show');
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showTip(); });
    el.addEventListener('pointerleave', hideTip);
    el.addEventListener('focus', showTip); el.addEventListener('blur', hideTip);

    // arrastrar sobre la mesa
    let st = null, dx = 0, dy = 0;
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      st = { x: e.clientX, y: e.clientY, dx, dy, moved: false };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!st) return;
      const mx = e.clientX - st.x, my = e.clientY - st.y;
      if (!st.moved && Math.hypot(mx, my) < 6) return;
      st.moved = true; el.classList.add('is-drag'); hideTip();
      dx = st.dx + mx; dy = st.dy + my;
      el.style.setProperty('--dx', dx + 'px'); el.style.setProperty('--dy', dy + 'px');
    });
    const end = () => {
      if (!st) return;
      el._dragged = st.moved; st = null; el.classList.remove('is-drag');
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', () => {
      if (el._dragged) { el._dragged = false; return; }
      hideTip(); openModal(it.id);
    });
  });
}

/* ---------- Grid ---------- */
function cardStage(p) {
  return `<div class="spin"${p.obj.w ? ` style="width:${p.obj.w}%"` : ''}>${prodHTML(p.obj, p.name)}</div>`;
}
function renderGrid() {
  $('#grid').innerHTML = PRODUCTS.map((p, i) => `
    <article class="card reveal${p.agotado ? ' is-soldout' : ''}" data-id="${p.id}" data-cat="${p.cat}" tabindex="0" aria-label="${esc(p.name)}, ${p.agotado ? 'agotado' : L(p.price)}">
      ${p.agotado ? '<span class="badge badge--out">Agotado</span>' : p.badge ? `<span class="badge ${p.badgeCls || ''}">${esc(p.badge)}</span>` : ''}
      <div class="card__stage" style="--i:${i}">${cardStage(p)}</div>
      <div class="card__body">
        <span class="card__cat">${esc(p.catLabel)}</span>
        <h3 class="card__name">${esc(p.name)}</h3>
        <p class="card__sub">${esc(p.sub)}</p>
        <div class="card__row">
          <span class="price">${L(p.price)}${p.was ? `<s>${L(p.was)}</s>` : ''}</span>
          ${p.agotado ? '' : `<button class="add" data-add="${p.id}" aria-label="Agregar ${esc(p.name)} al carrito"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>`}
        </div>
      </div>
    </article>`).join('');

  // desfase de animación para que no giren todos igual
  $$('#grid .spin').forEach((s, i) => s.style.animationDelay = `${-i * 1.3}s`);

  // inclinación con el cursor
  $$('#grid .card').forEach(card => {
    const spin = $('.spin', card), stage = $('.card__stage', card);
    stage.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      spin.style.animation = 'none';
      spin.style.transform = `rotateY(${nx * 50}deg) rotateX(${-ny * 26}deg) translateY(-6px) scale(1.04)`;
    });
    stage.addEventListener('pointerleave', () => { spin.style.animation = ''; spin.style.transform = ''; });
  });

  $('#grid').addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) { e.stopPropagation(); addToCart(add.dataset.add, 1); return; }
    const card = e.target.closest('.card'); if (card) openModal(card.dataset.id);
  });
  $('#grid').addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card')) { e.preventDefault(); openModal(e.target.dataset.id); }
  });
}

function initFilters() {
  $$('.chip').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip').forEach(c => { c.classList.toggle('is-active', c === ch); c.setAttribute('aria-selected', c === ch); });
    const f = ch.dataset.filter;
    $$('#grid .card').forEach(c => c.classList.toggle('is-hidden', f !== 'all' && c.dataset.cat !== f));
  }));
}

/* ---------- Modal ---------- */
let mState = null, mQty = 1, mProduct = null, lastFocus = null;
const brandBack = `<div style="height:100%;min-height:100%;display:grid;place-items:center;background:var(--ink);color:var(--paper);aspect-ratio:1">
  <div style="display:grid;justify-items:center;gap:10px"><svg viewBox="0 0 64 64" fill="none" style="width:64px;stroke:currentColor;stroke-width:3.2;stroke-linejoin:round;stroke-linecap:round"><path d="M12 22h40l-3 31a5 5 0 0 1-5 4.5H20a5 5 0 0 1-5-4.5z"/><path d="M23 27v-8a9 9 0 0 1 18 0v8"/></svg>
  <span style="font-family:var(--f-head);font-size:1.3rem;font-weight:600">dailyessentials.hn</span></div></div>`;

/* idx = -1 → producto en 3D; 0..n → foto real */
function showInViewer(p, idx) {
  const v = $('#viewer');
  if (!mState) mState = rotator(v, () => $('#viewer .obj3d, #viewer .card3d'), { rx: -6, ry: -20 });
  if (idx < 0) {
    v.innerHTML = prodHTML(p.obj, p.name);
    v.classList.remove('is-photo');
    mState.auto = true; mState.ry = -40; mState.rx = -6; mState.apply();
    requestAnimationFrame(() => mState.snap(0, -6));
  } else {
    const ph = p.gallery[idx];
    v.innerHTML = `<div class="card3d"><div class="edge"></div><div class="side">${img(ph, p.name + ' – ' + ph.label)}</div><div class="side side--back">${brandBack}</div></div>`;
    $('.side img', v).style.cssText = 'width:100%;height:auto';
    v.classList.add('is-photo');
    mState.auto = false; mState.ry = -24; mState.rx = 0; mState.apply();
    requestAnimationFrame(() => mState.snap(0, 0));
  }
  $$('#viewerTabs .vtab').forEach(t => t.classList.toggle('is-active', +t.dataset.vi === idx));
  $$('#mPhotos button').forEach(t => t.classList.toggle('is-active', +t.dataset.vi === idx));
}

function openModal(id) {
  const p = byId(id); if (!p) return;
  mProduct = p; mQty = 1; lastFocus = document.activeElement;
  $('#mCat').textContent = p.catLabel;
  $('#mTitle').textContent = p.name;
  $('#mSub').textContent = p.sub;
  $('#mPrice').innerHTML = `<strong>${L(p.price)}</strong>${p.was ? `<s>${L(p.was)}</s><span class="save">Ahorras ${L(p.was - p.price)}</span>` : ''}`;
  $('#mFeat').innerHTML = (p.feats || []).map(f => `<li>${esc(f)}</li>`).join('') ;
  const existingNote = $('.modal__info .note-box'); if (existingNote) existingNote.remove();
  if (p.agotado) $('#mFeat').insertAdjacentHTML('afterend', `<p class="note-box">Este producto está agotado por ahora. Escríbenos por WhatsApp y te avisamos cuando vuelva.</p>`);
  else if (p.note) $('#mFeat').insertAdjacentHTML('afterend', `<p class="note-box">${esc(p.note)}</p>`);
  $('#mQty').textContent = '1';
  $('#mAdd').textContent = p.agotado ? 'Agotado' : p.preorder ? 'Reservar en preventa' : 'Agregar al carrito';
  $('#mAdd').disabled = !!p.agotado;
  $('#viewerTabs').innerHTML = `<button class="vtab" data-vi="-1">Producto 3D</button><button class="vtab" data-vi="0">Fotos reales</button>`;
  $('#mPhotos').innerHTML = `<p class="photos__label">Fotos reales</p>` + p.gallery.map((g, i) => `<button data-vi="${i}" aria-label="Ver foto: ${esc(g.label || p.name)}">${img(g, g.label || p.name)}</button>`).join('');
  $('#viewer').innerHTML = '';
  const m = $('#modal'); m.hidden = false; document.body.style.overflow = 'hidden';
  showInViewer(p, -1);
  $('.modal__panel').scrollTop = 0;
  $('.modal__close').focus();
}
function closeModal() { $('#modal').hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus(); }

function initModal() {
  $('#modal').addEventListener('click', e => {
    if (e.target.closest('[data-close]')) return closeModal();
    const vi = e.target.closest('[data-vi]'); if (vi) return showInViewer(mProduct, +vi.dataset.vi);
    const q = e.target.closest('[data-mq]'); if (q) { mQty = clamp(mQty + +q.dataset.mq, 1, 20); $('#mQty').textContent = mQty; }
  });
  $('#mAdd').addEventListener('click', () => { if (!vendible(mProduct.id)) return; addToCart(mProduct.id, mQty); closeModal(); });
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openModal(b.dataset.open)));
  $$('[data-reserve]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.reserve;
    if (!vendible(id)) { openModal(id); return; }
    if (!cart.find(l => l.id === id)) addToCart(id, 1, true);
    openDrawer();
  }));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#modal').hidden) closeModal(); else if (!$('#drawer').hidden) closeDrawer();
  });
}

/* ---------- Carrito ---------- */
let cart = [];
try { cart = JSON.parse(localStorage.getItem('de_cart') || '[]'); } catch (e) { cart = []; }
const save = () => localStorage.setItem('de_cart', JSON.stringify(cart));
const count = () => cart.reduce((a, l) => a + l.qty, 0);
const subtotal = () => cart.reduce((a, l) => a + byId(l.id).price * l.qty, 0);

function addToCart(id, qty = 1, silent = false) {
  if (!vendible(id)) return;
  const line = cart.find(l => l.id === id);
  if (line) line.qty = clamp(line.qty + qty, 1, 20); else cart.push({ id, qty });
  save(); renderCart();
  const btn = $('#cartBtn'); btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
  if (!silent) toast(byId(id), qty);
}

let toastT;
function toast(p, qty) {
  const t = $('#toast');
  t.innerHTML = `<span class="t-img">${img(p.gallery[0], '')}</span><span>${qty > 1 ? qty + ' × ' : ''}${esc(p.name)} ${p.preorder ? 'reservado' : 'agregado'}</span><button type="button">Ver carrito</button>`;
  $('button', t).onclick = () => { t.classList.remove('show'); openDrawer(); };
  t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200);
}

function renderCart() {
  $('#cartCount').textContent = count();
  const empty = cart.length === 0;
  $('#empty').hidden = !empty;
  $('#lines').innerHTML = cart.map(l => {
    const p = byId(l.id);
    return `<li class="line" data-id="${p.id}">
      <div class="line__img">${img(p.gallery[0], p.name)}</div>
      <div>
        <p class="line__name">${esc(p.name)}</p>
        <p class="line__meta">${L(p.price)} c/u</p>
        ${p.preorder ? '<span class="line__tag">Preventa · reserva</span>' : ''}
        <div class="qty qty--sm" style="margin-top:8px;width:max-content">
          <button data-q="-1" aria-label="Restar">−</button><output>${l.qty}</output><button data-q="1" aria-label="Sumar">+</button>
        </div>
      </div>
      <div class="line__right"><span class="line__price">${L(p.price * l.qty)}</span><button class="line__rm" data-rm>Quitar</button></div>
    </li>`;
  }).join('');
  $$('#lines .line__img img').forEach(i => Object.assign(i.style, { width: '100%', height: '100%', objectFit: 'cover' }));
  renderTotals();
  if (empty && !$('#stepForm').hidden) goStep(1);
  $('#toForm').disabled = empty;
  $('#totals').hidden = empty;
  updatePreview();
}

function zone() { return $('input[name="zone"]:checked').value; }
function renderTotals() {
  const sub = subtotal(), onForm = !$('#stepForm').hidden;
  const ship = SHIP[zone()];
  $('#totals').innerHTML = `<div><span>Subtotal</span><span>${L(sub)}</span></div>` +
    (onForm ? `<div><span>Envío (${ship.label})</span><span>${L(ship.cost)}</span></div><div class="grand"><span>Total</span><span>${L(sub + ship.cost)}</span></div>`
            : `<div style="color:var(--gray-d)"><span>Envío</span><span>Desde L 90</span></div>`);
}

function buildMessage() {
  const f = $('#stepForm'), z = SHIP[zone()];
  const v = n => (f.elements[n].value || '').trim();
  const sub = subtotal();
  const lines = cart.map(l => { const p = byId(l.id); return `• ${l.qty} x ${p.name}${p.preorder ? ' (PREVENTA)' : ''} – ${L(p.price * l.qty)}`; });
  const pre = cart.some(l => byId(l.id).preorder);
  let m = `Hola Daily Essentials HN, quiero hacer este pedido:\n\n*Pedido*\n${lines.join('\n')}\n\nSubtotal: ${L(sub)}\nEnvío (${z.label}): ${L(z.cost)}\n*Total: ${L(sub + z.cost)}*\n\n*Mis datos*\nNombre: ${v('name') || '—'}\nTeléfono: ${v('phone') || '—'}\nEntrega: ${z.label}${zone() === 'nac' && v('city') ? ' – ' + v('city') : ''}\nDirección: ${v('addr') || '—'}`;
  if (v('notes')) m += `\nNotas: ${v('notes')}`;
  if (pre) m += `\n\nQuiero reservar el producto en preventa con adelanto. ¿Cómo hago el pago del adelanto?`;
  return m;
}
function updatePreview() { if (!$('#stepForm').hidden) $('#msgPreview').textContent = buildMessage(); }

function goStep(n) {
  const form = n === 2;
  $('#stepCart').hidden = form; $('#stepForm').hidden = !form;
  $('#toForm').hidden = form; $('#formActions').hidden = !form;
  $('#dStep').textContent = `Paso ${n} de 2`;
  $('#dTitle').textContent = form ? 'Tus datos' : 'Tu carrito';
  renderTotals(); updatePreview();
  if (form) setTimeout(() => $('#fName').focus(), 50);
}
function openDrawer() { lastFocus = document.activeElement; $('#drawer').hidden = false; document.body.style.overflow = 'hidden'; goStep(1); setTimeout(() => $('#drawer .icon-btn').focus(), 50); }
function closeDrawer() { $('#drawer').hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus(); }

function initCart() {
  $('#cartBtn').addEventListener('click', openDrawer);
  $('#drawer').addEventListener('click', e => {
    const c = e.target.closest('[data-dclose]');
    if (c) { closeDrawer(); if (c.dataset.goto) window.scrollTo({ top: document.querySelector(c.dataset.goto).offsetTop - 70, behavior: 'smooth' }); return; }
    const li = e.target.closest('.line'); if (!li) return;
    const line = cart.find(l => l.id === li.dataset.id);
    const q = e.target.closest('[data-q]');
    if (q) { line.qty += +q.dataset.q; if (line.qty < 1) cart = cart.filter(l => l !== line); line.qty = Math.min(line.qty, 20); save(); renderCart(); }
    if (e.target.closest('[data-rm]')) { cart = cart.filter(l => l !== line); save(); renderCart(); }
  });
  $('#toForm').addEventListener('click', () => goStep(2));
  $('#backCart').addEventListener('click', () => goStep(1));
  const f = $('#stepForm');
  f.addEventListener('input', e => { e.target.closest('.field')?.classList.remove('invalid'); updatePreview(); });
  f.addEventListener('change', () => { $('#cityField').hidden = zone() !== 'nac'; renderTotals(); updatePreview(); });
  f.addEventListener('submit', e => e.preventDefault());
  $('#sendWa').addEventListener('click', () => {
    const need = ['name', 'phone', 'addr']; if (zone() === 'nac') need.push('city');
    let firstBad = null;
    need.forEach(n => {
      const el = f.elements[n], bad = !el.value.trim() || (n === 'phone' && el.value.replace(/\D/g, '').length < 8);
      el.closest('.field').classList.toggle('invalid', bad); if (bad && !firstBad) firstBad = el;
    });
    if (firstBad) { firstBad.focus(); return; }
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(buildMessage())}`, '_blank', 'noopener');
  });
  renderCart();
}

/* ---------- Cuenta regresiva (cierra el domingo 11:59 p. m.) ---------- */
function initCountdown() {
  const now = new Date(), end = new Date(now);
  end.setDate(now.getDate() + ((7 - now.getDay()) % 7)); end.setHours(23, 59, 59, 999);
  if (end < now) end.setDate(end.getDate() + 7);
  const el = k => $(`[data-cd="${k}"]`);
  const tick = () => {
    let s = Math.max(0, Math.floor((end - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600); s %= 3600;
    const m = Math.floor(s / 60); s %= 60;
    el('d').textContent = d; el('h').textContent = String(h).padStart(2, '0');
    el('m').textContent = String(m).padStart(2, '0'); el('s').textContent = String(s).padStart(2, '0');
  };
  tick(); setInterval(tick, 1000);
}

/* ---------- Intro ---------- */
function runIntro(ready) {
  const word = $('#introWord');
  const main = word.firstChild.textContent, tail = word.querySelector('span').textContent;
  let i = 0;
  const wrap = t => [...t].map(c => `<b class="ch" style="animation-delay:${0.9 + (i++) * 0.045}s;font-weight:inherit">${c}</b>`).join('');
  word.innerHTML = wrap(main) + `<span>${wrap(tail)}</span>`;
  const intro = $('#intro');
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    intro.classList.add('is-out'); document.body.classList.remove('is-loading');
    setTimeout(() => intro.remove(), 1100);
    const target = quickIntro && location.hash && document.querySelector(location.hash);
    if (target) setTimeout(() => window.scrollTo({ top: target.offsetTop, behavior: 'instant' }), 60);
    $$('.hero .reveal').forEach((r, k) => setTimeout(() => r.classList.add('in'), 250 + k * 150));
  };
  const minTime = new Promise(r => setTimeout(r, reduce || quickIntro ? 300 : 3300));
  Promise.all([minTime, ready]).then(finish);
  intro.addEventListener('click', () => ready.then(finish));
}

/* ---------- Reveal + nav ---------- */
function initReveal() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => { if (!el.closest('.hero')) io.observe(el); });
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
}

/* Si el panel cambia el catálogo en otra pestaña de este navegador, la tienda se recarga sola
   (salvo que el cliente esté en el carrito o viendo un producto). */
addEventListener('storage', e => {
  if (e.key !== window.DE.KEY) return;
  if ($('#modal').hidden && $('#drawer').hidden) location.reload();
});

/* ---------- arranque ---------- */
const ready = Promise.all([
  prepare(),
  window.DE.cargar().then(d => { TODOS = window.DE.catalogo(d); PRODUCTS = TODOS.filter(p => !p.oculto); }),
]);
runIntro(ready);
ready.then(() => {
  cart = cart.filter(l => vendible(l.id));   // lo que se ocultó o agotó en el panel sale del carrito guardado
  initDesk(); renderGrid(); initFilters(); initModal(); initCart(); initCountdown(); initReveal();
  $('#year').textContent = new Date().getFullYear();
});
})();
