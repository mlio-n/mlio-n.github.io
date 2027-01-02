import { products, normalize } from './products.js';
import { quote, credit } from './model.js';
import { btn, icon, esc, selectOptions, money, photo, submit } from './ui.js';

const byCode = new Map(products.map((p) => [normalize(p.sku), p]));
const MAX_ROWS = 200;
export const textLimit = 16000;

function parseRow(line, index) {
  const input = line.replace(/^(?:"([^"]+)"|([^",;\t]+))\s*[,;\t]\s*"?([0-9]+)"?$/u, '$1$2 $3');
  const match = /^(.+?)\s+([0-9]+)$/.exec(input);
  const qty = Number(match?.[2]);
  if (!match || !Number.isSafeInteger(qty) || qty < 1 || qty > 9999 || /[.,;\t"]/.test(match[1]))
    return { index, reason: 'Ürün kodundan sonra bir tam sayı yazın. Örnek: YP-001 2' };
  const product = byCode.get(normalize(match[1]));
  if (!product) return { index, reason: match[1].slice(0, 38) + ' kodu bulunamadı.' };
  return { index, product, qty };
}

// Validate the whole request, including existing cart quantities, before replacing any line.
export function previewOrder(db, source) {
  const rows = [],
    errors = [];
  if (source.length > textLimit)
    return { rows, errors: [{ reason: 'Liste çok uzun. En fazla 16.000 karakter kullanın.' }] };
  const lines = source.split(/\r\n?|\n/);
  const grouped = new Map();
  let started = false;
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) continue;
    if (!started && /^(?:stok kodu|ürün kodu|kod|sku)[\s,;]+(?:adet|miktar|qty)$/iu.test(line)) {
      started = true;
      continue;
    }
    started = true;
    if (index >= MAX_ROWS)
      return { rows: [], errors: [{ reason: 'Bir seferde en fazla 200 satır ekleyebilirsiniz.' }] };
    const row = parseRow(line, index);
    if (row.reason) {
      errors.push(row);
      continue;
    }
    const { id } = row.product;
    if (!grouped.has(id)) grouped.set(id, { ...row, qty: 0 });
    const item = grouped.get(id);
    item.qty += row.qty;
    item.index = index;
  }
  const cart = { ...db.cart };
  for (const [id, row] of grouped) {
    const room = db.stock[id] - (cart[id] || 0);
    if (row.qty > room) {
      const reason =
        room > 0
          ? 'En fazla ' + room + ' tane daha ekleyebilirsiniz.'
          : db.stock[id]
            ? 'Tüm stok sepetinizde.'
            : 'Stokta yok.';
      errors.push({ index: row.index, reason: row.product.name + ' · ' + reason });
    } else {
      rows.push(row);
      cart[id] = (cart[id] || 0) + row.qty;
    }
  }
  if (!rows.length && !errors.length) errors.push({ reason: 'En az bir ürün ve miktar ekleyin.' });
  return { rows, errors, cart: errors.length ? null : cart };
}

export function quickForm() {
  return `<form data-form="bulk" class="stack">
    <div class="bulk-add">
      <label>Ürün<select name="sku">${selectOptions(products.map((p) => [p.sku, p.sku + ' · ' + p.name]))}</select></label>
      <label>Adet<input type="number" name="units" min="1" max="9999" value="1" inputmode="numeric"></label>
      ${btn('bulk-add', icon('plus', 17) + 'Listeye ekle', 'btn')}
    </div>
    <label for="bulk">Sipariş listesi</label>
    <p class="hint" id="bulk-help">Yukarıdan ürün seçin veya Excel’den stok kodu ve adet sütunlarını buraya yapıştırın.</p>
    <textarea name="lines" id="bulk" spellcheck="false" autocapitalize="characters" rows="4" placeholder="RT-250-T   2&#10;LV-125-B   1&#10;YP-001     4" aria-describedby="bulk-help"></textarea>
    <div class="bulk-tools row spread">
      ${btn('bulk-example', 'Örnek liste kullan', 'text')}
      ${btn('bulk-file', icon('file-spreadsheet', 17) + 'CSV aç', 'row text')}
      <input type="file" accept=".csv,.txt,.tsv" id="bulk-file" hidden>
    </div>
    <div id="bulk-result" aria-live="polite"></div>
    ${submit('Sepete ekle ve incele')}
  </form>`;
}

export function quickPreview(db, source) {
  if (!source.trim()) return '';
  const { rows, cart, errors } = previewOrder(db, source);
  if (errors.length)
    return `<div class="bulk-errors"><b>Listeyi kontrol edin</b>${errors.map((e) => (e.index == null ? `<p>${esc(e.reason)}</p>` : btn('bulk-line:' + e.index, e.index + 1 + '. satır · ' + esc(e.reason), 'bulk-error'))).join('')}</div>`;
  const bill = quote(cart);
  const remaining = credit(db).free - bill.total;
  return `<div class="bulk-summary">
    ${rows
      .map(
        ({ product: p, qty }) => `<div class="row">
      ${photo(p, 'thumb')}<span class="grow">${p.name}</span><span>+${qty} ${p.unit}</span><b>${money(p.price * qty)}</b>
    </div>`,
      )
      .join('')}
    <p>Satırlarda iskonto ve KDV hariç fiyatlar gösterilir.</p>
    <div class="row spread"><b>Yeni sepet toplamı</b><b>${money(bill.total)}</b></div>
    <p>${bill.discount ? money(bill.discount) + ' iskonto uygulandı. ' : ''}KDV dahil.${Object.keys(db.cart).length ? ' Sepetteki mevcut ürünler dahildir.' : ''}</p>
    ${remaining < 0 ? `<p class="warn">Sipariş limitini ${money(-remaining)} aşıyorsunuz. Adedi sepette değiştirebilirsiniz.</p>` : ''}
  </div>`;
}

export function highlightLine(input, index) {
  const lines = input.value.split('\n');
  const start = lines.slice(0, index).reduce((n, s) => n + s.length + 1, 0);
  input.focus();
  input.setSelectionRange(start, start + lines[index].length);
  input.scrollTop = Math.max(0, (index - 1) * parseFloat(getComputedStyle(input).lineHeight));
}

export async function readList(file) {
  if (file.size > textLimit * 4) throw Error('Dosya çok büyük. En fazla 200 satırlık bir liste seçin.');
  const source = await file.text();
  if (source.includes('\0') || source.includes('\uFFFD'))
    throw Error('Dosyayı UTF-8 biçiminde CSV olarak kaydedip tekrar deneyin.');
  return source;
}
