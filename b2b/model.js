export const day = 86400000;
export const limit = 1250000;
export const stages = [
  'Onay bekliyor',
  'Hazırlanıyor',
  'Yolda',
  'Teslim edildi',
  'İptal edildi',
  'Reddedildi',
];
export const branches = ['Efeler • Aydın', 'Nazilli • Aydın'];
export const products = [
  ['Rota 250', 'Naked', 'Turuncu', 250, 124500, 18, 'RT-250-T'],
  ['Liva 125', 'Scooter', 'İnci beyazı', 125, 82500, 32, 'LV-125-B'],
  ['Nord 250', 'Scrambler', 'Mat siyah', 250, 136000, 4, 'NR-250-S'],
  ['Sprint 250 R', 'Sport', 'Yarış kırmızısı', 250, 152000, 12, 'SP-250-K'],
  ['Mira 50', 'Scooter', 'Adaçayı', 50, 48900, 24, 'MR-050-Y'],
  ['Atlas 450', 'Adventure', 'Antrasit', 450, 238000, 7, 'AT-450-G'],
  ['Vento 125', 'Commuter', 'Metalik mavi', 125, 65900, 42, 'VN-125-M'],
  ['Liva 300 GT', 'Scooter', 'Siyah', 300, 158500, 0, 'LV-300-S'],
  ['Terra 250', 'Enduro', 'Sarı', 250, 143000, 3, 'TR-250-S'],
  ['Yağ filtresi', 'Filtre', 'Tüm modeller', 0, 350, 123, 'YP-001'],
  ['Ön fren balatası', 'Fren', 'Tüm modeller', 0, 850, 64, 'YP-002'],
  ['Ön fren diski', 'Fren', 'Tüm modeller', 0, 1550, 28, 'YP-003'],
].map(([name, type, color, cc, price, stock, sku], id) => ({
  id,
  name,
  type,
  color,
  cc,
  price,
  stock,
  sku,
  category: !cc ? 'Yedek parça' : type === 'Scooter' ? type : 'Motosiklet',
}));

export const sum = (rows, fn) => rows.reduce((total, line) => total + fn(line), 0);
const date = (days) => Date.now() - days * day;
function check(ok, msg) {
  if (!ok) throw Error(msg);
}

// TL amounts. The campaign discount applies only to motorcycles, before VAT.
export function quote(cart) {
  const entries = Object.entries(cart);
  const units = sum(entries, ([id, q]) => (products[id].cc ? q : 0));
  const lines = entries.map(([key, qty]) => {
    const id = Number(key),
      p = products[id];
    const unit = units >= 3 && p.cc ? (p.price * 95) / 100 : p.price;
    return { id, qty, unit };
  });
  const list = sum(lines, (l) => products[l.id].price * l.qty);
  const net = sum(lines, (l) => l.unit * l.qty);
  const tax = net / 5;
  return { units, lines, list, discount: list - net, net, tax, total: net + tax };
}

export function credit(db) {
  const debt = sum(db.ledger, (l) => l.amount);
  const held = sum(db.orders, (o) => (o.stage < 2 ? o.total : 0));
  return { debt, held, free: limit - debt - held };
}

export function place(db, branch, note = '', at = Date.now()) {
  const bill = quote(db.cart);
  check(bill.lines.length && branches[branch], 'Sepet veya teslimat bilgileri eksik.');
  check(
    bill.total <= credit(db).free,
    'Kullanılabilir limit yetersiz. Miktarı azaltın veya cari borcunuzu ödeyin.',
  );
  for (const { id, qty } of bill.lines)
    check(Number.isInteger(qty) && qty > 0 && qty <= db.stock[id], 'Merkez stoğu yetersiz.');
  const order = { ...bill, branch, note, id: 1041 + db.orders.length, stage: 0, times: [at] };
  for (const { id, qty } of bill.lines) db.stock[id] -= qty;
  db.orders.unshift(order);
  db.cart = {};
  return order;
}

export function advance(db, order, next, center, at = Date.now()) {
  const allowed = center ? [[1, 5], [2]] : [[4], [], [3]];
  check(allowed[order.stage]?.includes(next), 'Bu işlem siparişin güncel durumuna uygun değil.');
  order.stage = next;
  order.times[next] = at;
  if (next === 2) db.ledger.unshift({ at, amount: order.total, order: order.id });
  let serial = 0;
  for (const { id, qty, unit } of order.lines) {
    if (next >= 4) db.stock[id] += qty;
    if (next !== 3) continue;
    if (!products[id].cc) {
      db.parts[order.branch][id] += qty;
      continue;
    }
    for (let i = 0; i < qty; i++) {
      const vin =
        'VRM' +
        String(id).padStart(2, '0') +
        'A' +
        String(order.id).padStart(7, '0') +
        String(++serial).padStart(4, '0');
      db.bikes.unshift({ vin, id, branch: order.branch, order: order.id, cost: unit, at, services: [] });
    }
  }
}

export function pay(db, amount, method, at = Date.now()) {
  check(
    Number.isInteger(amount) && amount > 0 && amount <= credit(db).debt,
    'Ödeme, açık borç tutarını aşamaz.',
  );
  db.ledger.unshift({ at, amount: -amount, method });
}

export function invoices(db) {
  let paid = -sum(db.ledger, (l) => Math.min(0, l.amount));
  return db.ledger
    .filter((l) => l.order)
    .reverse()
    .map((l) => {
      const remaining = Math.max(0, l.amount - paid);
      paid = Math.max(0, paid - l.amount);
      return { ...l, remaining, due: l.at + 30 * day };
    })
    .filter((l) => l.remaining);
}

export function reserve(b, name, price, deposit, at = Date.now()) {
  check(!b.sale && name.trim(), 'Geçerli bir örnek müşteri adı yazın.');
  check(
    Number.isSafeInteger(price) &&
      price > 0 &&
      price <= 10000000 &&
      Number.isInteger(deposit) &&
      deposit >= 0 &&
      deposit <= price,
    'Kapora, satış bedelinden yüksek olamaz.',
  );
  b.sale = { name: name.trim(), price, payments: [{ at, amount: deposit }], at };
}
export const paid = (s) => sum(s.payments, (p) => p.amount);
export function collect(b, amount, at = Date.now()) {
  const s = b.sale;
  check(
    s && !s.plate && Number.isInteger(amount) && amount > 0 && amount <= s.price - paid(s),
    'Tahsilat kalan tutarı aşamaz.',
  );
  s.payments.push({ at, amount });
}
export function deliver(db, b, plate, at = Date.now()) {
  plate = plate.toUpperCase().replace(/\s/g, '');
  check(b.sale && !b.sale.plate && paid(b.sale) === b.sale.price, 'Önce tahsilatı tamamlayın.');
  check(/^(0[1-9]|[1-7]\d|8[01])[A-Z]{1,3}\d{2,5}$/.test(plate), 'Örnek plaka biçimi 09 ABC 123');
  check(!db.bikes.some((v) => v.sale?.plate === plate), 'Bu plaka başka bir araçta kayıtlı.');
  Object.assign(b.sale, { plate, delivered: at });
}
export function service(db, b, km, issue, part, at = Date.now()) {
  check(b.sale?.plate && issue.trim(), 'Teslim edilmiş bir araç ve işlem açıklaması gerekli.');
  check(
    Number.isInteger(km) && km >= (b.services[0]?.km ?? 0) && km <= 999999,
    'Kilometre önceki kayıttan düşük olamaz.',
  );
  if (part !== null) {
    check(db.parts[b.branch][part] > 0, 'Şubede yeterli parça yok.');
    db.parts[b.branch][part]--;
  }
  b.services.unshift({ km, issue: issue.trim(), part, at });
}

export function seed() {
  const db = {
    stock: products.map((p) => p.stock),
    parts: branches.map(() => ({ 9: 0, 10: 0, 11: 0 })),
    orders: [],
    ledger: [],
    bikes: [],
    cart: {},
    favorites: [],
  };
  function add(cart, days, stage, branch = 0) {
    db.cart = cart;
    const o = place(db, branch, '', date(days));
    for (let i = 1; i <= stage; i++) advance(db, o, i, i < 3, date(days - i));
  }
  add({ 0: 1, 1: 1, 6: 1, 9: 9, 10: 4, 11: 2 }, 72, 3);
  pay(db, credit(db).debt, 'Havale', date(48));
  add({ 2: 1, 4: 1, 9: 5, 10: 2, 11: 1 }, 27, 3, 1);
  pay(db, 100000, 'Havale', date(18));
  add({ 0: 1, 1: 1, 3: 1 }, 15, 3);
  pay(db, 325000, 'Havale', date(10));
  add({ 6: 2, 9: 6 }, 4, 2);
  add({ 4: 1, 10: 2 }, 1, 0, 1);
  const bike = db.bikes.at(-1);
  reserve(bike, 'Deniz Akın', 189000, 9000, date(60));
  collect(bike, 180000, date(56));
  deliver(db, bike, '09VR102', date(56));
  service(db, bike, 1000, 'İlk bakım', 9, date(21));
  reserve(db.bikes[1], 'Ece Yılmaz', 125000, 20000, date(3));
  return db;
}
