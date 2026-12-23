(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* charts draw once when scrolled into view */
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  /* hero: passing move, ball lost, counter-attack */
  var fig = document.getElementById('hero-fig');
  if (!fig) return;
  var NS = 'http://www.w3.org/2000/svg';
  var ball = document.getElementById('h-ball'), trail = document.getElementById('h-trail'),
      counter = document.getElementById('h-counter'), xm = document.getElementById('h-x'),
      cap = document.getElementById('h-cap'), clock = fig.querySelector('.clock');
  var tp = [].slice.call(fig.querySelectorAll('.tp')), op = [].slice.call(fig.querySelectorAll('.op'));
  var T0 = tp.map(function (c) { return [+c.getAttribute('cx'), +c.getAttribute('cy')]; });
  var O0 = op.map(function (c) { return [+c.getAttribute('cx'), +c.getAttribute('cy')]; });
  var P = [[180,340],[450,300],[320,140],[600,180],[520,480]], LOST = [560,440];
  var clen = counter.getTotalLength();
  counter.style.strokeDasharray = clen;
  var LEG = 0.85, TLOST = (P.length - 1) * LEG + 0.5, TRUN = 2.6, TEND = TLOST + 0.3 + TRUN, CYCLE = TEND + 3.2;

  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }
  function set(c, x, y) { c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); }
  function mmss(s) { var t = 34 * 60 + 4 + s; var m = Math.floor(t / 60), r = Math.floor(t % 60); return m + ':' + (r < 10 ? '0' : '') + r; }

  function render(t) {
    var pts = [P[0]], bx, by;
    if (t < TLOST - 0.5) {                      /* passing move */
      var i = Math.min(Math.floor(t / LEG), P.length - 2), k = ease((t - i * LEG) / (LEG * 0.7));
      for (var j = 1; j <= i; j++) pts.push(P[j]);
      bx = lerp(P[i][0], P[i + 1][0], k); by = lerp(P[i][1], P[i + 1][1], k);
      pts.push([bx, by]);
    } else { P.slice(1).forEach(function (p) { pts.push(p); }); }
    if (t >= TLOST - 0.5) {                     /* misplaced pass, intercepted */
      var k2 = ease((t - (TLOST - 0.5)) / 0.5);
      bx = lerp(P[4][0], LOST[0], k2); by = lerp(P[4][1], LOST[1], k2);
      pts.push([bx, by]);
    }
    trail.setAttribute('points', pts.map(function (p) { return p[0].toFixed(0) + ',' + p[1].toFixed(0); }).join(' '));
    xm.style.opacity = t >= TLOST ? Math.min(1, (t - TLOST) / 0.25) : 0;
    var run = ease((t - TLOST - 0.3) / TRUN), runLin = Math.max(0, Math.min(1, (t - TLOST - 0.3) / TRUN));
    counter.style.strokeDashoffset = clen * (1 - runLin);
    counter.style.opacity = runLin > 0 ? 1 : 0;
    if (t >= TLOST) { var p = counter.getPointAtLength(clen * runLin); bx = p.x; by = p.y; }
    set(ball, bx, by);
    op.forEach(function (c, n) {               /* opponents break forward */
      var dx = n === 5 ? 0 : -200 - n * 25;
      if (n === 5) { var q = t >= TLOST ? counter.getPointAtLength(clen * Math.min(runLin, 0.82)) : null;
        var ik = ease((t - (TLOST - 0.6)) / 0.6);
        if (q) set(c, q.x + 18, q.y - 16); else set(c, lerp(O0[n][0], LOST[0] + 18, ik), lerp(O0[n][1], LOST[1] - 16, ik));
        return; }
      set(c, O0[n][0] + dx * run, O0[n][1] + (340 - O0[n][1]) * 0.25 * run);
    });
    tp.forEach(function (c, n) {               /* your team recovers, too late */
      var back = n === 0 ? -60 : -120 + n * 4;
      set(c, T0[n][0] + back * run, T0[n][1]);
    });
    cap.style.opacity = t >= TEND ? 1 : 0;
  }

  /* clock: 34:04 at start, 34:12 when the ball is lost, 34:17 at the shot */
  var lostAt = TLOST;
  function clockFor(t) { return t <= lostAt ? 8 * t / lostAt : 8 + 5 * Math.min(1, (t - lostAt) / (TEND - lostAt)); }
  var baseRender = render;
  render = function (t) { baseRender(t); if (clock) clock.textContent = mmss(clockFor(Math.min(t, TEND))); };

  if (reduce) { render(TEND + 0.01); return; }

  var start = null, visible = true, raf = null;
  function frame(ts) {
    if (start === null) start = ts;
    var t = (ts - start) / 1000;
    if (t > CYCLE) { start = ts; t = 0; }
    render(t);
    fig.querySelector('svg').style.opacity = t > CYCLE - 0.5 ? (CYCLE - t) / 0.5 : t < 0.3 ? t / 0.3 : 1;
    raf = visible ? requestAnimationFrame(frame) : null;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && !raf) { start = null; raf = requestAnimationFrame(frame); }
    }).observe(fig);
  } else { raf = requestAnimationFrame(frame); }
})();
