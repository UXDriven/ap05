const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('#main-nav');
const mobileHeader = matchMedia('(max-width: 710px)');

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

menuToggle.addEventListener('click', () => {
  setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
});
mainNav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('click', event => {
  if (!menuToggle.contains(event.target) && !mainNav.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menuToggle.getAttribute('aria-expanded') !== 'true') return;
  setMenu(false);
  menuToggle.focus();
});
mobileHeader.addEventListener('change', () => setMenu(false));
mainNav.parentElement.dataset.menuReady = '';

const filters = document.querySelector('#filters');
const type = filters.elements.type;
const neighborhood = filters.elements.neighborhood;
const sort = document.querySelector('#sort');
const cards = document.querySelector('#cards');
const more = document.querySelector('#more');
const dialog = document.querySelector('#property-dialog');
const pageSize = 6;
const whatsApp = 'https://wa.me/5581996571166?text=';
let limit = pageSize;
let activeProperty;
let photoIndex = 0;

function filterOptions(select, values, label) {
  const current = select.value;
  select.replaceChildren(new Option(label, ''));
  for (const value of [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'))) {
    select.add(new Option(value, value));
  }
  if ([...select.options].some(option => option.value === current)) select.value = current;
}

function make(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

function propertyCard(property, index) {
  const renting = property.mode === 'alugar';
  const card = make('article', 'card');
  card.style.setProperty('--order', index);
  const visual = make('div', 'card-visual');
  if (property.gallery.length) {
    const image = make('img', '');
    image.src = property.gallery[0];
    image.alt = property.name;
    image.loading = 'lazy';
    visual.append(image);
  }
  visual.append(make('span', renting ? 'tag rent' : 'tag', renting ? 'Locação' : 'Venda'));

  const copy = make('div', 'card-copy');
  copy.append(
    make('p', 'card-meta', property.type + ' · Ref. ' + property.ref),
    make('h3', '', property.name),
    make('p', 'card-location', property.location),
    make('p', 'card-features', property.features.join(' · '))
  );

  const bottom = make('div', 'card-bottom');
  const price = make('strong', 'card-price', property.price);
  if (renting) price.append(make('small', '', 'por mês'));
  const details = make('button', 'link-button', 'Ver detalhes');
  details.type = 'button';
  details.setAttribute('aria-label', 'Ver detalhes de ' + property.name);
  details.addEventListener('click', () => openProperty(property));
  bottom.append(price, details);
  copy.append(bottom);
  card.append(visual, copy);
  return card;
}

function render() {
  const mode = filters.elements.mode.value;
  const byMode = properties.filter(property => property.mode === mode);
  filterOptions(type, byMode.map(property => property.type), 'Todos os tipos');
  filterOptions(neighborhood, byMode.filter(property => !type.value || property.type === type.value)
    .map(property => property.neighborhood), 'Todos os bairros');
  const results = byMode.filter(property => (!type.value || property.type === type.value)
    && (!neighborhood.value || property.neighborhood === neighborhood.value));

  if (sort.value) results.sort((a, b) => sort.value === 'asc' ? a.amount - b.amount : b.amount - a.amount);
  document.querySelector('#catalog-title').textContent = mode === 'alugar' ? 'Imóveis para alugar' : 'Imóveis à venda';
  document.querySelector('#result-count').textContent = results.length === 1 ? '1 imóvel' : results.length + ' imóveis';
  cards.replaceChildren(...results.slice(0, limit).map(propertyCard));
  more.hidden = results.length <= limit;
  if (results.length === 0) {
    const empty = make('div', 'empty');
    const reset = make('button', 'link-button', 'Limpar filtros');
    reset.type = 'button';
    reset.addEventListener('click', () => {
      type.value = '';
      neighborhood.value = '';
      render();
      type.focus();
    });
    empty.append(make('p', '', 'Nenhum imóvel encontrado com esses filtros.'), reset);
    cards.append(empty);
  }
}

function showPhoto(index) {
  const count = activeProperty.gallery.length;
  const image = document.querySelector('#property-image');
  photoIndex = count ? (index + count) % count : 0;
  image.hidden = !count;
  document.querySelector('#gallery-controls').hidden = count < 2;
  if (!count) return;
  image.src = activeProperty.gallery[photoIndex];
  image.alt = activeProperty.name + ', foto ' + (photoIndex + 1);
  document.querySelector('#photo-count').textContent = (photoIndex + 1) + ' de ' + count;
}

function openProperty(property) {
  activeProperty = property;
  document.querySelector('#property-title').textContent = property.name;
  document.querySelector('#property-reference').textContent = property.type + ' · Ref. ' + property.ref;
  document.querySelector('#property-location').textContent = property.location;
  document.querySelector('#property-price').textContent = property.price + (property.mode === 'alugar' ? ' / mês' : '');
  document.querySelector('#property-features').textContent = property.features.join(' · ');
  document.querySelector('#property-original').href = property.url;
  document.querySelector('#property-contact').href = whatsApp + encodeURIComponent(
    'Olá, Ap05! Gostaria de saber se o imóvel ' + property.name + ' (ref. ' + property.ref + ') está disponível.'
  );
  showPhoto(0);
  dialog.showModal();
}

filters.addEventListener('change', () => { limit = pageSize; render(); });
sort.addEventListener('change', () => { limit = pageSize; render(); });
filters.addEventListener('submit', event => {
  event.preventDefault();
  document.querySelector('#catalog-title').scrollIntoView({block:'start'});
});
more.addEventListener('click', () => {
  const firstNewIndex = limit;
  limit += pageSize;
  render();
  cards.children[firstNewIndex]?.querySelector('button')?.focus();
});
document.querySelector('#previous-image').addEventListener('click', () => showPhoto(photoIndex - 1));
document.querySelector('#next-image').addEventListener('click', () => showPhoto(photoIndex + 1));
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
render();

document.querySelectorAll('[data-bairro]').forEach(link => {
  link.addEventListener('click', () => {
    filters.elements.mode.value = link.dataset.mode;
    type.value = '';
    limit = pageSize;
    render();
    neighborhood.value = link.dataset.bairro;
    render();
  });
});
