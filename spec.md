# Caixa Festa Junina — Especificação do Projeto

PWA em **Vanilla JS** (sem framework, sem build obrigatório) para servir de caixa rápido em festa junina: cadastra-se produtos, toca-se neles para somar, e o total aparece fixo no rodapé.

---

## 1. Objetivo

Permitir que uma pessoa no caixa registre uma venda **rapidamente, com poucos toques e offline**, tocando em cards de produtos. Cada toque soma o valor; tocar de novo no mesmo produto incrementa a quantidade. O total acumula no rodapé. Ao finalizar, zera para o próximo cliente.

**Cenário de uso real:** celular na mão, dedos rápidos, possivelmente sem Wi-Fi/4G bom, sob sol/luz baixa. Por isso: botões grandes, alto contraste, tudo local.

---

## 2. Funcionalidades

### Essenciais (MVP)
- **Cadastro de produtos (CRUD):** nome + valor. Persistido em `localStorage`.
- **Tela de caixa:** grade de cards tocáveis. Cada card mostra nome e valor.
- **Tocar = +1:** cada toque adiciona uma unidade do produto à venda atual.
- **Toques repetidos somam:** badge de quantidade aparece no card (ex.: "×3").
- **Total fixo no rodapé:** atualiza em tempo real, sempre visível (sticky).
- **Finalizar venda:** confirma, (opcionalmente registra) e zera a venda atual.
- **Decrementar/corrigir:** forma de tirar um item adicionado por engano.

### Recomendadas (decidir abaixo)
- **Calculadora de troco:** input "valor recebido" → mostra troco. Muito útil no caixa.
- **Total do dia:** soma acumulada de todas as vendas finalizadas (o "caixa" de verdade).
- **Histórico de vendas:** lista das vendas do dia com horário e valor.
- **Emoji/ícone por produto:** identificação visual rápida (🌽 milho, 🌭 cachorro-quente).
- **Categorias:** Comidas / Bebidas / Brincadeiras, com filtro por aba.

---

## 3. Telas

1. **Caixa (principal)**
   - Grade de produtos (cards grandes, tocáveis).
   - Badge de quantidade no card quando houver itens na venda.
   - Rodapé sticky: **Total** + botão **Finalizar** + acesso rápido pra limpar.
2. **Produtos (cadastro)**
   - Lista de produtos com editar/excluir.
   - Formulário: nome, valor (e emoji/categoria se entrarem no escopo).
3. **(Opcional) Histórico / Relatório do dia**
   - Vendas finalizadas, total do dia, botão "fechar caixa" (zera o dia).

Navegação simples entre telas (tab bar inferior ou menu).

---

## 4. Modelo de dados

> **Decisão técnica importante:** armazenar valores em **centavos (inteiro)**, não em float. Evita os clássicos erros de `0.1 + 0.2`. Formata pra `R$` só na exibição.

```js
Produto = {
  id: string,        // uuid/crypto.randomUUID()
  nome: string,
  valorCentavos: number,   // ex.: 750 = R$ 7,50
  emoji?: string,
  categoria?: string,
  ativo: boolean
}

ItemVenda = {
  produtoId: string,
  quantidade: number
}

Venda = {
  id: string,
  itens: ItemVenda[],
  totalCentavos: number,
  recebidoCentavos?: number,
  trocoCentavos?: number,
  timestamp: number
}
```

**Persistência (`localStorage`):**
- `cfj.produtos` → `Produto[]`
- `cfj.vendaAtual` → `Venda` em andamento (sobrevive a reload — crítico!)
- `cfj.historico` → `Venda[]` finalizadas (se o histórico entrar no escopo)

---

## 5. Arquitetura (Vanilla JS)

Sem framework, mas com organização. Estado central simples + função de render — padrão "state → render" sem virtual DOM.

```
/
├── index.html
├── manifest.json
├── sw.js                  # service worker (offline)
├── /css
│   └── style.css
├── /js
│   ├── app.js             # bootstrap, roteamento de telas
│   ├── store.js           # estado + persistência localStorage + pub/sub
│   ├── money.js           # parse/format centavos ↔ R$
│   ├── /views
│   │   ├── caixa.js
│   │   ├── produtos.js
│   │   └── historico.js   # opcional
│   └── /components        # render de cards, rodapé, etc.
└── /icons                 # ícones PWA (192, 512, maskable)
```

- **Estado:** um objeto único em `store.js`. Mutações passam por funções (`adicionarItem`, `removerItem`, `finalizarVenda`) que persistem e notificam (`subscribe`/`emit`).
- **Render:** cada view tem `render(state)`; ao mudar o estado, re-renderiza só o necessário.
- **Sem build step:** ES Modules nativos (`<script type="module">`). Roda servindo a pasta estática. (Se quiser bundle/minify depois, é opcional.)

---

## 6. Requisitos PWA

- **`manifest.json`:** `name`, `short_name`, `display: standalone`, `start_url`, `theme_color`/`background_color` (paleta junina: verde/amarelo/vermelho), ícones 192/512 + maskable.
- **Service Worker (`sw.js`):** **cache-first / app shell**. Faz cache de HTML/CSS/JS/ícones no `install`, serve do cache offline. Versionar o cache pra atualizar.
- **Offline-first:** o app inteiro funciona sem rede — todos os dados são locais.
- **Instalável:** "Adicionar à tela inicial" funcional; testar prompt `beforeinstallprompt`.
- **Mobile-first / acessível ao toque:** alvos de toque ≥ 48px, alto contraste, fonte grande no total.

---

## 7. Detalhes de UX importantes

- **Feedback ao tocar:** micro-animação/vibração curta (`navigator.vibrate`) confirma o registro — evita toque duplicado por dúvida.
- **Total sempre visível:** rodapé sticky, número grande.
- **Confirmar finalização:** evitar zerar venda sem querer.
- **Resistente a reload:** venda atual persiste; se o celular travar/recarregar, não perde o cliente atual.

---

## 8. Fora de escopo (por enquanto)

- Backend / sincronização entre dispositivos.
- Login/usuários.
- Impressão de cupom / integração fiscal.
- Múltiplos caixas simultâneos compartilhando dados.

---

## 9. Decisões fechadas (escopo do MVP)

1. **Decrementar/corrigir:** painel de itens da venda atual com botões `−/+` por item (tocar no card soma; o painel permite ajustar/remover).
2. **Histórico + total do dia:** **incluídos.** Vendas finalizadas ficam no histórico do dia, com total acumulado e botão **"Fechar caixa"** (zera o dia).
3. **Calculadora de troco:** **incluída.** Input de valor recebido → exibe o troco.
4. **Organização:** **lista única** de produtos (sem categorias por enquanto).
5. **Emoji por produto:** **opcional** no cadastro, exibido no card.
6. **Valores em centavos (inteiro):** **confirmado.**

---

*Escopo fechado. Prompt do Claude Code gerado em `prompt-claude-code-caixa-festa-junina.md`.*