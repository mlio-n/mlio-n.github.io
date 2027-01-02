import {
  products,
  day,
  stages,
  branches,
  limit,
  sum,
  quote,
  credit,
  place,
  advance,
  pay,
  invoices,
  reserve,
  paid,
  collect,
  deliver,
  service,
  seed,
} from './model.js';

const $ = (s) => document.querySelector(s);
const modal = $('dialog');
const main = $('main');
const key = 'vira:dealer:v1';
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const money = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
const date = (t) =>
  new Date(t).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
const norm = (s) =>
  s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s-]/g, '')
    .replaceAll('ı', 'i');
const icon = (name, size = 19) =>
  `<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="./assets/icons.svg#${name}"></use></svg>`;
const btn = (action, label, cls = '', desc = '') =>
  `<button type="button" data-do="${action}" class="${cls}" ${desc ? `aria-label="${esc(desc)}" title="${esc(desc)}"` : ''}>${label}</button>`;
const ib = (action, i, text, cls = '') => btn(action, icon(i), 'square ' + cls, text);
const photo = (p, cls = '') => `<img class="${cls}" src="./assets/${p.id}.webp" alt="${p.name}">`;
const tag = (text, kind = '') => `<span class="tag ${kind}">${text}</span>`;
const pair = (a, b) => `<div class="row spread"><span>${a}</span><strong>${b}</strong></div>`;
const box = (s) => `<div class="panel stack">${s}</div>`;
const empty = (title, s = '') => `<div class="empty">${icon('box', 34)}<h3>${title}</h3>${s}</div>`;
const link = (page, label, cls = 'btn') => `<a class="${cls}" href="#${page}">${label}</a>`;
const options = (arr) => arr.map((s, i) => `<option value="${i}">${s}</option>`).join('');
const submit = (label, extra = '') => `<button type="submit" class="btn primary ${extra}">${label}</button>`;
const num = (name, label, value, min, max) =>
  `<label>${label}<input name="${name}" type="number" inputmode="numeric" required step="1" min="${min}" max="${max}" value="${value}"></label>`;
const field = (name, label, placeholder) =>
  `<label>${label}<input name="${name}" required maxlength="60" placeholder="${placeholder}" autocomplete="off"></label>`;
const form = (action, body, label) =>
  `<form data-form="${action}" class="stack">${body}${submit(label)}</form>`;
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
const draft = { branch: '0', note: '' };
try {
  db = JSON.parse(localStorage.getItem(key));
} catch {
  storageOK = false;
}
db ??= seed();
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    storageOK = false;
  }
}
save();
function toast(text) {
  const el = $('#toast');
  clearTimeout(toastTimer);
  el.textContent = text;
  toastTimer = setTimeout(() => (el.textContent = ''), 3500);
}
function show(title, html) {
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

const fresh = () => ({ cat: 'Tümü', search: '', stock: false, cc: '', sort: '', view: 'grid' });
let filter = fresh(),
  tab = 0,
  query = '';
function header() {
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
    ${ib('alerts', 'bell', 'Bildirimler', 'bell' + (alerts().length ? ' dot' : ''))}
    ${btn('account', `<span class="avatar">${admin ? 'VM' : 'EM'}</span><span class="profile">${admin ? 'Vira Motor' : 'Ege Motor'}<small>${admin ? 'Merkez' : 'Bayi No. 1042'}</small></span>${icon('chevron-down', 16)}`, 'account row', 'Hesap ve demo ayarları')}
    ${admin ? '' : btn('cart', `${icon('shopping-cart', 21)}<span>Sepetim</span><b id="count">${count()}</b>`, 'cart row', 'Sepetim')}
    </div></div></div>
    <div class="bar"><div class="wrap row spread">
    ${btn('menu', icon('menu') + ' Menü', 'mobile row')}
    <nav class="row">${nav.map(([id, i, t]) => link(id, icon(i) + t, 'row ' + (current() === id ? 'active' : ''))).join('')}</nav>
    <div class="row switch">${btn('guide', icon('circle-help', 14) + ' DEMO', 'tag', 'Demo rehberi')}${link(admin ? 'siparis' : 'merkez', icon('arrow-left-right', 17) + (admin ? 'Bayiye geç' : 'Merkeze geç'), 'row')}</div>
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
  ${btn('prices', icon('download', 17) + 'Fiyat listesi', 'text row')}</div>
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
  const shown = products.filter(
    (p) =>
      (f.cat === 'Tümü' ||
        f.cat === p.category ||
        (f.cat === 'Favorilerim' && db.favorites.includes(p.id))) &&
      (!f.stock || db.stock[p.id]) &&
      (!f.cc || p.cc === +f.cc) &&
      norm([p.name, p.type, p.color, p.sku, p.category, p.cc + ' cc'].join(' ')).includes(norm(f.search)),
  );
  if (f.sort)
    shown.sort((a, b) =>
      f.sort === 'stock'
        ? db.stock[b.id] - db.stock[a.id]
        : (a.price - b.price) * (f.sort === 'asc' ? 1 : -1),
    );
  $('#controls').innerHTML =
    `<div class="toolbar row spread"><div class="tabs row">${['Tümü', 'Motosiklet', 'Scooter', 'Yedek parça', 'Favorilerim'].map((s, i) => btn('cat:' + s, (i === 4 ? icon('heart', 16) : '') + s, f.cat === s ? 'selected' : '')).join('')}</div>
    <div class="row actions">${btn('filter', icon('sliders-horizontal', 16) + 'Filtrele' + (f.stock || f.cc ? ' •' : ''), 'btn')}
    <label class="sort row">${icon('arrow-up-down', 16)}<select id="sort" aria-label="Sıralama"><option value="">Sırala</option><option value="asc">Artan fiyat</option><option value="desc">Azalan fiyat</option><option value="stock">Stok adedi</option></select></label>
    <div class="views row">${ib('grid', 'grid-2x2', 'Kart görünümü', f.view === 'grid' ? 'selected' : '')}${ib('list', 'list', 'Liste görünümü', f.view === 'list' ? 'selected' : '')}</div></div></div>
    ${f.search || f.cc || f.stock ? `<div class="row summary">${[esc(f.search), f.cc ? f.cc + ' cc' : '', f.stock ? 'Stokta olanlar' : ''].filter(Boolean).join(' · ')}${btn('clear', 'Temizle ' + icon('x', 15), 'text row')}</div>` : ''}`;
  $('#sort').value = f.sort;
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
      : '<button disabled class="btn">Stok yok</button>';
}
function card(p) {
  const fav = db.favorites.includes(p.id);
  return `<article class="card">
    <div class="card-head row spread">${availability(p.id)}${ib('fav:' + p.id, 'heart', fav ? 'Favorilerden çıkar' : 'Favorilere ekle', fav ? 'fav' : '')}</div>
    ${btn('product:' + p.id, photo(p), 'visual')}
    <div class="info"><small>${p.sku} · ${p.type}</small>${btn('product:' + p.id, p.name, 'name')}<small>${p.color}</small></div>
    <div class="buy"><div class="price">${money(p.price)} <small>+ KDV</small></div>${addButton(p)}</div>
  </article>`;
}
function details(p) {
  show(
    p.name,
    `${photo(p, 'large')}${pair(p.sku, availability(p.id))}${pair('Sınıf', p.type)}${pair(p.cc ? 'Renk' : 'Uyum', p.color)}${p.cc ? pair('Motor hacmi', p.cc + ' cc') : ''}
    ${pair('Bayi fiyatı', money(p.price) + ' + KDV')}${pair('KDV dahil', money(p.price * 1.2))}
    ${p.cc ? '<p>3 veya daha fazla motosiklette sepette %5 ek iskonto uygulanır.</p>' : ''}${addButton(p)}`,
  );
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
function finance() {
  const { debt, held, free } = credit(db);
  return (
    heading(
      center() ? 'Ege Motor · Cari hesap' : 'Cari Hesabım',
      '30 gün vadeli açık hesap · Ödemeler en eski borçtan düşer.',
      !center() && debt ? btn('pay', icon('wallet') + 'Ödeme yap', 'btn primary') : '',
    ) +
    stats([
      ['Toplam limit', money(limit)],
      ['Açık borç', money(debt)],
      ['Ayrılan limit', money(held)],
      ['Kullanılabilir limit', money(free)],
    ]) +
    tabs(['Hesap hareketleri', 'Açık borçlar']) +
    `<div class="records">${
      tab
        ? invoices(db)
            .map((l) =>
              btn(
                'order:' + l.order,
                `<b>SP-${l.order}</b><span class="grow">Vade · ${date(l.due)}</span>${l.due < Date.now() ? tag('Gecikmiş', 'red') : ''}<b>${money(l.remaining)}</b>`,
                'record row',
              ),
            )
            .join('') || empty('Açık borç yok')
        : db.ledger
            .map(
              (l) =>
                `<div class="record row">${icon(l.order ? 'receipt-text' : 'wallet')}<div class="grow">${l.order ? btn('order:' + l.order, 'Sevk · SP-' + l.order, 'text') : esc(l.method) + ' · Ödeme'}<small>${date(l.at)}</small></div><b class="${l.order ? '' : 'green'}">${l.order ? '+ ' : '− '}${money(Math.abs(l.amount))}</b></div>`,
            )
            .join('')
    }</div>`
  );
}
const state = (b) => (!b.sale ? 0 : b.sale.plate ? 2 : 1);
const bikeStates = ['Stokta', 'Rezerve', 'Satıldı'];
const age = (b) => Math.floor(((b.sale?.delivered ?? Date.now()) - b.at) / day);
function inventory(sales) {
  const sold = db.bikes.filter((b) => state(b) === 2);
  const active = db.bikes.filter((b) => state(b) === 1);
  const parts = !sales && tab === 4;
  const hay = (b) =>
    norm(
      [b.vin, products[b.id].name, b.sale?.name || '', b.sale?.plate || '', branches[b.branch], b.order].join(
        ' ',
      ),
    );
  const list = db.bikes.filter(
    (b) => (!sales || b.sale) && (!tab || state(b) === tab - (sales ? 0 : 1)) && hay(b).includes(norm(query)),
  );
  return (
    heading(
      sales ? 'Satış ve Servis' : 'Bayi Stoğum',
      sales
        ? 'Kapora, teslimat ve şasi bazında bakım geçmişi'
        : 'Teslim alınan araçlar ve şube bazında yedek parçalar',
      sales ? link('stok', 'Stoktan satış yap', 'btn primary') : link('siparis', 'Siparişleri aç'),
    ) +
    (sales
      ? stats([
          ['Satılan araç', sold.length],
          ['Alınan kapora ve ara ödemeler', money(sum(active, (b) => paid(b.sale)))],
          ['Bekleyen tahsilat', money(sum(active, (b) => b.sale.price - paid(b.sale)))],
          ['Brüt kâr (KDV hariç)', money(sum(sold, (b) => b.sale.price / 1.2 - b.cost))],
        ])
      : stats([
          ['Satışa hazır', db.bikes.length - active.length - sold.length],
          ['Rezerve', active.length],
          ['Satıldı', sold.length],
          ['45 günü aşan stok', db.bikes.filter((b) => !b.sale && age(b) > 45).length],
        ])) +
    `<div class="toolbar row spread">${tabs(sales ? ['Tümü', 'Rezerve', 'Satıldı'] : ['Tümü', ...bikeStates, 'Yedek parça'])}
    ${parts ? '' : `<label class="row search compact">${icon('search')}<input id="find" type="search" placeholder="Şasi, model, plaka, müşteri" aria-label="Araç ara" value="${esc(query)}"></label>`}</div>
    ${
      parts
        ? supplies(false)
        : `<div class="records">${
            list
              .map((b) =>
                btn(
                  'bike:' + b.vin,
                  `${photo(products[b.id], 'thumb')}<div class="grow"><b>${products[b.id].name}</b><small>${b.vin}</small></div>
    <div>${b.sale ? esc(b.sale.name) : branches[b.branch]}<small>${b.sale?.plate || (!b.sale ? age(b) + ' gündür stokta' : money(b.sale.price - paid(b.sale)) + ' kaldı')}</small></div>
    ${tag(bikeStates[state(b)], ['green', 'amber', ''][state(b)])}${icon('chevron-right')}`,
                  'record row',
                ),
              )
              .join('') || empty('Araç bulunamadı')
          }</div>`
    }`
  );
}
function supplies(admin) {
  return `<div class="records">${products
    .filter((p) => admin || !p.cc)
    .map(
      (
        p,
      ) => `<div class="record row">${photo(p, 'thumb')}<div class="grow"><b>${p.name}</b><small>${p.sku}</small></div>
    ${admin ? availability(p.id) : branches.map((s, i) => `<div><small>${s.split(' ')[0]}</small><b>${db.parts[i][p.id]} adet</b></div>`).join('')}</div>`,
    )
    .join('')}</div>`;
}
function bike(b) {
  const p = products[b.id],
    s = b.sale,
    left = s ? s.price - paid(s) : 0;
  let content = pair('Alış (KDV hariç)', money(b.cost));
  if (!s) {
    content += form(
      'reserve:' + b.vin,
      field('customer', 'Örnek müşteri', 'Örn. Can Yılmaz') +
        num('price', 'Satış bedeli (KDV dahil, TL)', Math.round(b.cost * 1.5), 1, 10000000) +
        num('deposit', 'Kapora (TL)', 0, 0, 10000000),
      'Rezervasyon oluştur',
    );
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
            `<label>Kullanılan parça<select name="part"><option value="">Parça kullanılmadı</option>${products
              .filter((p) => !p.cc)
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
  header();
  const pages = {
    siparis: orders,
    merkez: orders,
    cari: finance,
    'merkez-cari': finance,
    stok: () => inventory(false),
    satis: () => inventory(true),
    'merkez-stok': () =>
      heading('Merkez stoğu', 'Siparişlere ayrılan miktarlar düşüldükten sonra kalan adetler') +
      supplies(true),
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
    case 'menu':
      return show('Menü', $('nav').innerHTML + btn('guide', 'Demo rehberi', 'btn'));
    case 'guide':
      return guide();
    case 'alerts':
      return show(
        'Bildirimler',
        alerts()
          .map((o) => btn('order:' + o.id, `SP-${o.id} · ${stages[o.stage]} ${icon('chevron-right')}`, 'btn'))
          .join('') || empty('Bekleyen işlem yok'),
      );
    case 'account':
      return show(
        center() ? 'Vira Motor' : 'Ege Motor',
        pair('Bayi no.', '1042') +
          pair('Şubeler', 'Efeler ve Nazilli') +
          pair('Kullanılabilir limit', money(credit(db).free)) +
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
      draft.branch = '0';
      draft.note = '';
      db = seed();
      save();
      filter = fresh();
      go('katalog');
      toast('Örnek veriler yüklendi.');
      return;
    case 'prices': {
      const rows = [
        ['Stok kodu', 'Ürün', 'Özellik', 'Bayi fiyatı (TL)', 'KDV dahil (TL)', 'Merkez stoğu'],
        ...products.map((p) => [p.sku, p.name, p.color, p.price, p.price * 1.2, db.stock[p.id]]),
      ];
      const url = URL.createObjectURL(
        new Blob(['\ufeff' + rows.map((r) => r.join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }),
      );
      const el = document.createElement('a');
      el.href = url;
      el.download = 'Vira-Motor-demo.csv';
      el.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      return;
    }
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
          `<label>Motor hacmi<select name="cc"><option value="">Tümü</option>${[50, 125, 250, 300, 450].map((n) => `<option value="${n}" ${+filter.cc === n ? 'selected' : ''}>${n} cc</option>`).join('')}</select></label>
      <label class="row"><input type="checkbox" name="stock" ${filter.stock ? 'checked' : ''}> Yalnızca stoktakiler</label>`,
          'Uygula',
        ) + btn('clear', 'Tüm filtreleri temizle', 'text'),
      );
    case 'cat':
      filter.cat = id;
      results();
      return;
    case 'grid':
    case 'list':
      filter.view = cmd;
      results();
      return;
    case 'clear':
      filter = fresh();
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
    case 'product':
      return details(products[id]);
    case 'add':
      changeQty(id, qty + 1);
      modal.close();
      toast(products[id].name + ' sepete eklendi · ' + (qty + 1) + ' adet');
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
    case 'tab':
      tab = +id;
      render();
      return;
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
      return show(
        'Demo ödemesi',
        `<p>Gerçek ödeme alınmaz. Tutar en eski borçtan başlayarak düşülür.</p>${pair('Borç', money(credit(db).debt))}` +
          form(
            'pay',
            num('amount', 'Ödeme tutarı (TL)', credit(db).debt, 1, credit(db).debt) +
              '<label>Yöntem<select name="method"><option>Havale</option><option>Banka kartı</option></select></label>',
            'Ödemeyi kaydet',
          ),
      );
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
  const [cmd, id] = el.dataset.form.split(':');
  const f = Object.fromEntries(new FormData(el));
  const b = getBike(id);
  switch (cmd) {
    case 'search':
      filter = { ...fresh(), search: f.term };
      go('katalog');
      requestAnimationFrame(() => $('#catalog')?.scrollIntoView());
      return;
    case 'filters':
      filter.cc = f.cc;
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
  if (el) attempt(() => click(el.dataset.do));
  if (e.target.closest('a')) {
    modal.close();
    if (e.target.closest('a').hash === '#katalog') {
      filter = fresh();
      if (current() === 'katalog') render();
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
  if (el.id === 'sort') {
    filter.sort = el.value;
    results();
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
  if (el.id === 'find') {
    query = el.value;
    const temp = document.createElement('div');
    temp.innerHTML = inventory(current() === 'satis');
    $('.records').replaceWith(temp.querySelector('.records'));
  }
});
window.addEventListener('hashchange', () => {
  modal.close();
  tab = 0;
  query = '';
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
    db = JSON.parse(e.newValue);
    modal.close();
    render();
    toast('Başka bir sekmedeki değişiklikler yüklendi.');
  }
});
render();
