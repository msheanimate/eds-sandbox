import DA_SDK from 'https://da.live';

const BRAND_PALETTE = [
  { name: 'Pure White', hex: '#ffffff', tag: 'AAA Dark' },
  { name: 'Slate Text', hex: '#cbd5e1', tag: 'AAA Dark' },
  { name: 'Cyan Accent', hex: '#3ab4ff', tag: 'AAA Dark' },
  { name: 'Sky 300', hex: '#7dd3fc', tag: 'AAA Dark' },
  { name: 'Violet 300', hex: '#c4b5fd', tag: 'AAA Dark' },
  { name: 'Rose Accent', hex: '#f43f5e', tag: 'AA Dark' },
  { name: 'Pure Black', hex: '#000000', tag: 'AAA Light' },
  { name: 'Deep Navy', hex: '#0a111d', tag: 'AAA Light' },
  { name: 'Card Dark', hex: '#111827', tag: 'AAA Light' },
  { name: 'Muted Gray', hex: '#374151', tag: 'AAA Light' },
  { name: 'Deep Cyan', hex: '#0369a1', tag: 'AA Light' },
  { name: 'Purple Accent', hex: '#7c3aed', tag: 'AA Light' },
];

const STORAGE_KEY = 'da-recent-colors';

function hexToLuminance(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const channels = [(num >> 16) & 255, (num >> 8) & 255, num & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function getContrastRatio(hex1, hex2) {
  const l1 = hexToLuminance(hex1);
  const l2 = hexToLuminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function formatRating(ratio) {
  if (ratio >= 7) return { label: `${ratio.toFixed(1)}:1 AAA`, cls: 'pass' };
  if (ratio >= 4.5) return { label: `${ratio.toFixed(1)}:1 AA`, cls: 'pass' };
  if (ratio >= 3) return { label: `${ratio.toFixed(1)}:1 Large`, cls: 'large' };
  return { label: `${ratio.toFixed(1)}:1 Fail`, cls: 'fail' };
}

(async function init() {
  const grid = document.getElementById('swatches');
  const hint = document.querySelector('.hint');
  const picker = document.getElementById('custom-color');
  const hexInput = document.getElementById('custom-hex-text');
  const readout = document.getElementById('wcag-readout');
  const recentRow = document.getElementById('recent-row');
  let sdkActions = null;

  const updateReadout = (hex) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    const dark = formatRating(getContrastRatio(hex, '#0a111d'));
    const light = formatRating(getContrastRatio(hex, '#ffffff'));
    readout.innerHTML = `
      <div class="wcag-line">
        <span>On Dark Navy (#0a111d):</span>
        <span class="badge ${dark.cls}">${dark.label}</span>
      </div>
      <div class="wcag-line">
        <span>On White (#ffffff):</span>
        <span class="badge ${light.cls}">${light.label}</span>
      </div>
    `;
  };

  const saveRecent = (hex) => {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const updated = [hex, ...existing.filter((c) => c.toLowerCase() !== hex.toLowerCase())].slice(0, 5);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    renderRecent();
  };

  const insertHex = async (hex, isCustom = false) => {
    if (isCustom) saveRecent(hex);
    if (sdkActions?.sendText) {
      sdkActions.sendText(hex);
      sdkActions.closeLibrary();
    } else {
      await navigator.clipboard?.writeText(hex);
      if (hint) hint.textContent = `Copied ${hex} — press Cmd+V in cell`;
    }
  };

  const renderRecent = () => {
    const recents = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!recents.length) {
      recentRow.hidden = true;
      return;
    }
    recentRow.hidden = false;
    recentRow.innerHTML = '<span>Recent:</span>';
    recents.forEach((hex) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'recent-chip';
      chip.style.background = hex;
      chip.title = hex;
      chip.addEventListener('click', () => insertHex(hex));
      recentRow.append(chip);
    });
  };

  BRAND_PALETTE.forEach(({ name, hex, tag }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-btn';
    btn.innerHTML = `
      <span class="swatch-dot" style="background:${hex}"></span>
      <span class="swatch-info">
        <span class="swatch-name">${name}</span>
        <span class="swatch-hex">${hex} · ${tag}</span>
      </span>
    `;
    btn.addEventListener('click', () => insertHex(hex));
    grid.append(btn);
  });

  picker.addEventListener('input', (e) => {
    hexInput.value = e.target.value;
    updateReadout(e.target.value);
  });

  hexInput.addEventListener('input', (e) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#')) val = `#${val}`;
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      picker.value = val;
      updateReadout(val);
    }
  });

  document.getElementById('insert-custom').addEventListener('click', () => {
    insertHex(picker.value, true);
  });

  updateReadout(picker.value);
  renderRecent();

  const { actions } = await DA_SDK;
  sdkActions = actions;
}());
