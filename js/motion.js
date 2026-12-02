/* ===== 움직임 (스타일은 motion.css, 점 물결은 halftone.js) ===== */
(() => {
  /* 상단 점선 : 읽은 만큼 */
  const top = document.querySelector('.top');
  if (top) {
    let wait = false;
    const set = () => {
      wait = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      top.style.setProperty('--p', max > 0 ? Math.min(1, Math.max(0, scrollY / max)).toFixed(4) : 0);
    };
    addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(set); } }, { passive: true });
    addEventListener('resize', set);
    set();
  }
  if (reduce) return;
  document.documentElement.classList.add('mo');

  /* 화면에 들어오면 한 번 */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.pc__step > :not(.pc__head)').forEach(el => el.classList.add('mv'));
  document.querySelectorAll('.sh, .pc__head, .mv').forEach(el => io.observe(el));
  document.querySelectorAll('.flow ol').forEach(ol => [...ol.children].forEach((li, i) => li.style.setProperty('--i', i)));

  /* 버튼 : 커서가 들어온 자리 */
  document.querySelectorAll('.pill, .btn').forEach(b => b.addEventListener('pointerenter', e => {
    const r = b.getBoundingClientRect();
    b.style.setProperty('--x', `${e.clientX - r.left}px`);
    b.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));

  /* 협업 루프 : 보일 때만 차례로, 올려 두면 그 칸에서 멈춤 */
  document.querySelectorAll('.loop').forEach(loop => {
    const li = [...loop.children];
    let i = -1, tid = 0;
    const go = n => { i = n; li.forEach((el, k) => el.classList.toggle('on', k === n)); };
    const play = () => { clearInterval(tid); tid = setInterval(() => go((i + 1) % li.length), 1500); };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) play(); else clearInterval(tid); }, { threshold: .2 }).observe(loop);
    li.forEach((el, k) => {
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearInterval(tid); go(k); } });
    });
    loop.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') play(); });
  });
})();
