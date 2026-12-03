(() => {
  const host = document.querySelector('#tour-map');
  const frame = host.closest('.scene');
  const experience = host.closest('.experience');
  const layout = experience.querySelector('.experience-layout');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // A shared orientation keeps the horizon level and the map north-up during the tour.
  const orientation = {heading: 0, roll: 0, tilt: 68};
  const cameras = {
    universitario: {...orientation, center: {lat: -8.26787, lng: -35.96673, altitude: 550}, range: 1100},
    indianopolis: {...orientation, center: {lat: -8.28908, lng: -35.94870, altitude: 535}, range: 950},
    nassau: {...orientation, center: {lat: -8.27318, lng: -35.96815, altitude: 550}, range: 1000}
  };
  let session;
  let map;
  let readinessTimer;
  let mapsLibrary;
  let revision = 0;
  let nearSection = false;

  function reset() {
    session?.abort();
    session = undefined;
    clearTimeout(readinessTimer);
    revision++;
    map = undefined;
    host.replaceChildren();
    frame.classList.remove('map-loading', 'map-active');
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
      if (map === currentMap && flight === revision) reset();
    }
  }

  async function enable() {
    const attempt = new AbortController();
    session = attempt;
    frame.classList.add('map-loading');
    readinessTimer = setTimeout(reset, 24000);
    window.gm_authFailure = () => { if (session) reset(); };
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
      map.addEventListener('gmp-error', () => { if (map === currentMap) reset(); });
      map.addEventListener('gmp-steadychange', event => {
        if (map !== currentMap || !event.isSteady || frame.classList.contains('map-active')) return;
        clearTimeout(readinessTimer);
        frame.classList.remove('map-loading');
        frame.classList.add('map-active');
        const now = layout.dataset.current;
        if (now && now !== startingPoint) void flyTo(now);
      });

      host.append(map);
    } catch {
      if (session === attempt) reset();
    }
  }

  layout.addEventListener('ap05:chapterchange', event => { void flyTo(event.detail); });
  reducedMotion.addEventListener('change', event => {
    if (event.matches && session) reset();
    if (!event.matches && nearSection) void enable();
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearSection = true;
      observer.disconnect();
      if (!reducedMotion.matches) void enable();
    }, {rootMargin: '240px 0px'});
    observer.observe(experience);
  } else {
    nearSection = true;
    if (!reducedMotion.matches) void enable();
  }
})();
