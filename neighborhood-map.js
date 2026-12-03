(() => {
  const controls = document.querySelector('.tour-controls');
  const toggle = document.querySelector('#tour-map-toggle');
  const status = document.querySelector('#tour-map-status');
  const host = document.querySelector('#tour-map');
  const frame = host.closest('.scene');
  const layout = host.closest('.experience-layout');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cameras = {
    universitario: {center: {lat: -8.26787, lng: -35.96673, altitude: 550}, heading: 18, range: 1250, tilt: 55},
    indianopolis: {center: {lat: -8.28908, lng: -35.94870, altitude: 535}, heading: 318, range: 1350, tilt: 57},
    nassau: {center: {lat: -8.27318, lng: -35.96815, altitude: 550}, heading: 345, range: 1100, tilt: 55}
  };
  let session;
  let map;
  let readinessTimer;
  let mapsLibrary;
  let revision = 0;

  function reset(message = '') {
    session?.abort();
    session = undefined;
    clearTimeout(readinessTimer);
    revision++;
    map = undefined;
    host.replaceChildren();
    frame.classList.remove('map-loading', 'map-active');
    toggle.disabled = false;
    toggle.setAttribute('aria-pressed', 'false');
    status.textContent = message;
  }

  function fallback() {
    reset('Mapa indisponível. O tour continua com fotos.');
  }

  async function loadMaps(signal) {
    if (mapsLibrary) return mapsLibrary;

    const response = await fetch('/api/maps-config', {signal});
    if (!response.ok) throw new Error('Maps configuration unavailable');
    const {key} = await response.json();
    if (!key || signal.aborted) throw new Error('Maps configuration unavailable');

    if (!window.google?.maps?.importLibrary) {
      const script = document.createElement('script');
      const url = new URL('https://maps.googleapis.com/maps/api/js');
      url.search = new URLSearchParams({
        key, v: 'weekly', loading: 'async', language: 'pt-BR', region: 'BR',
        callback: 'ap05MapsReady'
      }).toString();
      script.src = url.href;
      script.async = true;

      await new Promise((resolve, reject) => {
        window.ap05MapsReady = resolve;
        script.onerror = () => reject(new Error('Maps script unavailable'));
        const cancel = () => {
          script.remove();
          reject(new Error('Maps request interrupted'));
        };
        signal.addEventListener('abort', cancel, {once: true});
        document.head.append(script);
      });
    }

    mapsLibrary = await window.google.maps.importLibrary('maps3d');
    return mapsLibrary;
  }

  async function flyTo(name) {
    if (!map || !frame.classList.contains('map-active') || !cameras[name]) return;
    const currentMap = map;
    const flight = ++revision;
    try {
      await currentMap.stopCameraAnimation();
      if (map !== currentMap || flight !== revision) return;
      await currentMap.flyCameraTo({endCamera: cameras[name], durationMillis: 2200});
    } catch {
      if (map === currentMap && flight === revision) fallback();
    }
  }

  async function enable() {
    const attempt = new AbortController();
    session = attempt;
    toggle.disabled = true;
    status.textContent = 'Carregando o mapa 3D…';
    frame.classList.add('map-loading');
    readinessTimer = setTimeout(fallback, 16000);
    window.gm_authFailure = () => { if (session) fallback(); };
    try {
      const {Map3DElement} = await loadMaps(attempt.signal);
      if (attempt.signal.aborted) return;

      const startingPoint = layout.dataset.current || 'universitario';
      const currentMap = new Map3DElement({
        ...cameras[startingPoint],
        mode: 'SATELLITE',
        defaultUIHidden: true,
        description: 'Vista aérea dos bairros de Caruaru'
      });
      map = currentMap;
      map.addEventListener('gmp-error', () => { if (map === currentMap) fallback(); });
      map.addEventListener('gmp-steadychange', event => {
        if (map !== currentMap || !event.isSteady || frame.classList.contains('map-active')) return;
        clearTimeout(readinessTimer);
        frame.classList.remove('map-loading');
        frame.classList.add('map-active');
        toggle.disabled = false;
        toggle.setAttribute('aria-pressed', 'true');
        status.textContent = 'Role para voar entre os bairros.';
        const now = layout.dataset.current;
        if (now && now !== startingPoint) void flyTo(now);
      });

      host.append(map);
    } catch {
      if (session === attempt) fallback();
    }
  }

  layout.addEventListener('ap05:chapterchange', event => { void flyTo(event.detail); });
  reducedMotion.addEventListener('change', event => { if (event.matches && session) reset(); });
  toggle.addEventListener('click', () => {
    if (session) reset();
    else void enable();
  });
  controls.hidden = false;
})();
