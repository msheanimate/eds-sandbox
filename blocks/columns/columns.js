const COLOR_KEYS = {
  'accent-color': '--col-accent',
  accent: '--col-accent',
  'heading-color': '--col-heading',
  heading: '--col-heading',
  'text-color': '--col-text',
  text: '--col-text',
  'bg-color': '--col-bg',
  background: '--col-bg',
};

function applyColumnColors(block) {
  [...block.children].forEach((row) => {
    const key = row.children[0]?.textContent.trim().toLowerCase();
    const cssVar = COLOR_KEYS[key];
    if (cssVar) {
      const val = row.children[1]?.textContent.trim().replace(/;+$/, '');
      if (val) {
        block.style.setProperty(cssVar, val);
        const section = block.closest('.section, .columns-container');
        if (section) {
          section.style.setProperty(cssVar, val);
        }
      }
      row.remove();
    }
  });
}

export default function decorate(block) {
  applyColumnColors(block);

  const cols = block.firstElementChild ? [...block.firstElementChild.children] : [];
  if (cols.length) {
    block.classList.add(`columns-${cols.length}-cols`);
  }

  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      if (pic) {
        const picWrapper = pic.closest('div');
        if (picWrapper && picWrapper.children.length === 1) {
          picWrapper.classList.add('columns-img-col');
        }
      }
    });
  });

  if (block.classList.contains('checklist')) {
    const innerDiv = block.querySelector(':scope > div');
    if (innerDiv) {
      innerDiv.classList.add('light-gray');
    }
  }
}

function initOperationsCardGlow() {
  const cards = [...document.querySelectorAll('.columns.operations-card, .columns.platform-card')];
  if (!cards.length) return;

  const updateGlow = () => {
    const vh = window.innerHeight || 1;
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const offset = Math.max(-1, Math.min(1, (center - vh / 2) / (vh / 2)));
      const intensity = Math.abs(offset) ** 1.4;
      const glowY = offset < 0 ? '0%' : '100%';

      card.style.setProperty('--edge-glow', intensity.toFixed(3));
      card.style.setProperty('--edge-glow-y', glowY);
    });
  };

  updateGlow();
  window.addEventListener('scroll', updateGlow, { passive: true });
  window.addEventListener('resize', updateGlow, { passive: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initOperationsCardGlow);
} else {
  initOperationsCardGlow();
}
