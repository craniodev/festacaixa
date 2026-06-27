# Caixa Festa Junina 🎉

PWA em Vanilla JS (sem framework, sem build) para caixa rápido de festa junina.
Funciona 100% offline, instalável, dados em `localStorage`.

## Rodar local

Servir a pasta como estática (service worker exige `http://`, não `file://`):

```bash
# Python
python3 -m http.server 8000
# ou Node
npx serve .
```

Abrir `http://localhost:8000` no celular/navegador.

Para instalar: menu do navegador → **Adicionar à tela inicial**.

## Como usar

- **Caixa**: toque nos cards p/ somar (+1 cada toque). Painel `−/+` ajusta; 0 remove.
  Rodapé mostra Total. **Finalizar** abre pagamento (valor recebido → troco).
  **Limpar** zera a venda (com confirmação).
- **Produtos**: cadastrar/editar/excluir. Valor digitado em reais, guardado em centavos.
- **Histórico**: vendas do dia + total. **Fechar caixa** zera tudo (com confirmação).

A venda em andamento sobrevive a reload (`cfj.vendaAtual`).

## Estrutura

```
index.html        app shell
manifest.json     PWA manifest
sw.js             service worker (cache-first, app shell, cache versionado)
css/style.css     mobile-first, alto contraste, alvos ≥48px
js/
  app.js          bootstrap + navegação + registro SW
  store.js        estado central + persistência + pub/sub
  money.js        centavos ↔ R$ (dinheiro nunca usa float)
  components/      render de card / item
  views/          caixa, produtos, historico
icons/            192, 512, maskable
```

## Dados (localStorage)

- `cfj.produtos` → `Produto[]`
- `cfj.vendaAtual` → `Venda` em andamento
- `cfj.historico` → `Venda[]` do dia

Tudo monetário em **centavos (inteiro)**. Formatação só na exibição (`money.js`).

## Atualizar o app (cache)

Ao mudar assets, suba a versão do cache em `sw.js` (`cfj-v1` → `cfj-v2`).
O `activate` limpa caches antigos.
```
