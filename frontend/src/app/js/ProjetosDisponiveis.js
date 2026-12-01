import {
  carregarProjetosDisponiveis,
  aceitarProjeto,
  carregarImpressoras,
} from './projetos.js?v=3';async function initProjetosDisponiveis() {
  const app = document.getElementById("app");

  document.getElementById("filtros-projetos-disponiveis-style")?.remove();
  const filtrosStyle = document.createElement("link");
  filtrosStyle.id = "filtros-projetos-disponiveis-style";
  filtrosStyle.rel = "stylesheet";
  filtrosStyle.href = "style/components/filtros-projetos-disponiveis.css";
  document.head.appendChild(filtrosStyle);

  let modal = document.getElementById("modal-projeto");
  if (!modal) {
    const response = await fetch(
      "pages/components/projeto-disponivel-modal.html",
    );
    if (!response.ok) {
      throw new Error(
        "Não foi possível carregar o modal de projeto disponível.",
      );
    }
    app.insertAdjacentHTML("beforeend", await response.text());
    window.lucide?.createIcons();
    modal = document.getElementById("modal-projeto");
  }

  if (!modal) {
    throw new Error("O modal de projeto disponível não foi encontrado.");
  }

  const campos = {
    titulo: document.getElementById("modal-titulo"),
    prazo: document.getElementById("modal-prazo"),
    material: document.getElementById("modal-material"),
    processo: document.getElementById("modal-processo"),
    tipo: document.getElementById("modal-tipo"),
    equipamento: document.getElementById("modal-equipamento"),
    arquivoNome: document.getElementById("modal-arquivo-nome"),
    arquivoLink: document.getElementById("modal-arquivo"),
  };

  const tbody = app.querySelector(".lista_tabela tbody");
  const painel = app.querySelector(".filtros");
  const busca = painel?.querySelector(".busca input");
  const materialSelect = painel?.querySelector("#material");
  const aplicar = painel?.querySelector(".filtros_aplicar");
  const limpar = painel?.querySelector(".filtros_limpar");

  if (!tbody || !painel || !busca || !materialSelect || !aplicar || !limpar)
    return;

  let projetos = [];
  try {
    const responseData = await carregarProjetosDisponiveis();
    if (Array.isArray(responseData)) {
      projetos = responseData;
    } else if (responseData && typeof responseData === "object") {
      projetos = responseData.projects || responseData.data || [];
    }
  } catch (error) {
    if (error.response?.status === 404) {
      projetos = []; // sem projetos disponíveis: não é erro
    } else {
      console.error("Erro ao carregar projetos disponíveis:", error);
      tbody.innerHTML =
        '<tr><td colspan="5" style="text-align: center; padding: 20px; color: #d9534f;">Erro ao carregar projetos disponíveis da API.</td></tr>';
      return;
    }
  }

  const traduzirUrgencia = (urg) => {
    const map = { low: "Baixa", medium: "Média", high: "Alta" };
    return map[String(urg).toLowerCase()] || urg || "Baixa";
  };

  const renderTabela = (lista) => {
    tbody.innerHTML = "";

    if (!lista || lista.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" style="text-align: center; padding: 20px;">Nenhum projeto disponível encontrado. Verifique se tem impressoras dísponíveis para aceitar projetos. </td></tr>';
      return;
    }

    lista.forEach((projeto) => {
      const tr = document.createElement("tr");

      const titulo = projeto.title || "Sem título";
      const urgenciaStr = traduzirUrgencia(projeto.urgency);
      const urgenciaClass = `urgencia urgencia--${urgenciaStr
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")}`;

      const filamento = projeto.filament_name || "PLA";
      const prazoFormatado = projeto.date_end
        ? new Date(projeto.date_end).toLocaleDateString("pt-BR")
        : "-";
      const tipo = projeto.category || "Órtese";
      const processo = projeto.technical_info || "FDM";
      const equipamento = "Prusa i3 MK3S+ (FDM, 250x210x10mm)";

      const arquivoObj =
        projeto.files && projeto.files[0] ? projeto.files[0] : null;
      const arquivoNome = arquivoObj ? arquivoObj.title : "arquivo.stl";
      const arquivoUrl = arquivoObj ? arquivoObj.object_key : "#";

      tr.innerHTML = `
                <td>${titulo}</td>
                <td><span class="${urgenciaClass}">${urgenciaStr}</span></td>
                <td>${filamento}</td>
                <td>${prazoFormatado}</td>
                <td>
                    <button type="button" class="seta" aria-label="Ver detalhes de ${titulo}" 
                        data-abrir-modal
                        data-titulo="${titulo}"
                        data-prazo="${prazoFormatado}"
                        data-material="${filamento}"
                        data-processo="${processo}"
                        data-tipo="${tipo}"
                        data-id="${projeto.id}"
                        data-equipamento="${equipamento}"
                        data-arquivo="${arquivoNome}"
                        data-arquivo-url="${arquivoUrl}">
                        <svg viewBox="0 0 12 20" width="12" height="20" aria-hidden="true">
                            <polyline points="2,2 10,10 2,18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                </td>
            `;

      tbody.appendChild(tr);
    });

    reassociarEventosModal();
  };

  let projetoAtual = null;

  const reassociarEventosModal = () => {
    app.querySelectorAll("[data-abrir-modal]").forEach((botao) => {
      botao.onclick = () => {
        const d = botao.dataset;

        campos.titulo.textContent = d.titulo;
        campos.prazo.textContent = d.prazo;
        campos.material.textContent = d.material;
        campos.processo.textContent = d.processo;
        campos.tipo.textContent = d.tipo;
        campos.equipamento.textContent = d.equipamento;
        campos.arquivoNome.textContent = d.arquivo;
        campos.arquivoLink.href = d.arquivoUrl || "#";
        projetoAtual = { id: d.id };

        modal.showModal();
      };
    });
  };

  renderTabela(projetos);

  const selectImpressora = document.getElementById("modal-impressora");
    try {
      const impressoras = await carregarImpressoras();
      selectImpressora.length = 1; // mantém só o placeholder
      impressoras.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.apelido;
        selectImpressora.appendChild(opt);
      });
    } catch (e) {
      console.error("Erro ao carregar impressoras:", e);
    }

    const botaoAceitar = modal.querySelector(".modal_aceitar");
    botaoAceitar.onclick = async () => {
      if (!projetoAtual?.id) return;
      if (!selectImpressora.value) {
        window.showToast("Selecione a impressora que vai produzir o projeto.", "error");
        return;
      }

      const textoOriginal = botaoAceitar.textContent;
      botaoAceitar.disabled = true;
      botaoAceitar.classList.add("is-loading");
      botaoAceitar.setAttribute("aria-busy", "true");
      botaoAceitar.textContent = "Aceitando...";
      try {
        await aceitarProjeto(projetoAtual.id, selectImpressora.value);
      } catch (e) {
        console.error(e);
        window.showToast(
          window.getToastErrorMessage(e, "Não foi possível aceitar o projeto."),
          "error",
        );
        return;
      } finally {
        botaoAceitar.disabled = false;
        botaoAceitar.classList.remove("is-loading");
        botaoAceitar.setAttribute("aria-busy", "false");
        botaoAceitar.textContent = textoOriginal;
      }

      modal.close();
      window.showToast("Projeto aceito com sucesso.");
      try {
        await initProjetosDisponiveis();
      } catch (e) {
        console.error("Projeto aceito, mas não foi possível atualizar a lista:", e);
        window.showToast(
          "Projeto aceito, mas não foi possível atualizar a lista.",
          "error",
        );
      }
    };

  modal
    .querySelector("[data-fechar-modal]")
    .addEventListener("click", () => modal.close());
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });

  const normalizar = (valor = "") =>
    String(valor)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLocaleLowerCase("pt-BR");

  const filtrar = () => {
    const texto = normalizar(busca.value);
    const materialSelecionado = normalizar(materialSelect.value);

    const linhas = [...tbody.querySelectorAll("tr")];

    linhas.forEach((linha) => {
      const botao = linha.querySelector("[data-abrir-modal]");
      if (!botao) return;

      const d = botao.dataset;
      const pesquisa = normalizar(
        [d.titulo, d.prazo, d.material, d.processo, d.tipo, d.equipamento].join(
          " ",
        ),
      );
      const filamentoTexto = normalizar(linha.children[2]?.textContent);

      const matchTexto = !texto || pesquisa.includes(texto);
      const matchMaterial =
        !materialSelecionado || filamentoTexto.includes(materialSelecionado);

      linha.style.display = matchTexto && matchMaterial ? "" : "none";
    });
  };

  aplicar.addEventListener("click", filtrar);

  busca.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      filtrar();
    }
  });

  limpar.addEventListener("click", () => {
    busca.value = "";
    materialSelect.value = "";
    renderTabela(projetos);
  });
}

window.initProjetosDisponiveis = initProjetosDisponiveis;
