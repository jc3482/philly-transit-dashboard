// Keep the common navigation separate from the map's own interactive code.
document.addEventListener('DOMContentLoaded', () => {
  const collapse = document.querySelector('#quarto-header .navbar-collapse');
  if (collapse && !collapse.querySelector('.site-brand')) {
    const brand = document.createElement('div');
    brand.className = 'site-brand';
    const image = document.createElement('img');
    image.src = 'assets/BetterGovernmentLab-Logo-orangeAndBlack.png';
    image.alt = 'Better Government Lab';
    brand.appendChild(image);
    collapse.appendChild(brand);
  }

  const header = document.getElementById('quarto-header');
  const frame = document.getElementById('overview-map');
  if (header) {
    const updateHeight = () => document.documentElement.style.setProperty(
      '--dashboard-header-height', `${Math.ceil(header.getBoundingClientRect().height)}px`);
    new ResizeObserver(updateHeight).observe(header);
    updateHeight();
  }

  // The standalone map keeps its header. In the dashboard, the shared navigation replaces it.
  if (frame) frame.addEventListener('load', () => {
    try {
      const doc = frame.contentDocument;
      if (!doc || doc.getElementById('dashboard-embed-style')) return;
      const style = doc.createElement('style');
      style.id = 'dashboard-embed-style';
      style.textContent = '.app > .header{display:none}.app{min-height:650px;grid-template-rows:minmax(430px,1fr) 182px}@media(max-width:650px){.app{display:block;min-height:0}}';
      doc.head.appendChild(style);
      frame.contentWindow.monthlyMap?.map.invalidateSize();
    } catch (error) {
      console.warn('The map can still be opened as a standalone page.', error);
    }
  });
});
