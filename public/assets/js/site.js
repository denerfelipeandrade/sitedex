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

  // Da usina à recarga: o vídeo toca sozinho quando a seção aparece, para
  // quando ela sai da tela e recomeça do início quando a pessoa volta. Com
  // "reduzir movimento" (ou sem suporte), fica a imagem final e os passos.
  (function trajeto() {
    var secao = document.querySelector('.trajeto');
    if (!secao) return;
    var video = secao.querySelector('.tela');
    var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!video || !video.canPlayType || calmo || !('IntersectionObserver' in window)) return;
    // MP4 (H.264) toca em quase tudo; WebM (VP9) é a reserva para quem não tem H.264
    var formato = video.canPlayType('video/mp4; codecs="avc1.4D401F"') ? 'mp4' : (video.canPlayType('video/webm; codecs="vp9"') ? 'webm' : '');
    if (!formato) return;

    var passos = [].slice.call(secao.querySelectorAll('.passo'));
    var barra = secao.querySelector('.progresso');
    var botao = secao.querySelector('.controle');
    var pausadoPelaPessoa = false, visivel = false, laco = 0;

    video.muted = true;
    secao.classList.add('vivo');

    function marcarPasso(p) {
      var ativo = passos.length - 1;
      for (var n = 0; n < passos.length; n++) { if (p <= parseFloat(passos[n].getAttribute('data-ate'))) { ativo = n; break; } }
      passos.forEach(function (el, n) { el.classList.toggle('atual', n === ativo); });
      secao.classList.toggle('direita', passos[ativo].hasAttribute('data-direita'));
      if (barra) barra.style.setProperty('--p', p.toFixed(4));
    }
    function atualizar() {
      var p = video.duration ? Math.min(1, video.currentTime / video.duration) : 0;
      marcarPasso(p);
      if (!video.paused && !video.ended) laco = window.requestAnimationFrame(atualizar);
    }
    function rotulo() {
      var fim = secao.classList.contains('fim');
      botao.setAttribute('aria-label', fim ? 'Ver a animação de novo' : (video.paused ? 'Continuar animação' : 'Pausar animação'));
    }
    function tocar(doInicio) {
      if (!video.getAttribute('src')) video.src = 'assets/video/energia/' + (window.innerWidth < 760 ? 'energia-960.' : 'energia-1600.') + formato + '?v=2';
      if (doInicio) { try { video.currentTime = 0; } catch (e) { /* ainda sem dados */ } }
      secao.classList.remove('fim', 'pausado');
      var promessa = video.play();
      if (promessa && promessa.catch) promessa.catch(function () { secao.classList.add('pausado'); rotulo(); });
    }

    video.addEventListener('play', function () { secao.classList.remove('pausado'); window.cancelAnimationFrame(laco); laco = window.requestAnimationFrame(atualizar); rotulo(); });
    video.addEventListener('pause', function () { if (!video.ended) secao.classList.add('pausado'); atualizar(); rotulo(); });
    video.addEventListener('ended', function () { secao.classList.add('fim'); secao.classList.remove('pausado'); marcarPasso(1); rotulo(); });

    botao.addEventListener('click', function () {
      if (secao.classList.contains('fim')) { pausadoPelaPessoa = false; tocar(true); }
      else if (video.paused) { pausadoPelaPessoa = false; tocar(false); }
      else { pausadoPelaPessoa = true; video.pause(); }
    });

    new IntersectionObserver(function (entradas) {
      var e = entradas[entradas.length - 1];
      var agora = e.isIntersecting && e.intersectionRatio >= 0.5;
      if (agora === visivel) return;
      visivel = agora;
      if (visivel) { if (!pausadoPelaPessoa) tocar(true); }
      else if (!video.paused) video.pause();
    }, { threshold: [0, 0.5] }).observe(secao);

    marcarPasso(0);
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
