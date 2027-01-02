// Product IDs are stable because saved orders and service records refer to them.
// All models, fitments and specifications are illustrative, for the demo only.
const bikes = [
  // name, segment, colour, cc, wholesale price, warehouse stock, SKU, gearbox, kW, weight, tank, retail incl. VAT
  ['Rota 250', 'Naked', 'Turuncu', 250, 124500, 18, 'RT-250-T', '6 vites', 19, 154, 13, 189000],
  ['Liva 125', 'Scooter', 'İnci beyazı', 125, 82500, 32, 'LV-125-B', 'Otomatik', 8, 118, 7, 125000],
  ['Nord 250', 'Scrambler', 'Mat siyah', 250, 136000, 4, 'NR-250-S', '6 vites', 18, 161, 14, 204000],
  ['Sprint 250 R', 'Sport', 'Yarış kırmızısı', 250, 152000, 12, 'SP-250-K', '6 vites', 21, 164, 14, 229000],
  ['Mira 50', 'Scooter', 'Adaçayı', 50, 48900, 24, 'MR-050-Y', 'Otomatik', 2.4, 91, 5, 73500],
  ['Atlas 450', 'Adventure', 'Antrasit', 450, 238000, 7, 'AT-450-G', '6 vites', 32, 194, 18, 349000],
  ['Vento 125', 'Commuter', 'Metalik mavi', 125, 65900, 42, 'VN-125-M', '5 vites', 8.4, 121, 12, 99400],
  ['Liva 300 GT', 'Scooter', 'Siyah', 300, 158500, 0, 'LV-300-S', 'Otomatik', 19, 172, 12, 239000],
  ['Terra 250', 'Enduro', 'Sarı', 250, 143000, 3, 'TR-250-S', '6 vites', 17, 132, 9, 215000],
].map(([name, type, color, cc, price, stock, sku, gear, power, weight, tank, retail], id) => ({
  id,
  name,
  type,
  color,
  cc,
  price,
  stock,
  sku,
  gear,
  power,
  weight,
  tank,
  retail,
  category: type === 'Scooter' ? type : 'Motosiklet',
  unit: 'adet',
}));

const parts = [
  // A part belongs only to the listed models. IDs refer to the motorcycles above.
  ['Yağ filtresi', 'Bakım', 'Kartuş tipi', 350, 123, 'YP-001', [0, 1, 2, 3, 5, 6, 7, 8]],
  ['Ön fren balatası', 'Fren', 'Ön teker', 850, 64, 'YP-002', [0, 1, 2, 3, 4, 6], 'takım'],
  ['Ön fren diski', 'Fren', '260 mm', 1550, 28, 'YP-003', [0, 2, 3, 8]],
  ['Hava filtresi', 'Bakım', 'Panel tipi', 420, 72, 'YP-004', [0, 2, 3, 5, 8]],
  ['Tahrik zinciri', 'Aktarma', '520 serisi', 1650, 38, 'YP-005', [0, 2, 3, 8]],
  ['Arka dişli', 'Aktarma', '42 diş', 1050, 14, 'YP-006', [0, 2, 8]],
  ['Varyatör kayışı', 'Aktarma', 'CVT', 1190, 12, 'YP-007', [1, 4, 7]],
  ['Akü', 'Elektrik', '12 V · 7 Ah', 1975, 19, 'YP-008', [0, 1, 2, 3, 6, 8]],
  ['Ateşleme bujisi', 'Bakım', 'Standart tip', 235, 115, 'YP-009', [1, 4, 6, 7]],
  ['Arka amortisör', 'Süspansiyon', 'Çift yaylı', 2890, 5, 'YP-010', [2, 4, 6], 'takım'],
  ['Sağ ayna', 'Gövde', 'Mat siyah', 590, 22, 'YP-011', [0, 1, 3, 5, 6, 7, 8]],
  ['Ön far', 'Elektrik', 'Yuvarlak', 3150, 0, 'YP-012', [2, 4]],
].map(([name, type, color, price, stock, sku, models, unit = 'adet'], index) => ({
  // 9–20 reserved for parts in the saved demo database.
  id: 9 + index,
  name,
  type,
  color,
  price,
  stock,
  sku,
  models,
  unit,
  cc: 0,
  category: 'Yedek parça',
  retail: Math.round((price * 1.5) / 5) * 5,
}));

export const products = [...bikes, ...parts];
export const models = bikes;
export const spares = parts;
export const fits = (partId, bikeId) => products[partId]?.models?.includes(bikeId) ?? false;
export const matchesFor = (id) => spares.filter((p) => fits(p.id, id));

export function normalize(str) {
  return String(str)
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s-]/g, '')
    .replaceAll('ı', 'i');
}

export function catalogRows(filter, db) {
  const terms = filter.search.trim().split(/\s+/).map(normalize);
  const rows = products.filter((p) => {
    if (filter.cat === 'Favorilerim') {
      if (!db.favorites.includes(p.id)) return false;
    } else if (filter.cat !== 'Tümü' && filter.cat !== p.category) return false;
    if (filter.stock && !db.stock[p.id]) return false;
    if (filter.cc && p.cc !== Number(filter.cc)) return false;
    if (filter.model !== '' && !fits(p.id, Number(filter.model))) return false;
    if (filter.type && p.type !== filter.type) return false;
    const text = normalize(
      [
        p.name,
        p.type,
        p.color,
        p.sku,
        p.category,
        p.cc ? p.cc + ' cc' : p.models.map((id) => products[id].name).join(' '),
        p.gear,
      ].join(' '),
    );
    return terms.every((t) => text.includes(t));
  });
  switch (filter.sort) {
    case 'asc':
      return rows.sort((a, b) => a.price - b.price);
    case 'desc':
      return rows.sort((a, b) => b.price - a.price);
    case 'stock':
      return rows.sort((a, b) => db.stock[b.id] - db.stock[a.id]);
    default:
      return rows;
  }
}
