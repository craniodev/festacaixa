// caixa.js — tela principal: grade de produtos + venda atual + rodapé.
import {
  getState,
  adicionarItem,
  ajustarQuantidade,
  limparVenda,
  finalizarVenda,
  getProduto,
} from '../store.js';
import { formatCentavos, parseReaisToCentavos } from '../money.js';
import { produtoCard, itemLinha } from '../components/components.js';

function buzz() {
  try {
    navigator.vibrate?.(20);
  } catch {}
}

function gradeHtml(state) {
  const ativos = state.produtos.filter((p) => p.ativo !== false);
  if (!ativos.length) {
    return `<p class="empty">Sem produtos. Cadastre na aba 📦 Produtos.</p>`;
  }
  const qtyDe = (id) =>
    state.vendaAtual.itens.find((i) => i.produtoId === id)?.quantidade ?? 0;
  return `<div class="prod-grid">${ativos
    .map((p) => produtoCard(p, qtyDe(p.id)))
    .join('')}</div>`;
}

function painelHtml(state) {
  const itens = state.vendaAtual.itens;
  if (!itens.length) {
    return `<p class="empty small">Toque num produto para começar a venda.</p>`;
  }
  const linhas = itens
    .map((it) => {
      const prod = getProduto(it.produtoId);
      return prod ? itemLinha(prod, it) : '';
    })
    .join('');
  return `<ul class="item-list">${linhas}</ul>`;
}

export function render(root) {
  const state = getState();
  const total = state.vendaAtual.totalCentavos;

  root.innerHTML = `
    <section class="caixa">
      <div class="caixa-grade">${gradeHtml(state)}</div>
      <div class="caixa-painel">
        <h2 class="painel-titulo">Venda atual</h2>
        ${painelHtml(state)}
      </div>
    </section>
    <footer class="rodape">
      <div class="rodape-total">
        <span class="rodape-label">Total</span>
        <span class="rodape-valor">${formatCentavos(total)}</span>
      </div>
      <div class="rodape-acoes">
        <button class="btn btn-ghost" id="btn-limpar">Limpar</button>
        <button class="btn btn-primary" id="btn-finalizar" ${
          itensVazios(state) ? 'disabled' : ''
        }>Finalizar</button>
      </div>
    </footer>`;

  bind(root);
}

function itensVazios(state) {
  return state.vendaAtual.itens.length === 0;
}

function bind(root) {
  // toque nos cards e steppers
  root.querySelector('.caixa').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    if (action === 'add') {
      adicionarItem(id, 1);
      buzz();
      pulse(btn);
    } else if (action === 'inc') {
      adicionarItem(id, 1);
      buzz();
    } else if (action === 'dec') {
      const it = getState().vendaAtual.itens.find((i) => i.produtoId === id);
      if (it) ajustarQuantidade(id, it.quantidade - 1);
      buzz();
    }
  });

  root.querySelector('#btn-limpar').addEventListener('click', () => {
    if (itensVazios(getState())) return;
    if (confirm('Limpar a venda atual? Os itens serão descartados.')) {
      limparVenda();
    }
  });

  root.querySelector('#btn-finalizar').addEventListener('click', () => {
    if (itensVazios(getState())) return;
    abrirPagamento();
  });
}

function pulse(el) {
  el.classList.remove('pulse');
  // força reflow para reiniciar a animação
  void el.offsetWidth;
  el.classList.add('pulse');
}

// ---- modal de pagamento / troco ----
function abrirPagamento() {
  const total = getState().vendaAtual.totalCentavos;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <h2 class="modal-titulo">Pagamento</h2>
      <p class="modal-total">Total <strong>${formatCentavos(total)}</strong></p>
      <label class="modal-label">Valor recebido (opcional)
        <input type="text" inputmode="decimal" id="inp-recebido"
               placeholder="0,00" autocomplete="off" />
      </label>
      <p class="modal-troco" id="troco-linha">Troco —</p>
      <div class="modal-acoes">
        <button class="btn btn-ghost" id="btn-cancelar">Cancelar</button>
        <button class="btn btn-primary" id="btn-confirmar">Confirmar venda</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const inp = overlay.querySelector('#inp-recebido');
  const trocoLinha = overlay.querySelector('#troco-linha');
  inp.focus();

  const atualizaTroco = () => {
    const recebido = parseReaisToCentavos(inp.value);
    if (!inp.value.trim() || recebido <= 0) {
      trocoLinha.textContent = 'Troco —';
      trocoLinha.classList.remove('troco-neg');
      return;
    }
    const troco = recebido - total;
    trocoLinha.textContent = `Troco ${formatCentavos(troco)}`;
    trocoLinha.classList.toggle('troco-neg', troco < 0);
  };
  inp.addEventListener('input', atualizaTroco);

  const fechar = () => overlay.remove();
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) fechar();
  });
  overlay.querySelector('#btn-cancelar').addEventListener('click', fechar);
  overlay.querySelector('#btn-confirmar').addEventListener('click', () => {
    const recebido = parseReaisToCentavos(inp.value);
    finalizarVenda(inp.value.trim() ? recebido : undefined);
    fechar();
  });
}
