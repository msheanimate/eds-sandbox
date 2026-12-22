export default function decorate(block) {
  const [logo, text, ...extras] = block.children;
  if (!logo || !text) return;
  logo.classList.add('intro-logo');
  text.classList.add('intro-text');

  const cell = text.firstElementChild;
  extras.forEach((row) => {
    const source = row.firstElementChild;
    if (!source.firstElementChild) {
      const p = document.createElement('p');
      p.append(...source.childNodes);
      cell.append(p);
    } else {
      cell.append(...source.children);
    }
    row.remove();
  }