import { fetchSheetCSV } from '../../scripts/scripts.js';

function parseCSV(text) {
	const rows = [];
	let row = [];
	let cell = '';
	let inQuotes = false;

	for (let i = 0; i < text.length; i += 1) {
		const char = text[i];
		const next = text[i + 1];

		if (char === '"' && inQuotes && next === '"') {
			cell += '"';
			i += 1;
		} else if (char === '"') {
			inQuotes = !inQuotes;
		} else if (char === ',' && !inQuotes) {
			row.push(cell.trim());
			cell = '';
		} else if ((char === '\n' || (char === '\r' && next === '\n')) && !inQuotes) {
			if (char === '\r') i += 1;
			row.push(cell.trim());
			if (row.some((val) => val.length > 0)) rows.push(row);
			row = [];
			cell = '';
		} else {
			cell += char;
		}
	}

	if (cell.length > 0 || row.length > 0) {
		row.push(cell.trim());
		if (row.some((val) => val.length > 0)) rows.push(row);
	}

	if (rows.length < 2) return [];

	const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, '_'));
	return rows.slice(1).map((r) => Object.fromEntries(headers.map((h, idx) => [h, r[idx] || ''])));
}

function formatTitle(rawTitle = '') {
	if (rawTitle.includes('<span>')) return rawTitle;
	const words = rawTitle.trim().split(/\s+/);
	if (words.length <= 2) return '<span>' + rawTitle + '</span>';

	const lead = words.slice(0, -2).join(' ');
	const highlight = words.slice(-2).join(' ');
	return lead + ' <span>' + highlight + '</span>';
}

function formatHeroColor(rawVal) {
	const trimmed = rawVal?.trim().replace(/;+$/, '');
	if (!trimmed) return '';
	if (/gradient\(/i.test(trimmed) || /^rgba?\(/i.test(trimmed)) return trimmed;
	const clean = trimmed.replace(/^#+/, '');
	return /^[0-9a-fA-F]{3,8}$/.test(clean) ? '#' + clean : trimmed;
}

function applyHeroTint(block, rawVal) {
	const val = rawVal?.trim().replace(/;+$/, '');
	if (!val) return;

	if (val.includes('gradient')) {
		block.style.setProperty('--hero-gradient', val);

		const rgbaMatch = val.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
		const hexMatch = val.match(/#[0-9a-f]{6}/i);

		let rgb = null;
		if (rgbaMatch) {
			rgb = rgbaMatch[1] + ', ' + rgbaMatch[2] + ', ' + rgbaMatch[3];
		} else if (hexMatch) {
			const hex = hexMatch[0].slice(1);
			rgb = parseInt(hex.slice(0, 2), 16) + ', ' + parseInt(hex.slice(2, 4), 16) + ', ' + parseInt(hex.slice(4, 6), 16);
		}

		if (rgb) {
			block.style.setProperty(
				'--hero-fade',
				'linear-gradient(90deg, rgb(' + rgb + ') 0%, rgba(' + rgb + ', 0.94) 44%, rgba(' + rgb + ', 0.35) 72%, rgba(' + rgb + ', 0) 100%)',
			);
		}
		return;
	}

	const hex = val.replace('#', '');
	if (/^[0-9a-f]{6}$/i.test(hex)) {
		const r = parseInt(hex.slice(0, 2), 16);
		const g = parseInt(hex.slice(2, 4), 16);
		const b = parseInt(hex.slice(4, 6), 16);
		block.style.setProperty(
			'--hero-gradient',
			'linear-gradient(90deg, #' + hex + ' 0%, rgba(' + r + ', ' + g + ', ' + b + ', 0.85) 52%, #080f1f 100%)',
		);
		block.style.setProperty(
			'--hero-fade',
			'linear-gradient(90deg, #' + hex + ' 0%, rgba(' + r + ', ' + g + ', ' + b + ', 0.94) 44%, rgba(' + r + ', ' + g + ', ' + b + ', 0.35) 72%, rgba(' + r + ', ' + g + ', ' + b + ', 0) 100%)',
		);
	}
}

function applyHeroSectionMetadata(block) {
	const section = block.closest('.section, .portal-hero-container');
	let insideMetadata = false;

	[...block.children].forEach((row) => {
		const cells = [...row.children];
		const firstText = cells[0]?.textContent.trim().toLowerCase() || '';

		if (firstText === 'section-metadata') {
			insideMetadata = true;
			row.remove();
			return;
		}

		if (insideMetadata) {
			const rawVal = cells[1]?.textContent.trim().replace(/;+$/, '');
			const camelKey = firstText.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
			if (section && firstText && rawVal) {
				section.dataset[camelKey] = rawVal;
			}
			row.remove();
		}
	});

	const rawHeadingColor = section?.dataset.headingColor
		|| section?.dataset.headerColor
		|| block.dataset.headingColor
		|| block.dataset.headerColor;

	if (rawHeadingColor) {
		const formatted = formatHeroColor(rawHeadingColor);
		if (formatted) {
			block.style.setProperty('--hero-heading-color', formatted);
			if (section) section.style.setProperty('--hero-heading-color', formatted);
		}
	}

	const rawTint = section?.dataset.tint || block.dataset.tint;
	if (rawTint) {
		applyHeroTint(block, rawTint);
	}
}

function decorateAuthoredHero(block) {
	const rows = [...block.children];
	const tintIndex = rows.findIndex(
		(r) => r.children[0]?.textContent.trim().toLowerCase() === 'tint',
	);
	if (tintIndex > -1) {
		const [tintRow] = rows.splice(tintIndex, 1);
		applyHeroTint(block, tintRow.children[1]?.textContent);
		tintRow.remove();
	}

	const topRow = rows[0];
	const bottomRow = rows[1];

	const topCells = topRow ? [...topRow.children] : [];
	const topCopy = topCells[0] || document.createElement('div');
	const topMedia = topCells[1] || document.createElement('div');

	const firstEl = topCopy.firstElementChild;
	if (firstEl && firstEl.tagName === 'P' && !firstEl.querySelector('strong')) {
		const eyebrowText = firstEl.textContent.trim();
		const strong = document.createElement('strong');
		strong.textContent = eyebrowText;
		firstEl.textContent = '';
		firstEl.append(strong);
	}

	const banner = document.createElement('div');
	banner.className = 'arc-hero-banner';

	const mediaLayer = document.createElement('div');
	mediaLayer.className = 'portal-hero-media';
	const pic = topMedia.querySelector('picture, img');
	if (pic) mediaLayer.append(pic);

	const inner = document.createElement('div');
	inner.className = 'portal-hero-inner';
	const contentCol = document.createElement('div');
	contentCol.className = 'portal-hero-content';
	contentCol.append(...topCopy.childNodes);

	inner.append(contentCol);
	banner.append(mediaLayer, inner);

	block.textContent = '';
	block.append(banner);

	if (bottomRow) {
		const bottomCells = [...bottomRow.children];
		const logoCell = bottomCells[0];
		const descCell = bottomCells[1];

		const subBand = document.createElement('div');
		subBand.className = 'arc-hero-subband';

		const subInner = document.createElement('div');
		subInner.className = 'arc-hero-subband-inner';

		const logoCol = document.createElement('div');
		logoCol.className = 'arc-hero-logo';
		if (logoCell) logoCol.append(...logoCell.childNodes);

		const descCol = document.createElement('div');
		descCol.className = 'arc-hero-desc';
		if (descCell) descCol.append(...descCell.childNodes);

		subInner.append(logoCol, descCol);
		subBand.append(subInner);
		block.append(subBand);
	}
}

export default async function decorate(block) {
	applyHeroSectionMetadata(block);

	const sheetLink = block.querySelector('a[href*="spreadsheets"]');
	const rawText = block.textContent.trim();
	const csvUrl = sheetLink
		? sheetLink.href
		: (rawText.includes('spreadsheets') ? rawText : '');

	if (!csvUrl || !csvUrl.startsWith('http')) {
		decorateAuthoredHero(block);
		return;
	}

	let slideData = [];
	try {
		const csvText = await fetchSheetCSV(csvUrl);
		slideData = parseCSV(csvText);
	} catch (e) {
		// eslint-disable-next-line no-console
		console.warn('Portal Hero CSV fetch timed out or failed', e);
	}

	if (!slideData.length) return;

	let current = 0;
	let animating = false;

	const track = document.createElement('div');
	track.className = 'portal-hero-track';

	const slides = slideData.map((item, idx) => {
		const slide = document.createElement('article');
		slide.className = 'portal-hero-slide' + (idx === 0 ? ' is-active' : '');
		slide.setAttribute('aria-hidden', idx === 0 ? 'false' : 'true');

		const mediaCol = document.createElement('div');
		mediaCol.className = 'portal-hero-media';
		const imgUrl = item.image || item.img || item.background || '';
		if (imgUrl) {
			const img = document.createElement('img');
			img.src = imgUrl;
			img.alt = item.title || '';
			img.loading = idx === 0 ? 'eager' : 'lazy';
			mediaCol.append(img);
		}
		slide.append(mediaCol);

		const inner = document.createElement('div');
		inner.className = 'portal-hero-inner';
		const contentCol = document.createElement('div');
		contentCol.className = 'portal-hero-content';

		if (item.eyebrow) {
			const pEye = document.createElement('p');
			const strong = document.createElement('strong');
			strong.textContent = item.eyebrow;
			pEye.append(strong);
			contentCol.append(pEye);
		}

		const headline = item.title || item.headline || item.heading || '';
		if (headline) {
			const h1 = document.createElement('h1');
			h1.innerHTML = formatTitle(headline);
			contentCol.append(h1);
		}

		if (item.description) {
			const pDesc = document.createElement('p');
			pDesc.textContent = item.description;
			contentCol.append(pDesc);
		}

		if (item.cta_text) {
			const pCta = document.createElement('p');
			const a = document.createElement('a');
			a.href = item.cta_link || '#';
			a.textContent = item.cta_text;
			pCta.append(a);
			contentCol.append(pCta);
		}

		inner.append(contentCol);
		slide.append(inner);
		track.append(slide);
		return slide;
	});

	const AUTOPLAY_MS = 6000;
	let timerId = null;

	const controls = document.createElement('div');
	controls.className = 'portal-hero-controls';

	const dotsWrap = document.createElement('div');
	dotsWrap.className = 'portal-hero-dots';
	dotsWrap.setAttribute('role', 'tablist');
	dotsWrap.setAttribute('aria-label', 'Slide navigation');

	const connectorLine = document.createElement('span');
	connectorLine.className = 'portal-connector-line';
	connectorLine.setAttribute('aria-hidden', 'true');

	const progressLine = document.createElement('span');
	progressLine.className = 'portal-connector-progress';
	connectorLine.append(progressLine);
	dotsWrap.append(connectorLine);
	const dots = slides.map((_, i) => {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'portal-dot' + (i === 0 ? ' is-active' : '');
		btn.dataset.index = String(i);
		btn.setAttribute('aria-label', 'Slide ' + (i + 1));
		btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
		dotsWrap.append(btn);
		return btn;
	});
	controls.append(dotsWrap);
	block.textContent = '';
	block.append(track, controls);
	const restartProgressAnimation = () => {
		if (!progressLine) return;
		const isMobile = window.innerWidth <= 768;
		progressLine.style.transition = 'none';
		progressLine.style.width = isMobile ? '0%' : '100%';
		progressLine.style.height = isMobile ? '100%' : '0%';
		progressLine.getBoundingClientRect();
		if (isMobile) {
			progressLine.style.transition = 'width ' + AUTOPLAY_MS + 'ms linear';
			progressLine.style.width = '100%';
		} else {
			progressLine.style.transition = 'height ' + AUTOPLAY_MS + 'ms linear';
			progressLine.style.height = '100%';
		}
	};
	const stopTimer = () => {
		if (timerId) {
			clearInterval(timerId);
			timerId = null;
		}
		if (progressLine) {
			const styles = getComputedStyle(progressLine);
			progressLine.style.transition = 'none';
			progressLine.style.height = styles.height;
			progressLine.style.width = styles.width;
		}
	};
	const goToSlide = (nextIdx) => {
		if (animating || nextIdx === current) return;
		animating = true;
		const prevSlide = slides[current];
		const nextSlide = slides[nextIdx];
		dots[current].classList.remove('is-active');
		dots[current].setAttribute('aria-selected', 'false');
		dots[nextIdx].classList.add('is-active');
		dots[nextIdx].setAttribute('aria-selected', 'true');
		prevSlide.classList.add('is-exiting');
		nextSlide.classList.add('is-entering');
		nextSlide.setAttribute('aria-hidden', 'false');
		requestAnimationFrame(() => {
			nextSlide.classList.add('is-expanded');
		});
		setTimeout(() => {
			prevSlide.classList.remove('is-active', 'is-exiting', 'is-entering', 'is-expanded');
			prevSlide.setAttribute('aria-hidden', 'true');
			nextSlide.classList.remove('is-entering', 'is-expanded');
			nextSlide.classList.add('is-active');
			current = nextIdx;
			animating = false;
		}, 850);
	};
	const startTimer = () => {
		stopTimer();
		if (slides.length < 2) return;
		restartProgressAnimation();
		timerId = setInterval(() => {
			goToSlide((current + 1) % slides.length);
			restartProgressAnimation();
		}, AUTOPLAY_MS);
	};
	dots.forEach((dot) => {
		dot.addEventListener('click', (e) => {
			e.stopPropagation();
			goToSlide(Number(dot.dataset.index));
			startTimer();
		});
	});
	block.addEventListener('mouseenter', stopTimer);
	block.addEventListener('mouseleave', startTimer);
	startTimer();
}