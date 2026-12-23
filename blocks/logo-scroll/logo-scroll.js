const LOGOS = [
'https://www.bounteous.com/sites/default/files/2023-10/Caesars%20Entertainment_logo_black.svg',
'https://www.bounteous.com/sites/default/files/2023-10/mars_logo_black.svg',
'https://www.bounteous.com/sites/default/files/2024-09/Fiserv_logo_black.svg',
'https://www.bounteous.com/sites/default/files/2024-08/Commerzbank.png',
'https://www.bounteous.com/sites/default/files/2023-10/Wawa_logo_black.svg',
'https://www.bounteous.com/sites/default/files/2023-10/pbs_logo_black.svg',
'https://www.bounteous.com/sites/default/files/2023-10/allsteel_logo_color_black_2.svg',
'https://www.bounteous.com/sites/default/files/2023-11/Chase_logo_black.svg',
'https://www.bounteous.com/sites/default/files/2023-09/Coca-Cola_logo_black.svg',
'https://www.bounteous.com/sites/default/files/2026-05/discounttire%204.svg',
'https://www.bounteous.com/sites/default/files/2026-05/salesloft%204.svg'
];

export default async function decorate(block) {
  let logoUrls = [];

  const linkEl = block.querySelector('a');
  const rawText = block.textContent.trim();
  const urlMatch = (linkEl ? linkEl.href : rawText).match(/https?:\/\/[^\s"'<>]+/);
  const csvUrl = urlMatch ? urlMatch[0] : '';

  if (csvUrl && csvUrl.includes('output=csv')) {
    try {
      const resp = await fetch(csvUrl);
      if (resp.ok) {
        const csvText = await resp.text();
        csvText.split(/\r?\n/).forEach((line) => {
          const match = line.match(/https?:\/\/[^\s,"'<>]+/);
          if (match && !match[0].includes('spreadsheets')) {
            logoUrls.push(match[0]);
          }
        });
      }
    } catch {
      // Fall back to the 11 logos below if CORS or network blocks the CSV
    }
  }

  if (!logoUrls.length) {
    logoUrls = FALLBACK_LOGOS;
  }

  const track = document.createElement('div');
  track.className = 'logo-scroller-track';

  const buildGroup = (isClone = false) => {
    const group = document.createElement('div');
    group.className = 'logo-scroller-group';
    if (isClone) group.setAttribute('aria-hidden', 'true');

    logoUrls.forEach((src) => {
      const item = document.createElement('div');
      item.className = 'logo-scroller-item';
      const img = document.createElement('img');
      img.src = src;
      img.alt = 'Client logo';
      img.loading = 'lazy';
      item.append(img);
      group.append(item);
    });
    return group;
  };

  track.append(buildGroup(false), buildGroup(true));

  const viewport = document.createElement('div');
  viewport.className = 'logo-scroller-viewport';
  viewport.append(track);

  block.textContent = '';
  block.append(viewport);
}
