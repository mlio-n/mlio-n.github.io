import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { seed, upgrade, service } from '../b2b/model.js';
import { products, models, spares, fits, matchesFor, catalogRows, normalize } from '../b2b/products.js';

test('Katalog kodları, görselleri ve model bağlantıları tutarlı', async () => {
  assert.equal(new Set(products.map((p) => normalize(p.sku))).size, products.length);
  for (const [i, p] of products.entries()) {
    assert.equal(p.id, i);
    const data = await readFile(new URL('../b2b/assets/' + p.id + '.webp', import.meta.url));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
    assert.ok(p.retail > p.price * 1.2);
    if (p.cc) assert.ok(matchesFor(p.id).length > 0);
    else for (const id of p.models) assert.ok(models[id]?.cc);
  }
});

test('Eski depo miktarları ve açık siparişler korunarak yeni parçalar eklenir', () => {
  const db = seed();
  db.stock = db.stock.slice(0, 12);
  db.stock[9] = 0;
  db.parts = db.parts.map(() => ({ 9: 3, 10: 0, 11: 2 }));
  const orders = structuredClone(db.orders);
  upgrade(db);
  assert.equal(db.stock[9], 0);
  assert.equal(db.parts[0][9], 3);
  assert.equal(db.stock[12], products[12].stock);
  assert.equal(db.parts[1][12], 0);
  assert.deepEqual(db.orders, orders);
  assert.deepEqual(upgrade(structuredClone(db)), db);
});

test('Model seçimi ve arama bir arada çalışır, Türkçe karakterler veya tire gerekmez', () => {
  const db = seed();
  const rows = (search, model = '', type = '') =>
    catalogRows({ cat: 'Yedek parça', search, model, type }, db);
  assert.deepEqual(
    rows('yag FILTRE').map((p) => p.sku),
    ['YP-001'],
  );
  assert.equal(rows('YP 004')[0].name, 'Hava filtresi');
  assert.equal(rows('rota 250', '0', 'Fren').length, 2);
  assert.equal(rows('kayis', '0').length, 0);
  assert.ok(rows('kayis', '1').length);
  for (const m of models) {
    const filtered = rows('', String(m.id));
    assert.deepEqual(
      filtered,
      spares.filter((p) => fits(p.id, m.id)),
    );
  }
});

test('Servis, şube stoğunda olsa bile farklı modelin parçasını düşemez', () => {
  const db = seed();
  const sold = db.bikes.at(-1);
  assert.ok(db.parts[sold.branch][15] > 0);
  const stock = structuredClone(db.parts);
  assert.throws(() => service(db, sold, 5000, 'Kontrol', 15), /uymuyor/);
  assert.deepEqual(db.parts, stock);
});

import { previewOrder } from '../b2b/quick-order.js';
test('Excel, elle yazılan kodlar ve Türkçe CSV aynı sepete dönüşür', () => {
  const db = seed();
  db.cart = { 0: 1, 10: 2 };
  for (const input of [
    'Stok kodu\tAdet\r\nRT-250-T\t2\r\nYP-001\t4',
    'rt250t 2\nyp001 4',
    '"RT-250-T";"2"\n"YP-001";"4"',
    'RT-250-T,2\nYP-001,4',
    'RT-250-T 1\nrt250t 1\nYP-001 4',
  ]) {
    const result = previewOrder(db, input);
    assert.deepEqual(result.cart, { 0: 3, 9: 4, 10: 2 });
    assert.deepEqual(result.errors, []);
    assert.deepEqual(db.cart, { 0: 1, 10: 2 });
  }
});
test('Toplu siparişte bozuk satır ya da ayrılan stok fazlası tüm listeyi engeller', () => {
  const db = seed();
  db.cart = { 0: 1 };
  for (const input of [
    'RT-250-T 12\nRT250t 4',
    'LV-300-S 1',
    'YP001;1;2',
    'YP001 1.2',
    'YP001 -1',
    'YP001 1,5',
    'YP001',
    'YP-001 0',
    'XYZ 21',
    'YP-001 3\n'.repeat(201),
  ]) {
    const result = previewOrder(db, 'YP-002 2\n' + input);
    assert.ok(result.errors.length > 0, input);
    assert.ok(!result.cart);
    assert.deepEqual(db.cart, { 0: 1 });
  }
});
