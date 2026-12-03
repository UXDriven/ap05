# Ap05 Imobiliária

Prévia institucional desenvolvida pela UXDriven. O projeto é estático e a Vercel publica os arquivos na raiz do repositório.

O arquivo `catalog.js` contém uma seleção de anúncios do site atual da imobiliária. Os preços e a disponibilidade são confirmados com a Ap05. Os filtros funcionam no navegador. Uma futura integração com o CRM poderá substituir essa fonte de dados.

O voo do tour é opcional e carrega o Google Maps quando acionado pelo visitante. Configure `GOOGLE_MAPS_API_KEY` na Vercel. A chave é destinada ao navegador e precisa ser restrita ao domínio e à Maps JavaScript API no Google Cloud. Sem a variável ou sem renderização do mapa, o tour usa as fotos.
