// =========================================================
// PEDIDOS — CRUD completo do endpoint /pedidos. Um novo pedido
// dá baixa em /estoque para cada item (o que muda o status
// derivado do produto); excluir um pedido, ou cancelá-lo,
// estorna a quantidade de volta para /estoque.
// =========================================================

const API_BASE = "http://localhost:3000";

function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function estaCancelado(status) {
  return status.toLowerCase().includes("cancel");
}

function statusChave(status) {
  if (estaCancelado(status)) return "critical";
  if (status.toLowerCase().includes("pend")) return "warning";
  return "good";
}

const PRODUTOS_EXEMPLO = [
  { id: "k3f7a9", nome: "Teclado Mecânico RGB", preco: 259.9 },
  { id: "p2x8m1", nome: "Mouse Sem Fio", preco: 89.9 },
  { id: "q9v4t6", nome: "Monitor 24' Full HD", preco: 749.0 },
  { id: "z5n2w8", nome: "Headset Gamer", preco: 199.9 },
  { id: "w7c1n4", nome: "Cadeira Gamer Ergonômica", preco: 899.9 },
  { id: "y4m8b2", nome: "Webcam Full HD", preco: 149.9 },
];

const ESTOQUE_EXEMPLO = [
  { id: "e1r6y3", produtoId: "k3f7a9", quantidade: 35 },
  { id: "e2h9j0", produtoId: "p2x8m1", quantidade: 4 },
  { id: "e3b5l7", produtoId: "q9v4t6", quantidade: 0 },
  { id: "e4d8s2", produtoId: "z5n2w8", quantidade: 22 },
  { id: "e5f2q8", produtoId: "w7c1n4", quantidade: 18 },
  { id: "e6t9x3", produtoId: "y4m8b2", quantidade: 7 },
];

const PEDIDOS_EXEMPLO = [
  {
    id: "o1c4g9", cliente: "João Silva", data: "2026-07-22T16:20:00Z",
    itens: [{ produtoId: "k3f7a9", quantidade: 2, precoUnitario: 259.9 }, { produtoId: "z5n2w8", quantidade: 1, precoUnitario: 199.9 }],
    total: 719.7, status: "Concluído",
  },
  {
    id: "o2u7i5", cliente: "Maria Souza", data: "2026-07-23T09:05:00Z",
    itens: [{ produtoId: "p2x8m1", quantidade: 6, precoUnitario: 89.9 }],
    total: 539.4, status: "Pendente",
  },
  {
    id: "o3k0p4", cliente: "Carlos Pereira", data: "2026-07-23T11:40:00Z",
    itens: [{ produtoId: "q9v4t6", quantidade: 3, precoUnitario: 749.0 }],
    total: 2247.0, status: "Cancelado - sem estoque",
  },
  {
    id: "o4a6h1", cliente: "Ana Lima", data: "2026-07-24T10:00:00Z",
    itens: [{ produtoId: "w7c1n4", quantidade: 1, precoUnitario: 899.9 }],
    total: 899.9, status: "Concluído",
  },
];

const alertaEstilo = { background: "#10141c", color: "#eef1f6", confirmButtonColor: "#ff7a1a" };
const alertaErro = { background: "#10141c", color: "#eef1f6", confirmButtonColor: "#f0464a" };

let produtos = [];
let estoque = [];
let pedidos = [];
let editandoId = null;

async function buscarJSON(caminho, opcoes) {
  const resposta = await fetch(`${API_BASE}${caminho}`, opcoes);
  if (!resposta.ok) throw new Error(`Falha ao acessar ${caminho}: HTTP ${resposta.status}`);
  if (resposta.status === 204) return null;
  return resposta.json();
}

async function carregarDados() {
  try {
    [produtos, estoque, pedidos] = await Promise.all([
      buscarJSON("/produtos"),
      buscarJSON("/estoque"),
      buscarJSON("/pedidos"),
    ]);
    document.getElementById("avisoConexao").hidden = true;
  } catch (erro) {
    console.error("Erro de comunicação entre os endpoints da API:", erro);
    document.getElementById("avisoConexao").hidden = false;
    produtos = PRODUTOS_EXEMPLO;
    estoque = ESTOQUE_EXEMPLO;
    pedidos = PEDIDOS_EXEMPLO;
  }
  renderizarLista();
  if (!editandoId) reiniciarItens();
}

// ---------- Linhas de item do formulário ----------

function opcoesProdutos() {
  return `<option value="">Selecione...</option>${produtos.map((p) => `<option value="${p.id}">${p.nome}</option>`).join("")}`;
}

function criarLinhaItem() {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><select class="form-select form-select-sm item-produto">${opcoesProdutos()}</select></td>
    <td class="num"><input type="number" class="form-control form-control-sm item-qtd" min="1" value="1" style="width:70px; margin-left:auto;"></td>
    <td class="num item-preco">${formatarMoeda(0)}</td>
    <td class="num item-subtotal">${formatarMoeda(0)}</td>
    <td><button type="button" class="btn btn-outline-line btn-sm" data-acao="remover-item">Remover</button></td>`;
  document.getElementById("itensPedido").appendChild(tr);
}

function reiniciarItens() {
  document.getElementById("itensPedido").innerHTML = "";
  criarLinhaItem();
  atualizarTotal();
}

function atualizarLinhaItem(tr) {
  const produtoId = tr.querySelector(".item-produto").value;
  const produto = produtos.find((p) => p.id === produtoId);
  const preco = produto ? produto.preco : 0;
  const qtd = parseInt(tr.querySelector(".item-qtd").value, 10) || 0;
  tr.querySelector(".item-preco").textContent = formatarMoeda(preco);
  tr.querySelector(".item-subtotal").textContent = formatarMoeda(preco * qtd);
  atualizarTotal();
}

function atualizarTotal() {
  const total = [...document.querySelectorAll("#itensPedido tr")].reduce((soma, tr) => {
    const produtoId = tr.querySelector(".item-produto").value;
    const produto = produtos.find((p) => p.id === produtoId);
    const qtd = parseInt(tr.querySelector(".item-qtd").value, 10) || 0;
    return soma + (produto ? produto.preco * qtd : 0);
  }, 0);
  document.getElementById("totalPedido").textContent = formatarMoeda(total);
}

document.getElementById("itensPedido").addEventListener("input", (evento) => {
  const tr = evento.target.closest("tr");
  if (tr) atualizarLinhaItem(tr);
});

document.getElementById("itensPedido").addEventListener("click", (evento) => {
  const botao = evento.target.closest('button[data-acao="remover-item"]');
  if (!botao) return;
  botao.closest("tr").remove();
  atualizarTotal();
});

document.getElementById("btnAdicionarItem").addEventListener("click", criarLinhaItem);

// ---------- Estoque: baixa e estorno ----------

async function baixarEstoque(quantidadesPorProduto) {
  for (const [produtoId, quantidade] of Object.entries(quantidadesPorProduto)) {
    const registro = estoque.find((e) => e.produtoId === produtoId);
    if (!registro) continue;
    const novaQuantidade = Math.max(0, registro.quantidade - quantidade);
    await buscarJSON(`/estoque/${registro.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantidade: novaQuantidade, atualizadoEm: new Date().toISOString() }),
    });
  }
}

async function estornarEstoque(itens) {
  for (const item of itens) {
    const registro = estoque.find((e) => e.produtoId === item.produtoId);
    if (!registro) continue;
    const novaQuantidade = registro.quantidade + item.quantidade;
    await buscarJSON(`/estoque/${registro.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantidade: novaQuantidade, atualizadoEm: new Date().toISOString() }),
    });
  }
}

// ---------- Formulário: criar / editar ----------

function entrarModoEdicao(id) {
  const pedido = pedidos.find((p) => String(p.id) === id);
  editandoId = pedido.id;
  document.getElementById("cliente").value = pedido.cliente;
  document.getElementById("data").value = pedido.data.slice(0, 10);
  document.getElementById("statusPedido").value = pedido.status;
  document.getElementById("tituloFormulario").textContent = "Editar pedido";
  document.getElementById("btnSalvarPedido").textContent = "Salvar alterações";
  document.getElementById("btnCancelarEdicao").hidden = false;
  document.getElementById("blocoItens").hidden = true;
  document.getElementById("avisoItensImutaveis").hidden = false;
  document.getElementById("formPedido").scrollIntoView({ behavior: "smooth", block: "start" });
}

function sairModoEdicao() {
  editandoId = null;
  const form = document.getElementById("formPedido");
  form.reset();
  form.classList.remove("was-validated");
  document.getElementById("data").value = new Date().toISOString().slice(0, 10);
  document.getElementById("tituloFormulario").textContent = "Novo pedido";
  document.getElementById("btnSalvarPedido").textContent = "Salvar pedido";
  document.getElementById("btnCancelarEdicao").hidden = true;
  document.getElementById("blocoItens").hidden = false;
  document.getElementById("avisoItensImutaveis").hidden = true;
  reiniciarItens();
}

document.getElementById("btnCancelarEdicao").addEventListener("click", sairModoEdicao);

async function salvarEdicao(cliente, dataISO, status) {
  const pedidoAtual = pedidos.find((p) => p.id === editandoId);
  try {
    await buscarJSON(`/pedidos/${editandoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cliente, data: dataISO, status }),
    });

    if (!estaCancelado(pedidoAtual.status) && estaCancelado(status)) {
      await estornarEstoque(pedidoAtual.itens);
    }

    await Swal.fire({ ...alertaEstilo, icon: "success", title: "Pedido atualizado!" });
    sairModoEdicao();
    await carregarDados();
  } catch (erro) {
    console.error(erro);
    await Swal.fire({ ...alertaErro, icon: "error", title: "Não foi possível salvar", text: "Verifique sua conexão com o servidor e tente novamente." });
  }
}

async function salvarNovoPedido(cliente, dataISO, status) {
  const linhas = [...document.querySelectorAll("#itensPedido tr")];
  const itens = linhas
    .map((tr) => ({
      produtoId: tr.querySelector(".item-produto").value,
      quantidade: parseInt(tr.querySelector(".item-qtd").value, 10) || 0,
    }))
    .filter((i) => i.produtoId && i.quantidade > 0);

  if (itens.length === 0) {
    await Swal.fire({ ...alertaErro, icon: "error", title: "Adicione ao menos um item", text: "Selecione um produto e uma quantidade antes de salvar." });
    return;
  }

  const quantidadesPorProduto = {};
  itens.forEach((i) => {
    quantidadesPorProduto[i.produtoId] = (quantidadesPorProduto[i.produtoId] || 0) + i.quantidade;
  });

  const precisaReservarEstoque = !estaCancelado(status);

  if (precisaReservarEstoque) {
    for (const [produtoId, quantidade] of Object.entries(quantidadesPorProduto)) {
      const registro = estoque.find((e) => e.produtoId === produtoId);
      const disponivel = registro ? registro.quantidade : 0;
      if (quantidade > disponivel) {
        const produto = produtos.find((p) => p.id === produtoId);
        await Swal.fire({
          ...alertaErro,
          icon: "error",
          title: "Estoque insuficiente",
          text: `Só há ${disponivel} unidade(s) de "${produto ? produto.nome : produtoId}" disponível(is).`,
        });
        return;
      }
    }
  }

  const itensComPreco = itens.map((i) => {
    const produto = produtos.find((p) => p.id === i.produtoId);
    return { produtoId: i.produtoId, quantidade: i.quantidade, precoUnitario: produto.preco };
  });
  const total = itensComPreco.reduce((soma, i) => soma + i.precoUnitario * i.quantidade, 0);

  try {
    await buscarJSON("/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cliente, data: dataISO, itens: itensComPreco, total, status }),
    });

    if (precisaReservarEstoque) await baixarEstoque(quantidadesPorProduto);

    await Swal.fire({ ...alertaEstilo, icon: "success", title: "Pedido registrado!", text: "Estoque dos produtos atualizado." });
    sairModoEdicao();
    await carregarDados();
  } catch (erro) {
    console.error(erro);
    await Swal.fire({ ...alertaErro, icon: "error", title: "Não foi possível salvar", text: "Verifique sua conexão com o servidor e tente novamente." });
  }
}

document.getElementById("formPedido").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const form = evento.target;
  if (!form.checkValidity()) {
    form.classList.add("was-validated");
    return;
  }

  const cliente = document.getElementById("cliente").value.trim();
  const dataISO = `${document.getElementById("data").value}T12:00:00.000Z`;
  const status = document.getElementById("statusPedido").value;

  if (editandoId) await salvarEdicao(cliente, dataISO, status);
  else await salvarNovoPedido(cliente, dataISO, status);
});

// ---------- Excluir ----------

async function excluirPedido(id) {
  const pedido = pedidos.find((p) => String(p.id) === id);
  const confirmacao = await Swal.fire({
    ...alertaErro,
    icon: "warning",
    title: "Excluir pedido?",
    text: "Essa ação não pode ser desfeita.",
    showCancelButton: true,
    confirmButtonText: "Excluir",
    cancelButtonText: "Cancelar",
  });
  if (!confirmacao.isConfirmed) return;

  try {
    await buscarJSON(`/pedidos/${pedido.id}`, { method: "DELETE" });
    if (!estaCancelado(pedido.status)) await estornarEstoque(pedido.itens);
    await Swal.fire({ ...alertaEstilo, icon: "success", title: "Pedido excluído!" });
    if (editandoId === pedido.id) sairModoEdicao();
    await carregarDados();
  } catch (erro) {
    console.error(erro);
    await Swal.fire({ ...alertaErro, icon: "error", title: "Não foi possível excluir", text: "Verifique sua conexão e tente novamente." });
  }
}

// ---------- Listagem (linha de expedição) ----------

function trackingHTML(status) {
  const chave = statusChave(status);
  if (chave === "critical") {
    return `<div class="tracking -cancelled">
      <div class="step -done"><div class="node"></div><div class="lbl">Recebido</div></div>
      <div class="step -halted"><div class="node"></div><div class="lbl">Sem estoque</div></div>
      <div class="step"><div class="node"></div><div class="lbl">Cancelado</div></div>
    </div>`;
  }
  if (chave === "warning") {
    return `<div class="tracking">
      <div class="step -done"><div class="node"></div><div class="lbl">Recebido</div></div>
      <div class="step -current"><div class="node"></div><div class="lbl">Separação</div></div>
      <div class="step"><div class="node"></div><div class="lbl">Concluído</div></div>
    </div>`;
  }
  return `<div class="tracking">
      <div class="step -done"><div class="node"></div><div class="lbl">Recebido</div></div>
      <div class="step -done"><div class="node"></div><div class="lbl">Separação</div></div>
      <div class="step -done"><div class="node"></div><div class="lbl">Concluído</div></div>
    </div>`;
}

function resumoItens(itens) {
  return itens
    .map((i) => {
      const produto = produtos.find((p) => p.id === i.produtoId);
      return `${produto ? produto.nome : "Produto removido"} x${i.quantidade}`;
    })
    .join(" · ");
}

function filtrarPedidos() {
  const nome = document.getElementById("buscaCliente").value.trim().toLowerCase();
  const statusFiltro = document.getElementById("filtroStatus").value;

  return pedidos
    .filter((p) => {
      if (nome && !p.cliente.toLowerCase().includes(nome)) return false;
      if (statusFiltro) {
        const chave = statusChave(p.status);
        const chaveFiltro = { Pendente: "warning", Concluído: "good", Cancelado: "critical" }[statusFiltro];
        if (chave !== chaveFiltro) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.data) - new Date(a.data));
}

function renderizarLista() {
  const lista = filtrarPedidos();
  const container = document.getElementById("waybillList");

  container.innerHTML = lista
    .map(
      (p) => `
    <article class="waybill">
      <div class="strip"></div>
      <div class="waybill-head">
        <div>
          <div class="code">GUIA · ${String(p.id).toUpperCase()}</div>
          <div class="customer">${p.cliente}</div>
        </div>
        <div class="date">${new Date(p.data).toLocaleDateString("pt-BR")}</div>
        <div class="total">${formatarMoeda(p.total)}</div>
      </div>
      <div class="waybill-body">
        <p class="field-hint mb-0">${resumoItens(p.itens)}</p>
        ${trackingHTML(p.status)}
        <div class="waybill-actions">
          <button class="btn btn-outline-line" data-acao="editar" data-id="${p.id}">Editar</button>
          <button class="btn btn-outline-line" data-acao="excluir" data-id="${p.id}">Excluir</button>
        </div>
      </div>
    </article>`
    )
    .join("");

  document.getElementById("estadoVazio").hidden = lista.length !== 0;
}

document.getElementById("waybillList").addEventListener("click", (evento) => {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao) return;
  if (botao.dataset.acao === "editar") entrarModoEdicao(botao.dataset.id);
  if (botao.dataset.acao === "excluir") excluirPedido(botao.dataset.id);
});

["buscaCliente", "filtroStatus"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderizarLista);
});

document.getElementById("data").value = new Date().toISOString().slice(0, 10);
carregarDados();
