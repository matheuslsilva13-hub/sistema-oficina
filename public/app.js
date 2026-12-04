(function () {
  'use strict';

  // Menu lateral no celular
  const side = document.getElementById('side');
  const toggle = document.getElementById('menu-toggle');
  if (toggle && side) {
    toggle.addEventListener('click', () => side.classList.toggle('aberta'));
    document.addEventListener('click', (e) => {
      if (side.classList.contains('aberta') && !side.contains(e.target) && !toggle.contains(e.target)) {
        side.classList.remove('aberta');
      }
    });
  }

  // Mensagens de aviso
  function toast(msg, tipo) {
    const box = document.getElementById('toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (tipo || 'ok');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 3200);
    setTimeout(() => el.remove(), 3600);
  }
  window.toast = toast;

  const MSGS = {
    criado: 'Cadastro salvo com sucesso.',
    editado: 'Alterações salvas.',
    apagado: 'Registro excluído.'
  };
  const url = new URL(location.href);
  const ok = url.searchParams.get('ok');
  if (ok && MSGS[ok]) {
    toast(MSGS[ok]);
    url.searchParams.delete('ok');
    history.replaceState(null, '', url.pathname + (url.search || ''));
  }

  // Confirmação de exclusão
  const modal = document.getElementById('modal-confirmar');
  let formPendente = null;
  function fecharModal() { modal.classList.remove('aberto'); formPendente = null; }
  if (modal) {
    document.addEventListener('submit', (e) => {
      const f = e.target;
      if (!f.matches('form[data-confirmar]')) return;
      e.preventDefault();
      formPendente = f;
      document.getElementById('modal-texto').textContent = f.dataset.confirmar;
      modal.classList.add('aberto');
      document.getElementById('modal-ok').focus();
    });
    document.getElementById('modal-ok').addEventListener('click', () => {
      if (formPendente) { const f = formPendente; f.removeAttribute('data-confirmar'); f.submit(); }
    });
    document.getElementById('modal-cancelar').addEventListener('click', fecharModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) fecharModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharModal(); });
  }

  // Busca e filtro por status
  const campoBusca = document.querySelector('[data-filtrar]');
  const itens = Array.from(document.querySelectorAll('[data-busca]'));
  const chips = Array.from(document.querySelectorAll('.chip[data-filtro-status]'));
  let statusAtivo = 'todos';

  function aplicarFiltros() {
    const termo = campoBusca ? campoBusca.value.trim().toLowerCase() : '';
    let visiveis = 0;
    itens.forEach((el) => {
      const texto = el.dataset.busca.toLowerCase();
      const casaBusca = !termo || texto.includes(termo);
      const casaStatus = statusAtivo === 'todos' || el.dataset.status === statusAtivo;
      const mostrar = casaBusca && casaStatus;
      el.classList.toggle('some', !mostrar);
      if (mostrar) visiveis++;
    });
    const vazio = document.getElementById('sem-resultado');
    if (vazio) vazio.classList.toggle('some', itens.length === 0 || visiveis > 0);
    const contador = document.getElementById('contador');
    if (contador) {
      const vista = document.querySelector('[data-vista]:not(.some)');
      contador.textContent = vista ? vista.querySelectorAll('[data-busca]:not(.some)').length : visiveis;
    }
  }
  if (campoBusca) campoBusca.addEventListener('input', aplicarFiltros);
  chips.forEach((c) => c.addEventListener('click', () => {
    chips.forEach((x) => x.classList.remove('ativo'));
    c.classList.add('ativo');
    statusAtivo = c.dataset.filtroStatus;
    aplicarFiltros();
  }));

  // Alternar entre cards e tabela
  const botoesVista = Array.from(document.querySelectorAll('.alternar-vista button'));
  function mudarVista(v) {
    document.querySelectorAll('[data-vista]').forEach((el) => el.classList.toggle('some', el.dataset.vista !== v));
    botoesVista.forEach((b) => b.classList.toggle('ativo', b.dataset.ir === v));
    try { localStorage.setItem('vista-lista', v); } catch (e) {}
    aplicarFiltros();
  }
  if (botoesVista.length) {
    botoesVista.forEach((b) => b.addEventListener('click', () => mudarVista(b.dataset.ir)));
    let salva = 'cards';
    try { salva = localStorage.getItem('vista-lista') || 'cards'; } catch (e) {}
    mudarVista(salva);
  }

  // Ordenação da tabela
  document.querySelectorAll('.tabela th.ordenavel').forEach((th) => {
    th.addEventListener('click', () => {
      const tabela = th.closest('table');
      const idx = Array.from(th.parentNode.children).indexOf(th);
      const dir = th.dataset.dir === 'asc' ? 'desc' : 'asc';
      tabela.querySelectorAll('th').forEach((x) => x.removeAttribute('data-dir'));
      th.dataset.dir = dir;
      const corpo = tabela.tBodies[0];
      const linhas = Array.from(corpo.rows);
      linhas.sort((a, b) => {
        const va = (a.cells[idx].dataset.valor || a.cells[idx].textContent).trim();
        const vb = (b.cells[idx].dataset.valor || b.cells[idx].textContent).trim();
        const r = va.localeCompare(vb, 'pt-BR', { numeric: true, sensitivity: 'base' });
        return dir === 'asc' ? r : -r;
      });
      linhas.forEach((l) => corpo.appendChild(l));
    });
  });

  // Alteração de status do agendamento
  document.querySelectorAll('select[data-status-id]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const anterior = sel.dataset.atual;
      try {
        const r = await fetch('/agendamento/status/' + sel.dataset.statusId, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: sel.value })
        });
        if (!r.ok) throw new Error();
        const d = await r.json();
        sel.dataset.atual = d.status;
        document.querySelectorAll('[data-ag="' + sel.dataset.statusId + '"]').forEach((el) => {
          el.dataset.status = d.status;
          el.querySelectorAll('select[data-status-id]').forEach((o) => { o.value = d.status; });
          const tag = el.querySelector('.status');
          if (tag) { tag.className = 'status st-' + d.status; tag.textContent = d.rotulo; }
        });
        atualizarContagens();
        aplicarFiltros();
        toast('Status alterado para "' + d.rotulo + '".');
      } catch (e) {
        sel.value = anterior;
        toast('Não foi possível alterar o status.', 'erro');
      }
    });
  });

  function atualizarContagens() {
    chips.forEach((c) => {
      const s = c.dataset.filtroStatus;
      const vista = document.querySelector('[data-vista]');
      const base = Array.from(document.querySelectorAll('[data-vista="' + (vista ? vista.dataset.vista : '') + '"] [data-status]'));
      const n = s === 'todos' ? base.length : base.filter((el) => el.dataset.status === s).length;
      const span = c.querySelector('.n');
      if (span) span.textContent = n;
    });
  }

  // Máscaras de CPF, telefone e placa
  function mascara(input, fn) {
    input.addEventListener('input', () => { input.value = fn(input.value); });
    input.value = fn(input.value);
  }
  document.querySelectorAll('input[data-mask="cpf"]').forEach((i) => mascara(i, (v) => {
    v = v.replace(/\D/g, '').slice(0, 11);
    return v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }));
  document.querySelectorAll('input[data-mask="telefone"]').forEach((i) => mascara(i, (v) => {
    v = v.replace(/\D/g, '').slice(0, 11);
    if (v.length > 10) return v.replace(/(\d{2})(\d{5})(\d{1,4})/, '($1) $2-$3');
    if (v.length > 6) return v.replace(/(\d{2})(\d{4})(\d{1,4})/, '($1) $2-$3');
    if (v.length > 2) return v.replace(/(\d{2})(\d+)/, '($1) $2');
    return v;
  }));
  document.querySelectorAll('input[data-mask="placa"]').forEach((i) => mascara(i, (v) =>
    v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)
  ));

  // Telas de login e cadastro
  document.querySelectorAll('[data-modo]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const modo = a.dataset.modo;
    document.getElementById('form-login').hidden = modo !== 'login';
    document.getElementById('form-cadastro').hidden = modo !== 'cadastro';
    document.getElementById('titulo-form').textContent = modo === 'login' ? 'Entrar no sistema' : 'Criar conta';
    document.getElementById('sub-form').textContent = modo === 'login'
      ? 'Use seu e-mail e senha para continuar.' : 'Leva menos de um minuto.';
    document.querySelectorAll('.aviso').forEach((x) => x.remove());
  }));
  document.querySelectorAll('[data-ver-senha]').forEach((b) => b.addEventListener('click', () => {
    const campo = document.getElementById(b.dataset.verSenha);
    campo.type = campo.type === 'password' ? 'text' : 'password';
  }));
})();
