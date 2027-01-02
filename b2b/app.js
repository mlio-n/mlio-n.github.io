import { dealerDesk, lookup, restockPlan, collection, retailOffer } from './desk.js?v=service1';
import {
  freshStock,
  stockStats,
  stockTools,
  stockRecords,
  stockDetail,
  minimumForm,
  transferForm,
  bikeTransfers,
  supplyForm,
} from './stock-view.js';
import {
  state,
  bikeStates,
  age,
  transferBike,
  transferPart,
  replenish,
  toggleWatch,
  availableAgain,
  setMinimum,
  selectBikes,
  exportBikes,
  selectSupplies,
} from './inventory.js';
import { accountView, statementPreview, paymentForm } from './account-view.js';
import { downloadCsv, statementRows } from './statement.js';
import {
  products,
  stages,
  branches,
  sum,
  quote,
  credit,
  place,
  advance,
  dispatch,
  pay,
  reserve,
  paid,
  collect,
  deliver,
  service,
  seed,
  upgrade,
} from './model.js?v=service1';

const $ = (s) => document.querySelector(s);
const modal = $('dialog');
const main = $('main');
const key = 'vira:dealer:v1';
import {
  esc,
  money,
  date,
  icon,
  btn,
  ib,
  photo,
  tag,
  pair,
  empty,
  link,
  options,
  submit,
  num,
  field,
  form,
  selectOptions,
  statTable,
} from './ui.js';
import { quickForm, quickPreview, previewOrder, highlightLine, readList } from './quick-order.js';
import { comparison, productInfo } from './product-view.js';
import { servicePanel, serviceSlip, partRow, updateJob, jobInput } from './service-view.js';
import { models, spares, catalogRows } from './products.js';
import {
  orderFilters,
  visibleOrders,
  orderTools,
  orderRecords,
  orderContent,
  confirmStage,
  exportOrders,
} from './orders-view.js?v=picking';
import './print.js';
import { pickOrders, pickingSheet, pickingStatus, packingActions, setPicked } from './picking.js';
const getOrder = (id) => db.orders.find((o) => o.id === +id);
const getBike = (vin) => db.bikes.find((b) => b.vin === vin);
const sessionKey = 'vira:department';
const departments = {
  dealer: ['panel', 'katalog', 'siparis', 'stok', 'satis', 'cari'],
  distribution: ['merkez', 'merkez-stok', 'merkez-cari'],
};
let department = null;
function rememberDepartment(value) {
  department = Object.hasOwn(departments, value) ? value : null;
  try {
    if (department) sessionStorage.setItem(sessionKey, department);
    else sessionStorage.removeItem(sessionKey);
  } catch {
    /* The open page still works without browser storage. */
  }
}
function storedDepartment() {
  try {
    return sessionStorage.getItem(sessionKey);
  } catch {
    return null;
  }
}
rememberDepartment(location.hash ? storedDepartment() : null);
const current = () => location.hash.slice(1);
const center = () => department === 'distribution';
function setPage(id) {
  history.replaceState(null, '', location.pathname + location.search + (id ? '#' + id : ''));
}
function enter(value) {
  modal.close();
  modal.replaceChildren();
  $('#toast').textContent = '';
  rememberDepartment(value);
  setPage(departments[department]?.[0]);
  period = tab = 0;
  workBranch = '';
  draft.branch = '0';
  draft.note = '';
  keepDraft();
  offerDraft = null;
  openLowStock = false;
  received = null;
  filter = fresh();
  stockFilter = freshStock();
  orderFilter = orderFilters();
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
function login() {
  document.title = 'Demo girişi · Vira Motor B2B';
  document.body.classList.remove('catalog-page');
  document.body.classList.add('signed-out');
  $('header').replaceChildren();
  main.replaceChildren($('#sign-in').content.cloneNode(true));
}
function profile(admin) {
  return `<details class="user-menu">
    <summary aria-label="Profil" title="Profil">${icon('user', 22)}</summary>
    <div class="user-sheet">
      <div><strong>${admin ? 'Vira Motor' : 'Ege Motor'}</strong><small>${admin ? 'Dağıtım merkezi' : 'Bayi no. 1042'}</small></div>
      ${btn('logout', 'Çıkış yap')}
    </div>
 </details>`;
}
const count = () => sum(Object.values(db.cart), (q) => q);
let db,
  toastTimer,
  storageOK = true;
let workBranch = '';
let offerDraft;
let openLowStock = false;
const draft = { branch: '0', note: '' };
const draftKey = key + ':checkout';
function keepDraft() {
  try {
    if (department === 'dealer' && count()) sessionStorage.setItem(draftKey, JSON.stringify(draft));
    else sessionStorage.removeItem(draftKey);
  } catch {
    /* The current form still holds its values. */
  }
}
let snapshot;
try {
  snapshot = localStorage.getItem(key);
  db = JSON.parse(snapshot);
} catch {
  storageOK = false;
}
db = upgrade(db ?? seed());
if (department === 'dealer' && count()) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey));
    if (saved && branches[saved.branch] && typeof saved.note === 'string') {
      draft.branch = saved.branch;
      draft.note = saved.note.slice(0, 140);
    }
  } catch {
    /* Ignore a partial draft. */
  }
}
function save() {
  const next = JSON.stringify(db);
  if (next !== snapshot && storageOK) {
    try {
      localStorage.setItem(key, next);
      snapshot = next;
    } catch {
      storageOK = false;
    }
  }
  keepDraft();
}
save();
function toast(text, covered = false) {
  const el = $('#toast');
  el.classList.toggle('sr-only', covered && !!$('#quick:not([hidden]):not(:empty)'));
  clearTimeout(toastTimer);
  el.textContent = text;
  toastTimer = setTimeout(() => (el.textContent = ''), 3500);
}
function show(title, html, wide = false) {
  modal.classList.toggle('wide', wide);
  $('#toast').textContent = '';
  modal.innerHTML = `<div class="dialog-head row spread"><h2 id="title">${title}</h2>${ib('close', 'x', 'Kapat')}</div><div class="body stack">${html}<p class="error" role="alert"></p></div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  modal.querySelector('button').focus({ preventScroll: true });
}
function go(page) {
  modal.close();
  if (current() === page) render();
  else location.hash = page;
}

const fresh = () => ({
  cat: 'Tümü',
  search: '',
  stock: false,
  cc: '',
  model: '',
  type: '',
  sort: '',
  view: 'grid',
});
let filter = fresh(),
  tab = 0,
  stockFilter = freshStock();
const shortLabels = {
  panel: 'Bayi paneli',
  katalog: 'Katalog',
  siparis: 'Siparişler',
  stok: 'Stok',
  satis: 'Satış / Servis',
  cari: 'Cari',
  merkez: 'Siparişler',
  'merkez-stok': 'Merkez stoğu',
  'merkez-cari': 'Bayi hesabı',
};
function navLink([id, i, t]) {
  return `<a class="row ${current() === id ? 'active' : ''}" href="#${id}" ${current() === id ? 'aria-current="page"' : ''}>
  ${icon(i)}<span class="long-label">${t}</span><span class="short-label">${shortLabels[id]}</span></a>`;
}
function header() {
  const pageTitle = shortLabels[current()] || 'Bayi portalı';
  document.title = pageTitle + ' · Vira Motor B2B';
  document.body.classList.toggle('catalog-page', current() === 'katalog');
  const admin = center();
  const nav = admin
    ? [
        ['merkez', 'clipboard-list', 'Sipariş yönetimi'],
        ['merkez-stok', 'warehouse', 'Merkez stoğu'],
        ['merkez-cari', 'wallet', 'Bayi hesabı'],
      ]
    : [
        ['panel', 'store', 'Bayi paneli'],
        ['katalog', 'grid-2x2', 'Katalog'],
        ['siparis', 'package', 'Siparişlerim'],
        ['stok', 'warehouse', 'Stok'],
        ['satis', 'hand-coins', 'Satış ve Servis'],
        ['cari', 'wallet', 'Cari Hesabım'],
      ];
  const home = nav[0][0];
  const catalogSearch = current() === 'katalog';
  const search = catalogSearch
    ? `<form class="search row" data-form="search">${icon('search', 21)}<input type="search" name="term" placeholder="Model veya stok kodu ara" aria-label="Katalogda ara" value="${esc(filter.search)}"></form>`
    : `<div class="lookup"><label class="search row">${icon('search', 20)}<input type="search" id="lookup" autocomplete="off" aria-label="Kayıt ara" placeholder="Plaka, şasi, müşteri, ürün ara"></label><div id="matches" hidden></div></div>`;
  $('header').innerHTML = `<div class="top"><div class="wrap row">
    <a class="brand" href="#${home}" aria-label="Vira Motor"><img src="./assets/vira.svg" alt=""><b>VİRA</b><span>MOTOR</span></a>
    ${admin ? '<strong class="grow">Dağıtım merkezi</strong>' : search}
    <div class="tools row">
    ${ib('alerts', 'bell', 'Bildirimler', 'bell' + (alerts().length || (!admin && availableAgain(db).length) ? ' dot' : ''))}
    ${admin ? '' : btn('cart', `${icon('shopping-cart', 21)}<span>Sepetim</span><b id="count">${count()}</b>`, 'cart row', 'Sepetim')}
    ${profile(admin)}
    </div></div></div>
    <div class="bar"><div class="wrap row spread">
    <nav class="row" aria-label="${admin ? 'Merkez' : 'Bayi'}">${nav.map(navLink).join('')}</nav>
    ${admin ? '' : `<a class="mobile row" href="#panel">${icon('store', 16)}Bayi paneli</a><span class="firm">Ege Motor <span>· 1042</span></span>`}
    </div></div>${storageOK ? '' : '<p class="warn">Tarayıcı kaydı kullanılamıyor. İşlemler bu sayfa kapanana kadar geçerli.</p>'}`;
}
function alerts() {
  return db.orders.filter((o) => o.stage === (center() ? 0 : 2) || (o.stage === 1 && center()));
}
function searchMatches() {
  const result = $('#matches');
  if (!result) return;
  result.innerHTML = lookup(db, $('#lookup').value);
  result.hidden = !result.innerHTML;
}
function catalog() {
  main.innerHTML = `  <section id="catalog"><div class="heading row spread"><div class="row"><h1>Ürün kataloğu</h1><small id="results" aria-live="polite"></small></div>
  <div class="catalog-tools row">${btn('prices', icon('download', 17) + 'Fiyat listesi', 'text row')}${btn('bulk', icon('list-plus', 19) + 'Hızlı sipariş', 'btn')}</div></div>
  <div id="controls"></div><div id="products"></div><div id="quick"></div></section>`;
  results();
}
function cartShortcut() {
  $('#quick').innerHTML = count()
    ? btn(
        'cart',
        icon('shopping-cart') + 'Sepete git (' + count() + ') · ' + money(quote(db.cart).total),
        'btn primary',
      )
    : '';
  quickCart();
}
function results() {
  cartShortcut();
  const f = filter;

  const shown = catalogRows(f, db);
  const groups = [...new Set(spares.map((p) => p.type))];
  const partControls =
    f.cat === 'Yedek parça'
      ? `<div class="fits row">
   <label>Motor modeli<select id="match-model">${selectOptions([['', 'Tüm modeller'], ...models.map((p) => [p.id, p.name])], f.model)}</select></label>
   <label>Parça grubu<select id="match-type">${selectOptions([['', 'Tüm gruplar'], ...groups.map((g) => [g, g])], f.type)}</select></label>
   ${f.model !== '' ? btn('product:' + f.model, 'Modeli incele ' + icon('arrow-right', 16), 'row text') : ''}
  </div>`
      : '';
  $('#controls').innerHTML =
    `<div class="toolbar row spread"><div class="tabs row">${['Tümü', 'Motosiklet', 'Scooter', 'Yedek parça', 'Favorilerim'].map((s, i) => btn('cat:' + s, (i === 4 ? icon('heart', 18) : '') + `<span>${s}</span>`, f.cat === s ? 'selected' : '', i === 4 ? 'Favorilerim' : '')).join('')}</div>
    <div class="row actions">${btn('filter', icon('sliders-horizontal', 16) + 'Filtrele' + (f.stock || f.cc ? ' •' : ''), 'btn')}
    <label class="sort row">${icon('arrow-up-down', 16)}<select id="sort" aria-label="Sıralama"><option value="">Sırala</option><option value="asc">Artan fiyat</option><option value="desc">Azalan fiyat</option><option value="stock">Stok adedi</option></select></label>
    <div class="views row">${ib('grid', 'grid-2x2', 'Kart görünümü', f.view === 'grid' ? 'selected' : '')}${ib('list', 'list', 'Liste görünümü', f.view === 'list' ? 'selected' : '')}</div></div></div>
    ${partControls}${f.search || f.cc || f.stock || f.model !== '' || f.type ? `<div class="row summary">${[esc(f.search), f.cc ? f.cc + ' cc' : '', f.stock ? 'Stokta olanlar' : ''].filter(Boolean).join(' · ')}${btn('clear', 'Temizle ' + icon('x', 15), 'text row')}</div>` : ''}`;
  $('#sort').value = f.sort;
  document.querySelectorAll('#controls .tabs button, .views button').forEach((b) => {
    b.setAttribute('aria-pressed', b.classList.contains('selected'));
  });
  const selected = $('.tabs .selected');
  selected.parentElement.scrollLeft = selected.offsetLeft - selected.parentElement.offsetLeft - 45;
  $('#results').textContent = shown.length + ' ürün';
  $('#products').className = shown.length ? f.view : '';
  $('#products').innerHTML = shown.length
    ? shown.map(card).join('')
    : empty(
        f.cat === 'Favorilerim' && !db.favorites.length
          ? 'Henüz favori ürününüz yok'
          : 'Eşleşen ürün bulunamadı',
        btn('clear', 'Tüm ürünleri göster', 'btn'),
      );
}
function availability(id) {
  const n = db.stock[id];
  return `<span class="availability ${n === 0 ? 'red' : n < 5 ? 'amber' : 'green'}">${!n ? 'Tükendi' : n < 5 ? 'Son ' + n + ' adet' : 'Stokta (' + n + ')'}</span>`;
}
function addButton(p) {
  const remaining = db.stock[p.id] - (db.cart[p.id] || 0);
  return remaining
    ? btn('add:' + p.id, icon('shopping-cart', 17) + 'Sepete ekle', 'btn primary add')
    : db.stock[p.id]
      ? btn('cart', 'Sepette (' + db.cart[p.id] + ')', 'btn')
      : btn(
          'watch:' + p.id,
          (db.watching || []).includes(p.id)
            ? icon('bell-off', 17) + 'Takibi bırak'
            : icon('bell', 17) + 'Gelince bildir',
          'btn',
        );
}
function buyControl(p) {
  const qty = db.cart[p.id];
  if (!qty) return addButton(p);
  const less = qty === 1 ? 'Sepetten çıkar' : 'Adedi azalt';
  return `<div class="buy-qty row">
    ${ib('less:' + p.id, qty === 1 ? 'trash-2' : 'minus', p.name + ' · ' + less)}
    ${btn('cart', 'Sepette ' + qty, '', p.name + ' · Sepeti aç, ' + qty + ' ' + p.unit)}
    <button type="button" class="square" data-do="more:${p.id}" aria-label="${p.name} · Adedi artır" ${qty >= db.stock[p.id] ? 'disabled' : ''}>${icon('plus')}</button>
  </div>`;
}
function favoriteButton(p) {
  const fav = db.favorites.includes(p.id);
  return ib('fav:' + p.id, 'heart', fav ? 'Favorilerden çıkar' : 'Favorilere ekle', fav ? 'fav' : '');
}
function card(p, index) {
  return `<article class="card" id="sku-${p.id}">
    <div class="card-head row spread">${availability(p.id)}${favoriteButton(p)}</div>
    ${btn('product:' + p.id, photo(p, '', index >= 4), 'visual')}
    <div class="info"><small>${p.sku} · ${p.type}</small>${btn('product:' + p.id, p.name, 'name')}<small>${p.color}</small></div>
    <div class="buy"><div class="price">${money(p.price)} <small>+ KDV</small></div>${buyControl(p)}</div>
  </article>`;
}
function details(p) {
  show(p.name, productInfo(p, availability, addButton, db.parts), true);
}
function compare(first, second) {
  show('Model karşılaştırma', comparison(products[first], products[second], availability), true);
}
function previewBulk() {
  const value = $('#bulk').value;
  $('#bulk-result').innerHTML = quickPreview(db, value);
  const confirm = $('[data-form="bulk"] [type="submit"]');
  const invalid = !!$('.bulk-error');
  confirm.textContent = invalid ? 'Hatalı satıra git' : 'Sepete ekle ve incele';
  confirm.disabled = !value.trim();
  $('[data-do="bulk-example"]').hidden = !!value.trim();
  $('.error').textContent = '';
}
function breakdown(b) {
  return `<div class="bill stack">${pair('Ara toplam', money(b.list))}${b.discount ? pair('Kampanya iskontosu (%5)', '− ' + money(b.discount)) : ''}
  ${pair('KDV (%20)', money(b.tax))}<div class="total">${pair('Genel toplam', money(b.total))}</div></div>`;
}
function quickCart() {
  if ($('#quick')) $('#quick').hidden = scrollY < 90;
}
window.addEventListener('scroll', quickCart, { passive: true });
function refreshCart() {
  const b = quote(db.cart),
    free = credit(db).free;
  $('#title').textContent = 'Sepetim (' + count() + ')';
  for (const { id, qty, unit } of b.lines) {
    const item = $('[data-line="' + id + '"]');
    item.querySelector('small').textContent = money(unit) + ' / ' + products[id].unit;
    item.querySelector('.end strong').textContent = money(unit * qty);
    item.querySelector('[data-qty]').value = qty;
    item.querySelector('[data-do^="inc:"]').disabled = qty === db.stock[id];
  }
  const extra =
    b.units > 0 && b.units < 3
      ? `<p class="notice">${3 - b.units} motosiklet daha eklerseniz %5 ek iskonto kazanırsınız.</p>`
      : '';
  const gap = b.total - free;
  $('#cart-totals').innerHTML =
    extra +
    breakdown(b) +
    pair('Kullanılabilir limit', money(free)) +
    (gap > 0
      ? `<p class="warn">Limit ${money(gap)} aşıldı. Adedi azaltın veya cari hesabınıza ödeme yapın.</p>${link('cari', 'Cari hesabı aç')}`
      : '');
  $('[data-form="order"]').hidden = gap > 0;
}
function cart() {
  const b = quote(db.cart);
  if (!b.lines.length) return show('Sepetim', empty('Sepetiniz boş', btn('browse', 'Kataloğa git', 'btn')));
  show(
    'Sepetim',
    b.lines
      .map(({ id, qty }) => {
        const p = products[id];
        return `<div class="item row" data-line="${id}">${photo(p, 'thumb')}<div class="grow"><strong>${p.name}</strong><small></small>
      <div class="quantity row">${ib('dec:' + id, 'minus', p.name + ' adedini azalt')}<input type="number" inputmode="numeric" required form="checkout" aria-label="${p.name} adedi" data-qty="${id}" min="1" max="${db.stock[id]}" value="${qty}">${ib('inc:' + id, 'plus', p.name + ' adedini artır')}</div></div>
      <div class="end"><strong></strong>${ib('remove:' + id, 'trash-2', p.name + ' ürününü kaldır')}</div></div>`;
      })
      .join('') +
      `<div class="stack" id="cart-totals" aria-live="polite"></div>` +
      form(
        'order',
        `<label>Teslim alacak şube<select name="branch">${options(branches)}</select></label>
    <label>Sipariş notu (isteğe bağlı)<input name="note" maxlength="140" placeholder="Örn. Sabah teslimatı"></label>
    <p>Açık hesap · Sevkten itibaren 30 gün vadeli. Demo siparişidir.</p>`,
        'Siparişi gönder',
      ) +
      btn('browse', 'Alışverişe devam et', 'text'),
  );
  $('[data-form="order"]').id = 'checkout';
  $('[name=branch]').value = draft.branch;
  $('[name=note]').value = draft.note;
  refreshCart();
}
function heading(title, desc, extra = '') {
  return `<div class="heading row spread"><div><h1>${title}</h1><p>${desc}</p></div>${extra}</div>`;
}
const stats = (rows) =>
  `<div class="stats">${rows.map(([label, value]) => `<div><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>`;
const tabs = (labels) =>
  `<div class="tabs row">${labels.map((s, i) => btn('tab:' + i, s, tab === i ? 'selected' : '')).join('')}</div>`;
let orderFilter = orderFilters();
let received = null;
const orderList = () => visibleOrders(db, tab, orderFilter);
let pickBranch = '',
  pickId = null;
function openPicks() {
  show('Toplama listesi', pickingSheet(db, pickBranch, pickId), true);
}
function orders() {
  const pending = center() ? pickOrders(db).length : 0;
  const picking = pending
    ? btn('picks', icon('clipboard-check', 18) + 'Toplama listesi (' + pending + ')', 'btn primary')
    : '';
  return (
    heading(
      center() ? 'Sipariş yönetimi' : 'Siparişlerim',
      center() ? 'Ege Motor · Bayi No. 1042' : 'Merkez onayı, sevkiyat ve teslim durumları',
      center() ? picking : link('katalog', 'Yeni sipariş', 'btn primary'),
    ) +
    tabs(['Tümü', ...stages.slice(0, 4), 'İptal / Ret']) +
    orderTools(orderFilter) +
    orderRecords(orderList())
  );
}
function orderDetail(o, submitted = false) {
  show('SP-' + o.id, orderContent(db, o, center(), submitted, breakdown), true);
}
function receivedList({ id, parts }) {
  tab = parts ? 4 : 0;
  stockFilter = { ...freshStock(), query: 'SP-' + id };
  render();
}
let period = 0;
function finance() {
  const admin = center();
  return (
    heading(
      admin ? 'Ege Motor · Cari hesap' : 'Cari Hesabım',
      'Ödeme vadesi sevkten itibaren 30 gün. Ödemeler en eski borçtan düşer.',
      !admin && credit(db).debt ? btn('pay', icon('wallet') + 'Ödeme yap', 'btn primary') : '',
    ) + accountView(db, admin, tab, period, tabs)
  );
}
function stockMode() {
  const admin = current() === 'merkez-stok',
    sales = current() === 'satis';
  return { admin, sales, parts: admin || (!sales && tab === 4), filter: { ...stockFilter, sales, tab } };
}
function stockList() {
  const { admin, parts, filter } = stockMode();
  return stockRecords(db, filter, parts, admin, availability);
}
function stockExport() {
  const { admin, parts, filter } = stockMode();
  if (!parts) return downloadCsv('Ege-Motor-araclar', exportBikes(selectBikes(db, filter)));
  const rows = selectSupplies(db, filter, admin);
  const locations = admin ? ['Merkez'] : branches;
  downloadCsv(admin ? 'Vira-Motor-depo' : 'Ege-Motor-parcalar', [
    ['Stok kodu', 'Ürün', 'Birim', ...locations],
    ...rows.map((p) => [
      p.sku,
      p.name,
      p.unit,
      ...(admin ? [db.stock[p.id]] : db.parts.map((site) => site[p.id])),
    ]),
  ]);
}

function inventory() {
  const { admin, sales, parts, filter } = stockMode();
  const title = admin ? 'Merkez stoğu' : sales ? 'Satış ve Servis' : 'Bayi Stoğum';
  const desc = admin
    ? 'Satılabilir miktarlar gösterilir. Stok girişi için bir ürün seçin.'
    : sales
      ? 'Kapora, teslimat ve şasi bazında bakım geçmişi'
      : parts
        ? 'Stok sınırı, şube aktarımı ve sipariş için bir parça seçin.'
        : 'Satış veya şube aktarımı için bir araç seçin.';
  const more = admin
    ? ''
    : sales
      ? link('stok', 'Stoktan satış yap', 'btn primary')
      : link('siparis', 'Siparişleri aç');
  const nav = `<div class="stock-nav row">
    ${btn('tab:0', icon('motorbike') + 'Tüm araçlar', parts ? '' : 'selected')}
    ${btn('tab:4', icon('wrench') + 'Yedek parçalar', parts ? 'selected' : '')}
  </div>`;
  const picker = sales
    ? stockStats(db, filter.branch, true, stats, tab) + tabs(['Tümü', 'Rezerve', 'Satıldı'])
    : nav + (parts ? '' : stockStats(db, filter.branch, false, stats, tab));
  return (
    heading(title, desc, more) +
    (admin ? '' : picker) +
    stockTools(filter, parts, admin) +
    `<section id="stock-records">${stockList()}</section>`
  );
}
function bike(b) {
  const p = products[b.id],
    s = b.sale,
    left = s ? s.price - paid(s) : 0;
  let content =
    pair('Alış (KDV hariç)', money(b.cost)) +
    pair('Stokta geçen süre', age(b) + ' gün') +
    bikeTransfers(db, b);
  if (!s) {
    content +=
      form(
        'reserve:' + b.vin,
        field('customer', 'Müşteri adı', 'Örn. Can Yılmaz') +
          num('price', 'Satış bedeli (KDV dahil, TL)', p.retail, 1, 10000000) +
          num('deposit', 'Kapora (TL)', 0, 0, 10000000),
        'Rezervasyon oluştur',
      ) +
      btn('offer:' + b.vin, icon('file-text', 17) + 'Fiyat teklifi hazırla', 'btn') +
      btn('transfer:' + b.vin, icon('arrow-right-left', 17) + 'Şubeye aktar', 'btn');
  } else {
    content +=
      pair('Müşteri', esc(s.name)) +
      pair('Satış (KDV dahil)', money(s.price)) +
      s.payments
        .map((p, i) => pair((i ? 'Tahsilat' : 'Kapora') + ' · ' + date(p.at), money(p.amount)))
        .join('') +
      pair('Kalan', money(left)) +
      pair((s.plate ? '' : 'Beklenen ') + 'brüt kâr (KDV hariç)', money(s.price / 1.2 - b.cost));
    if (!s.plate) {
      content += left
        ? form(
            'collect:' + b.vin,
            num('amount', 'Tahsil edilecek tutar (TL)', left, 1, left),
            'Tahsilat kaydet',
          )
        : form(
            'deliver:' + b.vin,
            field('plate', 'Örnek plaka', '09 ABC 123'),
            'Satışı tamamla ve teslim et',
          );
      content += btn('cancelSale:' + b.vin, 'Rezervasyonu iptal et', 'text danger');
    } else {
      content =
        servicePanel(db, b) +
        `<details class="job-sale"><summary>Satış ayrıntıları</summary><div class="stack">${content}${pair('Teslim · ' + date(s.delivered), s.plate)}</div></details>`;
    }
  }
  show(
    p.name,
    `<div class="row">${photo(p, 'thumb')}<div class="grow">${b.vin}<small>${branches[b.branch]} · SP-${b.order}</small></div>${tag(bikeStates[state(b)])}</div>${content}`,
  );
  if (s?.plate) updateJob(db, b, $('.job-entry form'));
}
function updateServiceForm(el) {
  const b = getBike(el.dataset.form.split(':')[1]);
  updateJob(db, b, el);
}
function render() {
  if (!department) {
    if (location.hash) setPage('');
    return login();
  }
  const allowed = departments[department];
  if (!allowed.includes(current())) setPage(allowed[0]);
  document.body.classList.remove('signed-out');
  header();
  const pages = {
    panel: () => dealerDesk(db, workBranch),
    siparis: orders,
    merkez: orders,
    cari: finance,
    'merkez-cari': finance,
    stok: inventory,
    satis: inventory,
    'merkez-stok': inventory,
  };
  const page = pages[current()];
  if (typeof page === 'function' && Object.hasOwn(pages, current())) main.innerHTML = page();
  else catalog();
}
function changeQty(id, q) {
  if (!Number.isInteger(q) || q < 0 || q > db.stock[id])
    throw Error('En fazla ' + db.stock[id] + ' adet ekleyebilirsiniz.');
  if (q) db.cart[id] = q;
  else delete db.cart[id];
  save();
  const items = count();
  if (!items) draft.note = '';
  if ($('#count')) $('#count').textContent = items;
  if ($('#products')) {
    const control = document.querySelector('#sku-' + id + ' .buy > :last-child');
    if (control) control.outerHTML = buyControl(products[id]);
    cartShortcut();
  }
}
function approval(message, label, action) {
  show(
    'İşlemi onaylayın',
    `<p>${message}</p>${btn(action, label, 'btn primary')}${btn('close', 'Vazgeç', 'btn')}`,
  );
}
function click(action, origin) {
  const [cmd, id, value, suggested] = action.split(':');
  const o = getOrder(id);
  const qty = db.cart[id] || 0;
  switch (cmd) {
    case 'close':
      return modal.close();

    case 'watch': {
      const active = toggleWatch(db, +id);
      save();
      render();
      modal.close();
      toast(
        active ? 'Stok geldiğinde bu tarayıcıdaki bildirimlerde göreceksiniz.' : 'Stok takibinden çıkarıldı.',
      );
      return;
    }
    case 'low-stock':
      modal.close();
      tab = 4;
      stockFilter = { ...freshStock(), low: true };
      if (current() === 'stok') {
        render();
        window.scrollTo(0, 0);
      } else {
        openLowStock = true;
        location.hash = 'stok';
      }
      return;
    case 'alerts': {
      const low = selectSupplies(db, { branch: '', low: true, query: '' }, false);
      return show(
        'Bildirimler',
        (!center() && low.length
          ? btn(
              'low-stock',
              icon('boxes') + low.length + ' parça alt sınırın altında ' + icon('chevron-right', 17),
              'btn',
            )
          : '') +
          (!center()
            ? (db.watching || [])
                .map(
                  (id) => `<div class="stack">${pair(products[id].name, availability(id))}
         <div class="row spread">${btn('watch:' + id, 'Takibi bırak', 'text')}${db.stock[id] ? btn('product:' + id, 'Ürünü incele', 'btn') : tag('Stok bekleniyor', 'amber')}</div></div>`,
                )
                .join('')
            : '') +
          alerts()
            .map((o) =>
              btn('order:' + o.id, `SP-${o.id} · ${stages[o.stage]} ${icon('chevron-right')}`, 'btn'),
            )
            .join('') || empty('Bekleyen işlem yok'),
      );
    }
    case 'login':
      return enter(id);
    case 'logout':
      return enter(null);
    case 'bulk':
      show('Hızlı sipariş', quickForm(), true);
      previewBulk();
      return;
    case 'bulk-example':
      $('#bulk').value = 'RT-250-T 2\nLV-125-B 1\nYP-001 4';
      previewBulk();
      return;
    case 'bulk-file':
      return $('#bulk-file').click();
    case 'bulk-add': {
      const quantity = $('dialog [name="units"]');
      if (!quantity.reportValidity() || !quantity.value) throw Error('Geçerli bir adet yazın.');
      const code = $('dialog [name="sku"]').value;
      $('#bulk').value = [$('#bulk').value.trim(), code + ' ' + quantity.value].filter(Boolean).join('\n');
      quantity.value = '1';
      previewBulk();
      $('#bulk').scrollTop = $('#bulk').scrollHeight;
      return;
    }
    case 'bulk-line':
      return highlightLine($('#bulk'), Number(id));
    case 'prices': {
      const rows = [
        ['Stok kodu', 'Ürün', 'Özellik', 'Bayi fiyatı (TL)', 'KDV dahil (TL)', 'Merkez stoğu'],
        ...products.map((p) => [p.sku, p.name, p.color, p.price, p.price * 1.2, db.stock[p.id]]),
      ];
      downloadCsv('Vira-Motor-demo', rows);
      return;
    }
    case 'statement':
      return show('Hesap ekstresi', statementPreview(db, period), true);
    case 'statement-csv':
      return downloadCsv('Ege-Motor-ekstre', statementRows(db, period));
    case 'all-dates':
      period = 0;
      render();
      return;
    case 'campaign':
      return show(
        'Bayi kampanyası',
        '<h3>3 ve üzeri motosiklette %5 ek iskonto</h3><p>Aynı siparişte farklı modelleri ve scooterları birleştirebilirsiniz. İskonto KDV öncesi bayi fiyatına otomatik uygulanır. Yedek parçalar kapsam dışıdır.</p>' +
          pair('3 × Rota 250', money(373500)) +
          pair('KDV öncesi kazanç', money(18675)) +
          btn('browse', 'Ürünleri incele', 'btn primary'),
      );
    case 'browse':
      modal.close();
      if (!$('#products')) return go('katalog');
      $('#catalog').scrollIntoView();
      return;
    case 'filter':
      return show(
        'Filtrele',
        form(
          'filters',
          `${filter.cat === 'Yedek parça' ? '' : `<label>Motor hacmi<select name="cc"><option value="">Tümü</option>${[50, 125, 250, 300, 450].map((n) => `<option value="${n}" ${+filter.cc === n ? 'selected' : ''}>${n} cc</option>`).join('')}</select></label>`}
      <label class="row"><input type="checkbox" name="stock" ${filter.stock ? 'checked' : ''}> Yalnızca stoktakiler</label>`,
          'Uygula',
        ) + btn('clear', 'Tüm filtreleri temizle', 'text'),
      );
    case 'cat':
      filter.cat = id;
      filter.cc = '';
      filter.model = '';
      filter.type = '';
      results();
      return;
    case 'grid':
    case 'list':
      filter.view = cmd;
      results();
      return;
    case 'clear':
      filter = { ...fresh(), view: filter.view };
      modal.close();
      header();
      results();
      return;
    case 'fav':
      db.favorites = db.favorites.includes(+id)
        ? db.favorites.filter((v) => v !== +id)
        : [...db.favorites, +id];
      save();
      if (filter.cat === 'Favorilerim') results();
      else $('#sku-' + id + ' .card-head button').outerHTML = favoriteButton(products[id]);
      return;
    case 'fit':
      filter = { ...fresh(), cat: 'Yedek parça', model: id };
      modal.close();
      if (!$('#catalog')) return go('katalog');
      header();
      results();
      $('#catalog').scrollIntoView();
      return;
    case 'compare': {
      const base = products[id];
      const other =
        models.find((m) => m.id !== base.id && m.cc === base.cc) ??
        models.find((m) => m.id !== base.id && m.type === base.type) ??
        models[0];
      return compare(id, other.id);
    }
    case 'product':
      return details(products[id]);
    case 'less':
    case 'more': {
      const q = qty + (cmd === 'more' ? 1 : -1);
      changeQty(id, q);
      toast(
        products[id].name + (q ? ' · Sepette ' + q + ' ' + products[id].unit : ' sepetten çıkarıldı.'),
        q > 0,
      );
      return;
    }
    case 'add':
      changeQty(id, qty + 1);
      modal.close();
      toast(products[id].name + ' sepete eklendi · ' + (qty + 1) + ' ' + products[id].unit, true);
      return;
    case 'inc':
    case 'dec':
    case 'remove': {
      const offset = modal.scrollTop;
      changeQty(id, cmd === 'remove' ? 0 : qty + (cmd === 'inc' ? 1 : -1));
      if (!db.cart[id]) cart();
      else refreshCart();
      modal.scrollTop = offset;
      return;
    }
    case 'cart':
      return cart();
    case 'all-stock':
      stockFilter = freshStock();
      if (tab !== 4) tab = 0;
      render();
      return;
    case 'tab':
      if (current() === 'stok' && +id === 0) stockFilter.query = '';
      if ((tab === 4) !== (+id === 4)) {
        stockFilter.query = '';
        stockFilter.low = false;
      }
      tab = +id;
      render();
      return;
    case 'stock-csv':
      return stockExport();
    case 'warehouse':
    case 'part':
      return show(products[id].name, stockDetail(db, products[id], cmd === 'warehouse', availability));
    case 'minimum':
      return show('Alt sınır · ' + products[id].name, minimumForm(db, products[id]));
    case 'move-part':
      return show('Aktar · ' + products[id].name, transferForm(db, products[id], +value));
    case 'transfer': {
      const b = getBike(id);
      return show('Aktar · ' + products[b.id].name, transferForm(db, products[b.id], b.branch, b));
    }
    case 'supply':
      return show(products[id].name, supplyForm(db, products[id], +value));
    case 'order':
      return orderDetail(o);
    case 'repeat': {
      const cartCopy = { ...db.cart };
      for (const { id, qty } of o.lines) {
        cartCopy[id] = (cartCopy[id] || 0) + qty;
        if (cartCopy[id] > db.stock[id]) throw Error(products[id].name + ' için stok yetersiz.');
      }
      db.cart = cartCopy;
      draft.branch = String(o.branch);
      save();
      render();
      return cart();
    }
    case 'dispatch':
      return show(
        'Sevk talebi · SP-' + id,
        pair('Teslimat', branches[o.branch]) +
          pair('Sipariş toplamı', money(o.total)) +
          '<p>Bu demoda merkez talebi hemen onaylar. Sevkiyatla birlikte tutar cari hesaba işlenir. Ödeme vadesi 30 gündür.</p>' +
          btn('send-request:' + id, 'Sevk talebini gönder', 'btn primary') +
          btn('order:' + id, 'Siparişe dön', 'btn'),
      );
    case 'send-request':
      dispatch(db, o);
      save();
      render();
      return orderDetail(o);
    case 'picks':
      if (!center()) return;
      pickBranch = '';
      pickId = id ? Number(id) : null;
      return openPicks();
    case 'order-summary':
      $('.order-bill').focus({ preventScroll: true });
      $('.order-bill').scrollIntoView({ block: 'start' });
      return;
    case 'received': {
      modal.close();
      const selection = { id: o.id, parts: value === 'parts' || !o.units };
      if (current() === 'stok') return receivedList(selection);
      received = selection;
      return go('stok');
    }
    case 'all-orders':
      tab = 0;
      orderFilter = orderFilters();
      return render();
    case 'orders-export':
      if (!orderList().length) return toast('İndirilecek sipariş yok.');
      return downloadCsv('Ege-Motor-siparis', exportOrders(orderList()));
    case 'stage':
      if ([2, 4, 5].includes(+value))
        return show(
          'SP-' + id + ' · ' + { 2: 'Sevkiyat', 4: 'İptal', 5: 'Ret' }[value],
          confirmStage(o, +value),
        );
      return click('confirm:' + id + ':' + value);
    case 'confirm':
      advance(db, o, +value, center(), Date.now(), {
        carrier: $('#shipment-choice')?.value,
        days: +value === 2 ? Number($('#shipment-days').value) : undefined,
        reason: $('#reason')?.value,
      });
      save();
      render();
      return orderDetail(o);
    case 'pay':
    case 'pay-next':
      return show('Demo ödemesi', paymentForm(db, cmd === 'pay-next'));
    case 'offer': {
      const form = $('dialog form');
      for (const name of ['customer', 'price']) {
        const input = form.elements.namedItem(name);
        if (!input.reportValidity()) return;
      }
      const customer = form.elements.customer.value.trim();
      if (!customer) throw Error('Teklif için bir müşteri adı yazın.');
      const price = Number(form.elements.price.value);
      offerDraft = { vin: id, customer, price, deposit: form.elements.deposit.value };
      return show('Fiyat teklifi', retailOffer(getBike(id), customer, price));
    }
    case 'offer-edit':
    case 'offer-book': {
      if (!offerDraft || offerDraft.vin !== id || getBike(id).sale)
        throw Error('Araç güncel değil. Stok listesinden tekrar seçin.');
      bike(getBike(id));
      for (const name of ['customer', 'price', 'deposit'])
        $('dialog form').elements.namedItem(name).value = offerDraft[name];
      $('dialog form')
        .elements.namedItem(cmd === 'offer-book' ? 'deposit' : 'price')
        .focus();
      return;
    }
    case 'need':
      return show('Stok tamamlama', restockPlan(db, +id, +value));
    case 'send-stock':
      show('Şubeler arası aktarım', transferForm(db, products[id], 1 - Number(value)));
      $('dialog [name=qty]').value = Number(suggested);
      return;
    case 'job':
      return show('Servis fişi', serviceSlip(getBike(id), +value));
    case 'extra-part': {
      const el = $('.job-entry form');
      const b = getBike(el.dataset.form.split(':')[1]);
      el.querySelector('.job-parts').insertAdjacentHTML('beforeend', partRow(db, b));
      updateJob(db, b, el);
      el.querySelector('.job-part:last-child select').focus();
      return;
    }
    case 'drop-part': {
      const el = $('.job-entry form');
      origin.closest('.job-part').remove();
      updateServiceForm(el);
      return;
    }
    case 'balance': {
      const b = getBike(id);
      return show(paid(b.sale) === b.sale.price ? 'Araç teslimi' : 'Tahsilat', collection(b));
    }
    case 'bike':
      return bike(getBike(id));
    case 'cancelSale':
      return approval(
        'Alınan ' +
          money(paid(getBike(id).sale)) +
          ' iade edilmiş sayılacak ve araç yeniden satışa açılacak.',
        'İadeyi ve iptali onayla',
        'refund:' + id,
      );
    case 'refund':
      delete getBike(id).sale;
      save();
      modal.close();
      render();
      toast('Rezervasyon iptal edildi.');
      return;
    case 'print':
      return window.print();
  }
}
function submitForm(el) {
  const [cmd, id, from] = el.dataset.form.split(':');
  const f = Object.fromEntries(new FormData(el));
  const b = getBike(id);
  switch (cmd) {
    case 'move-bike': {
      const ref = transferBike(db, id, 1 - b.branch);
      save();
      render();
      modal.close();
      toast('TR-' + ref + ' · Araç ' + branches[b.branch].split(' ')[0] + ' şubesine aktarıldı.');
      return;
    }
    case 'move-part':
      transferPart(db, +id, +from, 1 - Number(from), +f.qty);
      save();
      render();
      if (current() === 'panel') {
        modal.close();
        toast(
          f.qty + ' ' + products[id].unit + ' ' + products[id].name.toLocaleLowerCase('tr') + ' aktarıldı.',
        );
        return;
      }
      return click('part:' + id);
    case 'minimum':
      branches.forEach((_, i) => setMinimum(db, +id, i, Number(f['b' + i])));
      save();
      render();
      return click('part:' + id);
    case 'receipt':
      replenish(db, +id, +f.qty);
      save();
      render();
      return click('warehouse:' + id);
    case 'supply':
      changeQty(id, (db.cart[id] || 0) + Number(f.qty));
      draft.branch = from;
      keepDraft();
      return cart();
    case 'bulk': {
      const { cart: next, errors } = previewOrder(db, f.lines);
      if (errors.length) {
        if (errors[0].index != null) {
          highlightLine($('#bulk'), errors[0].index);
          return;
        }
        throw Error(errors[0].reason);
      }
      db.cart = next;
      save();
      render();
      return cart();
    }
    case 'search':
      filter = { ...(current() === 'katalog' ? filter : fresh()), search: f.term };
      go('katalog');
      requestAnimationFrame(() => $('#catalog')?.scrollIntoView());
      return;
    case 'filters':
      filter.cc = f.cc || '';
      filter.stock = !!f.stock;
      modal.close();
      results();
      return;
    case 'order': {
      if (!el.reportValidity()) return;
      const order = place(db, +f.branch, f.note);
      draft.note = '';
      save();
      render();
      return orderDetail(order, true);
    }
    case 'pay':
      pay(db, +f.amount, f.method);
      save();
      render();
      modal.close();
      toast('Ödeme cari hesaba işlendi.');
      return;
    case 'reserve':
      reserve(b, f.customer, +f.price, +f.deposit);
      break;
    case 'collect':
      collect(b, +f.amount);
      break;
    case 'deliver':
      deliver(db, b, f.plate);
      break;
    case 'service':
      service(db, b, +f.km, f.issue, jobInput(el));
      save();
      render();
      return click('job:' + b.vin + ':0');
  }
  save();
  render();
  if (cmd === 'collect' && current() === 'panel') {
    if (paid(b.sale) === b.sale.price) return click('balance:' + b.vin);
    modal.close();
    toast(money(+f.amount) + ' tahsil edildi. Kalan ' + money(b.sale.price - paid(b.sale)) + '.');
    return;
  }
  if (cmd === 'deliver' && current() === 'panel') {
    modal.close();
    toast(b.sale.plate + ' plakalı araç teslim edildi.');
    return;
  }
  bike(b);
}
function attempt(fn) {
  try {
    fn();
  } catch (err) {
    if (modal.open) {
      $('.error').textContent = err.message;
      $('.error').scrollIntoView({ block: 'nearest' });
    } else toast(err.message);
  }
}
function closeProfile(e) {
  const menu = $('.user-menu[open]');
  if (menu && !menu.contains(e.target)) menu.open = false;
}
document.addEventListener('click', closeProfile);
document.addEventListener('focusin', closeProfile);
document.addEventListener('keydown', (e) => {
  const menu = $('.user-menu[open]');
  if (e.key === 'Escape' && menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
    e.preventDefault();
    return;
  }
  const matches = $('#matches');
  if (!matches || matches.hidden) return;
  const items = [$('#lookup'), ...matches.querySelectorAll('button')];
  const i = items.indexOf(e.target);
  if (i < 0) return;
  if (e.key === 'Escape') {
    matches.hidden = true;
    items[0].focus();
    e.preventDefault();
  } else if (e.key === 'Enter' && i === 0 && items[1]) {
    items[1].click();
    e.preventDefault();
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    e.preventDefault();
  }
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.lookup') && $('#matches')) $('#matches').hidden = true;
});
document.addEventListener('click', (e) => {
  if (e.target.id === 'lookup') searchMatches();
  else if ($('#matches')) $('#matches').hidden = true;
  const el = e.target.closest('[data-do]');
  if (e.target.closest('.skip')) {
    e.preventDefault();
    main.focus();
    main.scrollIntoView();
    return;
  }
  if (el) {
    const keyboard = e.detail === 0;
    const wasDialog = modal.open;
    const action = el.dataset.do;
    attempt(() => click(action, el));
    if (keyboard && !el.isConnected && (!modal.open || wasDialog)) {
      const container = modal.open ? modal : document;
      const replacement = Array.from(container.querySelectorAll('[data-do]')).find(
        (b) => b.dataset.do === action,
      );
      if (replacement) replacement.focus({ preventScroll: true });
      else if (!modal.open) {
        const [, id] = action.split(':');
        (
          document.getElementById('sku-' + id)?.querySelector('.buy button') ||
          $('#controls button.selected') ||
          main
        ).focus({ preventScroll: true });
      }
    }
  }
  if (e.target.closest('a')) {
    modal.close();
    if (current() !== 'katalog' && e.target.closest('a').hash === '#' + current()) {
      tab = 0;
      stockFilter = freshStock();
      orderFilter = orderFilters();
      render();
      window.scrollTo(0, 0);
    }
    if (e.target.closest('a').hash === '#katalog') {
      filter = fresh();
      if (current() === 'katalog') {
        render();
        window.scrollTo(0, 0);
      }
    }
  }
});
modal.addEventListener('click', (e) => {
  const r = modal.getBoundingClientRect();
  if (
    e.target === modal &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    modal.close();
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  attempt(() => submitForm(e.target));
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'pick-branch' && center()) {
    pickBranch = el.value;
    openPicks();
    $('#pick-branch').focus({ preventScroll: true });
    return;
  }
  if (el.dataset.pick && center()) {
    attempt(() => {
      setPicked(getOrder(el.dataset.pick), +el.value, el.checked);
      save();
      el.nextElementSibling.textContent = el.checked ? 'Hazır' : 'Bekliyor';
      const orders = pickOrders(db, pickBranch, pickId);
      $('.pick-progress').textContent = pickingStatus(orders);
      $('#pack-actions').innerHTML = packingActions(orders);
    });
    return;
  }
  if (el.name === 'part') {
    el.closest('.job-part').querySelector('input').value = '1';
    return updateServiceForm(el.form);
  }
  if (el.name === 'branch') {
    draft.branch = el.value;
    keepDraft();
  }
  if (el.id === 'bulk-file' && el.files[0]) {
    const area = $('#bulk');
    const file = el.files[0];
    el.value = '';
    readList(file)
      .then((source) => {
        if (area.isConnected && modal.open) {
          area.value = source;
          previewBulk();
        }
      })
      .catch((err) => {
        if (area.isConnected) $('.error').textContent = err.message;
      });
    return;
  }
  if (el.id === 'compare-0' || el.id === 'compare-1') {
    compare($('#compare-0').value, $('#compare-1').value);
    document.getElementById(el.id).focus({ preventScroll: true });
  }
  if (el.id === 'match-model' || el.id === 'match-type') {
    filter[el.id === 'match-model' ? 'model' : 'type'] = el.value;
    results();
    document.getElementById(el.id).focus({ preventScroll: true });
  }
  if (['stock-branch', 'stock-sort', 'low'].includes(el.id)) {
    if (el.id === 'low') stockFilter.low = el.checked;
    else stockFilter[el.id === 'stock-branch' ? 'branch' : 'sort'] = el.value;
    render();
    document.getElementById(el.id).focus({ preventScroll: true });
    return;
  }
  if (el.id === 'work-branch') {
    workBranch = el.value;
    if (workBranch !== '' && !count()) draft.branch = workBranch;
    render();
    $('#work-branch').focus({ preventScroll: true });
    return;
  }
  if (el.id === 'order-branch') {
    orderFilter.branch = el.value;
    $('.order-records').outerHTML = orderRecords(orderList());
    return;
  }
  if (el.id === 'period') {
    period = Number(el.value);
    render();
    $('#period').focus({ preventScroll: true });
    return;
  }
  if (el.id === 'sort') {
    filter.sort = el.value;
    results();
    $('#sort').focus({ preventScroll: true });
  }
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.name === 'partQty' || el.name === 'labor') return updateServiceForm(el.form);
  if (el.dataset.qty !== undefined) {
    if (!el.validity.valid || !el.value) {
      el.setAttribute('aria-invalid', 'true');
      $('.error').textContent = '1 ile ' + db.stock[el.dataset.qty] + ' arasında adet girin.';
      return;
    }
    el.removeAttribute('aria-invalid');
    $('.error').textContent = '';
    changeQty(+el.dataset.qty, Number(el.value));
    refreshCart();
    return;
  }
  if (el.id === 'lookup') searchMatches();
  if (el.name === 'note') {
    draft.note = el.value;
    keepDraft();
  }
  if (el.name === 'term' && $('#products')) {
    filter.search = el.value;
    results();
  }
  if (el.id === 'bulk') previewBulk();
  if (el.id === 'order-find') {
    orderFilter.query = el.value;
    $('.order-records').outerHTML = orderRecords(orderList());
  }
  if (el.id === 'find') {
    stockFilter.query = el.value;
    $('#stock-records').innerHTML = stockList();
  }
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted && department && storedDepartment() !== department) enter(null);
});
window.addEventListener('hashchange', () => {
  modal.close();
  tab = 0;
  stockFilter = freshStock();
  orderFilter = orderFilters();
  if (received) {
    receivedList(received);
    received = null;
    window.scrollTo(0, 0);
    return;
  }
  if (openLowStock) {
    tab = 4;
    stockFilter.low = true;
    openLowStock = false;
  }
  render();
  window.scrollTo(0, 0);
});
// Only close a form when the business data used by that form changed.
function keepOpen(previous, next) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (modal.querySelector('.pick-top')) {
    return same(pickOrders(previous, pickBranch, pickId), pickOrders(next, pickBranch, pickId));
  }
  const form = modal.querySelector('[data-form]');
  if (!form) return false;
  const [type, id] = form.dataset.form.split(':');
  if (type === 'order')
    return (
      same(previous.cart, next.cart) &&
      same(credit(previous), credit(next)) &&
      same(previous.stock, next.stock)
    );
  if (type === 'pay') return same(previous.ledger, next.ledger);
  if (type === 'bulk' || type === 'filters') return true;
  if (['service', 'collect', 'deliver', 'reserve'].includes(type)) {
    const bike = previous.bikes.find((b) => b.vin === id);
    if (
      !bike ||
      !same(
        bike,
        next.bikes.find((b) => b.vin === id),
      )
    )
      return false;
    return type !== 'service' || same(previous.parts[bike.branch], next.parts[bike.branch]);
  }
  return false;
}
window.addEventListener('storage', (e) => {
  if (e.key !== key || !e.newValue || !storageOK) return;
  // Multiple rapid events may arrive after a newer write. Read the latest snapshot.
  let latest, next;
  try {
    latest = localStorage.getItem(key);
    if (!latest || latest === snapshot) return;
    next = upgrade(JSON.parse(latest));
  } catch {
    return;
  }
  const preserve = modal.open && keepOpen(db, next);
  const wasOpen = modal.open;
  db = next;
  snapshot = latest;
  if (!count()) draft.note = '';
  keepDraft();
  if (!department) return;
  if (!preserve) modal.close();
  render();
  if (preserve && modal.querySelector('#bulk')) previewBulk();
  if (!preserve)
    toast(
      wasOpen
        ? 'Kayıt başka sekmede değişti. Yeniden açıp kontrol edin.'
        : 'Başka bir sekmedeki değişiklikler yüklendi.',
    );
});
render();
