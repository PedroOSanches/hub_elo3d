import {
  carregarProjetos,
  resgatarProjeto,
  resgatarImpressora,
  carregarImpressoras,
  atualizarStatusProjeto,
  baixarArquivo,
  atualizarImpressora,
} from "./projetos.js?v=7";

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
  new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });

const formatarTamanho = (bytes) => {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
};

const tiposPorContentType = {
  "model/stl": "STL",
  "application/pdf": "PDF",
  "text/plain": "TXT",
  "image/png": "PNG",
  "image/jpeg": "JPG",
};

const tipoDoArquivo = (arquivo) => {
  const ext = (arquivo.title || "").split(".").slice(1).pop();
  return (ext || tiposPorContentType[arquivo.content_type] || "").toUpperCase();
};

const iconeDoArquivo = (tipo) => {
  if (["STL", "3MF", "OBJ"].includes(tipo)) return "file-box";
  if (["PNG", "JPG", "JPEG"].includes(tipo)) return "file-image";
  return "file-text";
};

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
    const entregue = atual === "delivered";
    if (badge) badge.textContent = etapaLabels[atual] || atual;

    const partes = etapas.map(([status, data], i) => {
      const ehUltima = i === etapas.length - 1;
      const ehAtual = ehUltima && !entregue;
      const conector =
        ehUltima && entregue
          ? ""
          : `<div class="project-modal__connector ${ehAtual ? "" : "is-complete"}"></div>`;
      return `
        <div class="project-modal__step ${ehAtual ? "is-current" : "is-complete"}" ${ehAtual ? 'aria-current="step"' : ""}>
          <span><i data-lucide="${ehAtual ? "settings-2" : "check"}"></i></span>
          <small>${etapaLabels[status] || status} <em>${formatarDia(data)}</em></small>
        </div>
        ${conector}`;
    });

    const botaoAdicionar = entregue
      ? ""
      : `
        <div class="project-modal__step project-modal__step--action">
          <button class="project-modal__timeline-add" type="button" data-open-status aria-label="Adicionar status">
            <i data-lucide="plus"></i>
          </button>
          <small>Adicionar status</small>
        </div>`;

    timeline.innerHTML = `${partes.join("")}${botaoAdicionar}`;

    modal
      .querySelectorAll("[data-open-status]")
      .forEach((b) => (b.hidden = entregue));

    window.lucide?.createIcons();
    timeline
      .querySelector("[data-open-status]")
      ?.addEventListener("click", () => (statusModal.hidden = false));
  };

  const abrirDetalhes = async (rowId, row) => {
    const detailButton = row.shadowRoot?.querySelector(".project-detail-link");
    if (!detailButton || detailButton.disabled) return;

    const originalAriaLabel = detailButton.getAttribute("aria-label");
    detailButton.disabled = true;
    detailButton.classList.add("is-loading");
    detailButton.setAttribute("aria-busy", "true");
    detailButton.setAttribute("aria-label", "Carregando detalhes do projeto");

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
            printer.textContent =
              "Equipamento vinculado (detalhes indisponíveis)";
        }
      } else if (printer) {
        printer.textContent = "Nenhuma impressora atribuída";
      }

      if (descriptionEl)
        descriptionEl.textContent = detalhes.description || "Sem descrição.";
      if (categoryEl) categoryEl.textContent = detalhes.category || "-";
      if (urgencyEl) urgencyEl.textContent = detalhes.urgency || "-";

      const arquivosEl = document.getElementById("project-modal-files");
      if (arquivosEl) {
        arquivosEl.replaceChildren();
        const projetoDaLista = projetos.find(
          (projeto) => String(projeto.id) === String(rowId),
        );
        const arquivos = projetoDaLista?.files || [];

        if (!arquivos.length) {
          const vazio = document.createElement("p");
          vazio.className = "project-modal__files-empty";
          vazio.textContent = "Nenhum arquivo anexado.";
          arquivosEl.append(vazio);
        }

        arquivos.forEach((arquivo) => {
          const tipo = tipoDoArquivo(arquivo);
          const descricao = [
            tipo ? `Arquivo ${tipo}` : "Arquivo",
            formatarTamanho(arquivo.size),
          ]
            .filter(Boolean)
            .join(" · ");

          const botao = document.createElement("button");
          botao.type = "button";
          botao.className = "project-modal__file-link";
          botao.setAttribute("aria-label", `Baixar ${arquivo.title}`);
          botao.innerHTML = `
            <span class="project-modal__file-icon" aria-hidden="true"><i data-lucide="${iconeDoArquivo(tipo)}"></i></span>
            <span class="project-modal__file-details"><strong></strong><small></small></span>
            <i data-lucide="download" aria-hidden="true"></i>`;
          botao.querySelector("strong").textContent = arquivo.title || "Arquivo";
          botao.querySelector("small").textContent = descricao;

          botao.addEventListener("click", async () => {
            botao.disabled = true;
            try {
              await baixarArquivo(arquivo);
            } catch (e) {
              console.error("Erro ao baixar arquivo:", e);
              window.showToast(
                window.getToastErrorMessage(e, "Não foi possível baixar o arquivo."),
                "error",
              );
            } finally {
              botao.disabled = false;
            }
          });

          arquivosEl.append(botao);
        });

        window.lucide?.createIcons();
      }

      modal.hidden = false;
      document.body.classList.add("modal-open");
    } catch (err) {
      console.error("Erro ao resgatar detalhes do projeto:", err);
      window.showToast(
        window.getToastErrorMessage(err, "Não foi possível carregar os detalhes do projeto."),
        "error",
      );
    } finally {
      detailButton.disabled = false;
      detailButton.classList.remove("is-loading");
      detailButton.setAttribute("aria-busy", "false");
      detailButton.setAttribute("aria-label", originalAriaLabel || "Ver projeto");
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

  container?.addEventListener("project-detail-request", (event) => {
    const row = event.target.closest("project-row");
    if (row?.dataset.id) abrirDetalhes(row.dataset.id, row);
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
  
  const filterProjects = query => {
   const normalizedQuery = query.trim().toLowerCase();

    rows.forEach(row => {
     row.hidden = normalizedQuery !== '' &&
       !row.dataset.project.includes(normalizedQuery);
    });
   };

   [search, mobileSearch].forEach(input => {
     if (input) {
       input.addEventListener('input', () => {
         filterProjects(input.value);
       });
      }
    });


  document.addEventListener('project-detail-request', openModal);
  modal.querySelectorAll('[data-open-status]').forEach(button => {
    button.addEventListener('click', openStatusModal);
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
      window.showToast("Selecione um status.", "error");
      return;
    }

    botaoSalvar.disabled = true;
    botaoSalvar.classList.add("is-loading");
    timeline.classList.add("is-loading");

    try {
      const atualizado = await atualizarStatusProjeto(
        projetoAtualId,
        novoStatus,
      );

      const i = projetos.findIndex(
        (p) => String(p.id) === String(projetoAtualId),
      );
      if (i >= 0) projetos[i] = { ...projetos[i], ...atualizado };

      const projeto = projetos[i] ?? atualizado;

      if (
        ["finalized", "delivered"].includes(novoStatus) &&
        projeto.printer_id
      ) {
        const aindaEmUso = projetos.some(
          (p) =>
            String(p.id) !== String(projetoAtualId) &&
            String(p.printer_id) === String(projeto.printer_id) &&
            ["received", "in_progress"].includes(statusAtual(p)),
        );

        if (!aindaEmUso) {
          try {
            await atualizarImpressora(projeto.printer_id, {
              status: "disponivel",
            });
            const imp = impressorasPorId.get(String(projeto.printer_id));
            if (imp) imp.status = "disponivel";
          } catch (e) {
            console.error(
              "Status salvo, mas não foi possível liberar a impressora:",
              e,
            );
            window.showToast(
              "Status salvo, mas não foi possível liberar a impressora.",
              "error",
            );
          }
        }
      }

      renderTimeline(projeto);
      renderProjects(projetos);
      atualizarResumo();
      closeStatusModal();
      window.showToast("Status do projeto atualizado.");
    } catch (err) {
      console.error("Erro ao atualizar status:", err);
      window.showToast(
        window.getToastErrorMessage(err, "Não foi possível atualizar o status."),
        "error",
      );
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
