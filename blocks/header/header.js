import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const RIGHT_CARET_SVG = `<svg class="nav-caret nav-caret-right" width="8" height="12" viewBox="0 0 8 12" fill="none" aria-hidden="true">
  <path d="M1.5 1.5L6 6L1.5 10.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const DOWN_CARET_SVG = `<svg class="nav-caret nav-caret-down" width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true">
  <path d="M1.5 1.5L6 6L10.5 1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const SEARCH_ICON_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="11" cy="11" r="8"></circle>
  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
</svg>`;

const CLOSE_ICON_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <line x1="18" y1="6" x2="6" y2="18"></line>
  <line x1="6" y1="6" x2="18" y2="18"></line>
</svg>`;

const SUGGESTED_TERMS = ['Co-Innovation', 'Adobe', 'Acquia', 'CDP', 'Salesforce', 'Google'];

function decorateDropdownItem(subLi, isFirstItem) {
  const subP = subLi.querySelector(':scope > p');
  if (subP) {
    subP.replaceWith(...subP.childNodes);
  }

  const rawText = subLi.textContent.trim();
  const dashMatch = rawText.match(/^(.+?)\s+[-\u2013\u2014]\s+(.+)$/s);
  const isIntroLine = isFirstItem && !dashMatch && /^(see|find)\s/i.test(rawText);

  if (isIntroLine) {
    subLi.classList.add('dropdown-intro-tagline');
    return;
  }

  const existingLink = subLi.querySelector('a');
  if (existingLink) {
    const boldParent = existingLink.closest('strong, b');
    if (boldParent && subLi.contains(boldParent)) {
      const strong = document.createElement('strong');
      strong.append(...existingLink.childNodes);
      existingLink.append(strong);
      boldParent.replaceWith(existingLink);
    }

    existingLink.classList.add('dropdown-item-title');
    const linkHtml = existingLink.innerHTML.trim();
    const linkDashMatch = linkHtml.match(/^(.+?)\s+[-\u2013\u2014]\s+(.+)$/s);

    if (linkDashMatch) {
      const [, cleanTitleHtml, inlineDescHtml] = linkDashMatch;
      existingLink.innerHTML = cleanTitleHtml.trim();
      const descSpan = document.createElement('span');
      descSpan.className = 'dropdown-item-desc';
      descSpan.innerHTML = inlineDescHtml.trim();
      subLi.append(descSpan);
    } else {
      const trailingNodes = [...subLi.childNodes].filter(
        (node) => node !== existingLink && node.textContent.trim().length > 0,
      );
      if (trailingNodes.length > 0) {
        const descSpan = document.createElement('span');
        descSpan.className = 'dropdown-item-desc';
        trailingNodes.forEach((n) => {
          if (n.nodeType === Node.TEXT_NODE) {
            const cleaned = n.textContent.replace(/^\s*[-\u2013\u2014]\s*/, '');
            if (cleaned) {
              descSpan.append(document.createTextNode(cleaned));
            }
            n.remove();
          } else {
            descSpan.append(n);
          }
        });
        if (descSpan.textContent.trim()) {
          subLi.append(descSpan);
        }
      }
    }
    return;
  }

  const rawHtml = subLi.innerHTML.trim();
  const htmlDashMatch = rawHtml.match(/^(.+?)\s+[-\u2013\u2014]\s+(.+)$/s);

  subLi.textContent = '';
  const a = document.createElement('a');
  a.href = '#';
  a.className = 'dropdown-item-title';

  if (htmlDashMatch) {
    const [, titleHtml, descHtml] = htmlDashMatch;
    a.innerHTML = titleHtml.trim();

    const descSpan = document.createElement('span');
    descSpan.className = 'dropdown-item-desc';
    descSpan.innerHTML = descHtml.trim();

    subLi.append(a, descSpan);
  } else {
    a.innerHTML = rawHtml;
    subLi.append(a);
  }
}

export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/new-nav';
  const fragment = await loadFragment(navPath);

  block.textContent = '';

  const mainEl = document.querySelector('main');
  if (mainEl && !mainEl.id) {
    mainEl.id = 'main';
  }

  const skipLink = document.createElement('a');
  skipLink.href = '#main';
  skipLink.className = 'skip-to-main';
  skipLink.textContent = 'Skip to main content';

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.setAttribute('aria-expanded', 'false');

  const brandPic = fragment.querySelector('picture, img');
  const brandImg = brandPic?.tagName === 'IMG' ? brandPic : brandPic?.querySelector('img');
  if (brandImg && !brandImg.getAttribute('alt')) {
    brandImg.setAttribute('alt', 'Bounteous Home');
  }
  const brandLink = brandPic?.closest('a');
  const lists = [...fragment.querySelectorAll('ul')].filter(
    (ul) => !ul.parentElement.closest('ul'),
  );

  const navBrand = document.createElement('div');
  navBrand.className = 'nav-brand';
  if (brandLink) {
    if (!brandLink.getAttribute('aria-label')) {
      brandLink.setAttribute('aria-label', 'Bounteous Home');
    }
    navBrand.append(brandLink);
  } else if (brandPic) {
    const a = document.createElement('a');
    a.href = '/';
    a.setAttribute('aria-label', 'Bounteous Home');
    a.append(brandPic);
    navBrand.append(a);
  }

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
        if (wasOpen && returnFocus) {
          btn.focus();
        }
      }
    });
  };

  if (lists[0]) {
    const wrapper = document.createElement('div');
    wrapper.className = 'default-content-wrapper';
    wrapper.append(lists[0]);
    navSections.append(wrapper);

    wrapper.querySelectorAll(':scope > ul > li').forEach((li, index) => {
      const p = li.querySelector(':scope > p');
      if (p) {
        p.replaceWith(...p.childNodes);
      }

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

        if (topLink) {
          topLink.remove();
        }
        textNodes.forEach((n) => n.remove());

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'nav-trigger';
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', subMenuId);
        trigger.innerHTML = `<span>${labelText}</span>${DOWN_CARET_SVG}`;
        li.insertBefore(trigger, subMenu);

        subMenu.querySelectorAll(':scope > li').forEach((subLi, idx) => {
          decorateDropdownItem(subLi, idx === 0);
        });

        trigger.addEventListener('click', () => {
          const expanded = li.getAttribute('aria-expanded') === 'true';
          closeAllDropdowns();
          const nextState = !expanded;
          li.setAttribute('aria-expanded', nextState ? 'true' : 'false');
          trigger.setAttribute('aria-expanded', nextState ? 'true' : 'false');
        });

        li.addEventListener('focusout', (e) => {
          if (!li.contains(e.relatedTarget)) {
            li.setAttribute('aria-expanded', 'false');
            trigger.setAttribute('aria-expanded', 'false');
          }
        });
      } else {
        const link = li.querySelector('a');
        if (link) {
          link.classList.add('nav-link');
          const isArc = link.textContent.toLowerCase().includes('arc');
          link.insertAdjacentHTML('beforeend', isArc ? RIGHT_CARET_SVG : DOWN_CARET_SVG);
        }
      }
    });
  }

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
    const ul = document.createElement('ul');
    const searchLi = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-search-btn';
    btn.setAttribute('aria-label', 'Open search');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'nav-search-panel');
    btn.innerHTML = SEARCH_ICON_SVG;
    searchLi.append(btn);

    const contactLi = document.createElement('li');
    const contactLink = document.createElement('a');
    contactLink.href = '/contact';
    contactLink.className = 'nav-contact-btn';
    contactLink.textContent = 'Contact us';
    contactLi.append(contactLink);

    ul.append(searchLi, contactLi);
    toolsWrapper.append(ul);
  }
  navTools.append(toolsWrapper);

  const hamburger = document.createElement('button');
  hamburger.type = 'button';
  hamburger.className = 'nav-hamburger';
  hamburger.setAttribute('aria-label', 'Open navigation');
  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.setAttribute('aria-controls', 'nav-sections');
  hamburger.append(
    document.createElement('span'),
    document.createElement('span'),
    document.createElement('span'),
  );
  navTools.append(hamburger);

  const searchPanel = document.createElement('div');
  searchPanel.id = 'nav-search-panel';
  searchPanel.className = 'nav-search-panel';
  searchPanel.setAttribute('aria-hidden', 'true');

  const searchCard = document.createElement('div');
  searchCard.className = 'nav-search-card';
  searchCard.setAttribute('role', 'dialog');
  searchCard.setAttribute('aria-label', 'Site search');

  const searchForm = document.createElement('form');
  searchForm.className = 'nav-search-form';

  const inputIcon = document.createElement('span');
  inputIcon.className = 'nav-search-input-icon';
  inputIcon.innerHTML = SEARCH_ICON_SVG;

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.name = 'q';
  searchInput.placeholder = 'Discover more...';
  searchInput.setAttribute('aria-label', 'Search');
  searchInput.autocomplete = 'off';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'nav-search-submit';
  submitBtn.setAttribute('aria-label', 'Submit search');
  submitBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"> <line x1="5" y1="12" x2="19" y2="12"></line> <polyline points="12 5 19 12 12 19"></polyline> </svg>`;

  searchForm.append(inputIcon, searchInput, submitBtn);

  const suggestionsDiv = document.createElement('div');
  suggestionsDiv.className = 'nav-search-suggestions';

  const suggestionsLabel = document.createElement('p');
  suggestionsLabel.className = 'nav-search-suggestions-label';
  suggestionsLabel.textContent = 'Suggested Search Terms';

  const tagsDiv = document.createElement('div');
  tagsDiv.className = 'nav-search-tags';

  SUGGESTED_TERMS.forEach((term) => {
    const tagBtn = document.createElement('button');
    tagBtn.type = 'button';
    tagBtn.className = 'nav-search-tag';
    tagBtn.dataset.term = term;
    tagBtn.textContent = term;
    tagBtn.addEventListener('click', () => {
      searchInput.value = term;
      searchInput.focus();
    });
    tagsDiv.append(tagBtn);
  });

  suggestionsDiv.append(suggestionsLabel, tagsDiv);
  searchCard.append(searchForm, suggestionsDiv);
  searchPanel.append(searchCard);

  const searchBtn = toolsWrapper.querySelector('.nav-search-btn');

  const closeSearch = (returnFocus = false) => {
    const wasOpen = searchPanel.getAttribute('aria-hidden') === 'false';
    searchPanel.setAttribute('aria-hidden', 'true');
    if (searchBtn) {
      searchBtn.innerHTML = SEARCH_ICON_SVG;
      searchBtn.setAttribute('aria-label', 'Open search');
      searchBtn.setAttribute('aria-expanded', 'false');
    }
    if (wasOpen && returnFocus) {
      searchBtn?.focus();
    }
  };

  const setMobileNavOpen = (isOpen, returnFocus = false) => {
    const wasOpen = nav.getAttribute('aria-expanded') === 'true';
    nav.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    hamburger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    hamburger.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (isOpen) {
      closeSearch(false);
    }
    if (!isOpen && wasOpen && returnFocus) {
      hamburger.focus();
    }
  };

  const toggleSearch = (forceState, returnFocus = false) => {
    const wasOpen = searchPanel.getAttribute('aria-hidden') === 'false';
    const isOpen = typeof forceState === 'boolean' ? forceState : !wasOpen;
    if (!isOpen) {
      closeSearch(returnFocus);
      return;
    }
    setMobileNavOpen(false);
    searchPanel.setAttribute('aria-hidden', 'false');
    if (searchBtn) {
      searchBtn.innerHTML = CLOSE_ICON_SVG;
      searchBtn.setAttribute('aria-label', 'Close search');
      searchBtn.setAttribute('aria-expanded', 'true');
    }
    setTimeout(() => searchInput.focus(), 50);
  };

  hamburger.addEventListener('click', () => {
    const isCurrentlyOpen = nav.getAttribute('aria-expanded') === 'true';
    setMobileNavOpen(!isCurrentlyOpen);
  });

  searchBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSearch();
  });

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
  });

  document.addEventListener('click', (e) => {
    const clickedInsideSearchBox = searchCard.contains(e.target);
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

  nav.append(navBrand, navSections, navTools);
  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(skipLink, nav, searchPanel);
  block.append(navWrapper);

  const classes = ['brand', 'sections', 'tools'];
  classes.forEach((c, i) => {
    const section = nav.children[i];
    if (section) {
      section.classList.add(`nav-${c}`);
    }
  });

  // The menu always stays on screen. It sits below the banner at the top of the page,
  // then locks to the top with a dark fill once the banner has scrolled past.
  const headerEl = block.closest('header') || document.querySelector('header');
  const updateHeaderState = () => {
    // the gallery page draws its own purple strip, so count that as a banner too
    const hasBanner = document.querySelector('.site-banner, .hero-gallery');
    const offset = hasBanner ? Math.max(0, 43 - window.scrollY) : 0;
    headerEl?.style.setProperty('--banner-offset', `${offset}px`);
    headerEl?.classList.toggle('is-scrolled', window.scrollY > 43);
  };

  updateHeaderState();
  window.addEventListener('scroll', updateHeaderState, { passive: true });
}

fetch('/banner.plain.html')
  .then((response) => (response.ok ? response.text() : ''))
  .then((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const lines = [...doc.querySelectorAll('p')];
    if (!lines.length) return;
    const bar = document.createElement('div');
    bar.className = 'site-banner';
    bar.append(...lines);
    document.body.prepend(bar);
    window.dispatchEvent(new Event('scroll'));
  });

const pinNav = () => {
  const header = document.querySelector('body > header');
  if (!header) return;
  const set = (el, styles) => el && Object.entries(styles)
    .forEach(([name, value]) => el.style.setProperty(name, value, 'important'));
  const still = { transform: 'none', translate: 'none', margin: '0' };
  set(header, {
    ...still, position: 'fixed', top: `${Math.max(0, 43 - window.scrollY)}px`, left: '0', right: '0', transition: 'background-color 0.3s ease',
  });
  ['.header', '.nav-wrapper', 'nav'].forEach((selector) => {
    set(header.querySelector(selector), { ...still, position: 'relative', top: '0' });
  });
};
['scroll', 'resize', 'load'].forEach((type) => window.addEventListener(type, pinNav, { passive: true }));
new MutationObserver(pinNav).observe(document.querySelector('body > header') || document.body, { childList: true, subtree: true });
pinNav();
