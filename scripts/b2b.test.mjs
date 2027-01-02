import test from 'node:test';
import assert from 'node:assert/strict';
import {
  seed,
  quote,
  place,
  advance,
  credit,
  pay,
  invoices,
  sum,
  reserve,
  collect,
  deliver,
  service,
} from '../b2b/model.js';

test('İskonto, scooter dahil üç araçta başlar ve parçalara uygulanmaz', () => {
  assert.equal(quote({ 0: 2, 9: 5 }).discount, 0);
  const bill = quote({ 0: 2, 1: 1, 9: 1 });
  assert.equal(bill.discount, 16575);
  assert.equal(bill.total, 378330);
});

test('Yetersiz stok veya limit durumunda hiçbir kayıt değişmez', () => {
  const db = seed();
  for (const cart of [{ 0: 1, 7: 1 }, { 5: 4 }, { 1: -1 }, { 0: 1.5 }]) {
    db.cart = cart;
    const before = structuredClone(db);
    assert.throws(() => place(db, 0));
    assert.deepEqual(db, before);
  }
});

test('İptal ve ret stoğu ve ayrılan limiti bir kez geri verir', () => {
  for (const stage of [4, 5]) {
    const db = seed(),
      initial = credit(db),
      stock = db.stock[0];
    db.cart = { 0: 1 };
    const o = place(db, 0);
    assert.equal(db.stock[0], stock - 1);
    assert.equal(credit(db).free, initial.free - o.total);
    advance(db, o, stage, stage === 5);
    assert.throws(() => advance(db, o, stage, stage === 5));
    assert.deepEqual(credit(db), initial);
    assert.equal(db.stock[0], stock);
  }
});

test('Merkez onayı, sevk, şubeye teslim ve vadeli hesabın kapanışı', () => {
  const db = seed(),
    initial = credit(db),
    part = db.parts[1][9],
    size = db.bikes.length;
  db.cart = { 0: 3, 9: 4 };
  const o = place(db, 1);
  assert.throws(() => advance(db, o, 1, false));
  assert.throws(() => advance(db, o, 2, true));
  advance(db, o, 1, true);
  assert.equal(credit(db).debt, initial.debt);
  advance(db, o, 2, true);
  assert.equal(credit(db).debt, initial.debt + o.total);
  assert.equal(credit(db).held, initial.held);
  assert.equal(db.bikes.length, size);
  advance(db, o, 3, false);
  assert.throws(() => advance(db, o, 3, false));
  assert.equal(db.parts[1][9], part + 4);
  assert.equal(new Set(db.bikes.map((b) => b.vin)).size, size + 3);
  assert.equal(db.bikes[0].cost, 118275);
  assert.throws(() => pay(db, credit(db).debt + 1, 'Havale'));
  pay(db, initial.debt, 'Havale');
  assert.equal(
    sum(invoices(db), (i) => i.remaining),
    o.total,
  );
  pay(db, o.total, 'Havale');
  assert.deepEqual(invoices(db), []);
});

test('Tahsilat, plaka, servis kilometresi ve şube stok kontrolleri', () => {
  const db = seed(),
    b = db.bikes[0],
    before = db.parts[b.branch][9];
  reserve(b, 'Test', 200000, 5000);
  assert.throws(() => deliver(db, b, '09 ABC 100'));
  assert.throws(() => collect(b, 200000));
  collect(b, 195000);
  assert.throws(() => deliver(db, b, '09 VR 102'));
  deliver(db, b, '09 ABC 100');
  service(db, b, 1000, 'Bakım', 9);
  assert.throws(() => service(db, b, 500, 'Bakım', 9));
  assert.equal(db.parts[b.branch][9], before - 1);
  assert.equal(b.services.length, 1);
});
