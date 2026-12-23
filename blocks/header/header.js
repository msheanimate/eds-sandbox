import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-expanded', 'false');

  // Extract the logo, main menu <ul>, and tools <ul> regardless of section dividers
  const brandPic = fragment.querySelector('picture, img');
  const brandLink = brandPic?.closest('a');
  const lists = [...fragment.querySelectorAll(':scope > div > ul, :scope > div > div > ul')];

  // 1. Brand (Left)
  const navBrand = document.createElement('div');
  navBrand.className = 'nav-brand';
  if (brandLink) {
    navBrand.append(brandLink);
  } else if (brandPic) {
    const a = document.createElement('a');
    a.href = '/';
    a.append(brandPic);
    navBrand.append(a);
  }

  // 2. Main Menu Sections (Center)
  const navSections = document.createElement('div');
  navSections.className = 'nav-sections';
  if (lists[0]) {
    const wrapper = document.createElement('div');
    wrapper.className = 'default-content-wrapper';
    wrapper.append(lists[0]);
    navSections.append(wrapper);

    // Wire up dropdown toggles on items with nested <ul>
    wrapper.querySelectorAll(':scope > ul > li').forEach((li) => {
      if (li.querySelector('ul')) {
        li.classList.add('nav-drop');
        li.setAttribute('aria-expanded', 'false');
        li.addEventListener('click', (e) => {
          if (e.target.closest('ul ul')) return;
          const expanded = li.getAttribute('aria-expanded') === 'true';
          wrapper.querySelectorAll('.nav-drop').forEach((d) => d.setAttribute('aria-expanded', 'false'));
          li.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        });
      }
    });
  }

  // 3. Tools: Search & Contact CTA (Right)
  const navTools = document.createElement('div');
  navTools.className = 'nav-tools';
  if (lists[1]) {
    const wrapper = document.createElement('div');
    wrapper.className = 'default-content-wrapper';
    wrapper.append(lists[1]);
    navTools.append(wrapper);
  }

  nav.append(navBrand, navSections, navTools);

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);
}
