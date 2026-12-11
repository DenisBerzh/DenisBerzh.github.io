(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const filters = document.querySelector('.portfolio-filters');
  const cards = [...document.querySelectorAll('.portfolio-card')];
  const more = document.querySelector('#more-presentations');
  const en = document.documentElement.lang === 'en';
  const categoryNames = en
    ? {all: 'All work', presentations: 'Presentations', interfaces: 'Interfaces', identity: 'Identity & graphics'}
    : {all: 'Все работы', presentations: 'Презентации', interfaces: 'Интерфейсы', identity: 'Айдентика и графика'};
  const extraCards = cards.filter(card => card.hasAttribute('data-extra-presentation'));
  const results = document.querySelector('#portfolio-results');
  const reset = document.querySelector('#reset-filter');
  let activeCategory = 'all', expanded = false;
  const grid = document.querySelector('#portfolio-grid');
  const canMove = () => !reducedMotion.matches && !document.body.classList.contains('motion-paused');
  // Все работы одного размера в ровной сетке. Свёрнутая плитка «Ещё» дотягивает
  // последний ряд до конца, чтобы в сетке не было дыры; раскрытая превращается
  // в кнопку «Свернуть» на отдельной строке.
  const layoutGrid = () => {
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
    const shown = cards.filter(card => !card.hidden).length;
    const rest = columns - (shown % columns);
    grid.style.setProperty('--more-col', expanded || rest === columns ? '1 / -1' : `span ${rest}`);
  };
  const updateCount = () => {
    const count = cards.filter(card => !card.hidden).length;
    const total = cards.filter(card => activeCategory === 'all' || card.dataset.category === activeCategory).length;
    document.querySelector('#visible-count').textContent = en ? `Showing ${count} of ${total}` : `Показано ${count} из ${total}`;
    document.querySelector('#filter-status').textContent = en ? `${categoryNames[activeCategory]}. Showing ${count} of ${total} pieces` : `${categoryNames[activeCategory]}. Показано работ: ${count} из ${total}`;
  };
  const animateCards = () => {
    if (!canMove()) return;
    cards.filter(card => !card.hidden).forEach((card, index) => {
      card.getAnimations().forEach(animation => animation.cancel());
      card.animate([{opacity: 0, transform: 'translateY(18px)'}, {opacity: 1, transform: 'translateY(0)'}],
        {duration: 480, delay: Math.min(index, 5) * 45, easing: 'cubic-bezier(.16,1,.3,1)'});
    });
  };
  const render = () => {
    cards.forEach(card => {
      card.hidden = (activeCategory !== 'all' && card.dataset.category !== activeCategory) || (extraCards.includes(card) && !expanded);
    });
    more.hidden = activeCategory !== 'all' && activeCategory !== 'presentations';
    more.setAttribute('aria-expanded', String(expanded));
    more.querySelector('.more-label').innerHTML = expanded
      ? (en ? 'Show fewer presentations' : 'Свернуть презентации') + ' <span aria-hidden="true">−</span>'
      : (en ? '5 more presentations' : 'Ещё 5 презентаций') + ' <span aria-hidden="true">+</span>';
    filters.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === activeCategory)));
    reset.hidden = activeCategory === 'all';
    document.querySelector('#selected-category').textContent = categoryNames[activeCategory];
    layoutGrid();
    updateCount();
  };
  const showResults = () => {
    results.focus({preventScroll: true});
    results.scrollIntoView({behavior: canMove() ? 'smooth' : 'instant', block: 'start'});
  };
  filters.querySelectorAll('[data-filter]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      if (activeCategory !== button.dataset.filter) {
        activeCategory = button.dataset.filter;
        expanded = false;
        render(); animateCards();
      }
      showResults();
    });
  });
  reset.addEventListener('click', () => {activeCategory = 'all'; expanded = false; render(); animateCards(); showResults();});
  more.addEventListener('click', () => {
    expanded = !expanded;
    render();
    if (expanded) {
      animateCards();
      const first = extraCards[0];
      first.setAttribute('tabindex', '-1'); first.focus({preventScroll: true});
      first.scrollIntoView({behavior: canMove() ? 'smooth' : 'instant', block: 'start'});
    } else {showResults();}
  });
  // Телефон и планшет: работы — компактные строки, раскрываются по нажатию (по одной).
  // Без JS и на десктопе остаётся обычная сетка.
  const compact = matchMedia('(max-width: 1100px)');
  const labels = en ? {open: 'Expand', close: 'Collapse'} : {open: 'Развернуть', close: 'Свернуть'};
  const setOpen = (card, open) => {
    const toggle = card.querySelector('.work-toggle');
    const image = card.querySelector('.slide-thumb');
    card.classList.toggle('is-collapsed', !open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', `${open ? labels.close : labels.open}: ${card.querySelector('h3').textContent}`);
    image.sizes = open ? image.dataset.sizes : '96px';
  };
  cards.forEach(card => {
    const image = card.querySelector('.slide-thumb');
    image.dataset.sizes = image.sizes;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'work-toggle';
    toggle.innerHTML = '<span aria-hidden="true"></span>';
    card.append(toggle);
    toggle.addEventListener('click', () => {
      const open = card.classList.contains('is-collapsed');
      cards.forEach(other => { if (other !== card) setOpen(other, false); });
      setOpen(card, open);
      if (!open) return;
      requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        if (rect.top < 72 || rect.bottom > innerHeight) card.scrollIntoView({behavior: canMove() ? 'smooth' : 'instant', block: rect.height > innerHeight - 100 ? 'start' : 'center'});
      });
    });
  });
  const applyCompact = () => {
    grid.classList.toggle('is-accordion', compact.matches);
    cards.forEach(card => {
      if (compact.matches) setOpen(card, false);
      else { card.classList.remove('is-collapsed'); card.querySelector('.slide-thumb').sizes = card.querySelector('.slide-thumb').dataset.sizes; }
    });
  };
  compact.addEventListener('change', applyCompact);
  applyCompact();
  // Проектный опыт на телефоне и планшете: видны номер и название, текст — по нажатию.
  const experience = [...document.querySelectorAll('.experience-item')];
  const setItemOpen = (item, open) => {
    const toggle = item.querySelector('.experience-toggle');
    item.classList.toggle('is-collapsed', !open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', `${open ? labels.close : labels.open}: ${item.querySelector('h3').textContent}`);
  };
  const expandedExperience = new Set();
  const linkedExperience = () => {
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1)))?.closest('.experience-item'); }
    catch { return null; }
  };
  const revealLinkedExperience = () => {
    const item = linkedExperience();
    if (item && compact.matches) { expandedExperience.add(item); setItemOpen(item, true); }
  };
  experience.forEach(item => {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'experience-toggle';
    toggle.innerHTML = '<span aria-hidden="true"></span>';
    item.append(toggle);
    toggle.addEventListener('click', () => {
      const open = item.classList.contains('is-collapsed');
      if (open) expandedExperience.add(item); else expandedExperience.delete(item);
      setItemOpen(item, open);
    });
  });
  const applyExperience = () => {
    document.querySelector('.experience-list')?.classList.toggle('is-accordion', compact.matches);
    experience.forEach(item => setItemOpen(item, !compact.matches || expandedExperience.has(item)));
    revealLinkedExperience();
  };
  compact.addEventListener('change', applyExperience);
  addEventListener('hashchange', revealLinkedExperience);
  applyExperience();
  render();
  let resizeFrame = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(layoutGrid);
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) cards.forEach(card => card.getAnimations().forEach(animation => animation.cancel()));
  });
  const works = JSON.parse(document.querySelector('#portfolio-data').textContent);
  const viewer = document.querySelector('#slide-viewer');
  const slideImage = viewer.querySelector('#slide-image');
  const loadStatus = viewer.querySelector('.slide-load-status');
  slideImage.addEventListener('load', () => { slideImage.classList.remove('is-loading'); loadStatus.hidden = true; });
  slideImage.addEventListener('error', () => { loadStatus.textContent = en ? 'The image could not load. Open it with the link below.' : 'Не удалось загрузить изображение. Откройте изображение по ссылке ниже.'; loadStatus.hidden = false; });
  const previous = viewer.querySelector('.slide-prev');
  const next = viewer.querySelector('.slide-next');
  let activeWork = 0;
  let activeSlide = 0;
  const renderSlide = () => {
    const work = works[activeWork];
    const slide = work.slides[activeSlide];
    viewer.querySelector('#slide-title').textContent = work.title;
    viewer.classList.toggle('is-panorama', work.view === 'panorama');
    viewer.querySelector('.panorama-hint').hidden = work.view !== 'panorama';
    viewer.querySelector('.slide-stage').tabIndex = work.view === 'panorama' ? 0 : -1;
    viewer.querySelector('.slide-stage').scrollLeft = 0;
    slideImage.classList.add('is-loading');
    loadStatus.textContent = en ? 'Loading image…' : 'Загрузка изображения…';
    loadStatus.hidden = false;
    // The viewer shows a WebP copy; the PNG stays behind the «open image» link.
    slideImage.src = slide.view || slide.src;
    slideImage.alt = slide.alt;
    viewer.querySelector('#slide-status').textContent = `${activeSlide + 1} / ${work.slides.length}`;
    viewer.querySelector('.slide-original').href = slide.src;
    viewer.querySelector('.slide-original').textContent = slide.original ? (en ? 'Upscaled version ↗' : 'Увеличенная версия ↗') : (en ? 'Open image ↗' : 'Открыть изображение ↗');
    viewer.querySelector('.slide-source').hidden = !slide.original;
    viewer.querySelector('.slide-source').href = slide.original || slide.src;
    previous.disabled = activeSlide === 0;
    next.disabled = activeSlide === work.slides.length - 1;
    viewer.querySelector('.slide-controls').hidden = work.slides.length === 1;
  };
  document.querySelectorAll('[data-work]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activeWork = Number(link.dataset.work);
      activeSlide = 0;
      slideImage.style.setProperty('--dir', 0);
      renderSlide();
      viewer.showModal();
      document.body.classList.add('viewer-open');
      viewer.querySelector('.slide-close').focus();
    });
  });
  // The incoming image slides in from the side of the arrow that was pressed.
  previous.addEventListener('click', () => { if (activeSlide > 0) { activeSlide--; slideImage.style.setProperty('--dir', -1); renderSlide(); } });
  next.addEventListener('click', () => { if (activeSlide < works[activeWork].slides.length - 1) { activeSlide++; slideImage.style.setProperty('--dir', 1); renderSlide(); } });
  viewer.querySelector('.slide-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => document.body.classList.remove('viewer-open'));
  viewer.addEventListener('click', (event) => {
    const rect = viewer.getBoundingClientRect();
    if (event.target === viewer && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) viewer.close();
  });
  viewer.addEventListener('keydown', (event) => {
    if (works[activeWork].view === 'panorama') return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); previous.click(); }
    if (event.key === 'ArrowRight') { event.preventDefault(); next.click(); }
  });
})();

// Mobile: a persistent «Написать» button once the hero is out of view, hidden over the contact section.
(() => {
  const bar = document.querySelector('.sticky-write');
  const hero = document.getElementById('home');
  const contact = document.getElementById('contact');
  if (!bar || !hero || !contact || !('IntersectionObserver' in window)) return;
  bar.hidden = false;
  let heroSeen = true, contactSeen = false;
  const update = () => bar.classList.toggle('is-off', heroSeen || contactSeen);
  update();
  const io = new IntersectionObserver(entries => {
    for (const e of entries) { if (e.target === hero) heroSeen = e.isIntersecting; else contactSeen = e.isIntersecting; }
    update();
  }, { threshold: 0.15 });
  io.observe(hero); io.observe(contact);
})();
