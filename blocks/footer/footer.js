import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';


const SOCIAL_ICONS = {
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>',
  rss: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.18 15.64a2.18 2.18 0 0 1 2.18 2.18C8.36 19 7.38 20 6.18 20C5 20 4 19 4 17.82a2.18 2.18 0 0 1 2.18-2.18M4 4.44A15.56 15.56 0 0 1 19.56 20h-2.83A12.73 12.73 0 0 0 4 7.27V4.44m0 5.66a9.9 9.9 0 0 1 9.9 9.9h-2.83A7.07 7.07 0 0 0 4 12.93V10.1z"/></svg>',
};

// on narrow screens each footer heading opens and closes its links
function makeAccordion(columns) {
  const narrow = window.matchMedia('(width < 1024px)');
  const toggles = [];

  const addGroup = (col, title, items) => {
    const group = document.createElement('div');
    group.className = 'footer-group';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'footer-toggle';
    button.textContent = title.textContent.trim();
    const panel = document.createElement('div');
    panel.className = 'footer-panel';
    panel.id = `footer-panel-${toggles.length}`;
    panel.append(...items);
    button.setAttribute('aria-controls', panel.id);
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!open));
    });
    title.replaceChildren(button);
    group.append(title, panel);
    col.append(group);
    toggles.push(button);
  };

  columns.querySelectorAll('.footer-col').forEach((col) => {
    const groups = [];
    const loose = [];

    [...col.children].forEach((el) => {
      // a list whose items hold their own lists: each item is a group
      const nested = el.matches('ul') ? [...el.children].filter((li) => li.querySelector('ul')) : [];
      if (nested.length) {
        nested.forEach((li) => {
          const list = li.querySelector('ul');
          list.remove();
          const title = document.createElement('p');
          title.textContent = li.textContent.trim();
          groups.push({ title, items: [list] });
        });
      } else if (el.matches('h1, h2, h3, h4, h5, h6') || (el.matches('p') && !el.querySelector('a'))) {
        groups.push({ title: el, items: [] });
      } else if (groups.length) {
        groups[groups.length - 1].items.push(el);
      } else {
        loose.push(el);
      }
    });

    col.replaceChildren(...loose);
    groups.forEach(({ title, items }) => addGroup(col, title, items));
  });

  // desktop: everything open, headings are not clickable
  const reset = () => toggles.forEach((button) => {
    button.setAttribute('aria-expanded', String(!narrow.matches));
    button.disabled = !narrow.matches;
  });
  narrow.addEventListener('change', reset);
  reset();
}

export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = '/new-footer';

  const fragment = await loadFragment(footerPath);


  block.textContent = '';

  const shell = document.createElement('div');
  shell.className = 'footer-shell';

  const card = document.createElement('div');
  card.className = 'footer-card';

// FIXED (selects .section OR direct child <div>s of the loaded fragment):
const sections = fragment
  ? [...(fragment.querySelectorAll('.section').length ? fragment.querySelectorAll('.section') : fragment.children)]
  : [];
  const navColumns = document.createElement('div');
  navColumns.className = 'footer-columns';

  // Sections 0..4 = 5 Navigation Columns
  sections.slice(0, 5).forEach((sec) => {
    const col = document.createElement('div');
    col.className = 'footer-col';
    const content = sec.querySelector('.default-content-wrapper') || sec;
    col.append(...content.childNodes);
    navColumns.append(col);
  });

  // Section 5 = Utility Row (Phone + Socials)
  const utilityRow = document.createElement('div');
  utilityRow.className = 'footer-utility';

  const bottomSection = sections[5];
  const allBottomLinks = bottomSection ? [...bottomSection.querySelectorAll('a')] : [];

  const phoneSpan = document.createElement('span');
  phoneSpan.className = 'footer-phone';
  const phoneMatch = bottomSection?.textContent.match(/Phone:\s*[\d()\-\s+]+/i);
  phoneSpan.textContent = phoneMatch ? phoneMatch[0].trim() : 'Phone: (877) 220-5862';

  const socialList = document.createElement('div');
  socialList.className = 'footer-socials';

  const socialLinks = allBottomLinks.filter(
    (a) => Object.keys(SOCIAL_ICONS).includes(a.textContent.trim().toLowerCase()),
  );

  if (socialLinks.length) {
    socialLinks.forEach((a) => {
      const key = a.textContent.trim().toLowerCase();
      const socialA = document.createElement('a');
      socialA.href = a.href;
      socialA.setAttribute('aria-label', a.textContent.trim());
      socialA.innerHTML = SOCIAL_ICONS[key];
      socialList.append(socialA);
    });
  } else {
    Object.entries(SOCIAL_ICONS).forEach(([key, svg]) => {
      const socialA = document.createElement('a');
      socialA.href = '#';
      socialA.setAttribute('aria-label', key);
      socialA.innerHTML = svg;
      socialList.append(socialA);
    });
  }

  utilityRow.append(phoneSpan, socialList);

  // Bottom Row: Left Brand Wordmark + Right Legal Links with Explicit Pipes
  const bottomRow = document.createElement('div');
  bottomRow.className = 'footer-bottom';

  const brandLink = document.createElement('a');
  brandLink.className = 'footer-brand';
  brandLink.href = '/sandbox';
  brandLink.textContent = 'bounteous';

  const legalNav = document.createElement('div');
  legalNav.className = 'footer-legal';
  legalNav.innerHTML = `
    <span class="footer-copy">&copy; 2026 Bounteous</span>
    <span class="footer-pipe" aria-hidden="true">|</span>
    <a href="/legal">Legal Notices</a>
    <span class="footer-pipe" aria-hidden="true">|</span>
    <a href="/newsroom">Newsroom</a>
    <span class="footer-pipe" aria-hidden="true">|</span>
    <a href="/privacy">Privacy</a>
    <span class="footer-pipe" aria-hidden="true">|</span>
    <a href="/accessibility">Accessibility</a>
    <span class="footer-pipe" aria-hidden="true">|</span>
    <a href="#cookies">Cookie Settings</a>
  `;

  bottomRow.append(brandLink, legalNav);

  card.append(navColumns, utilityRow, bottomRow);
  shell.append(card);
  block.append(shell);

  const customHeading = getMetadata('footer-heading');
  const customDesc = getMetadata('footer-description');

  if (customHeading || customDesc) {
    const pageBanner = document.createElement('div');
    pageBanner.className = 'footer-page-cta';
    pageBanner.innerHTML = `
      ${customHeading ? `<h2>${customHeading}</h2>` : ''}
      ${customDesc ? `<p>${customDesc}</p>` : ''}
    `;
    shell.append(pageBanner);
  }

  makeAccordion(navColumns);
}
