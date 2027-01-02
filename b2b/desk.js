import { products, spares, normalize } from './products.js';
import { credit, invoices, paid, sum, stages } from './model.js';
import { visibleOrders } from './orders-view.js';
import {
  partMin,
  locationName,
  shortage,
  incoming,
  state,
  availableAgain,
  selectBikes,
} from './inventory.js';
import { date, money, esc, icon, photo, link, btn, empty, pair, form, num } from './ui.js';
import { dayNumber, dueText } from './statement.js';

const matchesBranch = (b, branch) => branch === '' || b.branch === Number(branch);
const row = (key, image, title, caption, action, detail = '') =>
  btn(
    key,
    `
    ${image}<div class="work-title"><strong>${title}</strong><small>${caption}</small></div>
    <div class="work-next"><b>${action}</b>${detail ? `<small>${detail}</small>` : ''}</div>${icon('chevron-right', 18)}`,
    'work-row',
  );
const thumb = (p) => photo(p, 'work-image');
export function restockNeeds(db, branch = '') {
  return db.parts.flatMap((site, i) => {
    if (!matchesBranch({ branch: i }, branch)) return [];
    return spares.flatMap((p) => {
      const due = incoming(db, p.id, i);
      const qty = shortage(db, p.id, i) - due;
      return qty > 0 ? [{ p, branch: i, qty, stock: site[p.id], due }] : [];
    });
  });
}

export function tasks(db, branch = '') {
  const jobs = [];
  const orders = db.orders.filter((o) => matchesBranch(o, branch));
  for (const stage of [2, 1, 0]) {
    for (const o of orders.filter((o) => o.stage === stage)) {
      const parts = sum(o.lines, (l) => l.qty) - o.units;
      const amount = [o.units && o.units + ' araç', parts && parts + ' parça'].filter(Boolean).join(' ve ');
      const title =
        stage === 2 ? 'Yoldaki sevkiyat' : stage === 1 ? 'Hazırlanan sipariş' : 'Onay bekleyen sipariş';
      const when = o.shipment ? 'Tahmini teslim ' + date(o.shipment.eta) : date(o.times[0]);
      jobs.push(
        row(
          'order:' + o.id,
          thumb(products[o.lines[0].id]),
          title + ' · ' + locationName(o.branch),
          'SP-' + o.id + ' · ' + amount,
          stage === 2 ? 'Teslimatı incele' : 'Siparişi aç',
          when,
        ),
      );
    }
    if (stage === 2)
      for (const b of db.bikes.filter((b) => state(b) === 1 && matchesBranch(b, branch))) {
        const balance = b.sale.price - paid(b.sale);
        jobs.push(
          row(
            'balance:' + b.vin,
            thumb(products[b.id]),
            esc(b.sale.name) + ' · ' + products[b.id].name,
            'Rezervasyon · ' + locationName(b.branch),
            balance ? 'Tahsilat al' : 'Teslim et',
            balance ? money(balance) + ' kaldı' : 'Ödeme tamamlandı',
          ),
        );
      }
  }
  const today = dayNumber(Date.now());
  const followups = db.bikes
    .filter(
      (b) => matchesBranch(b, branch) && b.services[0]?.next && dayNumber(b.services[0].next) <= today + 7,
    )
    .sort((a, b) => a.services[0].next - b.services[0].next);
  for (const b of followups) {
    const next = b.services[0].next;
    jobs.push(
      row(
        'bike:' + b.vin,
        thumb(products[b.id]),
        esc(b.sale.plate) + ' · ' + products[b.id].name,
        'Bakım · ' + date(next) + ' · ' + locationName(b.branch),
        'Servis kaydını aç',
        dueText(next),
      ),
    );
  }
  for (const { p, branch: i, qty, stock, due } of restockNeeds(db, branch)) {
    jobs.push(
      row(
        'need:' + p.id + ':' + i,
        thumb(p),
        p.name + ' · ' + locationName(i),
        p.sku + ' · Stok ' + stock + (due ? ' · Gelecek ' + due : ''),
        'Stoğu tamamla',
        qty + ' ' + p.unit + ' eksik',
      ),
    );
  }
  for (const id of availableAgain(db)) {
    const product = products[id];
    jobs.push(
      row(
        'product:' + product.id,
        thumb(product),
        product.name,
        product.sku + ' · Merkeze geldi',
        'Ürünü incele',
        db.stock[product.id] + ' ' + product.unit,
      ),
    );
  }
  return jobs;
}

export function dealerDesk(db, branch) {
  const work = tasks(db, branch);
  const { free, debt, held } = credit(db);
  const due = invoices(db)[0];
  const day = new Date().toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  });
  const name = branch === '' ? 'Günlük işlemler' : locationName(Number(branch)) + ' şubesi';
  return `<div class="desk-heading">
 <div><h1>${name}</h1><p>${day}</p></div>
 <div class="row desk-actions">${btn('bulk', icon('list-plus') + 'Hızlı sipariş', 'btn')}${link('katalog', icon('plus') + 'Yeni sipariş', 'btn primary')}</div></div>
 <div class="desk-layout">
 <section class="work">
 <div class="work-head"><h2>Bekleyen işler</h2>
 <select aria-label="İş listesindeki şube" id="work-branch"><option value="">Tüm şubeler</option>${db.parts.map((_, i) => `<option value="${i}" ${String(i) === branch ? 'selected' : ''}>${locationName(i)}</option>`).join('')}</select></div>
 ${work.slice(0, 5).join('') || empty('Bu şubede bekleyen iş yok')}
 ${work.length > 5 ? `<details class="more-jobs"><summary>Diğer ${work.length - 5} işi göster</summary>${work.slice(5).join('')}</details>` : ''}
 </section>
 <aside class="desk-side">
 <section class="desk-account">
 <div class="row spread"><h2>${branch === '' ? 'Cari hesap' : 'Bayi cari hesabı'}</h2>${link('cari', 'Hesabı aç' + icon('chevron-right', 16), 'text row')}</div>
 ${pair('Kullanılabilir limit', money(free))}
 ${pair('Açık borç', money(debt))}
 ${held ? pair('Siparişlere ayrılan', money(held)) : ''}
 ${due ? `<div class="next-due"><div><small>İlk vade · ${date(due.due)} · ${dueText(due.due)}</small><strong>${money(due.remaining)}</strong></div>${btn('pay-next', 'Ödeme yap', 'btn')}</div>` : '<p>Ödenecek borç yok.</p>'}
 </section>
 <button type="button" class="desk-promo" data-do="campaign">
 <span>3 araç ve üzeri</span><strong>%5 ek iskonto</strong>
 <span class="row">Koşulları gör ${icon('arrow-right', 16)}</span>
 </button>
 </aside>
 </div>`;
}

export function lookup(db, value) {
  const needle = normalize(value);
  if (!needle) return '';
  const groups = [];
  function group(name, items) {
    if (items.length) groups.push(`<section><h3>${name}</h3>${items.slice(0, 4).join('')}</section>`);
  }
  const entry = (key, name, caption) =>
    btn(key, `<span>${name}<small>${caption}</small></span>${icon('chevron-right', 16)}`, 'lookup-result');
  const bikes = selectBikes(db, { query: value, branch: '', tab: 0 });
  group(
    'Bayi stoğu',
    bikes.map((b) =>
      entry(
        'bike:' + b.vin,
        products[b.id].name + ' · ' + esc(b.sale?.name || locationName(b.branch)),
        (b.sale?.plate ? esc(b.sale.plate) + ' · ' : '') + b.vin,
      ),
    ),
  );
  group(
    'Siparişler',
    visibleOrders(db, 0, { query: value, branch: '' }).map((o) =>
      entry(
        'order:' + o.id,
        'SP-' + o.id + ' · ' + locationName(o.branch),
        stages[o.stage] + ' · ' + date(o.times[0]),
      ),
    ),
  );
  const matches = products.filter((p) =>
    normalize([p.name, p.sku, p.type, p.color].join(' ')).includes(needle),
  );
  group(
    'Katalog',
    matches.map((p) => entry('product:' + p.id, p.name, p.sku + ' · ' + money(p.price) + ' + KDV')),
  );
  return groups.join('') || '<p>Bu aramayla eşleşen kayıt yok.</p>';
}

export function restockPlan(db, id, to) {
  const target = restockNeeds(db, String(to)).find((item) => item.p.id === id);
  if (!target) throw Error('Bu parça için açık ihtiyaç kalmadı.');
  const { p, qty, stock, due } = target;
  const from = 1 - to;
  const spare = db.parts[from][id] - partMin(db, id, from);
  const transfer = Math.min(spare, qty);
  const place = locationName(to);
  return `<div class="row"><img src="./assets/${id}.webp" class="thumb" alt=""><div><b>${p.name}</b><small>${p.sku} · ${place} şubesi</small></div></div>
 ${pair('Mevcut stok', stock + ' ' + p.unit)}
 ${pair('Siparişte', due + ' ' + p.unit)}
 ${pair('Alt sınır', partMin(db, id, to) + ' ' + p.unit)}
 ${pair('Açık ihtiyaç', qty + ' ' + p.unit)}
 ${
   transfer > 0
     ? `<div class="notice">${locationName(from)} şubesinde alt sınırın üzerinde ${spare} ${p.unit} var. ${transfer < qty ? 'Kısmi aktarım yapabilirsiniz.' : 'Merkezden sipariş vermeden eksiği kapatabilirsiniz.'}</div>
 ${btn('send-stock:' + id + ':' + to + ':' + transfer, locationName(from) + ' şubesinden ' + transfer + ' ' + p.unit + ' aktar', 'btn primary')}`
     : ''
 }
 ${db.stock[id] ? btn('supply:' + id + ':' + to, 'Merkezden sipariş ver', transfer > 0 ? 'btn' : 'btn primary') : btn('product:' + id, 'Merkez stok takibi', 'btn')}
 ${btn('part:' + id, 'Stok hareketlerini aç', 'text')}`;
}

export function collection(b) {
  const sale = b.sale,
    left = sale.price - paid(sale);
  return `<div class="row">${photo(products[b.id], 'thumb')}<div><strong>${esc(sale.name)}</strong><small>${products[b.id].name} · ${locationName(b.branch)}</small><small>${b.vin}</small></div></div>
 ${pair('Satış tutarı', money(sale.price))}
 ${pair('Tahsil edilen', money(paid(sale)))}
 ${pair('Kalan', money(left))}
 ${
   left
     ? form('collect:' + b.vin, num('amount', 'Tahsil edilen tutar (TL)', left, 1, left), 'Tahsilatı kaydet')
     : form(
         'deliver:' + b.vin,
         '<label>Plaka<input name="plate" required maxlength="14" placeholder="09 ABC 123"></label>',
         'Teslimatı tamamla',
       )
 }
 ${btn('bike:' + b.vin, 'Satış ayrıntıları', 'text')}`;
}

export function retailOffer(b, customer, price) {
  const p = products[b.id];
  return `<div class="row spread"><b>Ege Motor · ${locationName(b.branch)}</b><span>${date(Date.now())}</span></div>
 <div class="offer-picture">${photo(p)}</div>
 <h3>${p.name} · ${p.color}</h3>
 ${pair('Müşteri', esc(customer))}
 ${pair('Model kodu', p.sku)}
 ${pair('Motor hacmi', p.cc + ' cc')}
 ${pair('Şanzıman', p.gear)}
 <div class="total">${pair('KDV dahil fiyat', money(price))}</div>
 <p>Bu teklif araç rezervasyonu oluşturmaz.</p>
 <div class="offer-actions no-print">${btn('print', icon('printer', 17) + 'Teklifi yazdır', 'btn primary')}
 ${btn('offer-edit:' + b.vin, 'Düzenle', 'btn')}${btn('offer-book:' + b.vin, 'Rezervasyona geç', 'btn')}</div>`;
}
