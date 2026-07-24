// =========================================================
// ESTOQUE — CRUD completo do endpoint /estoque. Cada registro
// é vinculado a um produto (produtoId) e é a fonte de verdade
// da propriedade derivada calculada em /produtos: alterar a
// quantidade aqui é o que muda a disponibilidade exibida lá.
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

function formatarData(iso) {
  if (!iso) return "sem registro";
  return new Date(iso).toLocaleDateString("pt-BR");
}

const PRODUTOS_EXEMPLO = [
  { id: "k3f7a9", nome: "Teclado Mecânico RGB" },
  { id: "p2x8m1", nome: "Mouse Sem Fio" },
  { id: "q9v4t6", nome: "Monitor 24' Full HD" },
  { id: "z5n2w8", nome: "Headset Gamer" },
  { id: "w7c1n4", nome: "Cadeira Gamer Ergonômica" },
  { id: "y4m8b2", nome: "Webcam Full HD" },
];

const ESTOQUE_EXEMPLO = [
  { id: "e1r6y3", produtoId: "k3f7a9", quantidade: 35, atualizadoEm: "2026-07-20T10:15:00Z" },
  { id: "e2h9j0", produtoId: "p2x8m1", quantidade: 4, atualizadoEm: "2026-07-21T09:30:00Z" },
  { id: "e3b5l7", produtoId: "q9v4t6", quantidade: 0, atualizadoEm: "2026-07-22T14:45:00Z" },
  { id: "e4d8s2", produtoId: "z5n2w8", quantidade: 22, atualizadoEm: "2026-07-19T08:00:00Z" },
  { id: "e5f2q8", produtoId: "w7c1n4", quantidade: 18, atualizadoEm: "2026-07-18T13:20:00Z" },
  { id: "e6t9x3", produtoId: "y4m8b2", quantidade: 7, atualizadoEm: "2026-07-23T15:50:00Z" },
];

const alertaEstilo = { background: "#10141c", color: "#eef1f6", confirmButtonColor: "#ff7a1a" };
const alertaErro = { background: "#10141c", color: "#eef1f6", confirmButtonColor: "#f0464a" };

let produtos = [];
let estoque = [];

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
  popularSelectProdutos();
  renderizar();
}

function popularSelectProdutos() {
  const select = document.getElementById("produto");
  const selecionado = select.value;
  select.innerHTML =
    `<option value="">Selecione...</option>` +
    produtos.map((p) => `<option value="${p.id}">${p.nome}</option>`).join("");
  select.value = selecionado;
}

function estoqueComProduto() {
  return produtos.map((produto) => {
    const registro = estoque.find((e) => e.produtoId === produto.id);
    const quantidade = registro ? registro.quantidade : 0;
    return {
      produtoId: produto.id,
      registroId: registro ? registro.id : null,
      nome: produto.nome,
      quantidade,
      atualizadoEm: registro ? registro.atualizadoEm : null,
      status: calcularStatusProduto(quantidade),
    };
  });
}

function aplicarFiltros(lista) {
  const nome = document.getElementById("buscaNome").value.trim().toLowerCase();
  const status = document.getElementById("filtroStatus").value;
  return lista.filter((item) => {
    if (nome && !item.nome.toLowerCase().includes(nome)) return false;
    if (status && item.status !== status) return false;
    return true;
  });
}

function renderizar() {
  const lista = aplicarFiltros(estoqueComProduto());
  const escalaMax = Math.max(40, ...lista.map((i) => i.quantidade)) * 1.1;
  const criticoFim = (0.5 / escalaMax) * 100;
  const avisoFim = (10.5 / escalaMax) * 100;

  const container = document.getElementById("shelfList");
  container.innerHTML = lista
    .map((item) => {
      const largura = Math.min((item.quantidade / escalaMax) * 100, 100);
      return `
      <div class="shelf">
        <div class="info">
          <div class="name">${item.nome}</div>
          <div class="updated">Atualizado ${formatarData(item.atualizadoEm)}</div>
        </div>
        <div>
          <div class="gauge">
            <span class="zone z-critical" style="left:0; width:${criticoFim}%;"></span>
            <span class="zone z-warning" style="left:${criticoFim}%; width:${avisoFim - criticoFim}%;"></span>
            <span class="zone z-good" style="left:${avisoFim}%; right:0;"></span>
            <span class="fill -${statusParaChave(item.status)}" style="width:${largura}%;"></span>
            <span class="qty-label">${item.quantidade} un.</span>
          </div>
          <div class="gauge-ticks"><span>0</span><span>10</span><span>${Math.round(escalaMax)}+</span></div>
        </div>
        <div class="actions">
          <button class="btn btn-outline-line btn-sm" data-acao="editar" data-produto-id="${item.produtoId}">Editar</button>
          <button class="btn btn-outline-line btn-sm" data-acao="excluir" data-produto-id="${item.produtoId}">Excluir</button>
        </div>
      </div>`;
    })
    .join("");

  document.getElementById("estadoVazio").hidden = lista.length !== 0;
}

function editarRegistro(produtoId) {
  const item = estoqueComProduto().find((i) => i.produtoId === produtoId);
  document.getElementById("produto").value = item.produtoId;
  document.getElementById("quantidade").value = item.quantidade;
  document.getElementById("formEstoque").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function excluirRegistro(produtoId) {
  const item = estoqueComProduto().find((i) => i.produtoId === produtoId);
  if (!item.registroId) {
    await Swal.fire({ ...alertaEstilo, icon: "info", title: "Nada para excluir", text: "Esse produto ainda não tem um registro de estoque." });
    return;
  }

  const confirmacao = await Swal.fire({
    ...alertaErro,
    icon: "warning",
    title: "Excluir registro de estoque?",
    text: `O produto "${item.nome}" ficará com disponibilidade zerada.`,
    showCancelButton: true,
    confirmButtonText: "Excluir",
    cancelButtonText: "Cancelar",
  });
  if (!confirmacao.isConfirmed) return;

  try {
    await buscarJSON(`/estoque/${item.registroId}`, { method: "DELETE" });
    await Swal.fire({ ...alertaEstilo, icon: "success", title: "Registro excluído!" });
    await carregarDados();
  } catch (erro) {
    console.error(erro);
    await Swal.fire({ ...alertaErro, icon: "error", title: "Não foi possível excluir", text: "Verifique sua conexão e tente novamente." });
  }
}

document.getElementById("shelfList").addEventListener("click", (evento) => {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao) return;
  if (botao.dataset.acao === "editar") editarRegistro(botao.dataset.produtoId);
  if (botao.dataset.acao === "excluir") excluirRegistro(botao.dataset.produtoId);
});

["buscaNome", "filtroStatus"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderizar);
});

document.getElementById("formEstoque").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const form = evento.target;

  if (!form.checkValidity()) {
    form.classList.add("was-validated");
    return;
  }

  const produtoId = document.getElementById("produto").value;
  const quantidade = parseInt(document.getElementById("quantidade").value, 10);
  const registroExistente = estoque.find((e) => e.produtoId === produtoId);

  try {
    if (registroExistente) {
      await buscarJSON(`/estoque/${registroExistente.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantidade, atualizadoEm: new Date().toISOString() }),
      });
    } else {
      await buscarJSON("/estoque", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ produtoId, quantidade, atualizadoEm: new Date().toISOString() }),
      });
    }
    await Swal.fire({ ...alertaEstilo, icon: "success", title: "Estoque atualizado!", text: "A disponibilidade do produto foi recalculada." });
    form.reset();
    form.classList.remove("was-validated");
    await carregarDados();
  } catch (erro) {
    console.error(erro);
    await Swal.fire({ ...alertaErro, icon: "error", title: "Não foi possível salvar", text: "Verifique sua conexão com o servidor e tente novamente." });
  }
});

carregarDados();
