export default function decorate(block) {
  const [logo, text] = block.children;
  if (!logo || !text) return;
  logo.classList.add('intro-logo');
  text.classList.add('intro-text');
}
