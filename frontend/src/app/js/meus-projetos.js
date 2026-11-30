import {
  carregarProjetos,
  resgatarProjeto,
  resgatarImpressora,
  carregarImpressoras,
  atualizarStatusProjeto,
} from "./projetos.js?v=4";

const statusLabels = {
  waiting_for_partner: "Aguardando parceiro",
  received: "Recebido",
  in_progress: "Em produção",
  finalized: "Finalizado",
  delivered: "Entregue",
};

const etapaLabels = {
  waiting_for_partner: "Aguardando",
  received: "Assumido",
  in_progress: "Em produção",
  finalized: "Finalizado",
  delivered: "Entregue",
};
const formatarDia = (iso) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

const statusAtual = (projeto) => {
  const entradas = Object.entries(projeto.order_status || {});
  if (!entradas.length) return "waiting_for_partner";
  return entradas.reduce((a, b) =>
    Date.parse(b[1]) > Date.parse(a[1]) ? b : a,
  )[0];
};

async function initProjectsPage() {
  // Esta função também roda no dashboard do parceiro: sai cedo se a lista não existir
  if (!document.getElementById("projects-list")) return;

  document.getElementById("project-modal-style")?.remove();
  const modalStyle = document.createElement("link");
  modalStyle.id = "project-modal-style";
  modalStyle.rel = "stylesheet";
  modalStyle.href = "style/components/project-modal.css";
  document.head.appendChild(modalStyle);

  document.getElementById("status-modal-style")?.remove();
  const statusModalStyle = document.createElement("link");
  statusModalStyle.id = "status-modal-style";
  statusModalStyle.rel = "stylesheet";
  statusModalStyle.href = "style/components/status-modal.css";
  document.head.appendChild(statusModalStyle);

  let modal = document.getElementById("project-modal");
  if (!modal) {
    const response = await fetch("pages/components/project-modal.html");
    if (!response.ok) {
      throw new Error("Não foi possível carregar o modal do projeto.");
    }
    document
      .getElementById("app")
      .insertAdjacentHTML("beforeend", await response.text());
    window.lucide?.createIcons();
    modal = document.getElementById("project-modal");
  }

  let statusModal = document.getElementById("status-modal");
  if (!statusModal) {
    const response = await fetch("pages/components/status-modal.html");
    if (!response.ok) {
      throw new Error("Não foi possível carregar o modal de status.");
    }
    document
      .getElementById("app")
      .insertAdjacentHTML("beforeend", await response.text());
    window.lucide?.createIcons();
    statusModal = document.getElementById("status-modal");
  }

  // Elementos do Modal de Detalhes
  const title = document.getElementById("project-modal-title");
  const dueDate = document.getElementById("project-modal-due-date");
  const printer = document.getElementById("project-modal-printer");
  const descriptionEl = document.getElementById("project-modal-description");
  const categoryEl = document.getElementById("project-modal-category");
  const urgencyEl = document.getElementById("project-modal-urgency");

  const container = document.getElementById("projects-list");
  const search = document.getElementById("project-search");

  // Carregar os projetos aceitos (/projects/get_all) e as impressoras
  let projetos = [];
  let impressorasPorId = new Map();
  try {
    const [responseData, impressoras] = await Promise.all([
      carregarProjetos(),
      carregarImpressoras(),
    ]);
    impressorasPorId = new Map(impressoras.map((p) => [String(p.id), p]));

    const lista = Array.isArray(responseData)
      ? responseData
      : responseData.projects || responseData.data || [];
    // só os aceitos (já têm impressora atribuída)
    projetos = lista.filter((p) => p.printer_id);
  } catch (error) {
    console.error("Erro ao carregar projetos:", error);
    if (container)
      container.innerHTML =
        '<div style="padding: 20px; text-align: center; color: #d9534f;">Erro ao carregar projetos da API.</div>';
    return;
  }

  const statusVisual = {
    waiting_for_partner: { className: "waiting", label: "Em espera" },
    received: { className: "progress", label: "Em andamento" },
    in_progress: { className: "progress", label: "Em andamento" },
    finalized: { className: "done", label: "Concluído" },
    delivered: { className: "done", label: "Concluído" },
  };
  let projetoAtualId = null;
  const timeline = modal.querySelector(".project-modal__timeline");
  const badge = modal.querySelector(".project-modal__tracking-badge");

  const renderTimeline = (projeto) => {
    const etapas = Object.entries(projeto.order_status || {}).sort(
      (a, b) => Date.parse(a[1]) - Date.parse(b[1]),
    );
    const atual = statusAtual(projeto);
    if (badge) badge.textContent = etapaLabels[atual] || atual;

    const partes = etapas.map(([status, data], i) => {
      const ehAtual = i === etapas.length - 1;
      return `
        <div class="project-modal__step ${ehAtual ? "is-current" : "is-complete"}" ${ehAtual ? 'aria-current="step"' : ""}>
          <span><i data-lucide="${ehAtual ? "settings-2" : "check"}"></i></span>
          <small>${etapaLabels[status] || status} <em>${formatarDia(data)}</em></small>
        </div>
        <div class="project-modal__connector ${ehAtual ? "" : "is-complete"}"></div>`;
    });

    timeline.innerHTML = `
      ${partes.join("")}
      <div class="project-modal__step project-modal__step--action">
        <button class="project-modal__timeline-add" type="button" data-open-status aria-label="Adicionar status">
          <i data-lucide="plus"></i>
        </button>
        <small>Adicionar status</small>
      </div>`;

    window.lucide?.createIcons();
    timeline
      .querySelector("[data-open-status]")
      .addEventListener("click", () => (statusModal.hidden = false));
  };

  const abrirDetalhes = async (rowId) => {
    try {
      const detalhes = await resgatarProjeto(rowId);
      projetoAtualId = rowId;
      renderTimeline(detalhes);

      if (title) title.textContent = detalhes.title || "Sem título";
      if (dueDate)
        dueDate.textContent = detalhes.date_end
          ? new Date(detalhes.date_end).toLocaleDateString("pt-BR")
          : "";

      if (detalhes.printer_id) {
        try {
          const impressora = await resgatarImpressora(detalhes.printer_id);
          if (printer)
            printer.textContent = `Equipamento: ${impressora.apelido || "Impressora"} (${impressora.modelo || "FDM"})`;
        } catch (e) {
          if (printer)
            printer.textContent = "Equipamento vinculado (detalhes indisponíveis)";
        }
      } else if (printer) {
        printer.textContent = "Nenhuma impressora atribuída";
      }

      if (descriptionEl)
        descriptionEl.textContent = detalhes.description || "Sem descrição.";
      if (categoryEl) categoryEl.textContent = detalhes.category || "-";
      if (urgencyEl) urgencyEl.textContent = detalhes.urgency || "-";

      modal.hidden = false;
      document.body.classList.add("modal-open");
    } catch (err) {
      console.error("Erro ao resgatar detalhes do projeto:", err);
    }
  };

  const renderProjects = (lista) => {
    if (!container) return;

    container.replaceChildren();
    container.removeAttribute("aria-busy");

    if (!lista || lista.length === 0) {
      const vazio = document.createElement("div");
      vazio.className = "projects-loading";
      vazio.textContent = "Nenhum projeto encontrado.";
      container.append(vazio);
      return;
    }

    lista.forEach((projeto) => {
      const status = statusVisual[statusAtual(projeto)] || {
        className: "waiting",
        label: "Em espera",
      };
      const impressora = impressorasPorId.get(String(projeto.printer_id));

      const row = document.createElement("project-row");
      row.setAttribute("name", projeto.title || "Sem título");
      row.setAttribute("printer", impressora?.apelido || "Não atribuída");
      row.setAttribute("status", status.className);
      row.setAttribute("status-label", status.label);
      row.setAttribute(
        "due-date",
        projeto.date_end
          ? new Date(projeto.date_end).toLocaleDateString("pt-BR")
          : "-",
      );
      row.dataset.id = projeto.id || projeto._id;
      container.append(row);
    });
  };

  // um único listener para todas as linhas
  container?.addEventListener("click", (event) => {
    const row = event.target.closest("project-row");
    if (row?.dataset.id) abrirDetalhes(row.dataset.id);
  });

  renderProjects(projetos);

  const atualizarResumo = () => {
    const contar = (lista) =>
      projetos.filter((p) => lista.includes(statusAtual(p))).length;
    const setCard = (id, valor) =>
      document.getElementById(id)?.setAttribute("value", String(valor));

    setCard("summary-total", projetos.length);
    setCard("summary-done", contar(["finalized", "delivered"]));
    setCard("summary-progress", contar(["received", "in_progress"]));
    setCard("summary-waiting", contar(["waiting_for_partner"]));
  };

  renderProjects(projetos);
  atualizarResumo();

  // Filtro de busca em tempo real
  if (search) {
    search.addEventListener("input", () => {
      const query = search.value.trim().toLowerCase();
      const filtrados = projetos.filter((p) =>
        (p.title || "").toLowerCase().includes(query),
      );
      renderProjects(filtrados);
    });
  }

  const closeModal = () => {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
  };

  const closeStatusModal = () => {
    statusModal.hidden = true;
  };

  const openStatusModal = () => {
    statusModal.hidden = false;
  };

  modal.querySelectorAll("[data-open-status]").forEach((button) => {
    button.addEventListener("click", openStatusModal);
  });
  modal.querySelectorAll("[data-modal-close]").forEach((element) => {
    element.addEventListener("click", closeModal);
  });
  statusModal.querySelectorAll("[data-status-close]").forEach((element) => {
    element.addEventListener("click", closeStatusModal);
  });
  const botaoSalvar = statusModal.querySelector("[data-status-save]");

  const statusParaApi = {
    assumido: "received",
    preparação: "in_progress",
    preparacao: "in_progress",
    "em produção": "in_progress",
    "em producao": "in_progress",
    finalizado: "finalized",
    entregue: "delivered",
  };

  const lerStatusSelecionado = () => statusModal.querySelector("select")?.value;

  botaoSalvar?.addEventListener("click", async () => {
    const novoStatus = lerStatusSelecionado();
    if (!novoStatus || !projetoAtualId) {
      alert("Selecione um status.");
      return;
    }

    botaoSalvar.disabled = true;
    botaoSalvar.classList.add("is-loading");
    timeline.classList.add("is-loading");

    try {
      const atualizado = await atualizarStatusProjeto(projetoAtualId, novoStatus);

      const i = projetos.findIndex((p) => String(p.id) === String(projetoAtualId));
      if (i >= 0) projetos[i] = { ...projetos[i], ...atualizado };

      renderTimeline(projetos[i] ?? atualizado);
      renderProjects(projetos);
      atualizarResumo();
      closeStatusModal();
    } catch (err) {
      console.error("Erro ao atualizar status:", err);
      alert("Não foi possível atualizar o status.");
    } finally {
      botaoSalvar.disabled = false;
      botaoSalvar.classList.remove("is-loading");
      timeline.classList.remove("is-loading");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
    if (event.key === "Escape" && !statusModal.hidden) closeStatusModal();
  });
}

window.initProjectsPage = initProjectsPage;