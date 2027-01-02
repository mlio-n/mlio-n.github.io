import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, place, advance, dispatch, credit, collect, deliver, upgrade } from '../b2b/model.js';
import { transferPart } from '../b2b/inventory.js';
import { tasks, restockNeeds, restockPlan, lookup, retailOffer } from '../b2b/desk.js';

test('Şubeye göre iş listesi, tahsilat ve teslimatla güncellenir', () => {
  const db = seed();
  assert.equal(tasks(db, '0').length, 2);
  assert.equal(tasks(db, '1').length, 2);
  const vehicle = db.bikes.find((b) => b.sale && !b.sale.plate);
  collect(vehicle, 5000);
  assert.match(tasks(db, '0').join(''), /100.000 TL kaldı/);
  collect(vehicle, 100000);
  assert.match(tasks(db, '0').join(''), /Teslim et/);
  deliver(db, vehicle, '09 HK 134');
  assert.equal(tasks(db, '0').length, 1);
  assert.match(lookup(db, '09 hk 134'), new RegExp(vehicle.vin));
  assert.match(lookup(db, vehicle.vin), new RegExp('SP-' + vehicle.order));
});

test('İhtiyacı açık siparişler ve şubeler arası aktarım azaltır', () => {
  const db = seed();
  const [need] = restockNeeds(db, '1');
  assert.equal(need.qty, 2);
  assert.match(restockPlan(db, 12, 1), /Efeler şubesinden 2 adet aktar/);
  db.cart = { 12: 1 };
  const order = place(db, 1);
  assert.equal(restockNeeds(db, '1')[0].qty, 1);
  transferPart(db, 12, 0, 1, 1);
  assert.equal(restockNeeds(db, '1').length, 0);
  advance(db, order, 4, false);
  assert.equal(restockNeeds(db, '1')[0].qty, 1);
});

test('Sevk talebi yalnızca bir kez borçlandırır ve stok teslimde artar', () => {
  for (const approved of [false, true]) {
    const db = seed(),
      o = db.orders[0];
    const initial = credit(db),
      n = db.bikes.length;
    if (approved) advance(db, o, 1, true);
    dispatch(db, o);
    assert.equal(o.stage, 2);
    assert.equal(credit(db).free, initial.free);
    assert.equal(credit(db).debt, initial.debt + o.total);
    assert.equal(db.bikes.length, n);
    assert.throws(() => dispatch(db, o));
    assert.equal(db.ledger.filter((l) => l.order === o.id).length, 1);
    advance(db, o, 3, false);
    assert.equal(db.bikes.length, n + o.units);
  }
});

test('Müşteri teklifinde alış fiyatı, kâr ve ham müşteri HTML’i yer almaz', () => {
  const db = seed(),
    b = db.bikes.find((b) => !b.sale);
  const html = retailOffer(b, '<Test>', 72000);
  assert.match(html, /&lt;Test&gt;/);
  assert.match(html, /72.000 TL/);
  assert.doesNotMatch(html, /Alış|kâr|<Test>|Kapora/);
  assert.ok(!html.includes(b.cost.toLocaleString('tr-TR')));
  assert.equal(b.sale, undefined);
});
test('Eski görünüm tercihi kaldırılırken sipariş, stok ve hizmet kayıtları korunur', () => {
  const db = seed();
  assert.deepEqual(upgrade({ ...structuredClone(db), largeType: true }), db);
});
