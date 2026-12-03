const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const scene = document.querySelector('.scene');
const experienceLayout = document.querySelector('.experience-layout');
const mobileTour = matchMedia('(max-width: 710px)');
const chapters = [...document.querySelectorAll('[data-scene]')];
const sceneImages = [...scene.querySelectorAll('[data-scene-image]')];
const caption = scene.querySelector('figcaption');
const hero = document.querySelector('.hero');
let currentScene;
let frame = 0;

function selectScene(chapter) {
  if (chapter === currentScene) return;
  currentScene = chapter;
  sceneImages.forEach(image => image.classList.toggle('is-active', image.dataset.sceneImage === chapter.dataset.scene));
  scene.dataset.ready = '';
  experienceLayout.dataset.current = chapter.dataset.scene;
  const location = document.createElement('span');
  location.textContent = chapter.querySelector('h3').textContent + ' · Caruaru';
  caption.replaceChildren(chapter.dataset.property, location);
  experienceLayout.dispatchEvent(new CustomEvent('ap05:chapterchange', {detail: chapter.dataset.scene}));
}

function updateMotion() {
  frame = 0;
  const heroRect = hero.getBoundingClientRect();
  const useMobileTour = mobileTour.matches && !motionPreference.matches;
  const guide = useMobileTour ? innerHeight * .58 : innerHeight * .54;
  let nearest = chapters[0];
  let distance = Infinity;
  for (const chapter of chapters) {
    const rect = chapter.getBoundingClientRect();
    if (useMobileTour) {
      if (rect.top <= guide) nearest = chapter;
      continue;
    }
    const candidate = Math.abs(rect.top + rect.height / 2 - guide);
    if (candidate < distance) {
      nearest = chapter;
      distance = candidate;
    }
  }
  selectScene(nearest);

  if (!motionPreference.matches) {
    const scrollRange = document.documentElement.scrollHeight - innerHeight;
    document.documentElement.style.setProperty('--reading', scrollRange > 0 ? scrollY / scrollRange : 0);
    if (heroRect.bottom > 0) hero.style.setProperty('--hero-y', Math.max(0, -heroRect.top) * .13 + 'px');
  }
}

function scheduleMotion() {
  if (!frame) frame = requestAnimationFrame(updateMotion);
}

if (matchMedia('(pointer: fine)').matches) {
  hero.addEventListener('pointermove', event => {
    if (motionPreference.matches) return;
    const relative = event.clientX / hero.clientWidth - .5;
    hero.style.setProperty('--hero-x', relative * -23 + 'px');
  }, {passive:true});
  hero.addEventListener('pointerleave', () => hero.style.setProperty('--hero-x', '0px'));
}

if (!motionPreference.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.remove('reveal-pending');
      target.classList.add('revealed');
      observer.unobserve(target);
    }
  }, {threshold:.09});
  document.querySelectorAll('[data-reveal]').forEach(target => {
    target.classList.add('reveal-pending');
    observer.observe(target);
  });
}

addEventListener('scroll', scheduleMotion, {passive:true});
addEventListener('resize', scheduleMotion);
motionPreference.addEventListener('change', scheduleMotion);
scheduleMotion();
