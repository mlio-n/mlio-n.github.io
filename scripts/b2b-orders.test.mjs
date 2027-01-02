import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, place, advance, day, credit } from '../b2b/model.js';
import { selectBikes, selectSupplies } from '../b2b/inventory.js';
import { exportOrders, orderFilters, visibleOrders, orderContent } from '../b2b/orders-view.js';

test('Sevk süresi doğrulanır, yalnızca bir sevk ve cari kayıt oluşur', () => {
  const db = seed();
  const o = db.orders[0];
  const at = Date.now();
  advance(db, o, 1, true, at);
  const before = structuredClone(db);
  assert.throws(() => advance(db, o, 2, true, at, { days: 0 }));
  assert.deepEqual(db, before);
  advance(db, o, 2, true, at, { days: 5, carrier: 'Bölge lojistik' });
  assert.deepEqual(o.shipment, { number: 'SV-1045', carrier: 'Bölge lojistik', eta: at + 5 * day });
  assert.throws(() => advance(db, o, 2, true));
  assert.equal(credit(db).debt, credit(before).debt + o.total);
  assert.equal(credit(db).free, credit(before).free);
  const rows = visibleOrders(db, 3, { query: 'sv 1045', branch: '1' });
  assert.deepEqual(rows, [o]);
  const csv = exportOrders(rows);
  assert.equal(csv.length, 2);
  assert.deepEqual(csv[1].slice(5, 8), [3, o.total, 'SV-1045']);
  assert.deepEqual(visibleOrders(db, 3, { query: 'SV-1045', branch: '0' }), []);
});

test('Karma teslimatın araçları ve parçaları aynı siparişle stokta bulunur', () => {
  const db = seed();
  db.cart = { 0: 2, 9: 1, 12: 3 };
  const o = place(db, 0, '<örnek>');
  advance(db, o, 1, true);
  advance(db, o, 2, true);
  const filter = { branch: '', query: 'SP-' + o.id, tab: 0 };
  assert.deepEqual(selectSupplies(db, filter, false), []);
  advance(db, o, 3, false);
  const bikes = selectBikes(db, filter);
  assert.equal(bikes.length, 2);
  assert.deepEqual(
    selectSupplies(db, filter, false).map((p) => p.id),
    [9, 12],
  );
  assert.deepEqual(visibleOrders(db, 4, { branch: '', query: bikes[1].vin }), [o]);
  assert.ok(visibleOrders(db, 4, { branch: '', query: 'yp001' }).includes(o));
  const detail = orderContent(db, o, false, false, () => '');
  assert.match(detail, /data-do="received:1046"/);
  assert.match(detail, /data-do="received:1046:parts"/);
  assert.match(detail, /&lt;örnek&gt;/);
});

test('İptal ve ret nedenleri kaydedilir ve aynı sekmede listelenir', () => {
  const db = seed();
  const first = db.orders[0];
  advance(db, first, 4, false, Date.now(), { reason: 'Yanlış ürün veya adet' });
  db.cart = { 9: 1 };
  const second = place(db, 1);
  advance(db, second, 5, true, Date.now(), { reason: 'Stok farkı' });
  assert.equal(first.reason, 'Yanlış ürün veya adet');
  assert.equal(second.reason, 'Stok farkı');
  const list = visibleOrders(db, 5, orderFilters());
  assert.deepEqual(list, [second, first]);
  assert.ok(
    exportOrders(list)
      .slice(1)
      .every((row) => !row[7] && !row[8]),
  );
});
