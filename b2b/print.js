// A dialog in the browser's top layer can be clipped at the first page.
// Give the document a normal flow copy only for the duration of the print job.
function clearSheet() {
  document.getElementById('print-sheet')?.remove();
}
window.addEventListener('beforeprint', () => {
  clearSheet();
  const source = document.querySelector('dialog[open]');
  if (!source?.querySelector('[data-do="print"]')) return;
  const sheet = document.createElement('section');
  sheet.id = 'print-sheet';
  const brand = document.createElement('strong');
  brand.textContent = 'VİRA MOTOR   /   DEMO    ·    Örnek belgedir';
  sheet.append(brand, ...Array.from(source.children, (n) => n.cloneNode(true)));
  sheet.querySelectorAll('.no-print,button,a,.error,svg,input,textarea,select').forEach((n) => n.remove());
  sheet.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  sheet.querySelectorAll('details').forEach((n) => (n.open = true));
  document.body.append(sheet);
});
window.addEventListener('afterprint', clearSheet);
