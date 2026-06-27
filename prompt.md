# Prompt para o Claude Code — Caixa Festa Junina (PWA Vanilla JS)

> Cole este prompt no Claude Code. Ele descreve o projeto inteiro e os critérios de aceite.

---

Crie do zero um **PWA em Vanilla JavaScript** (sem framework e sem build obrigatório) chamado **Caixa Festa Junina**. É um caixa rápido pra usar no celular durante uma festa junina: cadastra-se produtos e, na tela de caixa, toca-se nos cards pra somar uma venda. Tem que funcionar **100% offline** e ser **instalável**.

## Stack e restrições
- **Vanilla JS puro**, ES Modules nativos (`<script type="module">`). **Sem React/Vue/etc. Sem bundler obrigatório.** O projeto roda servindo a pasta estática (ex.: `python3 -m http.server`).
- CSS próprio (sem framework de UI). **Mobile-first**, alto contraste, alvos de toque ≥ 48px.
- Persistência só em `localStorage`. **Sem backend.**
- **Todos os valores monetários em centavos (inteiro).** Nunca usar float pra dinheiro. Formatar pra `R$ x,xx` apenas na exibição. Centralizar parse/format num módulo `money.js`.

## Modelo de dados
```js
Produto   = { id, nome, valorCentavos, emoji?, ativo }
ItemVenda = { produtoId, quantidade }
Venda     = { id, itens: ItemVenda[], totalCentavos, recebidoCentavos?, trocoCentavos?, timestamp }
```
Chaves do `localStorage`:
- `cfj.produtos` → `Produto[]`
- `cfj.vendaAtual` → `Venda` em andamento (deve **sobreviver a reload**)
- `cfj.historico` → `Venda[]` finalizadas no dia

Use `crypto.randomUUID()` para os ids.

## Funcionalidades

### Tela Caixa (principal)
- Grade de **cards tocáveis**, um por produto (mostra emoji opcional, nome e valor).
- **Tocar no card = +1** unidade daquele produto na venda atual. Tocar de novo incrementa. Mostrar **badge de quantidade** no card (ex.: "×3").
- **Painel de itens da venda atual** com botões **`−` / `+`** por item para ajustar a quantidade; quantidade 0 remove o item.
- **Feedback ao tocar:** micro-animação e `navigator.vibrate(20)` (quando disponível).
- **Rodapé sticky** sempre visível com o **Total** (número grande) e os botões **Finalizar** e **Limpar**.

### Finalizar venda + troco
- Ao **Finalizar**, abrir um passo de pagamento: input de **valor recebido** → calcular e exibir o **troco** (`recebido − total`). Permitir finalizar sem informar recebido (troco fica indefinido).
- Ao confirmar: gravar a venda no `cfj.historico`, somar no total do dia e **zerar a venda atual** para o próximo cliente.
- Confirmar antes de **Limpar** a venda (evitar zerar sem querer).

### Tela Produtos (cadastro / CRUD)
- Listar produtos com **editar** e **excluir**.
- Formulário: **nome**, **valor** (digitado em reais, convertido pra centavos) e **emoji opcional**.
- Validação básica (nome obrigatório, valor > 0).

### Tela Histórico / Fechar caixa
- Listar as vendas finalizadas do dia (horário + total; troco quando houver).
- Exibir o **total do dia** acumulado.
- Botão **"Fechar caixa"** (com confirmação) que zera o histórico e o total do dia.

## Requisitos PWA
- `manifest.json`: `name`, `short_name`, `display: standalone`, `start_url`, `theme_color`/`background_color` em paleta junina (verde/amarelo/vermelho), ícones **192**, **512** e um **maskable**.
- `sw.js`: service worker **cache-first / app shell**. Faz cache de HTML, CSS, JS e ícones no `install`; serve do cache offline. **Versione o nome do cache** e limpe caches antigos no `activate`.
- App **totalmente funcional offline** (dados são locais).
- Suporte a instalação (testar "Adicionar à tela inicial"); pode capturar `beforeinstallprompt`.

## Arquitetura sugerida
```
/
├── index.html
├── manifest.json
├── sw.js
├── css/style.css
├── js/
│   ├── app.js          # bootstrap + navegação entre telas
│   ├── store.js        # estado central + persistência + pub/sub (subscribe/emit)
│   ├── money.js        # parse/format centavos ↔ R$
│   ├── views/
│   │   ├── caixa.js
│   │   ├── produtos.js
│   │   └── historico.js
│   └── components/     # render de card, painel de itens, rodapé
└── icons/              # 192, 512, maskable
```
- **Estado central** em `store.js`: um objeto único. Toda mutação passa por funções (`adicionarItem`, `ajustarQuantidade`, `finalizarVenda`, `fecharCaixa`, CRUD de produto) que **persistem e notificam** os subscribers.
- Cada view expõe `render(state)` e re-renderiza ao mudar o estado (padrão simples state→render, sem virtual DOM).
- Navegação por tab bar inferior (Caixa / Produtos / Histórico).

## Extras
- Já popular com alguns **produtos de exemplo** na primeira execução (ex.: 🌽 Milho cozido, 🌭 Cachorro-quente, 🥜 Pé de moleque, 🍷 Quentão, 🍿 Pipoca, 🍎 Maçã do amor) para dá pra testar na hora.
- Sem dados pessoais, sem rede, sem analytics.

## Critérios de aceite
1. Servindo a pasta como estática, o app abre e funciona **offline** após o primeiro load.
2. Tocar repetidamente num produto incrementa a quantidade e o **total no rodapé** atualiza na hora.
3. O painel `−/+` ajusta quantidades e remove itens corretamente.
4. Finalizar calcula o **troco**, grava no histórico, soma no **total do dia** e zera a venda.
5. Recarregar a página **mantém** a venda atual em andamento.
6. CRUD de produtos persiste no `localStorage`.
7. "Fechar caixa" zera histórico e total do dia (com confirmação).
8. `manifest.json` + service worker válidos; o app é **instalável** e passa no básico de PWA.
9. Nenhum cálculo de dinheiro usa float — tudo em centavos.

Comece criando a estrutura de pastas e o app shell, depois `store.js`/`money.js`, em seguida as três telas, e por fim o manifest + service worker. Ao final, deixe instruções de como rodar localmente.