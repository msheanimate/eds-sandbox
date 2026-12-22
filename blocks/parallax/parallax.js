export default function decorate(block) {
  const picture = block.querySelector('picture');
  if (!picture) return;

  const media = document.createElement('div');
  media.className = 'parallax-media';
  const wrapper = picture.parentElement;
  media.append(picture);
  if (wrapper.tagName === 'P' && !wrapper.textContent.trim()) wrapper.remove();

  const content = document.createElement('div');
  content.className = 'parallax-content';
  block.querySelectorAll(':scope > div > div').forEach((cell) => content.append(...cell.childNodes));
  block.replaceChildren(media, content);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let queued = false;

  const update = () => {
    queued = false;
    if (reduceMotion.matches) {
      media.style.transform = '';
      return;
    }
    const { top, height } = block.getBoundingClientRect();
    const range = (window.innerHeight + height) / 2;
    const progress = (top + height / 2 - window.innerHeight / 2) / range;
    const clamped = Math.max(-1, Math.min(1, progress));
    media.style.transform = `translate3d(0, ${clamped * height * -0.2}px, 0)`;
  };

  const onScroll = () => {
    if (visible && !queued) {
      queued = true;
      window.requestAnimationFrame(update);
    }
  };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    onScroll();
  }).observe(block);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  reduceMotion.addEventListener('change', update);
}
