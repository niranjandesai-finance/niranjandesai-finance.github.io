// Older tool headers link to the original homepage sections.
const aliases = new Map([
  ['#projects', '/projects/'], ['#contact', '/about/'],
  ...['finance', 'risk', 'strategy', 'career'].map(key => ['#' + key, '/projects/?category=' + key])
]);
function redirectLegacyLink() {
  if (location.pathname === '/' && aliases.has(location.hash)) location.replace(aliases.get(location.hash));
}
redirectLegacyLink();
window.addEventListener('hashchange', redirectLegacyLink);

const controls = document.querySelector('#controls');
if (controls) {
  const input = controls.querySelector('input');
  const filters = [...controls.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-category]')];
  const clear = document.querySelector('#clear');
  const normalize = text => text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  const index = cards.map(card => normalize(card.textContent));
  let category = '';

  function render() {
    const words = normalize(input.value).split(/ +/);
    let total = 0;
    cards.forEach((card, i) => {
      const matches = (!category || category === card.dataset.category) && words.every(word => index[i].includes(word));
      card.hidden = !matches;
      if (matches) total++;
    });
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === category));
    document.querySelector('#count').textContent = total + (total === 1 ? ' project' : ' projects');
    document.querySelector('#empty').hidden = total !== 0;
    clear.hidden = !category && !input.value;
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    category = filters.some(button => button.dataset.filter === params.get('category')) ? params.get('category') : '';
    input.value = params.get('q') || '';
    render();
  }

  function update(push) {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({category, q: input.value})) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (push && url.href !== location.href) history.pushState(null, '', url);
    else history.replaceState(null, '', url);
    render();
  }
  filters.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    update(true);
  }));
  input.addEventListener('input', () => update(false));
  clear.addEventListener('click', () => {
    input.value = category = '';
    update(true);
    input.focus();
  });
  window.addEventListener('popstate', restore);
  window.addEventListener('pageshow', restore);
  controls.hidden = false;
  restore();
}
