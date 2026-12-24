
export default async function decorate(block) {
  let logoUrls = [];
  const linkEl = block.querySelector('a');
  const rawText = block.textContent.trim();
  const urlMatch = (linkEl ? linkEl.href : rawText).match(/https?:\/\/[^\s"'<>]+/);
  const csvUrl = urlMatch ? urlMatch[0] : '';

  if (csvUrl && csvUrl.includes('output=csv')) {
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
  }

  if (!logoUrls.length) return;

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
