import { dayNumber, dueText, statement } from './statement.js';
import { invoices, credit, limit } from './model.js';
import { date, money, esc, btn, tag, icon, empty, selectOptions, pair, form, num, statTable } from './ui.js';

function historyTable(db, period, print = false) {
  const { rows, opening, debt, paid, debit } = statement(db, period);
  if (!rows.length) return empty('Bu dönemde hareket yok', btn('all-dates', 'Tüm hareketleri göster', 'btn'));
  const wrap = (l) =>
    l.order && !print
      ? btn('order:' + l.order, esc(l.title) + icon('chevron-right', 15), 'row text')
      : esc(l.title);
  return `<div class="statement">
    <div class="account-head" aria-hidden="true"><span>Tarih</span><span>İşlem</span><span>İşlem tutarı</span><span>Kalan borç</span></div>
    ${print ? `<p>Devreden borç · ${money(opening)}</p>` : ''}
    ${(print ? rows.reverse() : rows)
      .map(
        (l) => `<div class="account-row">
      <span class="date">${date(l.at)}</span>
      <div class="entry">${wrap(l)}</div>
      <span class="amount ${l.amount < 0 ? 'green' : ''}">${l.amount < 0 ? '− ' : '+ '}${money(Math.abs(l.amount))}</span>
      <span class="balance"><span>Kalan </span>${money(l.balance)}</span>
    </div>`,
      )
      .join('')}
    <div class="account-sums">${statTable([
      ['Devreden borç', money(opening)],
      ['Yeni borç', money(debit)],
      ['Ödemeler', money(paid)],
      ['Son bakiye', money(debt)],
    ])}</div>
  </div>`;
}

function dueTable(db) {
  const open = invoices(db);
  if (!open.length) return empty('Ödenecek borç kalmadı');
  return `<div class="statement">
    <div class="account-head" aria-hidden="true"><span>Vade</span><span>Sipariş</span><span>İlk tutar</span><span>Ödenecek</span></div>
    ${open
      .map(
        (l) => `<div class="account-row">
      <div class="date">${date(l.due)}<small>${dueText(l.due)}</small></div>
      <div class="entry">${btn('order:' + l.order, 'SP-' + l.order + icon('chevron-right', 16), 'text row')}</div>
      <span class="amount"><span>İlk tutar </span>${money(l.amount)}</span>
      <b class="balance"><span>Ödenecek </span>${money(l.remaining)}</b>
    </div>`,
      )
      .join('')}
  </div>`;
}

const periods = [
  [0, 'Tüm tarihler'],
  [7, 'Son 7 gün'],
  [30, 'Son 30 gün'],
  [60, 'Son 60 gün'],
];
export function accountView(db, admin, tab, period, tabs) {
  const { debt, held, free } = credit(db);
  const due = invoices(db)[0];
  const days = due ? dayNumber(due.due) - dayNumber(Date.now()) : Infinity;
  return `<section class="account-overview">
    <div class="credit-line">
      <div class="row spread"><h2>Kullanılabilir limit</h2><strong>${money(free)}</strong></div>
      <div class="limit-bar" aria-hidden="true"><i style="width:${(debt / limit) * 100}%"></i><i style="width:${(held / limit) * 100}%"></i></div>
      <div class="limit-labels">
        <div>Toplam limit<b>${money(limit)}</b></div>
        <div>Açık borç<b>${money(debt)}</b></div>
        <div>Onay ve sevk bekleyen<b>${money(held)}</b></div>
      </div>
    </div>
    <div class="next-payment">${
      due
        ? `<div class="row spread"><h2>En yakın ödeme</h2>${tag(dueText(due.due), days < 0 ? 'red' : days < 8 ? 'amber' : '')}</div>
    <strong>${money(due.remaining)}</strong>
    <div class="row spread"><span>${date(due.due)} · SP-${due.order}</span>${admin ? btn('order:' + due.order, 'Siparişi aç', 'btn') : btn('pay-next', 'Bu tutarı öde', 'btn')}</div>`
        : '<h2>Ödeme takvimi</h2><p>Açık borç bulunmuyor.</p>'
    }</div>
  </section>
  <section class="statement-block">
    <div class="toolbar row spread">${tabs(['Hesap hareketleri', 'Açık borçlar'])}
    ${
      !tab
        ? `<div class="row statement-tools">
      <select id="period" aria-label="Ekstre dönemi">${selectOptions(periods, period)}</select>
      ${btn('statement', icon('file-text', 17) + 'Ekstre al', 'btn')}
    </div>`
        : ''
    }</div>
    ${tab ? dueTable(db) : historyTable(db, period)}
  </section>`;
}

export function statementPreview(db, period) {
  return `<div class="row spread"><b>Vira Motor · Ege Motor / 1042</b><span>${date(Date.now())}</span></div>
  <p>Örnek hesap ekstresi · ${periods.find(([value]) => value === period)[1]}</p>
  <div class="row statement-tools no-print">
    ${btn('statement-csv', icon('download', 17) + 'CSV indir', 'btn')}
    ${btn('print', icon('printer', 17) + 'Yazdır / PDF', 'btn primary')}
  </div>
  ${historyTable(db, period, true)}`;
}

export function paymentForm(db, nextOnly) {
  const { debt } = credit(db);
  const due = invoices(db)[0];
  return `<p>Gerçek ödeme alınmaz. Girilen tutar en eski borçtan başlayarak düşülür.</p>
    ${pair('Toplam borç', money(debt))}
    ${pair('İlk vade · ' + date(due.due), money(due.remaining))}
    ${form(
      'pay',
      num('amount', 'Ödeme tutarı (TL)', nextOnly ? due.remaining : debt, 1, debt) +
        '<label>Yöntem<select name="method"><option>Havale</option><option>Banka kartı</option></select></label>',
      'Ödemeyi kaydet',
    )}`;
}
