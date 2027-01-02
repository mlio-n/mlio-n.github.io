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
  day,
  stages,
  branches,
  sum,
  quote,
  credit,
  place,
  advance,
  pay,
  reserve,
  paid,
  collect,
  deliver,
  service,
  seed,
  upgrade,
} from './model.js';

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
  box,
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
import { models, spares, matchesFor, catalogRows } from './products.js';
const status = (o) => tag(stages[o.stage], ['amber', '', '', 'green', 'red', 'red'][o.stage]);
const getOrder = (id) => db.orders.find((o) => o.id === +id);
const getBike = (vin) => db.bikes.find((b) => b.vin === vin);
const current = () => location.hash.slice(1) || 'katalog';
const center = () => current().startsWith('merkez');
const count = () => sum(Object.values(db.cart), (q) => q);
let db,
  toastTimer,
  storageOK = true;
let pendingDetail = null;
let openLowStock = false;
const draft = { branch: '0', note: '' };
try {
  db = JSON.parse(localStorage.getItem(key));
} catch {
  storageOK = false;
}
db = upgrade(db ?? seed());
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    storageOK = false;
  }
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
        ['katalog', 'grid-2x2', 'Ürün Kataloğu'],
        ['siparis', 'package', 'Siparişlerim'],
        ['stok', 'warehouse', 'Bayi Stoğum'],
        ['satis', 'hand-coins', 'Satış ve Servis'],
        ['cari', 'wallet', 'Cari Hesabım'],
      ];
  const home = nav[0][0];
  $('header').innerHTML = `<div class="top"><div class="wrap row">
    <a class="brand" href="#${home}" aria-label="Vira Motor"><img src="./assets/vira.svg" alt=""><b>VİRA</b><span>MOTOR</span></a>
    ${admin ? '<strong class="grow">Dağıtım merkezi</strong>' : `<form class="search row" data-form="search">${icon('search', 21)}<input type="search" name="term" placeholder="Model veya stok kodu ara" aria-label="Katalogda ara" value="${esc(filter.search)}"></form>`}
    <div class="tools row">
    ${ib('alerts', 'bell', 'Bildirimler', 'bell' + (alerts().length || (!admin && availableAgain(db).length) ? ' dot' : ''))}
    ${btn('account', `<span class="avatar">${admin ? 'VM' : 'EM'}</span><span class="profile">${admin ? 'Vira Motor' : 'Ege Motor'}<small>${admin ? 'Merkez' : 'Bayi No. 1042'}</small></span>${icon('chevron-down', 16)}`, 'account row', 'Hesap ve demo ayarları')}
    ${admin ? '' : btn('cart', `${icon('shopping-cart', 21)}<span>Sepetim</span><b id="count">${count()}</b>`, 'cart row', 'Sepetim')}
    </div></div></div>
    <div class="bar"><div class="wrap row spread">
    <span class="mobile row">${admin ? 'Merkez' : 'Ege Motor'}</span>
    <nav class="row" aria-label="${admin ? 'Merkez' : 'Bayi'}">${nav.map(navLink).join('')}</nav>
    <div class="row switch">${btn('guide', icon('circle-help', 16) + ' Demo rehberi', 'guide row', 'Demo rehberi')}${link(admin ? 'siparis' : 'merkez', icon('arrow-left-right', 17) + (admin ? 'Bayiye geç' : 'Merkeze geç'), 'row')}</div>
    </div></div>${storageOK ? '' : '<p class="warn">Tarayıcı kaydı kullanılamıyor. İşlemler bu sayfa kapanana kadar geçerli.</p>'}`;
}
function alerts() {
  return db.orders.filter((o) => o.stage === (center() ? 0 : 2) || (o.stage === 1 && center()));
}
function guide() {
  show(
    'B2B demosu',
    `<p>Örnek veriler yalnızca bu tarayıcıda saklanır. Gerçek müşteri veya ödeme bilgisi girmeyin.</p>
    ${box(`<h3>1. Bayi sipariş verir</h3><p>Sepete üç motosiklet ekleyin. Ek iskontoyu ve kalan limiti kontrol edip siparişi gönderin.</p>
    <h3>2. Merkez onaylar ve sevk eder</h3><p>Merkeze geçip siparişi onaylayın, ardından sevk edin. Bedel cari hesaba yansır.</p>
    <h3>3. Bayi teslim alır</h3><p>Siparişlerim üzerinden teslim alın. Bayi stoğunda bir araç seçip kapora kaydedin ve satışı tamamlayın.</p>`)}
    ${link(center() ? 'siparis' : 'merkez', icon('arrow-left-right') + (center() ? 'Bayiye geç' : 'Merkeze geç'), 'btn primary')}
    ${btn('reset', 'Demoyu sıfırla', 'btn')}`,
  );
}

function catalog() {
  main.innerHTML = `<section class="banner">
    <div class="eyebrow row">${icon('badge-percent', 18)} BAYİ KAMPANYASI</div>
    <h1>3 ve üzeri motosiklette<br><em>%5 ek iskonto</em></h1>
    ${btn('campaign', 'Kampanyayı incele' + icon('arrow-right', 17), 'row')}
  </section>
  <section id="catalog"><div class="heading row spread"><div class="row"><h2>Ürün Kataloğu</h2><small id="results" aria-live="polite"></small></div>
  <div class="catalog-tools row">${btn('prices', icon('download', 17) + 'Fiyat listesi', 'text row')}${btn('bulk', icon('list-plus', 19) + 'Hızlı sipariş', 'btn')}</div></div>
  <div id="controls"></div><div id="products"></div><div id="quick"></div></section>`;
  results();
}
function results() {
  $('#quick').innerHTML = count()
    ? btn(
        'cart',
        icon('shopping-cart') + 'Sepete git (' + count() + ') · ' + money(quote(db.cart).total),
        'btn primary',
      )
    : '';
  quickCart();
  const f = filter;
  $('.banner').hidden = !!f.search.trim();
  $('#catalog').classList.toggle('is-filtered', $('.banner').hidden);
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
function card(p) {
  const fav = db.favorites.includes(p.id);
  return `<article class="card" id="sku-${p.id}">
    <div class="card-head row spread">${availability(p.id)}${ib('fav:' + p.id, 'heart', fav ? 'Favorilerden çıkar' : 'Favorilere ekle', fav ? 'fav' : '')}</div>
    ${btn('product:' + p.id, photo(p), 'visual')}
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
function cart() {
  const b = quote(db.cart),
    free = credit(db).free;
  if (!b.lines.length) return show('Sepetim', empty('Sepetiniz boş', btn('browse', 'Kataloğa git', 'btn')));
  show(
    'Sepetim (' + count() + ')',
    b.lines
      .map(({ id, qty, unit }) => {
        const p = products[id];
        return `<div class="item row">${photo(p, 'thumb')}<div class="grow"><strong>${p.name}</strong><small>${money(unit)} / adet</small>
      <div class="quantity row">${ib('dec:' + id, 'minus', 'Azalt')}<input type="number" aria-label="${p.name} adedi" data-qty="${id}" min="1" max="${db.stock[id]}" value="${qty}">${ib('inc:' + id, 'plus', 'Artır')}</div></div>
      <div class="end"><strong>${money(unit * qty)}</strong>${ib('remove:' + id, 'trash-2', 'Ürünü kaldır')}</div></div>`;
      })
      .join('') +
      `${b.units > 0 && b.units < 3 ? `<p class="notice">${3 - b.units} motosiklet daha eklerseniz %5 ek iskonto kazanırsınız.</p>` : ''}
    ${breakdown(b)}${pair('Kullanılabilir limit', money(free))}
    ${
      free < b.total
        ? `<p class="warn">Limit ${money(b.total - free)} aşıldı. Adedi azaltın veya cari hesabınıza ödeme yapın.</p>${link('cari', 'Cari hesabı aç')}`
        : form(
            'order',
            `<label>Teslim alacak şube<select name="branch">${options(branches)}</select></label>
    <label>Sipariş notu (isteğe bağlı)<input name="note" maxlength="140" placeholder="Örn. Sabah teslimatı"></label>
    <p>Açık hesap · Sevkten itibaren 30 gün vadeli. Demo siparişidir.</p>`,
            'Siparişi gönder',
          )
    }
    ${btn('browse', 'Alışverişe devam et', 'text')}`,
  );
  if ($('[name=branch]')) {
    $('[name=branch]').value = draft.branch;
    $('[name=note]').value = draft.note;
  }
}
function heading(title, desc, extra = '') {
  return `<div class="heading row spread"><div><h1>${title}</h1><p>${desc}</p></div>${extra}</div>`;
}
const stats = (rows) =>
  `<div class="stats">${rows.map(([label, value]) => `<div><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>`;
const tabs = (labels) =>
  `<div class="tabs row">${labels.map((s, i) => btn('tab:' + i, s, tab === i ? 'selected' : '')).join('')}</div>`;
function orders() {
  const list = db.orders.filter((o) => !tab || o.stage + 1 === tab || (tab === 5 && o.stage === 5));
  return (
    heading(
      center() ? 'Sipariş yönetimi' : 'Siparişlerim',
      center() ? 'Ege Motor · Bayi No. 1042' : 'Merkez onayı, sevkiyat ve teslim durumları',
      center() ? link('siparis', 'Bayiye geç') : link('katalog', 'Yeni sipariş', 'btn primary'),
    ) +
    tabs(['Tümü', ...stages.slice(0, 4), 'İptal / Ret']) +
    `<div class="records">${
      list
        .map((o) =>
          btn(
            'order:' + o.id,
            `${photo(products[o.lines[0].id], 'thumb')}<div class="grow"><b>SP-${o.id}</b><small>${date(o.times[0])} · ${branches[o.branch]}</small></div>
      <div>${sum(o.lines, (l) => l.qty)} adet<small>${money(o.total)}</small></div>${status(o)}${icon('chevron-right')}`,
            'record row',
          ),
        )
        .join('') || empty('Bu durumda sipariş yok')
    }</div>`
  );
}
function orderDetail(o, submitted = false) {
  const admin = center(),
    s = o.stage;
  const action = (n, t, cls = 'primary') => btn('stage:' + o.id + ':' + n, t, 'btn ' + cls);
  let next = '';
  if (s === 0)
    next = admin
      ? action(1, 'Siparişi onayla') + action(5, 'Siparişi reddet', 'danger')
      : btn('switch:' + o.id, 'Merkeze geç ve incele', 'btn primary') +
        action(4, 'Siparişi iptal et', 'danger');
  if (s === 1)
    next = admin ? action(2, 'Sevk et') : btn('switch:' + o.id, 'Merkezde sevki aç', 'btn primary');
  if (s === 2)
    next = admin
      ? btn('switch:' + o.id, 'Bayiye geç ve teslimatı aç', 'btn primary')
      : action(3, 'Teslim al ve stoğa ekle');
  if (s === 3)
    next = admin
      ? link('merkez-cari', 'Bayi hesabına git')
      : link('stok', 'Bayi stoğuna git', 'btn primary') + btn('repeat:' + o.id, 'Tekrar sipariş ver', 'btn');
  show(
    'SP-' + o.id,
    `${submitted ? '<div class="notice row">' + icon('circle-check') + 'Siparişiniz merkez onayına gönderildi.</div>' : ''}${pair('Ege Motor', status(o))}${pair('Teslimat', branches[o.branch])}
    ${o.note ? `<p class="notice">${esc(o.note)}</p>` : ''}
    ${o.lines.map((l) => `<div class="row item">${photo(products[l.id], 'thumb')}<div class="grow">${products[l.id].name}<small>${l.qty} × ${money(l.unit)}</small></div><b>${money(l.unit * l.qty)}</b></div>`).join('')}
    ${breakdown(o)}
    <div class="stack timeline">${o.times.map((t, i) => (t ? pair(i ? stages[i] : 'Sipariş oluşturuldu', date(t)) : '')).join('')}</div>
    ${s < 2 ? '<p>Stok ve limit ayrıldı. Borç sevkte oluşur.</p>' : s < 4 ? pair('Son ödeme', date(o.times[2] + 30 * day)) : '<p>Ayrılan stok ve limit serbest bırakıldı.</p>'}
    ${next}${btn('print', icon('printer') + 'Siparişi yazdır', 'btn')}`,
  );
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
        field('customer', 'Örnek müşteri', 'Örn. Can Yılmaz') +
          num('price', 'Satış bedeli (KDV dahil, TL)', p.retail, 1, 10000000) +
          num('deposit', 'Kapora (TL)', 0, 0, 10000000),
        'Rezervasyon oluştur',
      ) + btn('transfer:' + b.vin, icon('arrow-right-left', 17) + 'Şubeye aktar', 'btn');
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
      content +=
        pair('Teslim · ' + date(s.delivered), s.plate) +
        '<hr><h3>Servis geçmişi</h3>' +
        (b.services
          .map((x) =>
            box(
              pair(x.km + ' km', date(x.at)) +
                `<p>${esc(x.issue)}${x.part === null ? '' : ' · ' + products[x.part].name}</p>`,
            ),
          )
          .join('') || '<p>Henüz servis kaydı yok.</p>') +
        form(
          'service:' + b.vin,
          num('km', 'Kilometre', '', b.services[0]?.km || 0, 999999) +
            field('issue', 'Servis işlemi', 'Örn. Periyodik bakım') +
            `<label>Kullanılan parça<select name="part"><option value="">Parça kullanılmadı</option>${matchesFor(
              b.id,
            )
              .map(
                (p) =>
                  `<option value="${p.id}" ${db.parts[b.branch][p.id] ? '' : 'disabled'}>${p.name} (stok ${db.parts[b.branch][p.id]})</option>`,
              )
              .join('')}</select></label>`,
          'Servis kaydı ekle',
        );
    }
  }
  show(
    p.name,
    `<div class="row">${photo(p, 'thumb')}<div class="grow">${b.vin}<small>${branches[b.branch]} · SP-${b.order}</small></div>${tag(bikeStates[state(b)])}</div>${content}`,
  );
}
function render() {
  document.body.classList.toggle('large-type', !!db.largeType);
  header();
  const pages = {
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
  header();
  if (!count()) draft.note = '';
  if ($('#products')) results();
}
function approval(message, label, action) {
  show(
    'İşlemi onaylayın',
    `<p>${message}</p>${btn(action, label, 'btn primary')}${btn('close', 'Vazgeç', 'btn')}`,
  );
}
function click(action) {
  const [cmd, id, value] = action.split(':');
  const o = getOrder(id);
  const qty = db.cart[id] || 0;
  switch (cmd) {
    case 'close':
      return modal.close();
    case 'guide':
      return guide();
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
    case 'large-type':
      db.largeType = !db.largeType;
      document.body.classList.toggle('large-type', db.largeType);
      save();
      return click('account');
    case 'account':
      return show(
        center() ? 'Vira Motor' : 'Ege Motor',
        pair('Bayi no.', '1042') +
          pair('Şubeler', 'Efeler ve Nazilli') +
          pair('Kullanılabilir limit', money(credit(db).free)) +
          btn('large-type', icon('type') + (db.largeType ? 'Normal yazı boyutu' : 'Yazıları büyüt'), 'btn') +
          btn('prices', icon('file-down') + 'Fiyat listesi indir', 'btn') +
          btn('guide', 'Demo rehberi ve rol değişimi', 'btn') +
          btn('reset', 'Demoyu sıfırla', 'btn') +
          '<a class="btn" href="../">Muzaffer.me’ye dön</a>',
      );
    case 'reset':
      return approval(
        'Bu tarayıcıdaki demo işlemleri silinecek ve örnek kayıtlar geri yüklenecek.',
        'Sıfırla',
        'resetNow',
      );
    case 'resetNow':
      period = 0;
      draft.branch = '0';
      draft.note = '';
      db = seed();
      save();
      filter = fresh();
      go('katalog');
      toast('Örnek veriler yüklendi.');
      return;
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
      results();
      return;
    case 'fit':
      filter = { ...fresh(), cat: 'Yedek parça', model: id };
      modal.close();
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
      cart();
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
    case 'switch':
      pendingDetail = o;
      go(center() ? 'siparis' : 'merkez');
      return;
    case 'stage':
      if (+value >= 4)
        return approval(
          'SP-' + id + ' için ayrılan stok ve limit serbest bırakılacak.',
          +value === 4 ? 'İptali onayla' : 'Reddi onayla',
          'confirm:' + id + ':' + value,
        );
      if (+value === 2)
        return approval(
          money(o.total) + ' cari hesaba borç yazılacak. Vade 30 gündür.',
          'Sevki onayla',
          'confirm:' + id + ':2',
        );
      return click('confirm:' + id + ':' + value);
    case 'confirm':
      advance(db, o, +value, center());
      save();
      render();
      return orderDetail(o);
    case 'pay':
    case 'pay-next':
      return show('Demo ödemesi', paymentForm(db, cmd === 'pay-next'));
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
      service(db, b, +f.km, f.issue, f.part === '' ? null : +f.part);
      break;
  }
  save();
  render();
  bike(b);
  if (cmd === 'service') modal.querySelector('hr').scrollIntoView();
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
document.addEventListener('click', (e) => {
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
    attempt(() => click(action));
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
  if (el.name === 'branch') draft.branch = el.value;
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
  if (el.dataset.qty !== undefined) {
    const id = +el.dataset.qty;
    if (!el.validity.valid || !el.value) {
      el.value = db.cart[id];
      $('.error').textContent = '1 ile ' + db.stock[id] + ' arasında adet girin.';
      return;
    }
    const offset = modal.scrollTop;
    changeQty(id, +el.value);
    cart();
    modal.scrollTop = offset;
  }
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.name === 'note') draft.note = el.value;
  if (el.name === 'term' && $('#products')) {
    filter.search = el.value;
    results();
  }
  if (el.id === 'bulk') previewBulk();
  if (el.id === 'find') {
    stockFilter.query = el.value;
    $('#stock-records').innerHTML = stockList();
  }
});
window.addEventListener('hashchange', () => {
  modal.close();
  tab = 0;
  stockFilter = freshStock();
  if (openLowStock) {
    tab = 4;
    stockFilter.low = true;
    openLowStock = false;
  }
  render();
  window.scrollTo(0, 0);
  if (pendingDetail) {
    orderDetail(pendingDetail);
    pendingDetail = null;
  }
});
window.addEventListener('storage', (e) => {
  if (e.key === key && e.newValue) {
    draft.note = '';
    db = upgrade(JSON.parse(e.newValue));
    modal.close();
    render();
    toast('Başka bir sekmedeki değişiklikler yüklendi.');
  }
});
render();
