import { matchesFor, products } from './products.js';
import { branches, serviceBill } from './model.js?v=service1';
import { icon, esc, money, btn, ib, date, num, form, pair, photo } from './ui.js';

export const localDate = (n) => {
  const d = new Date(n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
const nextDay = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return localDate(d);
};
export function partRow(db, b, first = false) {
  const choices = matchesFor(b.id)
    .map((p) => {
      const n = db.parts[b.branch][p.id];
      return `<option value="${p.id}" ${n ? '' : 'disabled'}>${p.name} · ${n ? n + ' ' + p.unit : 'Stok yok'}</option>`;
    })
    .join('');
  return `<div class="job-part">
 <label><span>${first ? 'Kullanılan parça' : 'Ek parça'}</span>
 <select name="part" ${first ? '' : 'required'}><option value="">${first ? 'Parça kullanılmadı' : 'Parça seçin'}</option>${choices}</select></label>
 <label class="job-count" hidden>Adet<input type="number" inputmode="numeric" name="partQty" aria-label="Parça miktarı" min="1" step="1" value="1" required></label>
 ${first ? '' : ib('drop-part', 'trash-2', 'Parçayı kaldır')}
 <small class="part-cost"></small></div>`;
}

export function servicePanel(db, b) {
  const latest = b.services[0];
  const history = b.services.map((job, index) =>
    btn(
      'job:' + b.vin + ':' + index,
      `<div><b>${esc(job.issue)}</b><small>${date(job.at)} · ${job.km.toLocaleString('tr-TR')} km</small></div>
  <strong>${job.total == null ? '' : money(job.total)}</strong>${icon('chevron-right', 17)}`,
      'job-link',
    ),
  );
  return `<div class="row spread"><b>${esc(b.sale.name)}</b><strong>${esc(b.sale.plate)}</strong></div>
 ${latest?.next ? pair('Planlanan bakım', date(latest.next)) : ''}
 ${latest ? `<section class="job-history"><h3>Servis geçmişi</h3>${history[0]}${history.length > 1 ? `<details class="job-follow"><summary>Önceki kayıtlar (${history.length - 1})</summary>${history.slice(1).join('')}</details>` : ''}</section>` : ''}
 <section class="job-entry"><h3>Servis kaydı</h3>
 ${form(
   'service:' + b.vin,
   `
   <div class="job-fields">
     ${num('km', 'Kilometre', '', latest?.km ?? 0, 999999)}
     <label>İşçilik (TL)<input type="number" name="labor" inputmode="numeric" min="0" max="1000000" step="1" placeholder="0"></label>
   </div>
   <label>Yapılan işlem<input name="issue" required maxlength="160" placeholder="Örn. Periyodik bakım"></label>
   <div class="job-parts">${partRow(db, b, true)}</div>
   ${btn('extra-part', icon('plus', 17) + 'Parça ekle', 'text row')}
   <div class="job-sum" role="status"></div>
   <details class="job-follow"><summary>Sonraki bakımı planla</summary>
   <label>Bakım tarihi<input type="date" name="next" min="${nextDay()}" max="2100-12-31"></label>
   </details>`,
   'Servis kaydını tamamla',
 )}
 </section>`;
}
export function jobInput(el) {
  const parts = [];
  for (const line of el.querySelectorAll('.job-part')) {
    const value = line.querySelector('select').value;
    if (value !== '') parts.push({ id: Number(value), qty: Number(line.querySelector('input').value) });
  }
  const next = el.elements.namedItem('next').value;
  return {
    parts,
    labor: Number(el.elements.labor.value),
    next: next ? new Date(next + 'T12:00:00').getTime() : null,
  };
}

export function updateJob(db, b, el) {
  const area = el.querySelector('.job-sum');
  const rows = el.querySelectorAll('.job-part');
  for (const row of rows) {
    const selected = row.querySelector('select').value;
    const qty = row.querySelector('input');
    const p = selected !== '' ? products[+selected] : null;
    row.querySelector('.job-count').hidden = !p;
    qty.disabled = !p;
    if (p) qty.max = db.parts[b.branch][p.id];
    row.querySelector('.part-cost').textContent = p
      ? money(p.retail) + ' / ' + p.unit + ' · ' + money(p.retail * Number(qty.value))
      : '';
  }
  el.querySelector('[data-do="extra-part"]').hidden =
    !rows[0].querySelector('select').value || rows.length >= matchesFor(b.id).length;
  const { parts, labor } = jobInput(el);
  const submit = el.querySelector('button[type=submit]');
  try {
    const bill = serviceBill(db, b, parts, labor);
    area.innerHTML = pair('Toplam (KDV dahil)', money(bill.total));
    submit.disabled = false;
  } catch (e) {
    area.innerHTML = `<p class="red">${esc(e.message)}</p>`;
    submit.disabled = true;
  }
}
export function serviceSlip(b, index) {
  const job = b.services[index];
  const lines = job.parts ?? (job.part != null ? [{ id: job.part, qty: 1 }] : []);
  return `<div class="row spread"><b>Ege Motor · ${branches[b.branch]}</b><span>${date(job.at)}</span></div>
 <div class="row">${photo(products[b.id], 'thumb')}<div><b>${products[b.id].name} · ${esc(b.sale.plate)}</b><small>${b.vin}</small></div></div>
 ${pair('Müşteri', esc(b.sale.name))}
 ${pair('Kilometre', job.km.toLocaleString('tr-TR') + ' km')}
 <div class="job-notes"><b>Yapılan işlem</b><p>${esc(job.issue)}</p></div>
 ${
   lines.length
     ? `<section class="job-history"><h3>Kullanılan parçalar</h3>${lines
         .map(({ id, qty, unit }) =>
           pair(
             products[id].name +
               `<small>${products[id].sku} · ${qty} ${products[id].unit}${unit == null ? '' : ' × ' + money(unit)}</small>`,
             unit == null ? '' : money(qty * unit),
           ),
         )
         .join('')}</section>`
     : ''
 }
 ${job.total == null ? '<p>Bu eski kayıtta tutar bilgisi bulunmuyor.</p>' : pair('İşçilik', money(job.labor)) + `<div class="total">${pair('Toplam (KDV dahil)', money(job.total))}</div>`}
 ${job.next ? pair('Sonraki bakım', date(job.next)) : ''}
 ${btn('print', icon('printer', 17) + 'Servis fişini yazdır', 'btn primary')}
 ${btn('bike:' + b.vin, 'Araç kaydına dön', 'btn')}`;
}
