import { products, normalize } from './products.js';
import { sum, branches, stages, day } from './model.js';
import { btn, esc, empty, icon, tag, money, date, photo, link, pair, selectOptions } from './ui.js';

const names = [
  'Sipariş alındı',
  'Merkez onayladı',
  'Sevk edildi',
  'Şube teslim aldı',
  'Bayi iptal etti',
  'Merkez reddetti',
];
const statuses = ['amber', '', '', 'green', 'red', 'red'];
const status = (o) => tag(stages[o.stage], statuses[o.stage]);
const quantities = (o) => sum(o.lines, (l) => l.qty);
export const orderFilters = () => ({ query: '', branch: '' });

export function visibleOrders(db, tab, { query, branch }) {
  const needle = normalize(query);
  const ids =
    needle && new Set(db.bikes.filter((b) => normalize(b.vin).includes(needle)).map((b) => b.order));
  return db.orders.filter((o) => {
    if (tab && o.stage + 1 !== tab && !(tab === 5 && o.stage === 5)) return false;
    if (branch !== '' && Number(branch) !== o.branch) return false;
    if (!needle || ids.has(o.id)) return true;
    const keys = [
      'SP-' + o.id,
      branches[o.branch],
      o.shipment?.number || '',
      ...o.lines.flatMap((l) => [products[l.id].sku, products[l.id].name]),
    ];
    return keys.some((s) => normalize(s).includes(needle));
  });
}
export function orderTools(filters) {
  return `<div class="stock-toolbar row">
    <label class="row search compact">${icon('search')}<input id="order-find" type="search" placeholder="Sipariş, ürün, sevk no. veya şasi" aria-label="Sipariş ara" value="${esc(filters.query)}"></label>
    <select id="order-branch" aria-label="Teslimat şubesi">${selectOptions([['', 'Tüm şubeler'], ...branches.map((s, i) => [i, s])], filters.branch)}</select>
    ${btn('orders-export', icon('download', 16) + 'Listeyi indir', 'btn')}
  </div>`;
}
export function exportOrders(list) {
  return [
    ['Sipariş', 'Şube', 'Tarih', 'Durum', 'Ürünler', 'Adet', 'KDV dahil (TL)', 'Sevk no.', 'Vade'],
    ...list.map((o) => [
      'SP-' + o.id,
      branches[o.branch],
      date(o.times[0]),
      stages[o.stage],
      o.lines.map((l) => products[l.id].sku + ' × ' + l.qty).join(', '),
      quantities(o),
      o.total,
      o.shipment?.number || '',
      o.times[2] ? date(o.times[2] + 30 * day) : '',
    ]),
  ];
}
export function orderRecords(list) {
  const records = list
    .map((o) => {
      const first = products[o.lines[0].id];
      const other = o.lines.length > 1 ? ' + ' + (o.lines.length - 1) + ' ürün' : '';
      return btn(
        'order:' + o.id,
        `
      <div class="order-title">${photo(first, 'thumb')}<div><strong>SP-${o.id}</strong><small>${date(o.times[0])}</small></div></div>
      <div class="order-products"><b>${first.name}${other}</b><small>${branches[o.branch]}</small></div>
      <div class="order-cost"><b>${money(o.total)}</b><small>${quantities(o)} adet</small></div>
      ${status(o)}${icon('chevron-right')}`,
        'record order-row',
      );
    })
    .join('');
  return `<div class="records order-records">${records || empty('Eşleşen sipariş yok', btn('all-orders', 'Tüm siparişler', 'btn'))}</div>`;
}

function actions(o, admin) {
  const action = (stage, label, css = 'primary') => btn('stage:' + o.id + ':' + stage, label, 'btn ' + css);
  const request = () => btn('dispatch:' + o.id, 'Sevk talep et', 'btn primary');
  switch (o.stage) {
    case 0:
      return admin
        ? action(1, 'Siparişi onayla') + action(5, 'Reddet', 'danger')
        : request() + action(4, 'Siparişi iptal et', 'danger');
    case 1:
      return admin
        ? btn('picks:' + o.id, icon('clipboard-check', 16) + 'Toplama listesi', 'btn') + action(2, 'Sevk et')
        : request();
    case 2:
      return admin ? '' : action(3, 'Teslim al ve stoğa ekle');
    case 3: {
      if (admin) return link('merkez-cari', 'Bayi hesabına git');
      const mixed = o.units > 0 && quantities(o) > o.units;
      return (
        btn('received:' + o.id, o.units ? 'Araçları stokta gör' : 'Parçaları stokta gör', 'btn primary') +
        (mixed ? btn('received:' + o.id + ':parts', 'Parçaları stokta gör', 'btn') : '') +
        btn('repeat:' + o.id, 'Tekrar sipariş ver', 'btn')
      );
    }
    default:
      return admin ? '' : btn('repeat:' + o.id, 'Sepete tekrar ekle', 'btn');
  }
}

export function orderContent(db, o, admin, submitted, breakdown) {
  const s = o.stage;
  const vinList = db.bikes.filter((b) => b.order === o.id);
  const tracking = o.shipment
    ? `<div class="dispatch">
    ${icon('truck', 21)}<div><b>${esc(o.shipment.number)}</b><small>${esc(o.shipment.carrier)} · ${s === 2 ? 'Tahmini teslim ' + date(o.shipment.eta) : 'Teslim ' + date(o.times[3])}</small></div>
  </div>`
    : '';
  const timeLine = `<ol class="order-steps">${o.times.map((at, i) => (at ? `<li><b>${names[i]}</b><time>${date(at)}</time></li>` : '')).join('')}</ol>`;
  return `
  ${submitted ? `<div class="notice row no-print">${icon('circle-check')}Sipariş alındı. Ürünler şubeniz için ayrıldı.</div>` : ''}
  <div class="order-header row spread"><div><b>Ege Motor · ${branches[o.branch]}</b><small>${date(o.times[0])} · ${quantities(o)} adet</small></div>${status(o)}</div>
  ${o.lines.length > 4 ? btn('order-summary', money(o.total) + ' · Özet ve işlemler' + icon('chevron-down', 16), 'btn order-jump no-print') : ''}
  ${o.note ? `<p class="notice">Bayi notu · ${esc(o.note)}</p>` : ''}
  ${o.reason ? `<p class="warn">İşlem nedeni · ${esc(o.reason)}</p>` : ''}
  <div class="order-body">
    <section class="order-lines"><h3>Sipariş kalemleri</h3>
      ${o.lines
        .map(
          (l) => `<div class="row item">
        ${photo(products[l.id], 'thumb')}
        <div class="grow"><b>${products[l.id].name}</b><small>${products[l.id].sku}</small><small>${l.qty} × ${money(l.unit)}</small></div>
        <b>${money(l.unit * l.qty)}</b>
      </div>`,
        )
        .join('')}
    </section>
    <aside class="order-bill stack" tabindex="-1" aria-label="Sipariş özeti">${breakdown(o)}
      ${s < 2 ? '<p>Stok ve limit ayrıldı. Borç sevkte oluşur.</p>' : s < 4 ? pair('Son ödeme', date(o.times[2] + 30 * day)) : '<p>Ayrılan stok ve limit serbest bırakıldı.</p>'}
      ${tracking}
      ${timeLine}
    </aside>
  </div>
  ${vinList.length ? `<details class="stock-log serials"><summary>Şasi listesi (${vinList.length})</summary>${vinList.map((b) => pair(products[b.id].name, b.vin)).join('')}</details>` : ''}
  <div class="order-actions row no-print">${actions(o, admin)}${btn('print', icon('printer', 17) + 'Yazdır', 'btn')}</div>`;
}

export function confirmStage(o, to) {
  const cancel = to === 4;
  const shipping = to === 2;
  const reasons = cancel
    ? ['Sipariş değişikliği', 'Yanlış ürün veya adet', 'Teslimat değişikliği']
    : ['Stok farkı', 'Bayi talebi', 'Sipariş bilgisi eksik'];
  const carriers = ['Vira dağıtım aracı', 'Bölge lojistik'];
  return `${pair('Teslimat', branches[o.branch])}${pair('Toplam', money(o.total))}
  ${
    shipping
      ? `${o.picked && o.picked.length < o.lines.length ? `<p class="warn">${o.lines.length - o.picked.length} kalem henüz hazır işaretlenmedi.</p>${btn('picks:' + o.id, 'Toplama listesine dön', 'btn')}` : ''}
  <p>Sevkle birlikte sipariş cari hesaba borç yazılacak. Ödeme süresi 30 gün.</p>
  <label>Sevk yöntemi<select id="shipment-choice">${carriers.map((v) => `<option>${v}</option>`).join('')}</select></label>
  <label>Tahmini teslim süresi<select id="shipment-days">${[1, 2, 3, 5, 7].map((n) => `<option value="${n}" ${n === 2 ? 'selected' : ''}>${n} gün</option>`).join('')}</select></label>`
      : `<p>Ayrılan stok ve limit serbest bırakılacak.</p>
  <label>İşlem nedeni<select id="reason">${reasons.map((v) => `<option>${v}</option>`).join('')}</select></label>`
  }
  ${btn('confirm:' + o.id + ':' + to, shipping ? 'Sevki onayla' : cancel ? 'İptali onayla' : 'Reddi onayla', 'btn primary')}
  ${btn('order:' + o.id, 'Siparişe dön', 'btn')}`;
}
