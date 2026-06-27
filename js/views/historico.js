// historico.js — vendas do dia + fechar caixa.
import { getState, totalDoDia, fecharCaixa, getProduto } from '../store.js';
import { formatCentavos } from '../money.js';
import { escapeHtml } from '../components/components.js';

function hora(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function itensResumo(venda) {
  return venda.itens
    .map((it) => {
      const prod = getProduto(it.produtoId);
      const nome = prod ? prod.emoji || prod.nome : '?';
      return `${escapeHtml(nome)}×${it.quantidade}`;
    })
    .join(' ');
}

function listaHtml(state) {
  if (!state.historico.length) {
    return `<p class="empty small">Nenhuma venda finalizada ainda.</p>`;
  }
  // mais recentes primeiro
  return `<ul class="hist-lista">${[...state.historico]
    .reverse()
    .map((v) => {
      const troco =
        Number.isFinite(v.trocoCentavos)
          ? `<span class="hist-troco">troco ${formatCentavos(v.trocoCentavos)}</span>`
          : '';
      return `
        <li class="hist-item">
          <span class="hist-hora">${hora(v.timestamp)}</span>
          <span class="hist-resumo">${itensResumo(v)}</span>
          <span class="hist-total">${formatCentavos(v.totalCentavos)}${troco}</span>
        </li>`;
    })
    .join('')}</ul>`;
}

export function render(root) {
  const state = getState();
  const total = totalDoDia();
  const qtd = state.historico.length;

  root.innerHTML = `
    <section class="historico">
      <div class="hist-resumo-dia">
        <div>
          <span class="hist-dia-label">Total do dia</span>
          <span class="hist-dia-valor">${formatCentavos(total)}</span>
        </div>
        <span class="hist-dia-qtd">${qtd} venda${qtd === 1 ? '' : 's'}</span>
      </div>

      <div class="hist-lista-wrap">${listaHtml(state)}</div>

      <button class="btn btn-danger btn-block" id="btn-fechar"
              ${qtd === 0 ? 'disabled' : ''}>Fechar caixa</button>
    </section>`;

  root.querySelector('#btn-fechar').addEventListener('click', () => {
    if (getState().historico.length === 0) return;
    if (
      confirm(
        'Fechar o caixa? Isso zera o histórico e o total do dia. Esta ação não pode ser desfeita.'
      )
    ) {
      fecharCaixa();
    }
  });
}
