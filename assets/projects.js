(() => {
  const overview = document.querySelector('.project-overview');
  const pie = overview?.querySelector('.project-pie');
  const legendItems = [...document.querySelectorAll('.project-legend li')];
  const projects = [...document.querySelectorAll('.project-list .project')];
  const status = overview?.querySelector('.project-filter-status');
  if (!overview || !pie || !legendItems.length || !projects.length) return;

  const categories = legendItems.map(li => ({
    li,
    slug: li.dataset.category,
    name: li.dataset.name,
    count: Number(li.dataset.count) || 0,
    pct: Number(li.dataset.pct) || 0,
  }));
  const total = categories.reduce((sum, cat) => sum + cat.count, 0);
  if (!total) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '-106 -106 212 212');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    'Projects by category: ' + categories.map(c => `${c.name} ${c.count} (${c.pct}%)`).join(', ')
  );

  const slices = new Map();
  const buttons = new Map();
  const radius = 96;
  let angle = -Math.PI / 2;

  for (const cat of categories) {
    if (!cat.count) continue;
    const sweep = (cat.count / total) * Math.PI * 2;
    const mid = angle + sweep / 2;
    let shape;

    if (cat.count === total) {
      shape = document.createElementNS(SVG_NS, 'circle');
      shape.setAttribute('cx', '0');
      shape.setAttribute('cy', '0');
      shape.setAttribute('r', String(radius));
    } else {
      const x1 = Math.cos(angle) * radius;
      const y1 = Math.sin(angle) * radius;
      const x2 = Math.cos(angle + sweep) * radius;
      const y2 = Math.sin(angle + sweep) * radius;
      const largeArc = sweep > Math.PI ? 1 : 0;
      shape = document.createElementNS(SVG_NS, 'path');
      shape.setAttribute(
        'd',
        `M 0 0 L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`
      );
      shape.style.setProperty('--dx', `${(Math.cos(mid) * 6).toFixed(2)}px`);
      shape.style.setProperty('--dy', `${(Math.sin(mid) * 6).toFixed(2)}px`);
    }

    shape.classList.add('pie-slice', `slice-${cat.slug}`);
    shape.dataset.category = cat.slug;
    shape.setAttribute('tabindex', '0');
    shape.setAttribute('role', 'button');
    shape.setAttribute('aria-pressed', 'false');
    shape.setAttribute(
      'aria-label',
      `${cat.name}: ${cat.count} ${cat.count === 1 ? 'project' : 'projects'} (${cat.pct}%)`
    );

    const title = document.createElementNS(SVG_NS, 'title');
    title.textContent = `${cat.name}: ${cat.count} (${cat.pct}%)`;
    shape.append(title);

    svg.append(shape);
    slices.set(cat.slug, shape);
    angle += sweep;
  }

  pie.style.background = 'none';
  pie.removeAttribute('aria-hidden');
  pie.append(svg);

  for (const cat of categories) {
    if (!cat.count) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'legend-button';
    button.dataset.category = cat.slug;
    button.setAttribute('aria-pressed', 'false');
    while (cat.li.firstChild) button.append(cat.li.firstChild);
    cat.li.append(button);
    buttons.set(cat.slug, button);
  }

  let active = null;
  let hovered = null;

  function render() {
    const highlight = hovered || active;
    overview.classList.toggle('is-filtered', Boolean(active));
    overview.classList.toggle('is-highlighted', Boolean(highlight));

    for (const cat of categories) {
      const isSelected = active === cat.slug;
      const isHighlight = highlight === cat.slug;
      const slice = slices.get(cat.slug);
      const button = buttons.get(cat.slug);

      if (slice) {
        slice.setAttribute('aria-pressed', String(isSelected));
        slice.classList.toggle('is-active', isHighlight);
      }
      if (button) {
        button.setAttribute('aria-pressed', String(isSelected));
        button.classList.toggle('is-active', isHighlight);
      }
    }

    let visible = [];
    for (const project of projects) {
      project.hidden = Boolean(active && project.dataset.category !== active);
      project.classList.remove('is-first', 'is-last', 'same-year');
      if (!project.hidden) visible.push(project);
    }
    let prevYear = null;
    visible.forEach((project, idx) => {
      if (idx === 0) project.classList.add('is-first');
      if (idx === visible.length - 1) project.classList.add('is-last');
      if (project.dataset.year && project.dataset.year === prevYear) {
        project.classList.add('same-year');
      }
      prevYear = project.dataset.year || null;
    });

    if (status) {
      if (!active) {
        status.hidden = true;
        status.textContent = '';
      } else {
        const cat = categories.find(c => c.slug === active);
        const noun = cat.count === 1 ? 'project' : 'projects';
        status.hidden = false;
        status.textContent = `Showing ${cat.count} ${cat.name} ${noun}. `;
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.className = 'filter-reset';
        reset.textContent = 'Show all';
        reset.addEventListener('click', () => {
          active = null;
          render();
        });
        status.append(reset);
      }
    }
  }

  function toggle(slug) {
    active = active === slug ? null : slug;
    render();
  }

  for (const [slug, slice] of slices) {
    slice.addEventListener('click', () => toggle(slug));
    slice.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggle(slug);
      }
    });
    slice.addEventListener('mouseenter', () => { hovered = slug; render(); });
    slice.addEventListener('mouseleave', () => { hovered = null; render(); });
    slice.addEventListener('focus', () => { hovered = slug; render(); });
    slice.addEventListener('blur', () => { hovered = null; render(); });
  }

  for (const [slug, button] of buttons) {
    button.addEventListener('click', () => toggle(slug));
    button.addEventListener('mouseenter', () => { hovered = slug; render(); });
    button.addEventListener('mouseleave', () => { hovered = null; render(); });
    button.addEventListener('focus', () => { hovered = slug; render(); });
    button.addEventListener('blur', () => { hovered = null; render(); });
  }
})();
