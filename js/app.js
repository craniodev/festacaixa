// app.js — bootstrap, navegação entre telas, registro do service worker.
import { subscribe } from './store.js';
import * as caixa from './views/caixa.js';
import * as produtos from './views/produtos.js';
import * as historico from './views/historico.js';

const views = { caixa, produtos, historico };
const root = document.getElementById('app');
const tabbar = document.getElementById('tabbar');

let viewAtual = 'caixa';

function renderAtual() {
  views[viewAtual].render(root);
  // marca a tab ativa
  for (const tab of tabbar.querySelectorAll('.tab')) {
    tab.classList.toggle('active', tab.dataset.view === viewAtual);
  }
  root.scrollTop = 0;
}

function navegar(view) {
  if (!views[view]) return;
  viewAtual = view;
  renderAtual();
}

tabbar.addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (tab) navegar(tab.dataset.view);
});

// re-render quando o estado muda (state -> render)
subscribe(() => renderAtual());

// primeira pintura
renderAtual();

// ---- service worker ----
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('sw.js')
      .catch((e) => console.warn('SW falhou', e));
  });
}

// ---- prompt de instalação (opcional) ----
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  // poderia exibir um botão "Instalar"; mantido simples.
});
