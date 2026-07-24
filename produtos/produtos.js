// =========================================================
// PRODUTOS — CRUD completo consumindo o endpoint /produtos,
// cruzado com /estoque apenas para exibir a disponibilidade
// (propriedade derivada, nunca gravada em /produtos).
//
// Abordagem: os 3 endpoints são simulados por um único backend
// (json-server) servindo db.json com rotas separadas. Ajuste
// API_BASE se o servidor rodar em outro host/porta.
// =========================================================

const API_BASE = "http://localhost:3000";

function calcularStatusProduto(quantidade) {
  if (quantidade === 0) return "Indisponível";
  if (quantidade <= 10) return "Estoque baixo";
  return "Disponível";
}

function statusParaChave(status) {
  if (status === "Disponível") return "good";
  if (status === "Estoque baixo") return "warning";
  return "critical";
}

function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const PRODUTOS_EXEMPLO = [
  { id: "k3f7a9", nome: "Teclado Mecânico RGB", categoria: "Periféricos", preco: 259.9 },
  { id: "p2x8m1", nome: "Mouse Sem Fio", categoria: "Periféricos", preco: 89.9 },
  { id: "q9v4t6", nome: "Monitor 24' Full HD", categoria: "Monitores", preco: 749.0 },
  { id: "z5n2w8", nome: "Headset Gamer", categoria: "Áudio", preco: 199.9 },
  { id: "w7c1n4", nome: "Cadeira Gamer Ergonômica", categoria: "Móveis", preco: 899.9 },
  { id: "y4m8b2", nome: "Webcam Full HD", categoria: "Periféricos", preco: 149.9 },
];

const ESTOQUE_EXEMPLO = [
  { id: "e1r6y3", produtoId: "k3f7a9", quantidade: 35 },
  { id: "e2h9j0", produtoId: "p2x8m1", quantidade: 4 },
  { id: "e3b5l7", produtoId: "q9v4t6", quantidade: 0 },
  { id: "e4d8s2", produtoId: "z5n2w8", quantidade: 22 },
  { id: "e5f2q8", produtoId: "w7c1n4", quantidade: 18 },
  { id: "e6t9x3", produtoId: "y4m8b2", quantidade: 7 },
];

const alertaEstilo = { background: "#10141c", color: "#eef1f6", confirmButtonColor: "#ff7a1a" };
const alertaErro = { background: "#10141c", color: "#eef1f6", confirmButtonColor: "#f0464a" };

let produtos = [];
let estoque = [];
let editandoId = null;

async function buscarJSON(caminho, opcoes) {
  const resposta = await fetch(`${API_BASE}${caminho}`, opcoes);
  if (!resposta.ok) throw new Error(`Falha ao acessar ${caminho}: HTTP ${resposta.status}`);
  if (resposta.status === 204) return null;
  return resposta.json();
}

async function carregarDados() {
  try {
    [produtos, estoque] = await Promise.all([buscarJSON("/produtos"), buscarJSON("/estoque")]);
    document.getElementById("avisoConexao").hidden = true;
  } catch (erro) {
    console.error("Erro de comunicação entre os endpoints da API:", erro);
    document.getElementById("avisoConexao").hidden = false;
    produtos = PRODUTOS_EXEMPLO;
    estoque = ESTOQUE_EXEMPLO;
  }
  renderizar();
}

function produtosComStatus() {
  return produtos.map((produto) => {
    const registro = estoque.find((e) => e.produtoId === produto.id);
    const quantidade = registro ? registro.quantidade : 0;
    return { ...produto, quantidade, status: calcularStatusProduto(quantidade) };
  });
}

function aplicarFiltros(lista) {
  const nome = document.getElementById("buscaNome").value.trim().toLowerCase();
  const categoria = document.getElementById("filtroCategoria").value;
  const status = document.getElementById("filtroStatus").value;

  return lista.filter((p) => {
    if (nome && !p.nome.toLowerCase().includes(nome)) return false;
    if (categoria && p.categoria !== categoria) return false;
    if (status && p.status !== status) return false;
    return true;
  });
}

function renderizar() {
  const lista = aplicarFiltros(produtosComStatus());
  renderizarGrid(lista);
  renderizarTabela(lista);
  document.getElementById("estadoVazio").hidden = lista.length !== 0;
}

function renderizarGrid(lista) {
  const grid = document.getElementById("tagGrid");
  grid.innerHTML = lista
    .map(
      (p) => `
    <article class="cargo-tag">
      <div class="barcode"></div>
      <div class="sku">SKU · ${String(p.id).toUpperCase()}</div>
      <div class="name">${p.nome}</div>
      <div class="cat">${p.categoria}</div>
      <div class="tag-divider"></div>
      <div class="d-flex justify-content-between align-items-center">
        <span class="price">${formatarMoeda(p.preco)}</span>
        <span class="stamp -${statusParaChave(p.status)}">${p.status}</span>
      </div>
      <div class="tag-actions">
        <button class="btn btn-outline-line btn-sm" data-acao="editar" data-id="${p.id}">Editar</button>
        <button class="btn btn-outline-line btn-sm" data-acao="excluir" data-id="${p.id}">Excluir</button>
      </div>
    </article>`
    )
    .join("");
}

function renderizarTabela(lista) {
  const tbody = document.getElementById("tabelaProdutos");
  tbody.innerHTML = lista
    .map(
      (p) => `
    <tr>
      <td>${String(p.id).toUpperCase()}</td>
      <td>${p.nome}</td>
      <td>${p.categoria}</td>
      <td class="num">${formatarMoeda(p.preco)}</td>
      <td>${p.status}</td>
    </tr>`
    )
    .join("");
}

function entrarModoEdicao(produto) {
  editandoId = produto.id;
  document.getElementById("nome").value = produto.nome;
  document.getElementById("categoria").value = produto.categoria;
  document.getElementById("preco").value = produto.preco;
  document.getElementById("status").value = produto.status;
  document.getElementById("tituloFormulario").textContent = "Editar produto";
  document.getElementById("btnSalvarProduto").textContent = "Salvar alterações";
  document.getElementById("btnCancelarEdicao").hidden = false;
  document.getElementById("formProduto").scrollIntoView({ behavior: "smooth", block: "start" });
}

function sairModoEdicao() {
  editandoId = null;
  const form = document.getElementById("formProduto");
  form.reset();
  form.classList.remove("was-validated");
  document.getElementById("status").value = "—";
  document.getElementById("tituloFormulario").textContent = "Novo produto";
  document.getElementById("btnSalvarProduto").textContent = "Salvar produto";
  document.getElementById("btnCancelarEdicao").hidden = true;
}

async function excluirProduto(id) {
  const confirmacao = await Swal.fire({
    ...alertaErro,
    icon: "warning",
    title: "Excluir produto?",
    text: "Essa ação não pode ser desfeita.",
    showCancelButton: true,
    confirmButtonText: "Excluir",
    cancelButtonText: "Cancelar",
  });
  if (!confirmacao.isConfirmed) return;

  try {
    await buscarJSON(`/produtos/${id}`, { method: "DELETE" });
    const registroEstoque = estoque.find((e) => e.produtoId === id);
    if (registroEstoque) {
      // Best-effort: remove também o registro de estoque vinculado.
      await buscarJSON(`/estoque/${registroEstoque.id}`, { method: "DELETE" }).catch(() => {});
    }
    await Swal.fire({ ...alertaEstilo, icon: "success", title: "Produto excluído!" });
    if (editandoId === id) sairModoEdicao();
    await carregarDados();
  } catch (erro) {
    console.error(erro);
    await Swal.fire({ ...alertaErro, icon: "error", title: "Não foi possível excluir", text: "Verifique sua conexão e tente novamente." });
  }
}

document.getElementById("tagGrid").addEventListener("click", (evento) => {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao) return;
  const produto = produtosComStatus().find((p) => String(p.id) === botao.dataset.id);
  if (botao.dataset.acao === "editar") entrarModoEdicao(produto);
  if (botao.dataset.acao === "excluir") excluirProduto(produto.id);
});

document.getElementById("btnCancelarEdicao").addEventListener("click", sairModoEdicao);

["buscaNome", "filtroCategoria", "filtroStatus"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderizar);
});

document.getElementById("formProduto").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const form = evento.target;

  if (!form.checkValidity()) {
    form.classList.add("was-validated");
    return;
  }

  const payload = {
    nome: document.getElementById("nome").value.trim(),
    categoria: document.getElementById("categoria").value,
    preco: parseFloat(document.getElementById("preco").value),
  };

  try {
    if (editandoId) {
      await buscarJSON(`/produtos/${editandoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await buscarJSON("/produtos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    await Swal.fire({ ...alertaEstilo, icon: "success", title: "Produto salvo!", text: "As alterações foram gravadas com sucesso." });
    sairModoEdicao();
    await carregarDados();
  } catch (erro) {
    console.error(erro);
    await Swal.fire({ ...alertaErro, icon: "error", title: "Não foi possível salvar", text: "Verifique sua conexão com o servidor e tente novamente." });
  }
});

carregarDados();
