(() => {
  const card = document.querySelector('.contact-card');
  const tabs = [...card.querySelectorAll('[role="tab"]')];
  const rentBudget = ['Até R$ 1.000/mês', 'De R$ 1.000 a R$ 2.000/mês', 'De R$ 2.000 a R$ 3.500/mês', 'De R$ 3.500 a R$ 5.000/mês', 'Acima de R$ 5.000/mês'];
  const buyBudget = ['Até R$ 200 mil', 'De R$ 200 mil a R$ 350 mil', 'De R$ 350 mil a R$ 600 mil', 'De R$ 600 mil a R$ 1 milhão', 'Acima de R$ 1 milhão'];
  const currency = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
  const number = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2});
  const phone = document.querySelector('.quick-contact').href;

  function activateTab(activeTab) {
    for (const tab of tabs) {
      const selected = tab === activeTab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', event => {
      const destination = {ArrowLeft: tabs[1 - index], ArrowRight: tabs[1 - index], Home: tabs[0], End: tabs.at(-1)}[event.key];
      if (!destination) return;
      event.preventDefault();
      activateTab(destination);
      destination.focus();
    });
  });

  for (const form of card.querySelectorAll('form')) {
    const fields = form.elements;
    const looking = form.dataset.intent === 'search';
    const otherField = form.querySelector('[data-other-neighborhood]');
    const bedrooms = form.querySelector('[data-bedrooms]');
    const syncLocation = () => {
      const other = fields.bairro.value === 'outro';
      otherField.hidden = !other;
      fields['outro-bairro'].disabled = !other;
      fields['outro-bairro'].required = other;
    };
    const syncBedrooms = () => {
      const residential = ['Casa', 'Apartamento'].includes(fields.tipo.value);
      bedrooms.hidden = !residential;
      fields.quartos.disabled = !residential;
    };

    fields.bairro.addEventListener('change', syncLocation);
    fields.tipo.addEventListener('change', syncBedrooms);
    syncLocation();
    syncBedrooms();

    if (looking) {
      const syncBudget = () => {
        const purpose = fields.finalidade.value;
        const options = purpose === 'Comprar' ? buyBudget : rentBudget;
        const selected = fields.orcamento.value;
        fields.orcamento.disabled = !purpose;
        fields.orcamento.replaceChildren(new Option(purpose ? 'Selecione' : 'Escolha a finalidade primeiro', ''));
        if (purpose) {
          for (const value of [...options, 'Ainda não defini']) fields.orcamento.add(new Option(value, value));
          if ([...fields.orcamento.options].some(option => option.value === selected)) fields.orcamento.value = selected;
        }
      };
      fields.finalidade.addEventListener('change', syncBudget);
      syncBudget();
    } else {
      const salePrice = form.querySelector('[data-sale-price]');
      const rentPrice = form.querySelector('[data-rent-price]');
      const syncPrices = () => {
        const purpose = fields.finalidade.value;
        salePrice.hidden = fields.venda.disabled = !purpose || purpose === 'Alugar';
        rentPrice.hidden = fields.aluguel.disabled = !purpose || purpose === 'Vender';
      };
      fields.finalidade.addEventListener('change', syncPrices);
      syncPrices();
    }

    form.addEventListener('submit', event => {
      event.preventDefault();

      const data = new FormData(form);
      const value = name => (data.get(name) || '').trim();
      for (const name of ['nome', 'outro-bairro']) {
        const field = fields[name];
        if (!field.required || field.disabled || value(name)) continue;
        field.value = '';
        field.reportValidity();
        return;
      }

      const location = value('outro-bairro') || (value('bairro') === 'indiferente' ? 'Ainda não decidi' : value('bairro'));
      const details = [
        ['Finalidade', value('finalidade')],
        ['Tipo de imóvel', value('tipo')],
        [looking ? 'Bairro de interesse' : 'Bairro ou cidade do imóvel', location],
        ['Quartos', value('quartos')],
        ['Faixa de orçamento', value('orcamento')],
        ['Área', value('area') && number.format(Number(value('area'))) + ' m²'],
        ['Situação do imóvel', value('situacao')],
        ['Valor de venda', value('venda') && currency.format(Number(value('venda')))],
        ['Aluguel mensal', value('aluguel') && currency.format(Number(value('aluguel')))],
        ['Observações', value('observacoes')]
      ];
      const intent = looking ? 'Estou procurando um imóvel.' : 'Quero anunciar meu imóvel com a Ap05.';
      const message = [
        'Olá, Ap05! Meu nome é ' + value('nome') + '. ' + intent,
        '',
        ...details.filter(([, answer]) => answer).map(([label, answer]) => label + ': ' + answer)
      ].join('\n');
      const destination = new URL(phone);
      destination.searchParams.set('text', message);
      window.location.assign(destination.href);
    });
  }

  card.hidden = false;
})();
