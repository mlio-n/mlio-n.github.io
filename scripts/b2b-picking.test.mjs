import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, place, advance, credit } from '../b2b/model.js';
import { pickOrders, pickRows, pickingSheet, setPicked, pickingStatus } from '../b2b/picking.js';
test('Aynı SKU iki şube için tek satırda gruplanır, siparişler ayrı kalır', () => {
  const db = seed();
  const first = db.orders[0];
  db.cart = { 10: 3, 9: 4 };
  const other = place(db, 0, '<Not>');
  assert.deepEqual(pickOrders(db), []);
  advance(db, first, 1, true);
  advance(db, other, 1, true);
  const rows = pickRows(pickOrders(db));
  const row = rows.find((r) => r.product.id === 10);
  assert.equal(row.qty, 5);
  assert.equal(row.lines.length, 2);
  assert.deepEqual(pickOrders(db, '1'), [first]);
  assert.deepEqual(pickOrders(db, '0'), [other]);
  assert.match(pickingSheet(db, '', null), /&lt;Not&gt;/);
});
test('Kalemi hazır işaretlemek yeni stok hareketi veya borç yaratmaz', () => {
  const db = seed(),
    o = db.orders[0];
  advance(db, o, 1, true);
  const before = credit(db),
    stock = [...db.stock];
  assert.throws(() => setPicked(o, 9, true));
  for (const line of o.lines) setPicked(o, line.id, true);
  assert.equal(pickingStatus([o]), 'Tüm kalemler hazır');
  setPicked(o, 10, true);
  assert.equal(o.picked.length, 2);
  setPicked(o, 10, false);
  assert.equal(o.picked.length, 1);
  assert.deepEqual(credit(db), before);
  assert.deepEqual(db.stock, stock);
  setPicked(o, 10, true);
  advance(db, o, 2, true);
  assert.deepEqual(pickOrders(db), []);
  assert.throws(() => setPicked(o, 10, true));
});
