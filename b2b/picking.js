import { products } from './products.js';
import { branches, sum } from './model.js';
import { date, esc, icon, btn, photo, selectOptions, empty } from './ui.js';
import { locationName } from './inventory.js';

export function pickOrders(db, branch = '', id = null) {
  return db.orders
    .filter(
      (o) => o.stage === 1 && (id === null || id === o.id) && (branch === '' || o.branch === Number(branch)),
    )
    .sort((a, b) => a.times[0] - b.times[0]);
}
export function pickRows(orders) {
  const byProduct = new Map();
  for (const order of orders) {
    for (const { id, qty } of order.lines) {
      if (!byProduct.has(id)) byProduct.set(id, { product: products[id], qty: 0, lines: [] });
      const group = byProduct.get(id);
      group.qty += qty;
      group.lines.push({
        order: order.id,
        branch: order.branch,
        qty,
        done: order.picked?.includes(id) ?? false,
      });
    }
  }
  return Array.from(byProduct.values()).sort((a, b) => a.product.sku.localeCompare(b.product.sku, 'tr'));
}
export function setPicked(o, id, checked) {
  if (!o || o.stage !== 1 || !o.lines.some((l) => l.id === id))
    throw Error('Ürün bu siparişin toplama listesinde bulunmuyor.');
  const selected = new Set(o.picked || []);
  if (checked) selected.add(id);
  else selected.delete(id);
  o.picked = [...selected];
}
const pickedCount = (o) => o.lines.filter((l) => o.picked?.includes(l.id)).length;
export function pickingStatus(orders) {
  const count = sum(orders, (o) => o.lines.length);
  const done = sum(orders, pickedCount);
  return done === count ? 'Tüm kalemler hazır' : count + ' kalemden ' + done + ' tanesi hazır';
}
export function packingActions(orders) {
  return orders
    .map((o) => {
      const ready = pickedCount(o) === o.lines.length;
      return `<div class="pack-order">
   <div><b>SP-${o.id} · ${locationName(o.branch)}</b><small>${pickedCount(o)} / ${o.lines.length} kalem hazır</small></div>
   ${ready ? btn('stage:' + o.id + ':2', 'Sevk et', 'btn primary') : btn('order:' + o.id, 'Siparişi aç', 'btn')}
   ${o.note ? `<p>${esc(o.note)}</p>` : ''}
   </div>`;
    })
    .join('');
}
export function pickingSheet(db, branch, id) {
  const orders = pickOrders(db, branch, id);
  const rows = pickRows(orders);
  const title =
    id !== null
      ? 'SP-' + id + ' · ' + locationName(orders[0].branch)
      : branch === ''
        ? 'Tüm şubeler'
        : locationName(Number(branch));
  return `<div class="pick-top">
   <div><b>Ege Motor · ${title}</b><small>${date(Date.now())} · ${orders.length} sipariş</small></div>
   ${id === null ? `<select class="no-print" aria-label="Toplama şubesi" id="pick-branch">${selectOptions([['', 'Tüm şubeler'], ...branches.map((_, i) => [i, locationName(i)])], branch)}</select>` : btn('order:' + id, 'Siparişe dön', 'text')}
   ${rows.length ? btn('print', icon('printer', 17) + 'Yazdır', 'btn') : ''}
 </div>
 ${
   rows.length
     ? `<div class="pick-progress" role="status">${pickingStatus(orders)}</div>
 <div class="pick-list">${rows
   .map(
     ({ product: p, qty, lines }) => `<section class="pick-group">
   <div class="pick-sku">${photo(p, 'thumb')}<div><strong>${p.name}</strong><small>${p.sku} · ${p.color}</small></div>
   <b>${qty} ${p.unit}</b></div>
   ${lines
     .map(
       (
         l,
       ) => `<label class="pick-check"><input type="checkbox" data-pick="${l.order}" value="${p.id}" ${l.done ? 'checked' : ''}>
   <span class="pick-mark">${l.done ? 'Hazır' : 'Bekliyor'}</span><span>SP-${l.order} · ${locationName(l.branch)}</span><b>${l.qty} ${p.unit}</b></label>`,
     )
     .join('')}
 </section>`,
   )
   .join('')}</div>
 <section><h3>Sevkiyat</h3><div id="pack-actions">${packingActions(orders)}</div></section>`
     : empty('Bu şubede hazırlanacak sipariş yok')
 }`;
}
