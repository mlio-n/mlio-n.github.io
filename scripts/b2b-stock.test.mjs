import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, credit, place, advance } from '../b2b/model.js';
import {
  state,
  age,
  transferBike,
  transferPart,
  replenish,
  toggleWatch,
  availableAgain,
  setMinimum,
  shortage,
  incoming,
  movements,
  selectBikes,
  selectSupplies,
} from '../b2b/inventory.js';

test('Şube değişikliği şasiyi, özgün siparişi, maliyeti ve stok yaşını korur', () => {
  const db = seed(),
    bike = db.bikes[0],
    reserved = db.bikes[1],
    sold = db.bikes.at(-1);
  const copy = structuredClone(bike);
  const before = credit(db);
  const ref = transferBike(db, bike.vin, 1);
  assert.deepEqual(bike, { ...copy, branch: 1 });
  assert.equal(db.moves[0].ref, ref);
  assert.equal(age(bike), age(copy));
  assert.equal(state(bike), 0);
  for (const b of [reserved, sold]) assert.throws(() => transferBike(db, b.vin, 1));
  assert.throws(() => transferBike(db, bike.vin, 1));
  assert.equal(db.moves.length, 1);
  assert.deepEqual(credit(db), before);
});
test('Şubeler arasında parça aktarmak toplam stoğu değiştirmez', () => {
  const db = seed(),
    stock = structuredClone(db.parts);
  for (const q of [0, 1.5, -1, Infinity, 100]) assert.throws(() => transferPart(db, 9, 0, 1, q));
  assert.deepEqual(db.parts, stock);
  transferPart(db, 9, 0, 1, 3);
  assert.equal(db.parts[0][9], stock[0][9] - 3);
  assert.equal(db.parts[1][9], stock[1][9] + 3);
  assert.equal(movements(db, 9).filter((m) => m.transfer).length, 1);
  assert.throws(() => transferPart(db, 9, 1, 1, 1));
  assert.throws(() => transferPart(db, 9, 1, 2, 1));
  assert.throws(() => transferPart(db, 1, 1, 0, 1));
});
test('Bir sipariş reddedilirse beklenen miktar düşer, fiziksel stok teslimde değişir', () => {
  const db = seed();
  assert.equal(incoming(db, 9, 0), 6);
  const n = db.parts[0][9];
  setMinimum(db, 9, 0, n + 4);
  assert.equal(shortage(db, 9, 0), 4);
  db.cart = { 9: 2 };
  const o = place(db, 0);
  assert.equal(incoming(db, 9, 0), 8);
  advance(db, o, 5, true);
  assert.equal(incoming(db, 9, 0), 6);
  advance(
    db,
    db.orders.find((o) => o.id === 1044),
    3,
    false,
  );
  assert.equal(incoming(db, 9, 0), 0);
  assert.equal(shortage(db, 9, 0), 0);
  assert.equal(db.parts[0][9], n + 6);
});
test('Stok bildirimi yalnız beklenen ürün yeniden satılabilir olunca görünür', () => {
  const db = seed();
  toggleWatch(db, 7);
  assert.equal(availableAgain(db).length, 0);
  assert.throws(() => replenish(db, 7, 0));
  replenish(db, 7, 3);
  assert.deepEqual(availableAgain(db), [7]);
  assert.equal(movements(db, 7, true)[0].qty, 3);
  toggleWatch(db, 7);
  assert.deepEqual(availableAgain(db), []);
});
test('Stok filtreleri uzayan bekleme süresini ve eksik parçaları ayırır', () => {
  const db = seed();
  const list = selectBikes(db, { query: '', sales: false, tab: 5, sort: 'age', branch: '' });
  assert.ok(list.length > 0 && list.every((b) => !b.sale && age(b) > 45));
  const parts = selectSupplies(db, { query: 'YP-004', low: true, branch: '1' }, false);
  assert.deepEqual(
    parts.map((p) => p.id),
    [12],
  );
  assert.deepEqual(selectSupplies(db, { query: 'YP-004', low: true, branch: '0' }, false), []);
});
