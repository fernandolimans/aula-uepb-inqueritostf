/* Aula: setas, espaço e Page Up/Down trocam de tela; F põe em tela cheia; Home e End vão ao começo e ao fim.
   Nas leituras, o primeiro toque revela a resposta e o segundo troca de tela.
   T mostra ou esconde o relógio de ensaio, que começa a contar no primeiro T e traz a faixa de tempo prevista
   para a tela atual; Shift+T zera o relógio. Sem o T, nada aparece. */
(function () {
  "use strict";
  var telas = Array.prototype.slice.call(document.querySelectorAll(".cs-slide"));
  var n = document.getElementById("cs-n");
  var atual = 0;
  var pad = function (k) { return (k < 10 ? "0" : "") + k; };

  function revelar(t, tudo) {
    Array.prototype.forEach.call(t.querySelectorAll(".rv"), function (e) { e.classList.toggle("on", !!tudo); });
  }
  function mostrar(k, deTras) {
    atual = Math.max(0, Math.min(telas.length - 1, k));
    telas.forEach(function (t, j) { t.classList.toggle("ativo", j === atual); if (j !== atual) t.classList.remove("sem-subir"); });
    revelar(telas[atual], deTras);
    n.hidden = atual === 0;
    n.textContent = pad(atual) + " / " + pad(telas.length - 1);
    if (history.replaceState) history.replaceState(null, "", atual ? "#tela-" + atual : location.pathname + location.search);
    caber(telas[atual]);
    relogio();
  }

  /* O conteúdo de cada tela cresce por igual até ocupar a altura disponível, sem passar dela e sem mudar nenhuma palavra.
     A capa e as telas estreitas (celular) não mudam. */
  function caber(t) {
    if (!t || t.classList.contains("cs-capa")) return;
    t.style.setProperty("--z", "1");
    if (innerWidth <= 900) return;
    var filhos = Array.prototype.slice.call(t.children), cs = getComputedStyle(t);
    var disp = t.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var gap = parseFloat(cs.rowGap) || 0;
    function alt() { var a = gap * (filhos.length - 1); filhos.forEach(function (c) { a += c.getBoundingClientRect().height; }); return a; }
    if (alt() > disp * 0.97) {
      var a0 = 0.7, b0 = 1;
      for (var j = 0; j < 8; j++) {
        var q = (a0 + b0) / 2; t.style.setProperty("--z", String(q));
        if (alt() <= disp * 0.97) a0 = q; else b0 = q;
      }
      t.style.setProperty("--z", String(a0));
      return;
    }
    if (alt() >= disp * 0.94) return;
    var lo = 1, hi = 1.75 * Math.max(1, innerHeight / 1080);   /* em monitores maiores que 1080p, cresce na mesma proporção */
    for (var i = 0; i < 9; i++) {
      var m = (lo + hi) / 2; t.style.setProperty("--z", String(m));
      if (alt() <= disp * 0.94) lo = m; else hi = m;
    }
    t.style.setProperty("--z", String(lo));
  }
  var tRes = null;
  window.addEventListener("resize", function () { clearTimeout(tRes); tRes = setTimeout(function () { caber(telas[atual]); }, 120); });
  /* as imagens das leituras mudam a altura da tela quando terminam de carregar */
  Array.prototype.forEach.call(document.querySelectorAll(".cs-slide img"), function (im) {
    if (!im.complete) im.addEventListener("load", function () { caber(telas[atual]); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { caber(telas[atual]); });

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
    var falta = telas[atual].querySelector(".rv:not(.on)");
    if (falta) {
      var passo = falta.dataset.rv || "1";
      Array.prototype.forEach.call(telas[atual].querySelectorAll(".rv:not(.on)"), function (e) { if ((e.dataset.rv || "1") === passo) e.classList.add("on"); });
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
    /* se há algo revelado nesta tela, o primeiro toque para trás o esconde */
    var vis = telas[atual].querySelectorAll(".rv.on");
    if (vis.length) { revelar(telas[atual], false); return; }
    if (atual > 0) mostrar(atual - 1, true);
  }

  var descer = document.getElementById("descer");
  if (descer) descer.addEventListener("click", function () { if (atual === 0) avancar(); else mostrar(1); });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (k === "f" || k === "F") { tela(); return; }
    if (k === "t" || k === "T") { e.preventDefault(); if (e.shiftKey) t0 = Date.now(); else { rel.hidden = !rel.hidden; if (t0 === null) t0 = Date.now(); } relogio(); return; }
    if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") { e.preventDefault(); avancar(); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { e.preventDefault(); recuar(); }
    else if (k === "Home") { e.preventDefault(); fimTrans(); mostrar(0); }
    else if (k === "End") { e.preventDefault(); fimTrans(); mostrar(telas.length - 1, true); }
    else if (k === "Escape" && emTrans) fimTrans();
  });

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
    rel.innerHTML = "<b>" + mmss(dec) + "</b><span>esta tela: " + mmss(ini) + " a " + mmss(fim) + "</span>";
    rel.classList.toggle("atras", t0 !== null && dec > fim + 15);
    rel.classList.toggle("folga", t0 !== null && dec < ini - 15);
  }
  setInterval(relogio, 1000);

  function doHash() { var m = /^#tela-(\d+)$/.exec(location.hash); return m ? +m[1] : 0; }
  window.addEventListener("hashchange", function () { var h = doHash(); if (h !== atual) mostrar(h); });
  mostrar(doHash());
})();
