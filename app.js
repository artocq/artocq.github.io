(() => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  document.documentElement.classList.add('js');
  document.querySelectorAll('[data-play]').forEach((a) => { a.href = document.body.dataset.gameUrl; });

  // Бегущая лента: копия набора для бесшовной прокрутки
  const marquee = $('marquee');
  if (marquee) marquee.append(...[...marquee.children].map((n) => n.cloneNode(true)));

  // Анимации при прокрутке: что появляется и откуда. Новые блоки из редактора подхватываются сами.
  const effects = [
    ['.marquee, .title, .lead, .custom > *, footer > *', ''],
    ['.row:nth-of-type(odd) > div:first-child, .row:nth-of-type(even) > .art', 'from-left'],
    ['.row:nth-of-type(odd) > .art, .row:nth-of-type(even) > div:first-child', 'from-right'],
    ['.iphone, .monitor', 'pop-soft'],
    ['.macbook', 'from-left'],
    ['.phone', 'from-right'],
    ['.stop > .card', ''],
    ['.column, .column li, .faq details', ''],
  ];
  // Блоки появляются, когда въезжают в окно, и прячутся, когда уезжают, — в обе стороны.
  // Положение берём по offsetTop: сдвиг самой анимации на него не влияет и ничего не мигает.
  const animated = [];
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    effects.forEach(([selector, kind]) => document.querySelectorAll(selector).forEach((node) => {
      node.classList.add('anim', ...(kind ? [kind] : []));
      animated.push(node);
    }));
  }
  const pageTop = (node) => {
    let y = 0;
    for (let n = node; n; n = n.offsetParent) y += n.offsetTop;
    return y;
  };
  let queued = false;
  const reveal = () => {
    queued = false;
    const header = document.querySelector('.top')?.offsetHeight || 0;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    let turn = 0;
    animated.forEach((node) => {
      const top = pageTop(node) - scrollY;
      const above = top + node.offsetHeight < header + 30;
      const below = top > innerHeight - (atEnd ? 0 : 40);
      const show = !above && !below;
      if (show && !node.classList.contains('on')) node.style.setProperty('--delay', `${Math.min(turn++ * .08, .5)}s`);
      if (!show) node.style.setProperty('--delay', '0s');
      node.classList.toggle('above', above);
      node.classList.toggle('on', show);
    });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(reveal); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
  document.addEventListener('toggle', queue, true); // раскрыли вопрос — блоки сдвинулись
  requestAnimationFrame(() => requestAnimationFrame(reveal)); // чтобы первое появление тоже было видно

  // Подсветка текущей страницы в меню
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('#nav a').forEach((a) => {
    const active = a.getAttribute('href') === here;
    a.classList.toggle('on', active);
    if (active) a.setAttribute('aria-current', 'page');
  });
})();
