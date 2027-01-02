import { models, products, matchesFor } from './products.js';
import { money, btn, pair, icon, photo, selectOptions, statTable } from './ui.js';

const number = (n) => n.toLocaleString('tr-TR');
const details = [
  ['Sınıf', (p) => p.type],
  ['Motor', (p) => p.cc + ' cc'],
  ['Güç', (p) => number(p.power) + ' kW'],
  ['Şanzıman', (p) => p.gear],
  ['Ağırlık', (p) => p.weight + ' kg'],
  ['Depo', (p) => p.tank + ' L'],
  ['Renk', (p) => p.color],
];

const compareSelect = (p, side, other) => `<label>
  <span class="sr-only">${side === 0 ? 'İlk' : 'İkinci'} model</span>
  <select id="compare-${side}">${selectOptions(
    models.filter((m) => m.id !== other.id).map((m) => [m.id, m.name]),
    p.id,
  )}</select>
</label>`;

export function comparison(first, second, availability) {
  const cols = [first, second];
  const rows = [
    ...details,
    ['Merkez stoğu', (p) => availability(p.id)],
    ['Bayi fiyatı + KDV', (p) => money(p.price)],
    ['KDV dahil alış', (p) => money(p.price * 1.2)],
    ['Önerilen satış (KDV dahil)', (p) => money(p.retail)],
  ];
  return `<div class="compare">
    <div class="compare-top">${cols.map((p, i) => `<div>${photo(p)}${compareSelect(p, i, cols[1 - i])}</div>`).join('')}</div>
    <dl>${rows.map(([k, get]) => `<div><dt>${k}</dt>${cols.map((p) => `<dd>${get(p)}</dd>`).join('')}</div>`).join('')}</dl>
    <div class="compare-links">${cols.map((p) => btn('product:' + p.id, p.name + ' incele', 'btn')).join('')}</div>
  </div>`;
}

export function productInfo(p, availability, addButton, branchStocks) {
  const main = `<div class="product-photo">${photo(p, 'large')}</div>`;
  const data = [
    ['Bayi fiyatı', money(p.price) + ' + KDV'],
    ['KDV dahil alış', money(p.price * 1.2)],
    ['Önerilen satış', money(p.retail) + ' (KDV dahil)'],
  ];
  const extra = p.cc
    ? `<div class="detail-extra">
    <div class="row detail-actions">
    ${btn('fit:' + p.id, icon('wrench', 17) + 'Uyumlu parçalar (' + matchesFor(p.id).length + ')', 'btn')}
    ${btn('compare:' + p.id, icon('scale', 17) + 'Karşılaştır', 'btn')}</div>${statTable(details.map(([k, get]) => [k, get(p)]))}</div>`
    : `<div class="detail-extra"><h3>Uyumlu modeller</h3>
      <div class="row detail-actions">${p.models.map((id) => btn('product:' + id, products[id].name + icon('chevron-right', 15), 'btn')).join('')}</div>
      ${statTable([
        ['Şube stoğu • Efeler', branchStocks[0][p.id] + ' ' + p.unit],
        ['Şube stoğu • Nazilli', branchStocks[1][p.id] + ' ' + p.unit],
      ])}
    </div>`;
  return `<div class="product-info">${main}
    <div class="stack">
      ${pair(p.sku, availability(p.id))}
      <p>${p.type} · ${p.color}${p.cc ? '' : ' · 1 ' + p.unit}</p>
      ${statTable(data)}
      ${addButton(p)}
    </div>
    ${extra}
  </div>`;
}
