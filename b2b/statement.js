import { day, credit, branches } from './model.js';

// Dates are calendar days in the viewer's time zone, not exact 24-hour countdowns.
export function dayNumber(time) {
  const d = new Date(time);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / day;
}

export function dueText(time, now = Date.now()) {
  const n = dayNumber(time) - dayNumber(now);
  if (n === 0) return 'Bugün';
  if (n === 1) return 'Yarın';
  return n < 0 ? -n + ' gün gecikti' : n + ' gün kaldı';
}

// Preserve actual posting sequence even when operations share the same timestamp.
export function statement(db, period = 0, now = Date.now()) {
  const start = period > 0 ? dayNumber(now) - period + 1 : -Infinity;
  const { debt } = credit(db);
  let opening = debt,
    debit = 0,
    paid = 0;
  const rows = [];
  const byOrder = new Map(db.orders.map((o) => [o.id, o]));
  for (const l of db.ledger) {
    if (dayNumber(l.at) < start) continue;
    rows.push({
      ...l,
      balance: opening,
      title: l.order
        ? 'SP-' + l.order + ' · ' + branches[byOrder.get(l.order).branch].split(' ')[0]
        : l.method + ' ödemesi',
    });
    opening -= l.amount;
    debit += Math.max(0, l.amount);
    paid += Math.max(0, -l.amount);
  }
  return { rows, debit, paid, opening, debt };
}

export function statementRows(db, period) {
  const { rows, opening } = statement(db, period);
  const label = (t) => new Date(t).toLocaleDateString('tr-TR');
  return [
    ['Tarih', 'İşlem', 'Borç (TL)', 'Ödeme (TL)', 'Bakiye (TL)'],
    ['', 'Devreden bakiye', '', '', opening],
    ...rows
      .reverse()
      .map((l) => [
        label(l.at),
        l.title,
        Math.max(0, l.amount) || '',
        Math.max(0, -l.amount) || '',
        l.balance,
      ]),
  ];
}

export function csv(rows) {
  return (
    '\ufeff' +
    rows
      .map((row) =>
        row
          .map((value) => {
            if (typeof value === 'number') return String(value).replace('.', ',');
            let str = String(value ?? '');
            // Spreadsheet applications can interpret leading punctuation as a formula.
            if (/^[\s]*[=+@-]/.test(str)) str = "'" + str;
            return /[;"\n\r\t]/.test(str) ? '"' + str.replaceAll('"', '""') + '"' : str;
          })
          .join(';'),
      )
      .join('\r\n')
  );
}
export function downloadCsv(filename, rows) {
  const url = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
