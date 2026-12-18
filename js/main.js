(function () {
  'use strict';
  var C = window.LP_CONFIG || {};
  var P = C.precos || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- preços vindos da configuração ---------- */
  var map = { atual: P.atual, atualNumero: P.atualNumero, ancoragem: P.ancoragem };
  document.querySelectorAll('[data-cfg]').forEach(function (el) {
    var v = map[el.getAttribute('data-cfg')];
    if (v) el.textContent = v;
  });
  if (P.proximoLote) {
    document.querySelectorAll('[data-cfg-next]').forEach(function (el) { el.textContent = P.proximoLote; });
    // valor real do lote 1 definido: tira o desfoque e mostra o número
    document.querySelectorAll('.price--locked').forEach(function (pl) {
      pl.classList.add('is-revealed');
      var num = pl.querySelector('[data-next-num]');
      if (num) num.textContent = String(P.proximoLote).replace(/^R\$\s*/, '');
      var box = pl.querySelector('.price__now--blur'); if (box) box.removeAttribute('aria-hidden');
    });
  }

  /* ---------- links do rodapé ---------- */
  var L = C.links || {};
  document.querySelectorAll('[data-link]').forEach(function (a) {
    var u = L[a.getAttribute('data-link')];
    if (u) { a.href = u; a.rel = 'noopener'; }
  });

  /* ---------- links de checkout ---------- */
  if (C.checkoutUrl) {
    document.querySelectorAll('[data-checkout]').forEach(function (a) {
      a.href = C.checkoutUrl;
      a.rel = 'noopener';
    });
  } else {
    console.warn('[LP] checkoutUrl não configurado em js/config.js — botões de compra apontam para #oferta.');
  }

  /* ---------- contagem regressiva (America/Sao_Paulo via offset -03:00) ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function setNum(el, val) {
    if (!el || el.textContent === val) return;
    el.textContent = val;
    if (!reduce) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
  }
  function startCountdown(nodes, targetIso, onEnd) {
    var target = Date.parse(targetIso);
    if (!nodes.length || isNaN(target)) return false;
    var timer;
    function tick() {
      var diff = Math.max(0, target - Date.now());
      nodes.forEach(function (n) {
        setNum(n.querySelector('[data-d]'), pad(Math.floor(diff / 86400000)));
        setNum(n.querySelector('[data-h]'), pad(Math.floor(diff / 3600000) % 24));
        setNum(n.querySelector('[data-m]'), pad(Math.floor(diff / 60000) % 60));
        setNum(n.querySelector('[data-s]'), pad(Math.floor(diff / 1000) % 60));
      });
      if (diff <= 0) { clearInterval(timer); onEnd && onEnd(); }
    }
    tick();
    if (target > Date.now()) timer = setInterval(tick, 1000);
    return true;
  }

  // Contador do evento (barra superior + CTA final). Ao zerar, remove as mensagens de urgência.
  startCountdown(
    Array.prototype.slice.call(document.querySelectorAll('[data-countdown]')),
    C.inicioEvento,
    function () {
      document.querySelectorAll('[data-urgency]').forEach(function (el) { el.hidden = true; });
      document.documentElement.classList.add('evento-iniciado');
    }
  );

  // Contador de virada de lote: só existe se houver data confirmada.
  var lotWrap = document.querySelector('[data-lot-countdown]');
  if (lotWrap && C.fimLoteAtual && Date.parse(C.fimLoteAtual) > Date.now()) {
    lotWrap.hidden = false;
    startCountdown([lotWrap.querySelector('[data-countdown-lot]')], C.fimLoteAtual, function () {
      lotWrap.hidden = true;
    });
  }

  /* ---------- reveal por scroll ---------- */
  var items = document.querySelectorAll('.rv, [data-line]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // linhas do comparativo entram em sequência
  document.querySelectorAll('.vs__row:not(.vs__row--h)').forEach(function (row, i) {
    row.querySelectorAll('.vs__c').forEach(function (c, j) { c.style.transitionDelay = (200 + i * 110 + j * 60) + 'ms'; });
  });

  /* ---------- marquee contínuo: duplica a trilha para loop sem emenda ---------- */
  document.querySelectorAll('[data-marquee]').forEach(function (t) {
    var h = t.innerHTML;
    t.innerHTML = h + h + h + h; // metade = 2 cópias, cobre telas largas
  });

  /* ---------- FAQ (accordion acessível) ---------- */
  document.querySelectorAll('.acc__q').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      panel.classList.toggle('open', !open);
    });
  });

  /* ---------- linha do tempo: no celular a linha acompanha a rolagem ---------- */
  var tl = document.querySelector('.tline');
  if (tl && window.matchMedia('(max-width: 599px)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    tl.classList.add('tline--scroll');
    var tlFirst = tl.children[0], tlNow = tl.querySelector('.tline__i--now');
    var upd = function () {
      var vh = window.innerHeight;
      var a = tlFirst.getBoundingClientRect().top, b = tlNow.getBoundingClientRect().top;
      // começa quando 2026 passa de 75% da tela; completa quando Jan/2027 chega a 50%
      var start = vh * 0.75, end = vh * 0.5;
      var total = (b - a) + (start - end);
      var p = Math.min(1, Math.max(0, (start - a) / total));
      tl.style.setProperty('--sp', p.toFixed(3));
      tl.classList.toggle('reached', p >= 1);
    };
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  /* ---------- documentos: anima na 1ª aparição; depois hover (desktop) ou centro da tela (celular) ---------- */
  var docs = Array.prototype.slice.call(document.querySelectorAll('.doc, .gets--light .get, .pt-agenda'));
  if (docs.length && 'IntersectionObserver' in window) {
    var first = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        first.unobserve(el);
        setTimeout(function () {
          el.classList.add('play');
          setTimeout(function () { el.classList.remove('play'); }, 2200);
        }, 350 + (docs.indexOf(el) % 3) * 220);
      });
    }, { threshold: 0.6 });
    docs.forEach(function (d) { first.observe(d); });
    if (window.matchMedia('(hover: none)').matches) {
      var mid = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          e.target.classList.toggle('is-active', e.isIntersecting);
        });
      }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
      docs.forEach(function (d) { mid.observe(d); });
    }
  }

  /* ---------- etapas do caminho: ilustração anima na 1ª aparição (hover e centro da tela via .glass) ---------- */
  var steps = Array.prototype.slice.call(document.querySelectorAll('.route-steps--cards .rstep'));
  if (steps.length && 'IntersectionObserver' in window) {
    var stepIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        stepIO.unobserve(el);
        setTimeout(function () {
          el.classList.add('play');
          setTimeout(function () { el.classList.remove('play'); }, 2800);
        }, 300 + steps.indexOf(el) * 250);
      });
    }, { threshold: 0.5 });
    steps.forEach(function (st) { stepIO.observe(st); });
  }

  /* ---------- programa: linha acompanha a rolagem e acende os números ---------- */
  var sch = document.querySelector('.sch');
  if (sch) {
    var schItems = Array.prototype.slice.call(sch.querySelectorAll('.sch__i'));
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var schTick = function () {
      var r = sch.getBoundingClientRect();
      var n = schItems[0].querySelector('.sch__n').offsetHeight;
      var lastC = schItems[schItems.length - 1].querySelector('.sch__n').getBoundingClientRect();
      var start = r.top + n / 2, len = (lastC.top + lastC.height / 2) - start;
      sch.style.setProperty('--len', len + 'px');
      var mark = window.innerHeight * 0.55;
      var p = reduce ? 1 : Math.max(0, Math.min(1, (mark - start) / len));
      sch.style.setProperty('--sp', p.toFixed(4));
      var lineEnd = start + p * len;
      schItems.forEach(function (it) {
        var c = it.querySelector('.sch__n').getBoundingClientRect();
        it.classList.toggle('reached', reduce || (p > 0 && lineEnd + 1 >= c.top + c.height / 2));
      });
    };
    var schRaf = 0;
    window.addEventListener('scroll', function () { if (!schRaf) schRaf = requestAnimationFrame(function () { schRaf = 0; schTick(); }); }, { passive: true });
    window.addEventListener('resize', schTick);
    schTick();
  }

  /* ---------- "é para você": linha da lista acende no centro da tela (celular) ---------- */
  if (window.matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    var fitIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-active', e.isIntersecting); });
    }, { rootMargin: '-46% 0px -46% 0px', threshold: 0 });
    document.querySelectorAll('.fit__it').forEach(function (el) { fitIO.observe(el); });
  }

  /* ---------- números: contam até o valor real ao aparecer ---------- */
  var counts = document.querySelectorAll('[data-count]');
  if (counts.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var cIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cIO.unobserve(e.target);
        var el = e.target, to = parseInt(el.getAttribute('data-count'), 10), t0 = null;
        var step = function (ts) {
          if (!t0) t0 = ts;
          var k = Math.min(1, (ts - t0) / 1400), ease = 1 - Math.pow(1 - k, 4);
          el.textContent = Math.round(to * ease).toLocaleString('pt-BR');
          if (k < 1) requestAnimationFrame(step);
        };
        el.textContent = '0';
        requestAnimationFrame(step);
      });
    }, { threshold: 0.8 });
    counts.forEach(function (c) { cIO.observe(c); });
  }

  /* ---------- hero desktop: foto ancorada ao texto ---------- */
  var heroBg = document.querySelector('.hero'), heroCopy = document.querySelector('.hero__copy');
  if (heroBg && heroCopy) {
    var placeHeroBg = function () {
      if (window.innerWidth < 900) { heroBg.style.removeProperty('--hx'); heroBg.style.removeProperty('--hw'); return; }
      var H = heroBg.offsetHeight, W = H * 2560 / 1440, k = W / 2560;
      var copyR = heroCopy.getBoundingClientRect().right - heroBg.getBoundingClientRect().left;
      // cabeça do professor (x 1580 na foto fundo_desktop 2560x1440) a ~340px do fim do texto
      var hx = copyR + 340 - 1580 * k;
      // nunca deixa o rosto passar da borda direita
      hx = Math.min(hx, heroBg.offsetWidth - 1800 * k);
      heroBg.style.setProperty('--hx', hx.toFixed(1) + 'px');
      heroBg.style.setProperty('--hw', W.toFixed(1) + 'px');
    };
    placeHeroBg();
    window.addEventListener('resize', placeHeroBg);
    window.addEventListener('load', placeHeroBg);
  }

  /* ---------- CTA final: brasas subindo ---------- */
  var emb = document.querySelector('.final__embers');
  if (emb && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var nE = window.innerWidth < 768 ? 14 : 26;
    for (var e = 0; e < nE; e++) {
      var sp = document.createElement('i');
      sp.className = 'ember' + (Math.random() < .25 ? ' ember--b' : '');
      var sz = 2 + Math.random() * 3.5;
      sp.style.cssText = 'left:' + (4 + Math.random() * 92).toFixed(1) + '%;' +
        '--s:' + sz.toFixed(1) + 'px;' +
        '--t:' + (7 + Math.random() * 7).toFixed(1) + 's;' +
        '--d:-' + (Math.random() * 14).toFixed(1) + 's;' +
        '--x:' + (Math.random() * 60 - 30).toFixed(0) + 'px;' +
        '--h:' + (180 + Math.random() * 220).toFixed(0) + 'px;' +
        '--o:' + (.45 + Math.random() * .5).toFixed(2);
      emb.appendChild(sp);
    }
  }

  /* ---------- tickets: posição do picote para os recortes vazados ---------- */
  var tks = document.querySelectorAll('.ticket');
  var setCut = function () {
    tks.forEach(function (t) {
      var c = t.querySelector('.ticket__cut');
      if (c) t.style.setProperty('--cy', (c.offsetTop + c.offsetHeight / 2) + 'px');
    });
  };
  setCut();
  window.addEventListener('resize', setCut);
  window.addEventListener('load', setCut);

  /* ---------- glass: glow que segue o ponteiro ---------- */
  var glass = Array.prototype.slice.call(document.querySelectorAll('.glass'));
  glass.forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });

  /* ---------- hover no mobile pela rolagem: card no centro da tela fica .is-active ---------- */
  if (window.matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    var band = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-active', e.isIntersecting); });
    }, { rootMargin: '-35% 0px -35% 0px', threshold: 0 });
    var thin = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-active', e.isIntersecting); });
    }, { rootMargin: '-48% 0px -48% 0px', threshold: 0 });
    glass.forEach(function (el) { (el.classList.contains('vs2__i') ? thin : band).observe(el); });
  }

  /* ---------- CTA fixo mobile após a primeira dobra ---------- */
  var mcta = document.getElementById('mcta');
  var hero = document.getElementById('topo');
  var offer = document.getElementById('oferta');
  if (mcta && hero && 'IntersectionObserver' in window) {
    var pastHero = false, inOffer = false, inFinal = false;
    var finalCard = document.querySelector('.final__card');
    var upd = function () {
      var show = pastHero && !inOffer && !inFinal;
      mcta.classList.toggle('show', show);
      mcta.setAttribute('aria-hidden', String(!show));
      mcta.querySelector('a').tabIndex = show ? 0 : -1;
    };
    new IntersectionObserver(function (e) { pastHero = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; upd(); }).observe(hero);
    if (offer) new IntersectionObserver(function (e) { inOffer = e[0].isIntersecting; upd(); }, { threshold: 0.15 }).observe(offer);
    // some também quando o CTA final está na tela (ele já tem o próprio botão)
    if (finalCard) new IntersectionObserver(function (e) { inFinal = e[0].isIntersecting; upd(); }, { threshold: 0.25 }).observe(finalCard);
  }
})();
