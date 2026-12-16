// DEX POWER — comportamento do site: menu no celular e pedido de orçamento.
// O pedido vai para o ERP (vira lead no Marketing); se o ERP não responder,
// a pessoa pode mandar o mesmo pedido pelo WhatsApp.
(function () {
  'use strict';
  var WHATSAPP = '5531975685224';
  var ERP = 'https://erp.dexpower.com.br';
  var FORMULARIO = 'site'; // endereço do formulário cadastrado no ERP (Marketing → Formulários)

  // ano do rodapé
  document.querySelectorAll('.ano').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  // menu no celular
  var topo = document.querySelector('.topo');
  var botaoMenu = document.querySelector('.menu-cel');
  if (topo && botaoMenu) {
    var fechar = function () { topo.classList.remove('aberto'); botaoMenu.setAttribute('aria-expanded', 'false'); botaoMenu.setAttribute('aria-label', 'Abrir menu'); };
    botaoMenu.addEventListener('click', function () {
      var aberto = topo.classList.toggle('aberto');
      botaoMenu.setAttribute('aria-expanded', aberto ? 'true' : 'false');
      botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    });
    topo.querySelectorAll('nav a').forEach(function (a) { a.addEventListener('click', fechar); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });
  }

  // Da usina à recarga: os quadros do vídeo seguem a rolagem. Só liga com
  // canvas e sem "reduzir movimento"; senão fica a imagem final e os passos.
  (function trajeto() {
    var secao = document.querySelector('.trajeto');
    if (!secao) return;
    var tela = secao.querySelector('.tela');
    var ctx = tela && tela.getContext && tela.getContext('2d');
    var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ctx || calmo || !('IntersectionObserver' in window)) return;

    var TOTAL = 120;
    var pequeno = window.innerWidth < 760;
    var pasta = 'assets/video/energia/' + (pequeno ? 'p' : 'g') + '/';
    tela.width = pequeno ? 960 : 1600;
    tela.height = pequeno ? 540 : 900;
    var quadros = new Array(TOTAL);
    var passos = [].slice.call(secao.querySelectorAll('.passo'));
    var barra = secao.querySelector('.progresso');
    var atual = -1, pedido = false, iniciado = false;

    secao.classList.add('vivo');

    function nome(i) { return pasta + ('00' + (i + 1)).slice(-3) + '.webp'; }

    // carrega em passadas (1 a cada 16, depois 8, 4, 2, 1): a rolagem já
    // funciona com poucos quadros e vai ficando mais suave
    function carregar() {
      var ordem = [], visto = {};
      [16, 8, 4, 2, 1].forEach(function (passo) {
        for (var i = 0; i < TOTAL; i += passo) if (!visto[i]) { visto[i] = true; ordem.push(i); }
      });
      if (!visto[TOTAL - 1]) ordem.push(TOTAL - 1);
      var emCurso = 0, k = 0;
      function proximo() {
        while (emCurso < 6 && k < ordem.length) {
          (function (i) {
            var img = new Image();
            emCurso++;
            img.onload = function () { quadros[i] = img; emCurso--; if (atual < 0 || Math.abs(i - alvo()) < Math.abs(atual - alvo())) desenhar(true); proximo(); };
            img.onerror = function () { emCurso--; proximo(); };
            img.src = nome(i);
          })(ordem[k++]);
        }
      }
      proximo();
    }

    function progresso() {
      var r = secao.getBoundingClientRect();
      var curso = r.height - window.innerHeight;
      return curso > 0 ? Math.min(1, Math.max(0, -r.top / curso)) : 0;
    }
    function alvo() { return Math.round(progresso() * (TOTAL - 1)); }

    function maisPerto(i) {
      for (var d = 0; d < TOTAL; d++) {
        if (quadros[i - d]) return i - d;
        if (quadros[i + d]) return i + d;
      }
      return -1;
    }

    function desenhar(forcar) {
      var p = progresso();
      var i = maisPerto(Math.round(p * (TOTAL - 1)));
      if (i >= 0 && (i !== atual || forcar)) { ctx.drawImage(quadros[i], 0, 0, tela.width, tela.height); atual = i; }
      if (barra) barra.style.setProperty('--p', p.toFixed(4));
      var ativo = 0;
      for (var n = 0; n < passos.length; n++) { if (p <= parseFloat(passos[n].getAttribute('data-ate')) + 1e-6) { ativo = n; break; } ativo = n; }
      passos.forEach(function (el, n) { el.classList.toggle('atual', n === ativo); });
      secao.classList.toggle('direita', passos[ativo].hasAttribute('data-direita'));
    }

    function aoRolar() {
      if (pedido) return;
      pedido = true;
      window.requestAnimationFrame(function () { pedido = false; desenhar(false); });
    }

    new IntersectionObserver(function (entradas, obs) {
      if (entradas.some(function (e) { return e.isIntersecting; }) && !iniciado) { iniciado = true; carregar(); obs.disconnect(); }
    }, { rootMargin: '150% 0px' }).observe(secao);

    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', aoRolar);
    desenhar(false);
  })();

  var form = document.getElementById('orcamento');
  if (!form) return;
  var aviso = form.querySelector('.aviso');
  var botao = form.querySelector('button[type=submit]');
  var enviado = document.getElementById('orcamento-enviado');
  var v = function (nome) { return (form.elements[nome].value || '').trim(); };
  form.addEventListener('change', function (e) { if (e.target.name === 'aceite' && e.target.checked) aviso.textContent = ''; });

  function linkWhatsApp() {
    var linhas = ['Olá! Vim pelo site da DEX POWER e quero um orçamento.', '', 'Nome: ' + v('nome'), 'WhatsApp: ' + v('whatsapp')];
    if (v('email')) linhas.push('E-mail: ' + v('email'));
    if (v('cidade')) linhas.push('Cidade: ' + v('cidade'));
    linhas.push('Local: ' + v('local'));
    if (v('mensagem')) linhas.push('', v('mensagem'));
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(linhas.join('\n'));
  }

  function erro(texto, campo) {
    aviso.textContent = texto;
    if (campo) form.elements[campo].focus();
  }

  // UTM do anúncio (?utm_source=instagram…) vai junto para o ERP saber a origem
  function utm() {
    var dados = {};
    var busca = new URLSearchParams(window.location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
      var valor = busca.get(k);
      if (valor) dados[k] = valor.slice(0, 200);
    });
    return dados;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var digitos = v('whatsapp').replace(/\D/g, '');
    if (!v('nome')) return erro('Informe o seu nome.', 'nome');
    if (digitos.length < 10 || digitos.length > 13) return erro('Informe um WhatsApp com DDD.', 'whatsapp');
    if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) return erro('Confira o e-mail.', 'email');
    if (!form.elements.aceite.checked) return erro('Marque a autorização para podermos responder.', 'aceite');
    aviso.textContent = '';

    var mensagem = 'Onde vai ficar: ' + v('local') + (v('mensagem') ? '\n\n' + v('mensagem') : '');
    var corpo = Object.assign({
      nome: v('nome'), telefone: v('whatsapp'), email: v('email') || null, cidade: v('cidade') || null,
      mensagem: mensagem, aceite: true, site: v('site') || null,
    }, utm());

    botao.disabled = true;
    botao.textContent = 'Enviando…';
    fetch(ERP + '/api/publico/formularios/' + FORMULARIO, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
      credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin',
    }).then(function (r) {
      if (r.ok) {
        document.getElementById('orcamento-whats').href = linkWhatsApp();
        form.hidden = true;
        enviado.hidden = false;
        enviado.focus();
        return;
      }
      return r.json().catch(function () { return {}; }).then(function (d) {
        var detalhe = d && typeof d.detail === 'string' ? d.detail : '';
        if (r.status === 422 && detalhe) throw { amigavel: detalhe.charAt(0).toUpperCase() + detalhe.slice(1) + '.' };
        if (r.status === 429) throw { amigavel: 'Muitos envios seguidos. Tente de novo mais tarde ou fale pelo WhatsApp.' };
        throw {};
      });
    }).catch(function (falha) {
      // sem conexão com o ERP (ou erro inesperado): mensagem simples e o WhatsApp como alternativa
      var texto = falha && falha.amigavel ? falha.amigavel : 'Não conseguimos enviar agora.';
      aviso.textContent = '';
      aviso.append(texto + ' ');
      var link = document.createElement('a');
      link.href = linkWhatsApp();
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Enviar pelo WhatsApp';
      aviso.append(link);
    }).finally(function () {
      botao.disabled = false;
      botao.textContent = 'Enviar pedido';
    });
  });
})();
