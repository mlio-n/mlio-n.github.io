import { products, normalize, spares } from './products.js';
import { day, branches, sum } from './model.js';

export const locationName = (place) => branches[place].split(' • ')[0];
export const state = (b) => (!b.sale ? 0 : b.sale.plate ? 2 : 1);
export const bikeStates = ['Stokta', 'Rezerve', 'Satıldı'];
export const age = (b, now = Date.now()) =>
  Math.max(0, Math.floor(((b.sale?.delivered ?? now) - b.at) / day));
export const isOld = (b) => !b.sale && age(b) > 45;
export const partMin = (db, id, branch) =>
  db.minimum?.[branch]?.[id] ?? { 9: 4, 10: 3, 11: 1, 12: 2 }[id] ?? 0;
export const shortage = (db, id, branch) => Math.max(0, partMin(db, id, branch) - db.parts[branch][id]);
export const branchChoices = branches.map((s, i) => [i, locationName(i)]);
export const incoming = (db, id, branch) =>
  sum(db.orders, (o) => {
    if (o.branch !== branch || o.stage > 2) return 0;
    return o.lines.find((l) => l.id === id)?.qty || 0;
  });

function validPart(id) {
  const p = products[id];
  if (!p || p.cc || p.id !== id) throw Error('Yedek parça seçin.');
}
function validLocation(branch) {
  if (!Number.isInteger(branch) || !branches[branch]) throw Error('Şube seçin.');
}
function validLevel(n, minimum) {
  if (!Number.isInteger(n) || n < minimum || n > 9999) throw Error('Miktarı kontrol edin.');
}

export function setMinimum(db, id, branch, qty) {
  validPart(id);
  validLocation(branch);
  validLevel(qty, 0);
  db.minimum ??= branches.map(() => ({}));
  db.minimum[branch][id] = qty;
}

function log(db, data, at) {
  db.moves ??= [];
  const ref = 1001 + db.moves.length;
  db.moves.unshift({ ...data, at, ref });
  return ref;
}

export function transferPart(db, id, from, to, qty, at = Date.now()) {
  validPart(id);
  validLocation(from);
  validLocation(to);
  validLevel(qty, 1);
  if (from === to) throw Error('Giriş ve çıkış şubeleri aynı olamaz.');
  if (db.parts[from][id] < qty) throw Error(locationName(from) + ' şubesinde yeterli parça yok.');
  db.parts[from][id] -= qty;
  db.parts[to][id] += qty;
  return log(db, { kind: 'transfer', id, from, to, qty }, at);
}

export function transferBike(db, vin, to, at = Date.now()) {
  validLocation(to);
  const b = db.bikes.find((b) => b.vin === vin);
  if (!b || b.sale) throw Error('Yalnızca satışa hazır araçlar taşınabilir.');
  const from = b.branch;
  if (to === from) throw Error('Araç zaten bu şubede.');
  b.branch = to;
  return log(db, { kind: 'transfer', id: b.id, from, to, qty: 1, vin }, at);
}

export function replenish(db, id, qty, at = Date.now()) {
  if (!products[id] || products[id].id !== id) throw Error('Ürün bulunamadı.');
  validLevel(qty, 1);
  db.stock[id] += qty;
  return log(db, { kind: 'receipt', id, qty }, at);
}

export function toggleWatch(db, id) {
  if (!products[id]) throw Error('Ürün bulunamadı.');
  db.watching ??= [];
  const existing = db.watching.indexOf(id);
  if (existing < 0) db.watching.push(id);
  else db.watching.splice(existing, 1);
  return existing === -1;
}

export function availableAgain(db) {
  return (db.watching || []).filter((id) => db.stock[id] > 0);
}

// Build the history from posted documents. Legacy orders remain traceable without duplicated events.
export function movements(db, id, center = false) {
  const entries = [];
  for (const o of db.orders) {
    const l = o.lines.find((line) => line.id === id);
    if (!l) continue;
    const ref = 'SP-' + o.id;
    const branch = locationName(o.branch);
    if (center) {
      entries.push({ at: o.times[0], label: ref + ' · Ayrıldı', qty: -l.qty });
      if (o.stage >= 4) entries.push({ at: o.times[o.stage], label: ref + ' · Serbest kaldı', qty: l.qty });
    } else if (o.stage === 3) entries.push({ at: o.times[3], label: ref + ' · ' + branch, qty: l.qty });
  }
  for (const m of db.moves || []) {
    if (m.id !== id) continue;
    if (m.kind === 'receipt' && center)
      entries.push({ at: m.at, label: 'MG-' + m.ref + ' · Merkez girişi', qty: m.qty });
    if (!center && m.kind === 'transfer')
      entries.push({
        at: m.at,
        label: 'TR-' + m.ref + ' · ' + locationName(m.from) + ' → ' + locationName(m.to),
        qty: m.qty,
        transfer: true,
      });
  }
  if (!center)
    for (const bike of db.bikes) {
      for (const s of bike.services) {
        const list = s.parts ?? (s.part != null ? [{ id: s.part, qty: 1 }] : []);
        for (const part of list)
          if (part.id === id)
            entries.push({
              at: s.at,
              label: 'Servis · ' + bike.sale.plate + ' · ' + locationName(bike.branch),
              qty: -part.qty,
            });
      }
    }
  return entries.sort((a, b) => b.at - a.at);
}

export function selectBikes(db, { branch, query, sales, tab, sort }) {
  const needle = normalize(query);
  const list = db.bikes.filter((b) => {
    if (branch !== '' && b.branch !== Number(branch)) return false;
    if (sales && !b.sale) return false;
    if (tab === 5 && !isOld(b)) return false;
    if (tab > 0 && tab < 4 && state(b) !== tab - (sales ? 0 : 1)) return false;
    const p = products[b.id];
    const hay = [
      b.vin,
      p.name,
      p.color,
      p.sku,
      b.sale?.name || '',
      b.sale?.plate || '',
      branches[b.branch],
      'SP-' + b.order,
    ];
    return hay.some((value) => normalize(value).includes(needle));
  });
  if (sort === 'age') list.sort((a, b) => age(b) - age(a));
  if (sort === 'name') list.sort((a, b) => products[a.id].name.localeCompare(products[b.id].name, 'tr'));
  return list;
}
export function selectSupplies(db, { query, branch, low }, center) {
  const term = normalize(query);
  const delivery = !center && db.orders.find((o) => o.stage === 3 && normalize('SP-' + o.id) === term);
  return (center ? products : spares).filter((p) => {
    if (
      delivery
        ? !delivery.lines.some((l) => l.id === p.id)
        : !normalize([p.name, p.sku, p.type, p.color].join(' ')).includes(term)
    )
      return false;
    if (!low) return true;
    return center
      ? db.stock[p.id] < 5
      : branches.some((s, i) => (branch === '' || i === Number(branch)) && shortage(db, p.id, i) > 0);
  });
}
export function exportBikes(list) {
  return [
    ['Şasi', 'Model', 'Renk', 'Şube', 'Sipariş', 'Durum', 'Stokta gün', 'Alış (KDV hariç TL)'],
    ...list.map((b) => [
      b.vin,
      products[b.id].name,
      products[b.id].color,
      locationName(b.branch),
      'SP-' + b.order,
      bikeStates[state(b)],
      age(b),
      b.cost,
    ]),
  ];
}
