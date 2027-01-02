import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, credit, day, invoices, pay, sum } from '../b2b/model.js';
import { dayNumber, dueText, statement, statementRows, csv } from '../b2b/statement.js';

test('Ekstre dönemi devreden borcu ve her hareketin bakiyesini korur', () => {
  const db = seed();
  for (const period of [0, 7, 30, 60]) {
    const { rows, debit, paid, opening, debt } = statement(db, period);
    assert.equal(opening + debit - paid, debt);
    assert.equal(debt, credit(db).debt);
    let balance = opening;
    for (const row of rows.reverse()) {
      balance += row.amount;
      assert.equal(row.balance, balance);
    }
    assert.equal(statementRows(db, period).at(-1).at(-1), debt);
  }
});

test('Ödeme en eski açık borcu kapatır, ayrılan limiti değiştirmez', () => {
  const db = seed(),
    initial = credit(db);
  const lines = invoices(db);
  assert.ok(lines.length > 1);
  const amount = lines[0].remaining;
  pay(db, amount, 'Havale');
  assert.deepEqual(invoices(db), lines.slice(1));
  assert.equal(credit(db).free, initial.free + amount);
  assert.equal(credit(db).held, initial.held);
  assert.equal(
    sum(invoices(db), (v) => v.remaining),
    credit(db).debt,
  );
});

test('Aynı günün sonunda vade gecikmiş sayılmaz', () => {
  const t = new Date(2027, 1, 3, 0, 5).getTime();
  assert.equal(dueText(t, t + 23 * 3600000), 'Bugün');
  assert.equal(dueText(t + day, t), 'Yarın');
  assert.equal(dueText(t - day, t), '1 gün gecikti');
  assert.equal(dayNumber(t + day) - dayNumber(t), 1);
});

test('İndirilebilir metin Türkçe ondalıkları, tırnakları ve alan ayraçlarını korur', () => {
  assert.equal(
    csv([
      ['İşlem', 'Bakiye'],
      ['a;b "test"', 123.5],
    ]),
    '\ufeffİşlem;Bakiye\r\n"a;b ""test""";123,5',
  );
  assert.equal(csv([['=1+2', -2]]), "\ufeff'=1+2;-2");
});
