const BRAND_PALETTE = [
  { name: 'Cyan Accent', hex: '#3ab4ff' },
  { name: 'Deep Navy', hex: '#0a111d' },
  { name: 'Midnight Blue', hex: '#0e121b' },
  { name: 'Card Dark', hex: '#111827' },
  { name: 'Purple Accent', hex: '#7c3aed' },
  { name: 'Rose Accent', hex: '#f43f5e' },
  { name: 'Slate Text', hex: '#cbd5e1' },
  { name: 'Muted Gray', hex: '#374151' },
  { name: 'Pure White', hex: '#ffffff' },
  { name: 'Pure Black', hex: '#000000' },
];

const grid = document.getElementById('swatches');
const hint = document.querySelector('.hint');
let sdkActions = null;

try {
  const sdkUrl = ['https://da.live', 'nx', 'utils', 'sdk.js'].join('/');
  const { default: DA_SDK } = await import(sdkUrl);
  const sdk = await DA_SDK;
  sdkActions = sdk.actions;
} catch (err) {
  console.error('DA_SDK failed to load:', err);
}

const insertHex = async (hex) => {
  if (sdkActions?.sendText) {
    sdkActions.sendText(hex);
    if (hint) hint.textContent = `Inserted ${hex}!`;
    setTimeout(() => sdkActions.closeLibrary?.(), 150);
  } else {
    await navigator.clipboard?.writeText(hex);
    if (hint) hint.textContent = `Copied ${hex} — press Cmd+V in cell`;
  }
};

BRAND_PALETTE.forEach(({ name, hex }) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'swatch-btn';
  btn.innerHTML = `
    <span class="swatch-dot" style="background:${hex}"></span>
    <span class="swatch-info">
      <span class="swatch-name">${name}</span>
      <span class="swatch-hex">${hex}</span>
    </span>
  `;
  btn.addEventListener('mousedown', (e) => e.preventDefault());
  btn.addEventListener('click', () => insertHex(hex));
  grid.append(btn);
});

const insertCustomBtn = document.getElementById('insert-custom');
insertCustomBtn.addEventListener('mousedown', (e) => e.preventDefault());
insertCustomBtn.addEventListener('click', () => {
  const picker = document.getElementById('custom-color');
  insertHex(picker.value);
});
