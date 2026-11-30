import {
  carregarProjetosDisponiveis,
  resgatarProjeto,
} from "./projetos.js?v=2";
import { resgatarImpressora } from './projetos.js?v=2';

async function initProjectsPage() {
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

  // Carregar os projetos da API (/projects/get_all)
  let projetos = [];
  try {
    const responseData = await carregarProjetosDisponiveis();
    // Garante que pegaremos o array corretamente, caso venha dentro de .data ou direto
    projetos = Array.isArray(responseData)
      ? responseData
      : responseData.projects || responseData.data || [];
  } catch (error) {
    console.error("Erro ao carregar projetos:", error);
    if (container)
      container.innerHTML =
        '<div style="padding: 20px; text-align: center; color: #d9534f;">Erro ao carregar projetos da API.</div>';
    return;
  }

  // Função para renderizar as linhas na tabela/lista
  const renderProjects = (lista) => {
    if (!container) return;

    // Remove mensagens anteriores de erro ou listas vazias antigas
    container.innerHTML = "";

    if (!lista || lista.length === 0) {
      container.innerHTML =
        '<div style="padding: 20px; text-align: center;">Nenhum projeto encontrado.</div>';
      return;
    }

    lista.forEach((projeto) => {
      const rowId = projeto.id || projeto._id;
      const row = document.createElement("div");
      row.className = "project-row-item"; // Classe para estilização opcional
      row.style.display = "grid";
      row.style.gridTemplateColumns = "2fr 1.5fr 1fr 1fr";
      row.style.padding = "15px 20px";
      row.style.borderBottom = "1px solid #eee";
      row.style.alignItems = "center";
      row.style.cursor = "pointer";

      // Formatação básica de datas e status
      const dataFormatada = projeto.date_end
        ? new Date(projeto.date_end).toLocaleDateString("pt-BR")
        : "-";
      const statusFormatado =
        projeto.status || projeto.new_status || "Em espera";
      const impressoraNome =
        projeto.printer_name || projeto.printerId || "Não atribuída";

      row.innerHTML = `
        <span style="font-weight: 500; color: #333;">${projeto.title || "Sem título"}</span>
        <span style="color: #666;">${impressoraNome}</span>
        <span style="color: #666;">${statusFormatado}</span>
        <span style="color: #666;">${dataFormatada}</span>
      `;

      // Evento de clique para abrir o modal de detalhes puxando todas as informações via resgatarProjeto
      row.addEventListener("click", async () => {
        try {
          // Puxa as informações completas e atualizadas do projeto específico
          const detalhes = await resgatarProjeto(rowId);

          if (title) title.textContent = detalhes.title || "Sem título";
          if (dueDate)
            dueDate.textContent = detalhes.date_end
              ? new Date(detalhes.date_end).toLocaleDateString("pt-BR")
              : "";

          // Se houver ID de impressora, busca os dados detalhados dela
          if (detalhes.printer_id) {
            try {
              const impressora = await resgatarImpressora(detalhes.printer_id);
              if (printer)
                printer.textContent = `Equipamento: ${impressora.name || "Impressora"} (${impressora.model || "FDM"})`;
            } catch (e) {
              if (printer)
                printer.textContent =
                  "Equipamento vinculado (detalhes indisponíveis)";
            }
          } else {
            if (printer) printer.textContent = "Nenhuma impressora atribuída";
          }

          if (descriptionEl)
            descriptionEl.textContent =
              detalhes.description || "Sem descrição.";
          if (categoryEl) categoryEl.textContent = detalhes.category || "-";
          if (urgencyEl) urgencyEl.textContent = detalhes.urgency || "-";

          modal.hidden = false;
          document.body.classList.add("modal-open");
        } catch (err) {
          console.error("Erro ao resgatar detalhes do projeto:", err);
        }
      });

      container.appendChild(row);
    });
  };

  renderProjects(projetos);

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
  statusModal
    .querySelector("[data-status-save]")
    ?.addEventListener("click", closeStatusModal);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
    if (event.key === "Escape" && !statusModal.hidden) closeStatusModal();
  });
}

window.initProjectsPage = initProjectsPage;
