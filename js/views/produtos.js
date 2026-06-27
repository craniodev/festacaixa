// produtos.js — CRUD de produtos.
import {
  getState,
  criarProduto,
  atualizarProduto,
  excluirProduto,
} from '../store.js';
import { formatCentavos, parseReaisToCentavos } from '../money.js';
import { escapeHtml } from '../components/components.js';

let editandoId = null; // null = criando

function listaHtml(state) {
  if (!state.produtos.length) {
    return `<p class="empty small">Nenhum produto cadastrado.</p>`;
  }
  return `<ul class="prod-lista">${state.produtos
    .map(
      (p) => `
      <li class="prod-lista-item">
        <span class="pli-emoji">${escapeHtml(p.emoji || '🛒')}</span>
        <span class="pli-info">
          <span class="pli-nome">${escapeHtml(p.nome)}</span>
          <span class="pli-valor">${formatCentavos(p.valorCentavos)}</span>
        </span>
        <span class="pli-acoes">
          <button class="btn-mini" data-action="editar" data-id="${p.id}">Editar</button>
          <button class="btn-mini btn-mini-danger" data-action="excluir" data-id="${p.id}">Excluir</button>
        </span>
      </li>`
    )
    .join('')}</ul>`;
}

export function render(root) {
  const state = getState();
  const emEdicao = editandoId
    ? state.produtos.find((p) => p.id === editandoId)
    : null;

  root.innerHTML = `
    <section class="produtos">
      <form class="prod-form" id="prod-form" novalidate>
        <h2>${emEdicao ? 'Editar produto' : 'Novo produto'}</h2>
        <label class="campo">Nome
          <input type="text" id="f-nome" required maxlength="40"
                 value="${emEdicao ? escapeHtml(emEdicao.nome) : ''}" placeholder="Ex.: Milho cozido" />
        </label>
        <div class="campo-linha">
          <label class="campo">Valor (R$)
            <input type="text" id="f-valor" inputmode="decimal" required
                   value="${emEdicao ? formatReais(emEdicao.valorCentavos) : ''}" placeholder="5,00" />
          </label>
          <label class="campo campo-emoji">Emoji
            <input type="text" id="f-emoji" maxlength="4"
                   value="${emEdicao ? escapeHtml(emEdicao.emoji || '') : ''}" placeholder="🌽" />
          </label>
        </div>
        <p class="form-erro" id="form-erro" hidden></p>
        <div class="form-acoes">
          ${emEdicao ? '<button type="button" class="btn btn-ghost" id="btn-cancelar-edit">Cancelar</button>' : ''}
          <button type="submit" class="btn btn-primary">${emEdicao ? 'Salvar' : 'Adicionar'}</button>
        </div>
      </form>

      <h2 class="sec-titulo">Produtos cadastrados</h2>
      <div class="prod-lista-wrap">${listaHtml(state)}</div>
    </section>`;

  bind(root);
}

function formatReais(centavos) {
  // "1234" centavos -> "12,34" para o input
  const neg = centavos < 0;
  const abs = Math.abs(centavos);
  return `${neg ? '-' : ''}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
}

function bind(root) {
  const form = root.querySelector('#prod-form');
  const erro = root.querySelector('#form-erro');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = root.querySelector('#f-nome').value.trim();
    const valorCentavos = parseReaisToCentavos(root.querySelector('#f-valor').value);
    const emoji = root.querySelector('#f-emoji').value.trim();

    const msg = validar(nome, valorCentavos);
    if (msg) {
      erro.textContent = msg;
      erro.hidden = false;
      return;
    }

    if (editandoId) {
      atualizarProduto(editandoId, { nome, valorCentavos, emoji });
      editandoId = null;
    } else {
      criarProduto({ nome, valorCentavos, emoji });
    }
    render(root); // re-render limpa o form
  });

  const cancelar = root.querySelector('#btn-cancelar-edit');
  if (cancelar) {
    cancelar.addEventListener('click', () => {
      editandoId = null;
      render(root);
    });
  }

  root.querySelector('.prod-lista-wrap').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'editar') {
      editandoId = id;
      render(root);
      root.querySelector('#f-nome')?.focus();
    } else if (btn.dataset.action === 'excluir') {
      const prod = getState().produtos.find((p) => p.id === id);
      if (confirm(`Excluir "${prod?.nome ?? 'produto'}"?`)) {
        if (editandoId === id) editandoId = null;
        excluirProduto(id);
        render(root);
      }
    }
  });
}

function validar(nome, valorCentavos) {
  if (!nome) return 'Nome é obrigatório.';
  if (!Number.isFinite(valorCentavos) || valorCentavos <= 0)
    return 'Valor deve ser maior que zero.';
  return null;
}
