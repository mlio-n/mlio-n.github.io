import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, service, day } from '../b2b/model.js';
import { tasks } from '../b2b/desk.js';
import { movements } from '../b2b/inventory.js';
import { serviceSlip } from '../b2b/service-view.js';

test('Servis parça kontrolleri stok ve geçmişe tek seferde uygulanır', () => {
  const db = seed(),
    b = db.bikes.at(-1),
    before = structuredClone(db);
  for (const parts of [
    [
      { id: 9, qty: 1 },
      { id: 15, qty: 1 },
    ],
    [
      { id: 9, qty: 1 },
      { id: 9, qty: 8 },
    ],
    [{ id: 12, qty: 0 }],
    [{ id: 10, qty: 1.2 }],
  ]) {
    assert.throws(() => service(db, b, 2000, 'Bakım', { parts, labor: 200 }));
    assert.deepEqual(db, before);
  }
  assert.throws(() => service(db, b, 2000, 'Bakım', { parts: [], labor: -1 }));
  assert.throws(() => service(db, b, 2000, 'Bakım', { parts: [], labor: 0, next: Date.now() - day }));
  assert.deepEqual(db, before);
  const result = service(db, b, 2000, 'Yağ ve hava', {
    parts: [
      { id: 9, qty: 1 },
      { id: 9, qty: 1 },
      { id: 12, qty: 1 },
    ],
    labor: 600,
  });
  assert.equal(result.total, 2280);
  assert.equal(result.parts.length, 2);
  assert.equal(db.parts[0][9], before.parts[0][9] - 2);
  assert.equal(db.parts[0][12], before.parts[0][12] - 1);
  assert.deepEqual(db.parts[1], before.parts[1]);
  assert.equal(movements(db, 9, false)[0].qty, -2);
  assert.deepEqual(db.ledger, before.ledger);
});

test('Planlanan bakım doğru şubeye düşer ve sonraki kayıtla kapanır', () => {
  const db = seed(),
    b = db.bikes.at(-1);
  const taskExists = (branch) => tasks(db, branch).join('').includes('09VR102');
  service(db, b, 2000, 'Kontrol', { parts: [], labor: 0, next: Date.now() + 3 * day });
  assert.ok(taskExists('0'));
  assert.ok(!taskExists('1'));
  service(db, b, 3000, 'Sonraki kontrol', { parts: [], labor: 500, next: Date.now() + 60 * day });
  assert.ok(!taskExists('0'));
  assert.match(serviceSlip(b, 0), /500 TL/);
});

test('Eski servis kaydı fiyat uydurulmadan gösterilir', () => {
  const b = seed().bikes.at(-1);
  b.services = [{ at: Date.now(), issue: '<Bakım>', part: 9, km: 1200 }];
  const slip = serviceSlip(b, 0);
  assert.match(slip, /Yağ filtresi/);
  assert.match(slip, /&lt;Bakım&gt;/);
  assert.doesNotMatch(slip, /525 TL|<Bakım>|kâr|Alış/);
});
