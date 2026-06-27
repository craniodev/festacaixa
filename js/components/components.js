// components.js — funções de render reutilizáveis (string -> HTML).
import { formatCentavos } from '../money.js';

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Card tocável de um produto na grade do caixa. */
export function produtoCard(prod, quantidade) {
  const badge =
    quantidade > 0
      ? `<span class="card-badge">×${quantidade}</span>`
      : '';
  return `
    <button class="prod-card ${quantidade > 0 ? 'has-qty' : ''}"
            data-action="add" data-id="${prod.id}">
      ${badge}
      <span class="card-emoji">${escapeHtml(prod.emoji || '🛒')}</span>
      <span class="card-nome">${escapeHtml(prod.nome)}</span>
      <span class="card-valor">${formatCentavos(prod.valorCentavos)}</span>
    </button>`;
}

/** Linha do painel de itens da venda atual com −/+. */
export function itemLinha(prod, item) {
  const sub = prod.valorCentavos * item.quantidade;
  return `
    <li class="item-row">
      <span class="item-emoji">${escapeHtml(prod.emoji || '🛒')}</span>
      <span class="item-info">
        <span class="item-nome">${escapeHtml(prod.nome)}</span>
        <span class="item-sub">${formatCentavos(prod.valorCentavos)} · ${formatCentavos(sub)}</span>
      </span>
      <span class="item-stepper">
        <button class="step-btn" data-action="dec" data-id="${prod.id}" aria-label="Diminuir">−</button>
        <span class="item-qty">${item.quantidade}</span>
        <button class="step-btn" data-action="inc" data-id="${prod.id}" aria-label="Aumentar">+</button>
      </span>
    </li>`;
}
