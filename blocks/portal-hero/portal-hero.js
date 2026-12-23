export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  let current = 0;
  let animating = false;

  const track = document.createElement('div');
  track.className = 'portal-hero-track';

  const slides = rows.map((row, idx) => {
    const [contentCol, mediaCol] = [...row.children];
    const slide = document.createElement('article');
    slide.className = `portal-hero-slide${idx === 0 ? ' is-active' : ''}`;
    slide.setAttribute('aria-hidden', idx === 0 ? 'false' : 'true');

    if (mediaCol) {
      mediaCol.className = 'portal-hero-media';
      slide.append(mediaCol);
    }
    if (contentCol) {
      contentCol.className = 'portal-hero-content';
      const inner = document.createElement('div');
      inner.className = 'portal-hero-inner';
      inner.append(contentCol);
      slide.append(inner);
    }
    track.append(slide);
    return slide;
  });

  const controls = document.createElement('div');
  controls.className = 'portal-hero-controls';
  controls.innerHTML = `
    <div class="portal-hero-dots">
      ${slides.map((_, i) => `<button type="button" class="portal-dot${i === 0 ? ' is-active' : ''}" data-index="${i}" aria-label="Slide ${i + 1}"></button>`).join('')}
    </div>
    <div class="portal-hero-arrows">
      <button type="button" class="portal-arrow portal-prev" aria-label="Previous slide">&#8592;</button>
      <button type="button" class="portal-arrow portal-next" aria-label="Next slide">&#8594;</button>
    </div>
  `;

  block.textContent = '';
  block.append(track, controls);

  const dots = [...controls.querySelectorAll('.portal-dot')];

  const goToSlide = (nextIdx) => {
    if (animating || nextIdx === current) return;
    animating = true;

    const prevSlide = slides[current];
    const nextSlide = slides[nextIdx];

    dots[current].classList.remove('is-active');
    dots[nextIdx].classList.add('is-active');

    nextSlide.classList.add('is-entering');
    nextSlide.setAttribute('aria-hidden', 'false');

    requestAnimationFrame(() => {
      nextSlide.classList.add('is-expanded');
    });

    setTimeout(() => {
      prevSlide.classList.remove('is-active', 'is-entering', 'is-expanded');
      prevSlide.setAttribute('aria-hidden', 'true');
      nextSlide.classList.remove('is-entering', 'is-expanded');
      nextSlide.classList.add('is-active');
      current = nextIdx;
      animating = false;
    }, 850);
  };

  controls.querySelector('.portal-prev').addEventListener('click', () => {
    goToSlide((current - 1 + slides.length) % slides.length);
  });

  controls.querySelector('.portal-next').addEventListener('click', () => {
    goToSlide((current + 1) % slides.length);
  });

  dots.forEach((dot) => {
    dot.addEventListener('click', () => goToSlide(Number(dot.dataset.index)));
  });
}
