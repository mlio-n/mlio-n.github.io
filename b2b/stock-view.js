import { products } from './products.js';
import { sum, paid } from './model.js';
import { icon, btn, tag, esc, money, empty, photo, selectOptions, pair, form, num, statTable } from './ui.js';
import {
  locationName,
  state,
  bikeStates,
  isOld,
  age,
  branchChoices,
  selectBikes,
  selectSupplies,
  shortage,
  partMin,
  incoming,
  movements,
} from './inventory.js';

const dateTime = (at) =>
  new Date(at).toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
export const freshStock = () => ({ branch: '', low: false, sort: '', query: '' });

export function stockStats(db, branch, sales, stats, tab) {
  const list = db.bikes.filter((b) => branch === '' || b.branch === Number(branch));
  const sold = list.filter((b) => state(b) === 2);
  const active = list.filter((b) => state(b) === 1);
  return sales
    ? stats([
        ['Satılan araç', sold.length],
        ['Kapora ve ara ödemeler', money(sum(active, (b) => paid(b.sale)))],
        ['Bekleyen tahsilat', money(sum(active, (b) => b.sale.price - paid(b.sale)))],
        ['Brüt kâr (KDV hariç)', money(sum(sold, (b) => b.sale.price / 1.2 - b.cost))],
      ])
    : `<div class="stats stock-stats">${[
        ['Satışa hazır', list.length - sold.length - active.length, 1],
        ['Rezerve', active.length, 2],
        ['Satıldı', sold.length, 3],
        ['45 günü aşan stok', list.filter((b) => isOld(b)).length, 5],
      ]
        .map(([label, value, key]) =>
          btn(
            'tab:' + key,
            `<span>${label}</span><strong>${value} ${icon(tab === key ? 'check' : 'chevron-right', 17)}</strong>`,
            tab === key ? 'selected' : '',
          ),
        )
        .join('')}</div>`;
}
export function stockTools(filter, parts, center) {
  const branchBox = center
    ? ''
    : `<select aria-label="Şube" id="stock-branch">${selectOptions([['', 'Tüm şubeler'], ...branchChoices], filter.branch)}</select>`;
  const search = parts
    ? center
      ? 'Ürün adı veya stok kodu'
      : 'Ürün, stok kodu, sipariş no.'
    : 'Şasi, model, plaka, müşteri';
  return `<div class="stock-toolbar row">
    <label class="row search compact">${icon('search')}<input id="find" type="search" placeholder="${search}" aria-label="${search}" value="${esc(filter.query)}"></label>
    ${branchBox}
    ${
      parts
        ? `<label class="row"><input type="checkbox" id="low" ${filter.low ? 'checked' : ''}>${center ? '5 adetten az' : 'Eksik stok'}</label>`
        : `<select aria-label="Araçları sırala" id="stock-sort">${selectOptions(
            [
              ['', 'Son gelenler'],
              ['age', 'En uzun bekleyen'],
              ['name', 'Model adına göre'],
            ],
            filter.sort,
          )}</select>`
    }
    ${btn('stock-csv', icon('download', 16) + 'Listeyi indir', 'btn')}
  </div>`;
}

export function stockRecords(db, filter, parts, center, availability) {
  if (parts) return supplyRecords(db, filter, center, availability);
  const list = selectBikes(db, filter);
  const noData = empty('Bu seçimle eşleşen araç yok', btn('all-stock', 'Tümünü göster', 'btn'));
  return `<div class="records inventory-list">${
    list
      .map((b) => {
        const p = products[b.id];
        const who = b.sale ? esc(b.sale.name) : locationName(b.branch);
        const balance = b.sale ? b.sale.price - paid(b.sale) : 0;
        return btn(
          'bike:' + b.vin,
          `${photo(p, 'thumb')}<div class="grow"><b>${p.name}</b><small>${b.vin}</small></div>
      <div>${who}<small class="${isOld(b) ? 'amber' : ''}">${b.sale?.plate || (!b.sale ? age(b) + ' gündür stokta' : balance ? money(balance) + ' kaldı' : 'Teslime hazır')}</small></div>
      ${tag(bikeStates[state(b)], ['green', 'amber', ''][state(b)])}${icon('chevron-right')}`,
          'record row',
        );
      })
      .join('') || noData
  }</div>`;
}

function supplyRecords(db, filter, admin, availability) {
  const list = selectSupplies(db, filter, admin);
  const showAll = btn('all-stock', 'Filtreleri temizle', 'btn');
  return `<div class="records supplies">${
    list
      .map((p) => {
        const levels = branchChoices.map(([i, name]) => {
          const n = db.parts[i][p.id];
          const short = shortage(db, p.id, i);
          return `<div class="spot"><small>${name}</small><b>${n} ${p.unit}</b>
        ${short ? `<small class="amber">${short} eksik</small>` : ''}</div>`;
        });
        return btn(
          (admin ? 'warehouse:' : 'part:') + p.id,
          `${photo(p, 'thumb')}
       <div class="grow"><b>${p.name}</b><small>${p.sku}</small></div>
       ${admin ? availability(p.id) : levels.join('')}${icon('chevron-right')}`,
          'record row',
        );
      })
      .join('') || empty(filter.low ? 'Bu seçimde eksik stok yok' : 'Ürün bulunamadı', showAll)
  }</div>`;
}

function logList(entries, label = 'Stok hareketleri') {
  if (!entries.length) return '';
  return `<details class="stock-log"><summary>${label} (${entries.length})</summary>
    ${entries
      .map(
        (m) => `<div class="row spread"><div>${m.label}<small>${dateTime(m.at)}</small></div>
      <b>${m.transfer ? '' : m.qty > 0 ? '+' : ''}${m.qty} adet</b></div>`,
      )
      .join('')}
  </details>`;
}
export function stockDetail(db, p, admin, availability) {
  const head = `<div class="row stock-product">${photo(p, 'thumb')}<div><b>${p.sku}</b><small>${p.color} · ${p.type}</small></div></div>`;
  const log = logList(movements(db, p.id, admin));
  if (admin) {
    const committed = sum(db.orders, (o) => (o.stage < 2 ? o.lines.find((l) => l.id === p.id)?.qty || 0 : 0));
    return (
      head +
      statTable([
        ['Siparişe açık', db.stock[p.id] + ' ' + p.unit],
        ['Ayrılmış', committed + ' ' + p.unit],
        ['Fiziksel stok', db.stock[p.id] + committed + ' ' + p.unit],
      ]) +
      form('receipt:' + p.id, num('qty', 'Merkeze gelen miktar', 1, 1, 9999), 'Stok girişi yap') +
      log
    );
  }
  return (
    head +
    pair('Merkez stoğu', availability(p.id)) +
    `<div class="branch-list">${branchChoices
      .map(([i, name]) => {
        const n = db.parts[i][p.id],
          short = shortage(db, p.id, i);
        const open = incoming(db, p.id, i);

        return `<section>
        <div class="row spread"><h3>${name}</h3>${tag(n + ' ' + p.unit, short ? 'amber' : 'green')}</div>
        <p>Alt sınır ${partMin(db, p.id, i)} · Gelecek ${open}</p>
        ${short ? `<small class="amber">Alt sınırın ${short} altında</small>` : ''}
        <div class="part-actions">
         ${n ? btn('move-part:' + p.id + ':' + i, locationName(1 - i) + ' şubesine aktar', 'btn') : ''}
         ${db.stock[p.id] ? btn('supply:' + p.id + ':' + i, 'Sipariş ver', 'btn primary') : ''}
        </div>
      </section>`;
      })
      .join('')}</div>
    ${btn('minimum:' + p.id, icon('sliders-horizontal', 17) + 'Stok alt sınırını ayarla', 'btn')}
    ${log}`
  );
}

export function minimumForm(db, p) {
  return (
    `<p>Bir şubedeki miktar bu sınırın altına inince ürün eksik stok listesine girer. Uyarıyı kapatmak için 0 yazın.</p>` +
    form(
      'minimum:' + p.id,
      branchChoices
        .map(([i, name]) => num('b' + i, name + ' alt sınırı', partMin(db, p.id, i), 0, 9999))
        .join(''),
      'Sınırları kaydet',
    )
  );
}

export function supplyForm(db, p, i) {
  const open = incoming(db, p.id, i),
    room = db.stock[p.id] - (db.cart[p.id] || 0);
  const suggestion = Math.min(room, Math.max(1, shortage(db, p.id, i) - open));
  return (
    statTable([
      ['Teslimat şubesi', locationName(i)],
      ['Şube stoğu', db.parts[i][p.id]],
      ['Beklenen miktar', open],
      ['Sepette', db.cart[p.id] || 0],
    ]) +
    (room > 0
      ? form(
          'supply:' + p.id + ':' + i,
          num('qty', 'Eklenecek miktar', suggestion, 1, room) +
            (Object.keys(db.cart).length
              ? `<p class="notice">Sepetin tamamı için teslimat şubesi ${locationName(i)} olacak.</p>`
              : ''),
          'Sepete ekle ve incele',
        )
      : btn('cart', 'Sepeti aç', 'btn primary'))
  );
}

export function transferForm(db, p, from, bike) {
  const to = 1 - from;
  const count = bike ? 1 : db.parts[from][p.id];
  const who = bike ? pair('Şasi', bike.vin) : pair('Çıkış stoğu', count + ' ' + p.unit);
  return `${who}${pair('Gönderen', locationName(from))}${pair('Teslim alan', locationName(to))}
    ${form(
      bike ? 'move-bike:' + bike.vin : 'move-part:' + p.id + ':' + from,
      (bike ? '' : num('qty', 'Aktarılacak miktar', 1, 1, count)) +
        '<p>Aktarımı onayladığınızda iki şubenin stoğu aynı anda güncellenir.</p>',
      'Aktarımı onayla',
    )}
    ${btn(bike ? 'bike:' + bike.vin : 'part:' + p.id, 'Vazgeç', 'btn')}`;
}

export function bikeTransfers(db, b) {
  const logs = (db.moves || [])
    .filter((m) => m.vin === b.vin)
    .map((m) => ({
      ...m,
      transfer: true,
      label: 'TR-' + m.ref + ' · ' + locationName(m.from) + ' → ' + locationName(m.to),
    }));
  return logList(logs, 'Şube geçmişi');
}
