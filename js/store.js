// store.js — estado central, persistência (localStorage) e pub/sub.

const KEYS = {
  produtos: 'cfj.produtos',
  vendaAtual: 'cfj.vendaAtual',
  historico: 'cfj.historico',
};

const uid = () =>
  (crypto?.randomUUID?.() ??
    'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36));

const PRODUTOS_EXEMPLO = [
  { nome: 'Cachorro quente', valorCentavos: 1500, emoji: '🌭' },
  { nome: 'Lanche de pernil', valorCentavos: 1800, emoji: '🥪' },
  { nome: 'Cuscuz', valorCentavos: 1000, emoji: '🍚' },
  { nome: 'Pipoca', valorCentavos: 500, emoji: '🍿' },
  { nome: 'Pipoca doce', valorCentavos: 800, emoji: '🍿' },
  { nome: 'Canjica', valorCentavos: 800, emoji: '🥣' },
  { nome: 'Amendoim doce', valorCentavos: 600, emoji: '🥜' },
  { nome: 'Refrigerante', valorCentavos: 750, emoji: '🥤' },
  { nome: 'Suco', valorCentavos: 500, emoji: '🧃' },
  { nome: 'Água', valorCentavos: 450, emoji: '💧' },
  { nome: 'Água com gás', valorCentavos: 500, emoji: '🫧' },
  { nome: 'Estalinho', valorCentavos: 250, emoji: '🎆' },
  { nome: 'Bingo', valorCentavos: 500, emoji: '🎱' },
  { nome: 'Doce de abóbora', valorCentavos: 1300, emoji: '🎃' },
  { nome: 'Docinho', valorCentavos: 1200, emoji: '🍬' },
  { nome: 'Morangão', valorCentavos: 1500, emoji: '🍓' },
];

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Falha ao salvar', key, e);
  }
}

function vendaVazia() {
  return { id: uid(), itens: [], totalCentavos: 0, timestamp: null };
}

// ---- estado em memória ----
const state = {
  produtos: load(KEYS.produtos, null),
  vendaAtual: load(KEYS.vendaAtual, null),
  historico: load(KEYS.historico, []),
};

// seed na primeira execução
if (!Array.isArray(state.produtos)) {
  state.produtos = PRODUTOS_EXEMPLO.map((p) => ({
    id: uid(),
    nome: p.nome,
    valorCentavos: p.valorCentavos,
    emoji: p.emoji,
    ativo: true,
  }));
  save(KEYS.produtos, state.produtos);
}

if (!state.vendaAtual || !Array.isArray(state.vendaAtual.itens)) {
  state.vendaAtual = vendaVazia();
  save(KEYS.vendaAtual, state.vendaAtual);
}

if (!Array.isArray(state.historico)) {
  state.historico = [];
  save(KEYS.historico, state.historico);
}

// ---- pub/sub ----
const subscribers = new Set();

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

function emit() {
  for (const fn of subscribers) {
    try {
      fn(getState());
    } catch (e) {
      console.error('Subscriber erro', e);
    }
  }
}

export function getState() {
  return state;
}

// ---- helpers internos ----
function produtoPorId(id) {
  return state.produtos.find((p) => p.id === id);
}

function recalcTotal(venda) {
  let total = 0;
  for (const item of venda.itens) {
    const prod = produtoPorId(item.produtoId);
    if (prod) total += prod.valorCentavos * item.quantidade;
  }
  venda.totalCentavos = total;
  return total;
}

function persistVenda() {
  save(KEYS.vendaAtual, state.vendaAtual);
}

// ---- mutações: venda atual ----
export function adicionarItem(produtoId, delta = 1) {
  const prod = produtoPorId(produtoId);
  if (!prod) return;
  const venda = state.vendaAtual;
  let item = venda.itens.find((i) => i.produtoId === produtoId);
  if (item) {
    item.quantidade += delta;
  } else {
    item = { produtoId, quantidade: delta };
    venda.itens.push(item);
  }
  if (item.quantidade <= 0) {
    venda.itens = venda.itens.filter((i) => i !== item);
  }
  recalcTotal(venda);
  persistVenda();
  emit();
}

export function ajustarQuantidade(produtoId, quantidade) {
  const venda = state.vendaAtual;
  const item = venda.itens.find((i) => i.produtoId === produtoId);
  if (!item) return;
  item.quantidade = quantidade;
  if (item.quantidade <= 0) {
    venda.itens = venda.itens.filter((i) => i !== item);
  }
  recalcTotal(venda);
  persistVenda();
  emit();
}

export function limparVenda() {
  state.vendaAtual = vendaVazia();
  persistVenda();
  emit();
}

export function finalizarVenda(recebidoCentavos) {
  const venda = state.vendaAtual;
  if (!venda.itens.length) return null;
  recalcTotal(venda);

  const finalizada = {
    id: venda.id,
    itens: venda.itens.map((i) => ({ ...i })),
    totalCentavos: venda.totalCentavos,
    timestamp: Date.now(),
  };
  if (Number.isFinite(recebidoCentavos) && recebidoCentavos > 0) {
    finalizada.recebidoCentavos = recebidoCentavos;
    finalizada.trocoCentavos = recebidoCentavos - venda.totalCentavos;
  }

  state.historico.push(finalizada);
  save(KEYS.historico, state.historico);

  state.vendaAtual = vendaVazia();
  persistVenda();
  emit();
  return finalizada;
}

// ---- mutações: histórico ----
export function totalDoDia() {
  return state.historico.reduce((acc, v) => acc + v.totalCentavos, 0);
}

export function fecharCaixa() {
  state.historico = [];
  save(KEYS.historico, state.historico);
  emit();
}

// ---- mutações: CRUD produtos ----
export function criarProduto({ nome, valorCentavos, emoji }) {
  const prod = {
    id: uid(),
    nome: String(nome).trim(),
    valorCentavos: Math.trunc(valorCentavos),
    emoji: emoji ? String(emoji).trim() : '',
    ativo: true,
  };
  state.produtos.push(prod);
  save(KEYS.produtos, state.produtos);
  emit();
  return prod;
}

export function atualizarProduto(id, { nome, valorCentavos, emoji }) {
  const prod = produtoPorId(id);
  if (!prod) return;
  prod.nome = String(nome).trim();
  prod.valorCentavos = Math.trunc(valorCentavos);
  prod.emoji = emoji ? String(emoji).trim() : '';
  save(KEYS.produtos, state.produtos);
  // total da venda pode mudar se o preço mudou
  recalcTotal(state.vendaAtual);
  persistVenda();
  emit();
}

export function excluirProduto(id) {
  state.produtos = state.produtos.filter((p) => p.id !== id);
  save(KEYS.produtos, state.produtos);
  // remove o item da venda atual se existir
  state.vendaAtual.itens = state.vendaAtual.itens.filter(
    (i) => i.produtoId !== id
  );
  recalcTotal(state.vendaAtual);
  persistVenda();
  emit();
}

export function getProduto(id) {
  return produtoPorId(id);
}
