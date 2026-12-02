/* Aula: setas, espaço e Page Up/Down avançam e voltam; F põe em tela cheia; Home e End vão ao começo e ao fim.
   Cada toque para a frente mostra a etapa seguinte da tela (a resposta de uma leitura, o próximo critério do quadro)
   e, quando não há mais etapa, troca de tela. Nas leituras, o documento entra sem grifo e o grifo é desenhado
   junto com a resposta. Em quatro telas, uma etapa traz o tempo seguinte para o lugar do anterior (ver aula.css).
   São 20 telas, com a capa, e depois as referências. As telas não mostram número; o endereço #tela-N leva à tela N.
   I abre o índice das telas (setas e Enter, ou clique); Z ou um clique na imagem amplia o documento da tela;
   L liga e desliga o ponteiro de destaque, que segue o mouse.
   Na última tela, quando a página está publicada, aparece um código QR com o endereço dela.
   T mostra ou esconde o relógio de ensaio, que começa a contar no primeiro T e traz a faixa de tempo prevista
   para a tela atual; Shift+T zera o relógio. Sem o T, nada aparece. */
(function () {
  "use strict";
  var telas = Array.prototype.slice.call(document.querySelectorAll(".cs-slide"));
  var n = document.getElementById("cs-n");
  var atual = 0;
  var pad = function (k) { return (k < 10 ? "0" : "") + k; };
  /* a tela de referências (classe cs-extra) vem depois das 20 telas da aula */
  function extra(k) { return telas[k].classList.contains("cs-extra"); }
  /* em tela estreita (celular; tablet, pela largura de desenho fixada em index.html) a aula é página corrida: tudo à mostra */
  function corrida() { return innerWidth <= 900; }

  function revelar(t, tudo) {
    Array.prototype.forEach.call(t.querySelectorAll(".rv"), function (e) { e.classList.toggle("on", !!tudo); });
  }
  function mostrar(k, deTras) {
    atual = Math.max(0, Math.min(telas.length - 1, k));
    telas.forEach(function (t, j) { t.classList.toggle("ativo", j === atual); if (j !== atual) t.classList.remove("sem-subir"); });
    revelar(telas[atual], deTras);
    n.hidden = true;   /* as telas não mostram número */
    if (history.replaceState) history.replaceState(null, "", atual ? "#tela-" + (atual + 1) : location.pathname + location.search);
    contar(telas[atual]);   /* antes de medir: o contador reserva a largura do número final */
    caber(telas[atual]);
    relogio();
    progresso();
  }

  /* linha fina no alto: quanto da aula já passou */
  var prog = document.createElement("div"); prog.className = "a-prog"; prog.setAttribute("aria-hidden", "true");
  prog.innerHTML = "<i></i>"; document.body.appendChild(prog);
  function progresso() { prog.firstChild.style.width = (atual / (telas.length - 1) * 100) + "%"; }

  /* números que contam até o valor final quando a tela entra (2.797 dias; os autos em 2026) */
  var semMov = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function contar(t) {
    Array.prototype.forEach.call(t.querySelectorAll("[data-conta]"), function (e) {
      var fim = +e.dataset.conta, pre = e.dataset.pre || "", t0 = null, dur = 1200 + Math.min(700, fim / 4);
      function fmt(v) { return pre + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
      cancelAnimationFrame(e._raf);
      if (semMov) { e.textContent = fmt(fim); return; }
      var txt = fmt(fim);
      e.style.display = "inline-block";
      e.style.minWidth = (txt.replace(/\./g, "").length + 0.45 * (txt.split(".").length - 1)) + "ch";
      function passo(ts) {
        if (t0 === null) t0 = ts;
        var q = Math.min(1, (ts - t0) / dur), v = 1 - Math.pow(1 - q, 3);
        e.textContent = fmt(fim * v);
        if (q < 1) e._raf = requestAnimationFrame(passo);
      }
      e.textContent = fmt(0); e._raf = requestAnimationFrame(passo);
    });
  }

  /* Cada tela ocupa a janela inteira. Para isso há duas medidas por tela: a largura de desenho (--w) e a ampliação (--z).
     Quanto maior a ampliação, mais estreito o desenho. Procura-se a maior ampliação com que a tela cabe na altura
     ocupando a largura toda; se a imagem de um documento não deixa, experimenta-se uma faixa um pouco mais estreita
     e fica-se com a melhor combinação de tamanho e largura. Nenhuma palavra muda.
     A capa e as telas estreitas (celular) não passam por aqui. */
  function caber(t, refazer) {
    if (!t || t.classList.contains("cs-capa")) return;
    var chave = innerWidth + "x" + innerHeight;
    if (!refazer && t._cabe && t._cabe.chave === chave) {       /* mesma janela: vale a conta já feita para esta tela */
      t.style.setProperty("--z", t._cabe.z); t.style.setProperty("--w", t._cabe.w); return;
    }
    t.style.setProperty("--z", "1"); t.style.removeProperty("--w"); t._cabe = null;
    if (innerWidth <= 900) return;
    var filhos = Array.prototype.slice.call(t.children), cs = getComputedStyle(t);
    var disp = t.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var larg = t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var gap = parseFloat(cs.rowGap) || 0;
    function alt() { var a = gap * (filhos.length - 1); filhos.forEach(function (c) { a += c.getBoundingClientRect().height; }); return a; }
    function cabe(z, f) {
      t.style.setProperty("--z", String(z)); t.style.setProperty("--w", (larg * f / z).toFixed(1) + "px");
      return alt() <= disp * 0.95;
    }
    function guarda() { t._cabe = { chave: chave, z: t.style.getPropertyValue("--z"), w: t.style.getPropertyValue("--w") }; }
    var zmax = Math.min(2.25 * Math.max(1, innerHeight / 1080), larg / 760), zmin = 0.55;
    var fracoes = [1, 0.94, 0.88, 0.82], melhor = null;
    for (var n = 0; n < fracoes.length; n++) {
      var f = fracoes[n], z = 0;
      if (melhor && zmax * f * f <= melhor.nota) break;          /* faixas mais estreitas já não superam a melhor */
      if (cabe(zmax, f)) z = zmax;
      else if (cabe(zmin, f)) {
        var lo = zmin, hi = zmax;
        for (var i = 0; i < 7; i++) { var m = (lo + hi) / 2; if (cabe(m, f)) lo = m; else hi = m; }
        z = lo;
      }
      if (z && (!melhor || z * f * f > melhor.nota * 1.001)) melhor = { z: z, f: f, nota: z * f * f };
    }
    if (melhor) { cabe(melhor.z, melhor.f); guarda(); return; }
    /* nem na menor ampliação a faixa cabe: volta ao desenho de 1010px, ajustado só pela altura */
    t.style.setProperty("--w", "1010px");
    var a0 = 0.4, b0 = zmax;
    for (var j = 0; j < 8; j++) { var q = (a0 + b0) / 2; t.style.setProperty("--z", String(q)); if (alt() <= disp * 0.95) a0 = q; else b0 = q; }
    t.style.setProperty("--z", String(a0)); guarda();
  }
  var tRes = null;
  window.addEventListener("resize", function () { clearTimeout(tRes); tRes = setTimeout(function () { caber(telas[atual]); }, 120); });
  /* as imagens das leituras mudam a altura da tela quando terminam de carregar */
  Array.prototype.forEach.call(document.querySelectorAll(".cs-slide img"), function (im) {
    if (!im.complete) im.addEventListener("load", function () { caber(telas[atual], true); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { telas.forEach(function (x) { x._cabe = null; }); caber(telas[atual], true); });

  /* Ao entrar em cada parte da aula, uma lâmina escura com a pergunta daquela parte entra pela direita por cima da tela
     atual e, logo depois, a tela seguinte entra pela direita por cima da lâmina. Tudo acontece sozinho, sem segundo toque.
     Outra tecla durante a passagem a encerra na hora. Voltar, Home, End e o endereço da tela não passam pela lâmina. */
  var trans = document.getElementById("cs-trans"), emTrans = null;
  var palco = document.getElementById("cs"), corpo = document.body;
  var LAMINA_SO = 1500, LAMINA = 850;
  var laminas = {};
  if (trans) telas.forEach(function (t, j) {
    if (!t.dataset.lamina) return;
    var p = t.dataset.lamina.split("|"), d = document.createElement("div");
    d.className = "cs-trans-t";
    d.innerHTML = "<small></small><b></b><span></span>";
    d.children[0].textContent = p[0] || ""; d.children[1].textContent = p[1] || ""; d.children[2].textContent = p[2] || "";
    trans.appendChild(d); laminas[j] = d;
  });
  function limparTrans() {
    palco.classList.remove("cs-lamina"); corpo.classList.remove("em-lamina");
    trans.classList.remove("on"); trans.hidden = true;
  }
  function fimTrans() {
    if (!emTrans) return;
    clearTimeout(emTrans.t1); clearTimeout(emTrans.t2);
    if (atual !== emTrans.alvo) { mostrar(emTrans.alvo); telas[emTrans.alvo].classList.add("sem-subir"); }
    limparTrans(); emTrans = null;
  }
  function avancar() {
    if (emTrans) { fimTrans(); return; }
    /* primeiro, o que ainda falta revelar nesta tela */
    var falta = Array.prototype.slice.call(telas[atual].querySelectorAll(".rv:not(.on)"));
    if (falta.length) {
      var passo = Infinity;
      falta.forEach(function (e) { passo = Math.min(passo, +(e.dataset.rv || 1)); });
      falta.forEach(function (e) { if (+(e.dataset.rv || 1) === passo) e.classList.add("on"); });
      return;
    }
    var k = atual + 1;
    if (k >= telas.length) return;
    var lam = laminas[k];
    if (!lam) { mostrar(k); return; }
    var este = emTrans = { alvo: k };
    Object.keys(laminas).forEach(function (j) { laminas[j].classList.toggle("vis", +j === k); });
    corpo.classList.add("em-lamina");
    trans.hidden = false; void trans.offsetWidth; trans.classList.add("on");
    este.t1 = setTimeout(function () {
      mostrar(k); telas[k].classList.add("sem-subir");
      void palco.offsetWidth; palco.classList.add("cs-lamina");
    }, LAMINA_SO);
    este.t2 = setTimeout(function () { limparTrans(); emTrans = null; }, LAMINA_SO + LAMINA + 40);
  }
  function recuar() {
    fimTrans();
    /* se há algo revelado nesta tela, cada toque para trás esconde a última etapa mostrada */
    var vis = Array.prototype.slice.call(telas[atual].querySelectorAll(".rv.on"));
    if (vis.length) {
      var ult = 0;
      vis.forEach(function (e) { ult = Math.max(ult, +(e.dataset.rv || 1)); });
      vis.forEach(function (e) { if (+(e.dataset.rv || 1) === ult) e.classList.remove("on"); });
      return;
    }
    if (atual > 0) mostrar(atual - 1, true);
  }

  /* ---------- índice das telas (I) ---------- */
  var indice = document.createElement("div"); indice.className = "a-indice"; indice.hidden = true;
  var lista = document.createElement("ol"); indice.appendChild(lista); document.body.appendChild(indice);
  var botoes = telas.map(function (t, j) {
    var li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.tabIndex = -1;
    b.innerHTML = "<b></b><span></span>";
    b.firstChild.textContent = extra(j) ? "Fontes" : (["Abertura", "Parte 1", "Parte 2", "Parte 3", "Fechamento"][+t.dataset.parte] || "");
    b.lastChild.textContent = t.getAttribute("aria-label") || "";
    b.addEventListener("click", function () { abrirIndice(false); fimTrans(); mostrar(j, true); irAte(true); });
    li.appendChild(b); lista.appendChild(li); return b;
  });
  var sel = 0;
  function marcar(k) {
    sel = Math.max(0, Math.min(telas.length - 1, k));
    botoes.forEach(function (b, j) { b.classList.toggle("sel", j === sel); b.classList.toggle("cur", j === atual); });
  }
  function abrirIndice(abre) {
    if (abre && corrida()) {   /* na página corrida, a tela atual é a que está à vista */
      var y = innerHeight * 0.4; telas.forEach(function (t, j) { if (t.getBoundingClientRect().top <= y) atual = j; });
    }
    indice.hidden = !abre; if (abre) { fecharLupa(); marcar(atual); indice.scrollTop = 0; }
  }
  var fecha = document.createElement("button"); fecha.type = "button"; fecha.className = "a-indice-x"; fecha.textContent = "Fechar";
  indice.insertBefore(fecha, lista); fecha.addEventListener("click", function () { abrirIndice(false); });
  var menu = document.getElementById("a-menu");
  if (menu) {
    menu.addEventListener("click", function () { abrirIndice(indice.hidden); });
    /* o botão some enquanto a página desce e volta quando ela sobe ou chega ao topo */
    var yAnt = 0;
    window.addEventListener("scroll", function () {
      var y = window.pageYOffset || 0;
      if (Math.abs(y - yAnt) < 6) return;
      menu.classList.toggle("some", y > yAnt && y > 240); yAnt = y;
    }, { passive: true });
  }
  indice.addEventListener("click", function (e) { if (e.target === indice) abrirIndice(false); });

  /* ---------- lupa do documento (Z ou clique na imagem) ---------- */
  var lupa = document.createElement("div"); lupa.className = "a-lupa"; lupa.hidden = true; document.body.appendChild(lupa);
  function fecharLupa() { lupa.hidden = true; lupa.classList.remove("rolar"); lupa.innerHTML = ""; }
  function abrirLupa(fig) {
    var docs = Array.prototype.slice.call(telas[atual].querySelectorAll(".a-doc"));
    /* nas telas com mais de um documento, vale o que está à vista */
    var vis = docs.filter(function (d) { return getComputedStyle(d).visibility !== "hidden"; });
    fig = fig || vis[vis.length - 1] || docs[docs.length - 1];
    if (!fig) return;
    var m = fig.querySelector(".a-doc-m"), im = m && m.querySelector("img");
    if (!im) return;
    var c = m.cloneNode(true), w = +im.getAttribute("width") || im.naturalWidth, h = +im.getAttribute("height") || im.naturalHeight;
    var esc = Math.min(innerWidth * 0.94 / w, innerHeight * 0.9 / h);
    /* no celular, a imagem inteira ficaria ilegível: abre com o dobro da largura da tela e rola com o dedo */
    var rolar = corrida() && w * esc < Math.min(w, 700);
    if (rolar) esc = Math.min(1, Math.max(esc, innerWidth * 2.1 / w));
    c.style.width = Math.round(w * esc) + "px";
    lupa.innerHTML = ""; lupa.appendChild(c);
    lupa.classList.toggle("rolar", rolar);
    lupa.classList.toggle("com-grifo", corrida() || fig.classList.contains("on"));
    lupa.hidden = false;
    if (rolar) { lupa.scrollTop = 0; lupa.scrollLeft = 0; }
  }
  lupa.addEventListener("click", fecharLupa);
  document.addEventListener("click", function (e) {
    var v = e.target.closest && e.target.closest(corrida() ? ".a-doc-v" : ".cs-slide.ativo .a-doc-v");
    if (v) abrirLupa(v.closest(".a-doc"));
  });

  /* ---------- ponteiro de destaque (L) ---------- */
  var foco = document.createElement("div"); foco.className = "a-foco"; foco.hidden = true; foco.setAttribute("aria-hidden", "true");
  document.body.appendChild(foco);
  document.addEventListener("mousemove", function (e) { if (!foco.hidden) { foco.style.left = e.clientX + "px"; foco.style.top = e.clientY + "px"; } });

  var descer = document.getElementById("descer");
  if (descer) descer.addEventListener("click", function () { if (atual === 0) avancar(); else mostrar(1); });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    /* na página corrida, as teclas ficam com o navegador (rolar a página); Esc fecha a imagem ampliada */
    if (corrida()) { if (!lupa.hidden && k === "Escape") fecharLupa(); return; }
    if (!indice.hidden) {      /* com o índice aberto, as teclas navegam nele */
      e.preventDefault();
      if (k === "Escape" || k === "i" || k === "I") abrirIndice(false);
      else if (k === "ArrowRight") marcar(sel + 1);
      else if (k === "ArrowLeft") marcar(sel - 1);
      else if (k === "ArrowDown") marcar(sel + 5);
      else if (k === "ArrowUp") marcar(sel - 5);
      else if (k === "Enter" || k === " ") { abrirIndice(false); fimTrans(); mostrar(sel, true); }
      return;
    }
    if (!lupa.hidden) { e.preventDefault(); fecharLupa(); if (k === "z" || k === "Z" || k === "Escape") return; }
    if (k === "i" || k === "I") { e.preventDefault(); abrirIndice(true); return; }
    if (k === "z" || k === "Z") { e.preventDefault(); abrirLupa(); return; }
    if (k === "l" || k === "L") { e.preventDefault(); foco.hidden = !foco.hidden; return; }
    if (k === "f" || k === "F") { tela(); return; }
    if (k === "t" || k === "T") { e.preventDefault(); if (e.shiftKey) t0 = Date.now(); else { rel.hidden = !rel.hidden; if (t0 === null) t0 = Date.now(); } relogio(); return; }
    if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") { e.preventDefault(); avancar(); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { e.preventDefault(); recuar(); }
    else if (k === "Home") { e.preventDefault(); fimTrans(); mostrar(0); }
    else if (k === "End") { e.preventDefault(); fimTrans(); mostrar(telas.length - 1, true); }
    else if (k === "Escape" && emTrans) fimTrans();
  });

  /* tela de toque larga, sem teclado à mão: deslizar o dedo para os lados passa e volta as telas */
  var tx = null, ty = 0;
  document.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } else tx = null; }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (tx === null || corrida() || !indice.hidden || !lupa.hidden) { tx = null; return; }
    var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    if (dx < 0) avancar(); else recuar();
  }, { passive: true });

  /* tela cheia */
  var btnTela = document.getElementById("btn-tela");
  function tela() {
    if (!document.documentElement.requestFullscreen) return;
    if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen();
  }
  if (btnTela) {
    if (!document.documentElement.requestFullscreen) btnTela.style.display = "none";
    btnTela.addEventListener("click", tela);
    document.addEventListener("fullscreenchange", function () {
      var s = btnTela.querySelector("span");
      if (s) s.textContent = document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia";
    });
  }

  /* relógio de ensaio: começa a contar no primeiro T */
  var rel = document.getElementById("a-relogio"), t0 = null;
  function mmss(s) { s = Math.max(0, Math.round(s)); return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
  function relogio() {
    if (!rel) return;
    if (rel.hidden) return;
    var dec = t0 === null ? 0 : (Date.now() - t0) / 1000;
    var fim = +(telas[atual].dataset.fim || 0), ini = +(telas[atual].dataset.ini || 0);
    var tr = telas[atual].dataset.trocas;   /* telas com mais de um tempo: o instante de cada troca */
    tr = tr ? " · troca aos " + tr.split(",").map(function (x) { return mmss(+x); }).join(" e ") : "";
    rel.innerHTML = "<b>" + mmss(dec) + "</b><span>esta tela: " + mmss(ini) + " a " + mmss(fim) + tr + "</span>";
    rel.classList.toggle("atras", t0 !== null && dec > fim + 15);
    rel.classList.toggle("folga", t0 !== null && dec < ini - 15);
  }
  setInterval(relogio, 1000);

  /* ---------- QR da própria página, na capa e na última tela ----------
     Só aparece quando a aula está publicada (http ou https): o código leva ao endereço em que a página está aberta.
     Aberta do arquivo, sem internet, a capa e a última tela ficam sem o código. */
  (function () {
    var cxs = document.querySelectorAll("[data-qr]");
    if (!cxs.length || typeof qrcode !== "function" || !/^https?:$/.test(location.protocol)) return;
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /\.(local|localhost|test)$/.test(location.hostname)) return;
    var url = location.origin + location.pathname.replace(/index\.html$/, "");
    try {
      var q = qrcode(0, "M"); q.addData(url); q.make();
      /* o cartão é branco: bastam dois módulos de margem em volta do código */
      var svg = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
      var curto = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
      Array.prototype.forEach.call(cxs, function (cx) {
        cx.querySelector(".a-qr-img").innerHTML = svg;
        cx.querySelector(".a-qr-url").textContent = curto;
        cx.hidden = false; cx.parentNode.classList.add("com-qr");
      });
    } catch (err) { /* sem QR, as telas ficam como estão */ }
  })();

  function doHash() { var m = /^#tela-(\d+)$/.exec(location.hash); return m ? Math.max(0, +m[1] - 1) : 0; }
  /* na página corrida, o endereço #tela-N leva até a tela N */
  function irAte(tambemCapa) { if (corrida() && (atual || tambemCapa) && telas[atual].scrollIntoView) telas[atual].scrollIntoView(); }
  window.addEventListener("hashchange", function () { var h = doHash(); if (h !== atual) { mostrar(h); irAte(); } });
  mostrar(doHash()); irAte();
})();
