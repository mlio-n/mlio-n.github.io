export const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
export const money = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
export const date = (t) =>
  new Date(t).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
export const icon = (name, size = 19) =>
  `<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="./assets/icons.svg#${name}"></use></svg>`;
export const btn = (action, label, cls = '', desc = '') =>
  `<button type="button" data-do="${action}" class="${cls}" ${desc ? `aria-label="${esc(desc)}" title="${esc(desc)}"` : ''}>${label}</button>`;
export const ib = (action, i, text, cls = '') => btn(action, icon(i), 'square ' + cls, text);
export const photo = (p, cls = '', lazy = false) =>
  `<img class="${cls}" ${lazy ? 'loading="lazy" decoding="async"' : ''} src="./assets/${p.id}.webp" alt="${p.name}">`;
export const tag = (text, kind = '') => `<span class="tag ${kind}">${text}</span>`;
export const pair = (a, b) => `<div class="row spread"><span>${a}</span><strong>${b}</strong></div>`;
export const box = (s) => `<div class="panel stack">${s}</div>`;
export const empty = (title, s = '') => `<div class="empty">${icon('box', 34)}<h3>${title}</h3>${s}</div>`;
export const link = (page, label, cls = 'btn') => `<a class="${cls}" href="#${page}">${label}</a>`;
export const options = (arr) => arr.map((s, i) => `<option value="${i}">${s}</option>`).join('');
export const submit = (label, extra = '') =>
  `<button type="submit" class="btn primary ${extra}">${label}</button>`;
export const num = (name, label, value, min, max) =>
  `<label>${label}<input name="${name}" type="number" inputmode="numeric" required step="1" min="${min}" max="${max}" value="${value}"></label>`;
export const field = (name, label, placeholder) =>
  `<label>${label}<input name="${name}" required maxlength="60" placeholder="${placeholder}" autocomplete="off"></label>`;
export const form = (action, body, label) =>
  `<form data-form="${action}" class="stack">${body}${submit(label)}</form>`;

export const selectOptions = (items, value = '') =>
  items
    .map(
      ([id, name]) =>
        `<option value="${esc(id)}" ${String(value) === String(id) ? 'selected' : ''}>${esc(name)}</option>`,
    )
    .join('');
export const statTable = (entries) =>
  `<dl class="data-table">${entries.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
