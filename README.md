# Depósito Central — Sistema Integrado de 3 Endpoints com Dashboard e CRUD

Sistema de gestão de **Produtos**, **Estoque** e **Pedidos** para um centro de distribuição, com dashboard consolidado e CRUD completo nos três recursos.

## Como rodar

Os 3 endpoints são **simulados por um único backend** ([json-server](https://github.com/typicode/json-server)) servindo `db.json`, com rotas separadas por recurso — não são 3 serviços/processos distintos.

```bash
npx json-server db.json --port 3000
```

Isso expõe `http://localhost:3000/produtos`, `/estoque` e `/pedidos` (GET/POST/PATCH/DELETE). Depois, abra `index.html` (ou qualquer página em `dashboard/`, `produtos/`, `estoque/`, `pedidos/`) num navegador ou live server.

Cada página aponta para o backend através da constante `API_BASE` no topo do seu arquivo `.js` — ajuste se o servidor rodar em outra porta/host.

## Estrutura

```
dashboard/   dashboard.html + dashboard.css + dashboard.js
produtos/    produtos.html  + produtos.css  + produtos.js
estoque/     estoque.html   + estoque.css   + estoque.js
pedidos/     pedidos.html   + pedidos.css   + pedidos.js
db.json      persistência (arquivo JSON servido pelo json-server)
```

Cada página é independente (seu próprio CSS e JS); não há build step.

## Propriedade derivada — onde e como é recalculada

O campo de disponibilidade do produto **não existe como dado gravado** em `produtos` — ele é sempre calculado a partir da quantidade do registro correspondente em `estoque`, nunca editável pelo usuário.

Regra (implementada de forma idêntica em `calcularStatusProduto()` em `produtos/produtos.js`, `estoque/estoque.js` e `dashboard/dashboard.js`):

```js
function calcularStatusProduto(quantidade) {
  if (quantidade === 0) return "Indisponível";
  if (quantidade <= 10) return "Estoque baixo";
  return "Disponível";
}
```

O recálculo acontece a cada carregamento/consulta (não em tempo real entre abas), nos seguintes momentos:

- **`produtos/produtos.js`**: ao listar produtos, cada um é cruzado com seu registro de `estoque` (por `produtoId`) e o status é derivado antes de renderizar o carimbo. O input de disponibilidade no formulário fica `disabled`, portanto nunca é enviado ao salvar.
- **`estoque/estoque.js`**: ao salvar uma quantidade, o medidor e o carimbo de status daquele produto são recalculados imediatamente na própria página.
- **`pedidos/pedidos.js`**: ao confirmar um novo pedido, a quantidade de cada produto envolvido é decrementada em `estoque` (dando baixa) — o que muda o status calculado do produto no próximo carregamento de `produtos/`. Ao excluir um pedido (ou cancelá-lo), a quantidade é estornada (devolvida ao estoque).
- **`dashboard/dashboard.js`**: cruza `produtos` + `estoque` para os indicadores e gráficos consolidados, usando a mesma função.

## Persistência

Arquivo JSON (`db.json`) servido via json-server — escolhido por ser simples de rodar localmente sem infraestrutura de banco de dados, mantendo uma API REST real (não mock em memória) para exercitar `fetch`, tratamento de erro de rede e as 3 rotas separadas.

## Tratamento de erros de comunicação

Toda chamada de rede passa por `try/catch`. Se a API não responder (servidor fora do ar, CORS, offline etc.), cada página:

1. Exibe um aviso visível e não-técnico ("Não conseguimos falar com o servidor agora...").
2. Continua funcional exibindo um conjunto de dados de exemplo, em vez de quebrar a tela.

## CRUD implementado

Create, listar, editar e excluir estão implementados nos três recursos (Produtos, Estoque e Pedidos) — não apenas no mínimo de um exigido pelo enunciado — com:

- Validação de campos obrigatórios (HTML5 + classes de validação visual).
- Feedback visual de sucesso/erro (SweetAlert2) em toda operação de escrita.
- Busca e filtro client-side nas 3 listagens.
