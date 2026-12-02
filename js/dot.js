/* ===== 점 컨셉 메인 (점 그리기는 halftone.js) ===== */
/* ----- 스크롤 : 상단 배경 / 메뉴 강조 ----- */
const links = [...document.querySelectorAll('[data-link]')];
const sections = [...document.querySelectorAll('[data-section]')];
let currentId = null, ticking = false;
function onScroll() {
  body.classList.toggle('scrolled', scrollY > 40);
  const line = innerHeight * .5;
  let id = null;
  sections.forEach(s => { if (s.getBoundingClientRect().top <= line) id = s.id; });
  if (id !== currentId) {
    currentId = id;
    links.forEach(a => a.classList.toggle('on', a.dataset.link === id));
  }
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* ----- 모바일 메뉴 ----- */
const nav = document.getElementById('nav');
const toggle = document.getElementById('navToggle');
const setMenu = open => { nav.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.tagName === 'A') setMenu(false); });

/* ----- SKILLS : 숙련도 = 점 10개 중 채운 개수 ----- */
document.querySelectorAll('.skill[data-level]').forEach(li => {
  const v = +li.dataset.level, n = Math.round(v / 10);
  const m = document.createElement('span');
  m.className = 'meter';
  m.setAttribute('role', 'img');
  m.setAttribute('aria-label', `숙련도 ${v}%`);
  m.innerHTML = `<span class="meter__dots">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? 'on' : ''}" style="--i:${i}"></i>`).join('')}</span><em aria-hidden="true">${v}%</em>`;
  li.append(m);
});

/* ----- 등장 ----- */
document.querySelectorAll('.pj .card').forEach((el, i) => el.style.setProperty('--d', `${(i % 3) * .14}s`));
const revObs = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  revObs.unobserve(e.target);
}), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => revObs.observe(el));
if (reduce) body.classList.add('is-static');

/* ----- CONTACT : 메일 앱 열기 ----- */
const form = document.getElementById('mailForm');
form.addEventListener('submit', e => {
  e.preventDefault();
  const { name, email, msg } = form.elements;
  const bad = !name.value.trim() ? name : !email.validity.valid ? email : !msg.value.trim() ? msg : null;
  if (bad) { bad.focus(); return; } /* 안내 문구 없이 빠진 칸으로 커서 이동 */
  const subject = encodeURIComponent(`[포트폴리오] ${name.value.trim()}님의 문의`);
  const text = encodeURIComponent(`${msg.value.trim()}\n\n- ${name.value.trim()} (${email.value.trim()})`);
  location.href = `mailto:youkh0503@gmail.com?subject=${subject}&body=${text}`;
});
