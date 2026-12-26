import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

// Reusable inline SVG icons for carets, search toggle, and close state
const RIGHT_CARET_SVG = '<svg class="nav-caret nav-caret-right" width="8" height="12" viewBox="0 0 8 12" fill="none" aria-hidden="true"><path d="M1.5 1.5L6 6L1.5 10.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DOWN_CARET_SVG = '<svg class="nav-caret nav-caret-down" width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true"><path d="M1.5 1.5L6 6L10.5 1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SEARCH_ICON_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
const CLOSE_ICON_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

const SUGGESTED_TERMS = ['Co-Innovation', 'Adobe', 'Acquia', 'CDP', 'Salesforce', 'Google'];

/**
 * Formats an individual sub-menu item into a structured title + optional description card.
 */
function decorateDropdownItem(subLi, isFirstItem) {
  const subP = subLi.querySelector(':scope > p');
  if (subP) subP.replaceWith(...subP.childNodes);

  const rawText = subLi.textContent.trim();
  // Require spaces around dashes so hyphenated words (e.g., "AI-Enhanced") stay intact
  const dashMatch = rawText.match(/^(.+?)\s+[-\u2013\u2014]\s+(.+)$/s);
  const isIntroLine = isFirstItem && !dashMatch && /^(see|find)\s/i.test(rawText);

  if (isIntroLine) {
    subLi.classList.add('dropdown-intro-tagline');
    subLi.textContent = rawText;
    return;
  }

  const existingLink = subLi.querySelector(':scope > a');
  if (existingLink) {
    existingLink.classList.add('dropdown-item-title');
    const linkDashMatch = existingLink.textContent.trim().match(/^(.+?)\s+[-\u2013\u2014]\s+(.+)$/s);

    if (linkDashMatch) {
      const [, cleanTitle, inlineDesc] = linkDashMatch;
      existingLink.textContent = cleanTitle.trim();
      const descSpan = document.createElement('span');
      descSpan.className = 'dropdown-item-desc';
      descSpan.textContent = inlineDesc.trim();
      subLi.append(descSpan);
    } else {
      const trailingNodes = [...subLi.childNodes].filter(
        (node) => node !== existingLink && node.textContent.trim().length > 0,
      );
      if (trailingNodes.length > 0) {
        const rawDesc = trailingNodes
          .map((n) => n.textContent)
          .join(' ')
          .replace(/^\s*[-\u2013\u2014]\s*/, '')
          .trim();
        trailingNodes.forEach((n) => n.remove());

        if (rawDesc) {
          const descSpan = document.createElement('span');
          descSpan.className = 'dropdown-item-desc';
          descSpan.textContent = rawDesc;
          subLi.append(descSpan);
        }
      }
    }
  } else if (dashMatch) {
    const [, titleText, descText] = dashMatch;
    subLi.textContent = '';
    const a = document.createElement('a');
    a.href = '#';
    a.className = 'dropdown-item-title';
    a.textContent = titleText.trim();

    const descSpan = document.createElement('span');
    descSpan.className = 'dropdown-item-desc';
    descSpan.textContent = descText.trim();
    subLi.append(a, descSpan);
  } else {
    subLi.textContent = '';
    const a = document.createElement('a');
    a.href = '#';
    a.className = 'dropdown-item-title';
    a.textContent = rawText;
    subLi.append(a);
  }
}
export default async function decorate(block) {
  // 1. Load the authored navigation fragment (defaults to /nav)
  const navMeta = getMetadata('new-nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  block.textContent = '';

  // Ensure <main> has an id target for the skip link
  const mainEl = document.querySelector('main');
  if (mainEl && !mainEl.id) mainEl.id = 'main';

  const skipLink = document.createElement('a');
  skipLink.href = '#main';
  skipLink.className = 'skip-to-main';
  skipLink.textContent = 'Skip to main content';

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.setAttribute('aria-expanded', 'false');

  // 2. Build the left brand logo container
  const brandPic = fragment.querySelector('picture, img');
  const brandImg = brandPic?.tagName === 'IMG' ? brandPic : brandPic?.querySelector('img');
  if (brandImg && !brandImg.getAttribute('alt')) {
    brandImg.setAttribute('alt', 'Bounteous Home');
  }
  const brandLink = brandPic?.closest('a');
  const lists = [...fragment.querySelectorAll('ul')].filter((ul) => !ul.parentElement.closest('ul'));

  const navBrand = document.createElement('div');
  navBrand.className = 'nav-brand';
  if (brandLink) {
    if (!brandLink.getAttribute('aria-label')) brandLink.setAttribute('aria-label', 'Bounteous Home');
    navBrand.append(brandLink);
  } else if (brandPic) {
    const a = document.createElement('a');
    a.href = '/';
    a.setAttribute('aria-label', 'Bounteous Home');
    a.append(brandPic);
    navBrand.append(a);
  }

  // 3. Build primary navigation links and multi-column dropdown menus
  const navSections = document.createElement('div');
  navSections.className = 'nav-sections';
  navSections.id = 'nav-sections';

  const closeAllDropdowns = (returnFocus = false) => {
    navSections.querySelectorAll('.nav-drop').forEach((d) => {
      const wasOpen = d.getAttribute('aria-expanded') === 'true';
      d.setAttribute('aria-expanded', 'false');
      const btn = d.querySelector('.nav-trigger');
      if (btn) {
        btn.setAttribute('aria-expanded', 'false');
        if (wasOpen && returnFocus) btn.focus();
      }
    });
  };

  let toggleSearch = () => {};

  if (lists[0]) {
    const wrapper = document.createElement('div');
    wrapper.className = 'default-content-wrapper';
    wrapper.append(lists[0]);
    navSections.append(wrapper);

    wrapper.querySelectorAll(':scope > ul > li').forEach((li, index) => {
      const p = li.querySelector(':scope > p');
      if (p) p.replaceWith(...p.childNodes);

      const subMenu = li.querySelector('ul');
      if (subMenu) {
        const subMenuId = `nav-submenu-${index}`;
        subMenu.id = subMenuId;

        li.classList.add('nav-drop');
        li.setAttribute('aria-expanded', 'false');

        const topLink = li.querySelector(':scope > a');
        const textNodes = [...li.childNodes].filter(
          (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0,
        );
        const labelText = topLink
          ? topLink.textContent.trim()
          : textNodes.map((n) => n.textContent.trim()).join(' ');

        if (topLink) topLink.remove();
        textNodes.forEach((n) => n.remove());

        // Replace top-level text with an accessible dropdown trigger button
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'nav-trigger';
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.setAttribute('aria-controls', subMenuId);
        trigger.innerHTML = `<span>${labelText}</span>${DOWN_CARET_SVG}`;
        li.insertBefore(trigger, subMenu);

        // Format every sub-item inside the dropdown
        subMenu.querySelectorAll(':scope > li').forEach((subLi, idx) => {
          decorateDropdownItem(subLi, idx === 0);
        });

        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          const expanded = li.getAttribute('aria-expanded') === 'true';
          closeAllDropdowns();
          toggleSearch(false);
          const nextState = !expanded;
          li.setAttribute('aria-expanded', nextState ? 'true' : 'false');
          trigger.setAttribute('aria-expanded', nextState ? 'true' : 'false');
        });

        // Close dropdown if keyboard user tabs completely outside the open menu item
        li.addEventListener('focusout', (e) => {
          if (!li.contains(e.relatedTarget)) {
            li.setAttribute('aria-expanded', 'false');
            trigger.setAttribute('aria-expanded', 'false');
          }
        });
      } else {
        // Standalone top-level link (e.g., Bounteous Arc)
        const link = li.querySelector('a');
        if (link) {
          link.classList.add('nav-link');
          const isArc = link.textContent.toLowerCase().includes('arc');
          link.insertAdjacentHTML('beforeend', isArc ? RIGHT_CARET_SVG : DOWN_CARET_SVG);
        }
      }
    });
  }
    // 4. Build right-side utility tools (Search icon, Contact CTA, and mobile hamburger button)
  const navTools = document.createElement('div');
  navTools.className = 'nav-tools';
  const toolsWrapper = document.createElement('div');
  toolsWrapper.className = 'default-content-wrapper';

  if (lists[1]) {
    toolsWrapper.append(lists[1]);
    const searchIconSpan = toolsWrapper.querySelector('.icon-search');
    if (searchIconSpan) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-search-btn';
      btn.setAttribute('aria-label', 'Open search');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'nav-search-panel');
      btn.innerHTML = SEARCH_ICON_SVG;
      searchIconSpan.replaceWith(btn);
    }
  } else {
    toolsWrapper.innerHTML = `<ul><li><button type="button" class="nav-search-btn" aria-label="Open search" aria-expanded="false" aria-controls="nav-search-panel">${SEARCH_ICON_SVG}</button></li><li><a href="/contact" class="nav-contact-btn">Contact us</a></li></ul>`;
  }
  navTools.append(toolsWrapper);

  const hamburger = document.createElement('button');
  hamburger.type = 'button';
  hamburger.className = 'nav-hamburger';
  hamburger.setAttribute('aria-label', 'Open navigation');
  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.setAttribute('aria-controls', 'nav-sections');
  hamburger.innerHTML = '<span></span><span></span><span></span>';
  navTools.append(hamburger);

  // Helper to open/close the mobile drawer and lock background scrolling
  const setMobileNavOpen = (isOpen, returnFocus = false) => {
    const wasOpen = nav.getAttribute('aria-expanded') === 'true';
    nav.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    hamburger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    hamburger.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (isOpen) toggleSearch(false);
    if (!isOpen && wasOpen && returnFocus) hamburger.focus();
  };

  hamburger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isCurrentlyOpen = nav.getAttribute('aria-expanded') === 'true';
    setMobileNavOpen(!isCurrentlyOpen);
  });

  // 5. Build the full-width search overlay panel and suggested term chips
  const searchPanel = document.createElement('div');
  searchPanel.id = 'nav-search-panel';
  searchPanel.className = 'nav-search-panel';
  searchPanel.setAttribute('aria-hidden', 'true');
  searchPanel.innerHTML = `
    <div class="nav-search-card" role="dialog" aria-label="Site search">
      <form class="nav-search-form">
        <span class="nav-search-input-icon">${SEARCH_ICON_SVG}</span>
        <input type="search" name="q" placeholder="Discover more..." aria-label="Search" autocomplete="off" />
        <button type="submit" class="nav-search-submit" aria-label="Submit search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
        </button>
      </form>
      <div class="nav-search-suggestions">
        <p class="nav-search-suggestions-label">Suggested Search Terms</p>
        <div class="nav-search-tags">
          ${SUGGESTED_TERMS.map((term) => `<button type="button" class="nav-search-tag" data-term="${term}">${term}</button>`).join('')}
        </div>
      </div>
    </div>
  `;

  const searchBtn = toolsWrapper.querySelector('.nav-search-btn');
  const searchInput = searchPanel.querySelector('input');
  const searchCard = searchPanel.querySelector('.nav-search-card');

  toggleSearch = (forceState, returnFocus = false) => {
    const wasOpen = searchPanel.getAttribute('aria-hidden') === 'false';
    const isOpen = typeof forceState === 'boolean' ? forceState : !wasOpen;
    if (isOpen) {
      closeAllDropdowns();
      setMobileNavOpen(false);
    }
    searchPanel.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    if (searchBtn) {
      searchBtn.innerHTML = isOpen ? CLOSE_ICON_SVG : SEARCH_ICON_SVG;
      searchBtn.setAttribute('aria-label', isOpen ? 'Close search' : 'Open search');
      searchBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
    if (isOpen) {
      setTimeout(() => searchInput?.focus(), 50);
    } else if (wasOpen && returnFocus) {
      searchBtn?.focus();
    }
  };

  searchBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSearch();
  });

  searchPanel.querySelector('form')?.addEventListener('submit', (e) => {
    e.preventDefault();
  });

  searchPanel.querySelectorAll('.nav-search-tag').forEach((tag) => {
    tag.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = tag.dataset.term;
        searchInput.focus();
      }
    });
  });

  // 6. Close open dropdowns, search overlay, or mobile drawer on outside click or Escape key
  document.addEventListener('click', (e) => {
    const clickedInsideSearchBox = searchCard && searchCard.contains(e.target);
    const clickedSearchBtn = searchBtn && searchBtn.contains(e.target);
    if (!clickedInsideSearchBox && !clickedSearchBtn) {
      toggleSearch(false);
    }
    if (!nav.contains(e.target)) {
      closeAllDropdowns();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllDropdowns(true);
      toggleSearch(false, true);
      setMobileNavOpen(false, true);
    }
  });
  // Toggle solid background when scrolled past the top of the page
  const headerEl = block.closest('header') || block;
  const updateHeaderScroll = () => {
    headerEl.classList.toggle('is-scrolled', window.scrollY > 20);
  };
  updateHeaderScroll();
  window.addEventListener('scroll', updateHeaderScroll, { passive: true });

  // 7. Assemble and mount the complete header bar
  nav.append(navBrand, navSections, navTools);
  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(skipLink, nav, searchPanel);
  block.append(navWrapper);
}

