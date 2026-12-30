// Fills the privacy, deletion and refund pages from window.CP_LEGAL. The English text
// is also in each page's HTML, for readers and robots without JavaScript.
(function () {
  const TEXTS = window.CP_LEGAL;
  const API = 'https://carbonpocketapp.vercel.app/api';
  const LINKS = {
    privacy: '/privacy/privacy',
    deletion: '/delete-account/delete-account',
    refunds: '/refunds/',
  };
  const main = document.getElementById('legal');
  const select = document.getElementById('langSelect');
  const params = new URLSearchParams(location.search);
  let lang = 'en';

  function el(tag, attributes, ...children) {
    const node = document.createElement(tag);
    Object.entries(attributes || {}).forEach(([key, value]) => node.setAttribute(key, value));
    node.append(...children);
    return node;
  }

  // {privacy|link text} becomes a link, and so does our email address.
  function inline(node, text) {
    text.split(/(\{\w+\|[^}]+\}|info@carbonpocket\.app)/).forEach((part) => {
      const link = part.match(/^\{(\w+)\|([^}]+)\}$/);
      if (link) node.append(el('a', { href: LINKS[link[1]] }, link[2]));
      else if (part === 'info@carbonpocket.app') node.append(el('a', { href: `mailto:${part}`, dir: 'ltr' }, part));
      else node.append(part);
    });
    return node;
  }

  function refundForm(text) {
    const code = el('input', { name: 'code', autocomplete: 'off', placeholder: 'CP-2026-ABCD2345', dir: 'ltr', required: '' });
    const email = el('input', { name: 'email', type: 'email', autocomplete: 'email', dir: 'ltr', required: '' });
    const button = el('button', { type: 'submit', class: 'legal-button' }, text.send);
    const status = el('p', { role: 'status', class: 'legal-status' });
    const form = el('form', { class: 'legal-form', novalidate: '' },
      el('label', {}, text.code, code), el('label', {}, text.email, email), button, status);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const body = { code: code.value.trim().toUpperCase(), email: email.value.trim(), lang };
      status.replaceChildren();
      if (!/^CP-\d{4}-[A-HJ-NP-Z2-9]{8}$/.test(body.code) || !email.validity.valid) {
        inline(status, text.invalid);
        return;
      }
      button.disabled = true;
      button.textContent = text.sending;
      let ok = false;
      try {
        const response = await fetch(`${API}/manage-purchase`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        ok = response.ok;
      } catch { /* shown below */ }
      button.disabled = false;
      button.textContent = text.send;
      inline(status, ok ? text.done : text.failed);
      if (ok) form.reset();
    });
    return form;
  }

  function block(item, text) {
    if (typeof item === 'string') return [inline(el('p'), item)];
    if (item.list) return [el('ul', {}, ...item.list.map((line) => inline(el('li'), line)))];
    if (item.rows) {
      return item.rows.map(([data, ...cells]) => el('div', { class: 'legal-row' }, el('h3', {}, data),
        el('dl', {}, ...cells.map((cell, index) => el('div', {}, el('dt', {}, text.labels[index]), el('dd', {}, cell))))));
    }
    if (item.action === 'cancel') {
      const nodes = [el('p', {}, el('a', { class: 'legal-button', href: `${API}/manage-purchase` }, item.label))];
      if (params.get('portal') === 'unavailable') {
        nodes.unshift(inline(el('p', { role: 'alert', class: 'legal-status' }), text.form.portal));
      }
      return nodes;
    }
    return [refundForm(text.form)];
  }

  function show(next) {
    lang = next;
    const text = TEXTS[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = `${text.title} | CarbonPocket`;
    document.getElementById('back').textContent = text.back;
    select.value = lang;
    main.replaceChildren(
      el('h1', {}, text.title),
      ...(text.updated ? [el('p', { class: 'legal-updated' }, text.updated)] : []),
      ...text.sections.map(([heading, ...blocks]) => el('section', {}, el('h2', {}, heading),
        ...blocks.flatMap((item) => block(item, text)))),
    );
  }

  function stored() {
    try { return localStorage.getItem('carbonpocket-lang'); } catch { return null; }
  }
  const browser = (navigator.language || '').slice(0, 2).toLowerCase();
  const first = [params.get('lang'), stored(), browser, 'en'].find((code) => Object.hasOwn(TEXTS, code || ''));

  select.addEventListener('change', () => {
    try { localStorage.setItem('carbonpocket-lang', select.value); } catch { /* private mode */ }
    show(select.value);
  });
  show(first);
})();
