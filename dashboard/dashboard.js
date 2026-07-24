// =========================================================
// DASHBOARD — carrega os 3 endpoints (Produtos, Estoque e
// Pedidos), cruza os dados e preenche indicadores, gráficos
// e a lista de últimos pedidos.
//
// Abordagem adotada: os 3 endpoints são simulados por um único
// backend (json-server) servindo db.json com rotas separadas
// /produtos, /estoque e /pedidos. Ajuste API_BASE abaixo para
// a URL onde ele estiver rodando (ex.: "npx json-server db.json").
// =========================================================

const API_BASE = "http://localhost:3000";

// ---------------------------------------------------------
// Regra de propriedade derivada (requisito central do enunciado):
// o status do produto NUNCA é lido de "produtos" — ele é sempre
// recalculado aqui, a partir da quantidade vinculada em "estoque".
// ---------------------------------------------------------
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

function pedidoGeraFaturamento(status) {
  return !status.toLowerCase().includes("cancel");
}

function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarDataCurta(isoDate) {
  const d = new Date(isoDate);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

// ---------------------------------------------------------
// Dados de exemplo — usados apenas se o servidor não responder,
// para que o painel continue utilizável (tratamento de erro de
// comunicação entre endpoints exigido no enunciado).
// ---------------------------------------------------------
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

const PEDIDOS_EXEMPLO = [
  {
    id: "o1c4g9", cliente: "João Silva", data: "2026-07-22T16:20:00Z",
    itens: [{ produtoId: "k3f7a9", quantidade: 2 }, { produtoId: "z5n2w8", quantidade: 1 }],
    total: 719.7, status: "Concluído",
  },
  {
    id: "o2u7i5", cliente: "Maria Souza", data: "2026-07-23T09:05:00Z",
    itens: [{ produtoId: "p2x8m1", quantidade: 6 }],
    total: 539.4, status: "Pendente",
  },
  {
    id: "o3k0p4", cliente: "Carlos Pereira", data: "2026-07-23T11:40:00Z",
    itens: [{ produtoId: "q9v4t6", quantidade: 3 }],
    total: 2247.0, status: "Cancelado - sem estoque",
  },
  {
    id: "o4a6h1", cliente: "Ana Lima", data: "2026-07-24T10:00:00Z",
    itens: [{ produtoId: "w7c1n4", quantidade: 1 }],
    total: 899.9, status: "Concluído",
  },
];

async function buscarJSON(caminho) {
  const resposta = await fetch(`${API_BASE}${caminho}`);
  if (!resposta.ok) throw new Error(`Falha ao acessar ${caminho}: HTTP ${resposta.status}`);
  return resposta.json();
}

async function carregarDados() {
  try {
    const [produtos, estoque, pedidos] = await Promise.all([
      buscarJSON("/produtos"),
      buscarJSON("/estoque"),
      buscarJSON("/pedidos"),
    ]);
    montarPainel(produtos, estoque, pedidos);
  } catch (erro) {
    console.error("Erro de comunicação entre os endpoints da API:", erro);
    document.getElementById("avisoConexao").hidden = false;
    montarPainel(PRODUTOS_EXEMPLO, ESTOQUE_EXEMPLO, PEDIDOS_EXEMPLO);
  }
}

function montarPainel(produtos, estoque, pedidos) {
  // Cruza Produtos + Estoque para obter, de cada produto, a
  // quantidade disponível e o status derivado dela.
  const produtosComStatus = produtos.map((produto) => {
    const registroEstoque = estoque.find((e) => e.produtoId === produto.id);
    const quantidade = registroEstoque ? registroEstoque.quantidade : 0;
    return { ...produto, quantidade, status: calcularStatusProduto(quantidade) };
  });

  const hoje = new Date();
  const pedidosDoMes = pedidos.filter((p) => {
    const data = new Date(p.data);
    return data.getMonth() === hoje.getMonth() && data.getFullYear() === hoje.getFullYear();
  });

  const faturamentoEstimado = pedidos
    .filter((p) => pedidoGeraFaturamento(p.status))
    .reduce((soma, p) => soma + p.total, 0);

  const contagemStatus = { good: 0, warning: 0, critical: 0 };
  produtosComStatus.forEach((p) => contagemStatus[statusParaChave(p.status)]++);
  const precisamAtencao = contagemStatus.warning + contagemStatus.critical;

  atualizarIndicadores({
    totalProdutos: produtos.length,
    pedidosNoMes: pedidosDoMes.length,
    faturamentoEstimado,
    precisamAtencao,
  });

  atualizarTicker(produtosComStatus, pedidosDoMes.length, faturamentoEstimado);
  renderizarGraficoStatus(contagemStatus);
  renderizarGraficoEstoque(produtosComStatus);
  renderizarUltimosPedidos(pedidos, produtos);
}

function atualizarIndicadores({ totalProdutos, pedidosNoMes, faturamentoEstimado, precisamAtencao }) {
  document.getElementById("kpiProdutos").textContent = String(totalProdutos).padStart(2, "0");
  document.getElementById("kpiPedidos").textContent = String(pedidosNoMes).padStart(2, "0");
  document.getElementById("kpiFaturamento").textContent = formatarMoeda(faturamentoEstimado);
  document.getElementById("kpiAtencao").textContent = String(precisamAtencao).padStart(2, "0");
}

function atualizarTicker(produtosComStatus, pedidosNoMes, faturamentoEstimado) {
  const avisos = [];

  produtosComStatus
    .filter((p) => p.status === "Estoque baixo")
    .forEach((p) => avisos.push(`● Estoque baixo — <b>${p.nome}</b>`));

  produtosComStatus
    .filter((p) => p.status === "Indisponível")
    .forEach((p) => avisos.push(`● Sem estoque — <b>${p.nome}</b>`));

  avisos.push(`● <b>${pedidosNoMes} pedidos</b> recebidos este mês`);
  avisos.push(`● faturamento estimado <b>${formatarMoeda(faturamentoEstimado)}</b>`);

  if (avisos.length === 2) avisos.unshift("● todo o catálogo está com estoque saudável");

  const track = document.getElementById("tickerTrack");
  const html = avisos.map((a) => `<span>${a}</span>`).join("");
  track.innerHTML = html + html; // duplica para o loop contínuo
}

let chartStatus, chartEstoque;

function renderizarGraficoStatus(contagemStatus) {
  chartStatus = chartStatus || echarts.init(document.getElementById("chartStatus"));

  const cores = { good: "#22c55e", warning: "#fbbf24", critical: "#f0464a" };
  const nomes = { good: "Disponível", warning: "Estoque baixo", critical: "Indisponível" };

  chartStatus.setOption({
    tooltip: {
      trigger: "item",
      backgroundColor: "#161b24",
      borderColor: "#232a35",
      textStyle: { color: "#eef1f6", fontFamily: "Inter, sans-serif", fontSize: 12 },
      formatter: (p) => `${p.marker} ${p.name}: <b>${p.value}</b> (${p.percent}%)`,
    },
    legend: {
      bottom: 0,
      left: "center",
      icon: "circle",
      itemWidth: 9,
      itemHeight: 9,
      textStyle: { color: "#97a1af", fontFamily: "'Space Mono', monospace", fontSize: 11 },
    },
    series: [
      {
        type: "pie",
        radius: ["52%", "75%"],
        center: ["50%", "42%"],
        itemStyle: { borderColor: "#10141c", borderWidth: 3 },
        label: { color: "#eef1f6", fontFamily: "'Space Mono', monospace", formatter: "{d}%" },
        labelLine: { lineStyle: { color: "#5d6673" } },
        data: Object.keys(contagemStatus).map((chave) => ({
          value: contagemStatus[chave],
          name: nomes[chave],
          itemStyle: { color: cores[chave] },
        })),
        animationType: "scale",
        animationEasing: "elasticOut",
        animationDelay: (idx) => idx * 120,
      },
    ],
  });
}

// Nomes de produto costumam ser longos demais para caber em barras
// verticais sem rotacionar ou cortar o rótulo. A solução padrão para
// esse problema é inverter os eixos (barras horizontais): a categoria
// vai para o eixo vertical, cada nome ocupa uma linha inteira e o
// gráfico só cresce em altura conforme o catálogo cresce — sem
// disputar espaço horizontal com as outras barras.
function renderizarGraficoEstoque(produtosComStatus) {
  const container = document.getElementById("chartEstoque");
  container.style.height = `${Math.max(220, produtosComStatus.length * 46)}px`;

  chartEstoque = chartEstoque || echarts.init(container);
  const cores = { good: "#22c55e", warning: "#fbbf24", critical: "#f0464a" };

  // Maior nome define a margem esquerda, com um teto para não
  // espremer demais a área do gráfico se algum nome for extremo.
  const maiorNome = Math.max(...produtosComStatus.map((p) => p.nome.length));
  const margemEsquerda = Math.min(150, Math.max(90, maiorNome * 6.2));

  chartEstoque.setOption({
    grid: { left: margemEsquerda, right: 50, top: 10, bottom: 26, containLabel: false },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: "#161b24",
      borderColor: "#232a35",
      textStyle: { color: "#eef1f6", fontFamily: "Inter, sans-serif", fontSize: 12 },
      formatter: (p) => `${p[0].marker} ${p[0].name}: <b>${p[0].value} un.</b>`,
    },
    yAxis: {
      type: "category",
      data: produtosComStatus.map((p) => p.nome),
      axisLine: { lineStyle: { color: "#232a35" } },
      axisLabel: {
        color: "#97a1af",
        fontFamily: "'Space Mono', monospace",
        fontSize: 10,
        overflow: "truncate",
        width: margemEsquerda - 12,
      },
    },
    xAxis: {
      type: "value",
      splitLine: { lineStyle: { color: "#232a35", type: "dashed" } },
      axisLabel: { color: "#5d6673", fontFamily: "'Space Mono', monospace", fontSize: 10 },
    },
    series: [
      {
        type: "bar",
        barWidth: "56%",
        data: produtosComStatus.map((p) => ({
          value: p.quantidade,
          itemStyle: { color: cores[statusParaChave(p.status)], borderRadius: [0, 3, 3, 0] },
        })),
        markLine: {
          symbol: "none",
          label: {
            color: "#5d6673",
            fontFamily: "'Space Mono', monospace",
            fontSize: 10,
            formatter: "limite: 10",
            position: "insideEndTop",
          },
          lineStyle: { color: "#5d6673", type: "dashed" },
          data: [{ xAxis: 10 }],
        },
        animationDelay: (idx) => idx * 90,
      },
    ],
  });
  chartEstoque.resize();
}

function renderizarUltimosPedidos(pedidos, produtos) {
  const container = document.getElementById("consoleLog");
  const ultimos = [...pedidos]
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .slice(0, 5);

  container.innerHTML = ultimos
    .map((pedido) => {
      const chave = pedido.status.toLowerCase().includes("cancel")
        ? "critical"
        : pedido.status.toLowerCase().includes("pend")
        ? "warning"
        : "good";

      const resumoItens = pedido.itens
        .map((item) => {
          const produto = produtos.find((p) => p.id === item.produtoId);
          return `${produto ? produto.nome : "Produto removido"} x${item.quantidade}`;
        })
        .join(", ");

      return `
        <div class="log-row -${chave}">
          <span class="time">${formatarDataCurta(pedido.data)}</span>
          <span class="who">${pedido.cliente}<small>${resumoItens}</small></span>
          <span class="amount">${formatarMoeda(pedido.total)}</span>
          <span class="log-status -${chave}">${pedido.status.split(" - ")[0]}</span>
        </div>`;
    })
    .join("");
}

window.addEventListener("resize", () => {
  if (chartStatus) chartStatus.resize();
  if (chartEstoque) chartEstoque.resize();
});

carregarDados();
