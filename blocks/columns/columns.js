export default function decorate(block) {
  const cols = [...block.firstElementChild.children];
  block.classList.add(`columns-${cols.length}-cols`);

  // setup image columns
  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      if (pic) {
        const picWrapper = pic.closest('div');
        if (picWrapper && picWrapper.children.length === 1) {
          // picture is only content in column
          picWrapper.classList.add('columns-img-col');
        }
      }
    });
  });
  // Add .light-gray to the direct child div when the block has the .checklist variant
  if (block.classList.contains('checklist')) {
    const innerDiv = block.querySelector(':scope > div');
    if (innerDiv) {
      innerDiv.classList.add('light-gray');
    }
  }
}

// Scroll-reactive top/bottom fold lighting for .columns.operations-card
function initOperationsCardGlow() {
// Replace only the querySelectorAll line inside initOperationsCardGlow():
const cards = [...document.querySelectorAll('.columns.operations-card, .columns.platform-card')];
  if (!cards.length) return;

  const updateGlow = () => {
    const vh = window.innerHeight || 1;
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      // Normalized distance from viewport center (-1 at top fold, 0 at center, +1 at bottom fold)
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

