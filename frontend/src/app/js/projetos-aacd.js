const etapasAACDLista = ["Recebido", "Produção", "Finalização", "Entrega"];

const statusAACDLista = {
    aguardando: "Aguardando parceiro",
    andamento: "Em andamento",
    concluido: "Concluído"
};

const statusApi = {
    waiting_for_partner: { grupo: "aguardando", etapa: -1, historico: "Projeto publicado pela AACD", detalhe: "Aguardando um parceiro assumir o projeto." },
    received: { grupo: "andamento", etapa: 0, historico: "Projeto recebido pelo parceiro", detalhe: "" },
    in_progress: { grupo: "andamento", etapa: 1, historico: "Projeto entrou em produção", detalhe: "" },
    finalized: { grupo: "concluido", etapa: 2, historico: "Projeto finalizado", detalhe: "" },
    delivered: { grupo: "concluido", etapa: 3, historico: "Projeto entregue", detalhe: "" }
};

const rotulosCategoria = {
    orthosis: "Órtese",
    prosthesis: "Prótese",
    accessory: "Acessório",
    adapter: "Adaptador",
    other: "Outro"
};

const rotulosUrgencia = {
    low: "Baixa",
    medium: "Média",
    high: "Alta",
    urgent: "Urgente"
};

window.initProjetosAACD = async function () {

    const pagina = document.querySelector(".projetos-aacd");
    if (!pagina) return;

    const lista = document.getElementById("lista-projetos");
    const busca = document.getElementById("buscar-projeto");
    const vazio = document.getElementById("projetos-vazio");
    const abas = pagina.querySelectorAll("[data-filter]");

    const modalAdicionar = document.getElementById("modal-adicionar");
    const modalDetalhes = document.getElementById("modal-detalhes");
    const form = document.getElementById("form-adicionar-projeto");

    const filtroInicial = new URLSearchParams(window.location.search).get("status");
    const filtrosDisponiveis = new Set(
        [...abas].map(aba => aba.dataset.filter)
    );
    let filtroAtual = filtrosDisponiveis.has(filtroInicial)
        ? filtroInicial
        : "todos";
    let modalAberto = null;
    let focoAnterior = null;

    let projetos = [];
    let filamentos = [];
    let estadoLista = "carregando"; // carregando | erro | ok
    let detalheAtualId = null;

    const API = () => window.ENV.API_BASE_URL;

    const criar = (tag, classe, texto) => {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    };

    const formatarData = (data) => {
        if (!data) return "Não informada";
        const partes = String(data).split("-");
        if (partes.length !== 3) return data;
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    };

    const formatarDataHora = (timestamp) => {
        const data = new Date(timestamp);
        return Number.isNaN(data.getTime())
            ? "—"
            : data.toLocaleDateString("pt-BR");
    };

    async function lerErroDaApi(response, padrao) {
        try {
            const erro = await response.json();
            if (erro.detail) {
                return typeof erro.detail === "string"
                    ? erro.detail
                    : JSON.stringify(erro.detail);
            }
            return erro.message || padrao;
        } catch {
            return padrao;
        }
    }

    /* ---------- Dados da API ---------- */

    function normalizarProjeto(p) {
        const eventos = Object.entries(p.order_status || {})
            .filter(([status]) => statusApi[status])
            .map(([status, timestamp]) => ({
                status,
                timestamp,
                tempo: Date.parse(timestamp)
            }))
            .sort((a, b) => b.tempo - a.tempo);

        const statusAtual = eventos[0]?.status || "waiting_for_partner";
        const info = statusApi[statusAtual];

        return {
            id: p.id,
            idCurto: String(p.id || "").slice(0, 8).toUpperCase(),
            nome: p.title || "Projeto sem título",
            categoria: p.category,
            urgencia: p.urgency,
            quantidade: p.pieces_quantity ?? 0,
            prazo: p.date_end,
            descricao: p.description,
            informacoesTecnicas: p.technical_info,
            printerId: p.printer_id || null,
            filamentId: p.filament_id || null,
            arquivos: p.files || [],
            eventos,
            cadastro: eventos.length ? eventos[eventos.length - 1].timestamp : null,
            status: info.grupo,
            etapaAtual: info.etapa
        };
    }

    async function carregarProjetos() {
        const resposta = await window.apiFetch(`${API()}/projects/get_all`);
        if (!resposta.ok) {
            throw new Error("Não foi possível carregar os projetos.");
        }
        const dados = await resposta.json();
        projetos = dados.map(normalizarProjeto);
    }

    // GET /filament/get_all -> [{ filament_id, tipo }]
    async function carregarFilamentos() {
        const select = document.getElementById("projeto-filamento");

        try {
            const resposta = await window.apiFetch(`${API()}/filament/get_all`);
            if (!resposta.ok) throw new Error(String(resposta.status));
            filamentos = await resposta.json();
        } catch (erro) {
            console.error("Falha ao carregar filamentos:", erro);
            filamentos = [];
        }

        if (!select) return;

        select.replaceChildren(new Option("Selecione", ""));
        filamentos.forEach(filamento => {
            select.appendChild(
                new Option(filamento.tipo || filamento.filament_id, filamento.filament_id)
            );
        });

        if (!filamentos.length) {
            select.replaceChildren(
                new Option("Não foi possível carregar os filamentos", "")
            );
        }
        atualizarEstadoBotao();
    }

    /* ---------- Lista ---------- */

    function atualizarContadores() {
        const contagens = {
            todos: projetos.length,
            aguardando: projetos.filter(p => p.status === "aguardando").length,
            andamento: projetos.filter(p => p.status === "andamento").length,
            concluido: projetos.filter(p => p.status === "concluido").length
        };

        abas.forEach(aba => {
            const contador = aba.querySelector("span");
            if (contador) {
                contador.textContent = `(${contagens[aba.dataset.filter]})`;
            }
        });
    }

    function criarMeta(nomeIcone, texto) {
        const linha = criar("div", "projetos-aacd__meta-row");

        const icone = document.createElement("img");
        icone.src = `../assets/icons/projetos-aacd/${nomeIcone}`;
        icone.alt = "";
        icone.className = "projetos-aacd__meta-icon";

        const descricao = criar("span", "", texto);

        linha.append(icone, descricao);

        return linha;
    }

    function criarCard(projeto) {
        const card = criar("article", "projetos-aacd__card");
        card.dataset.id = projeto.id;

        const faixa = criar("div", "projetos-aacd__card-accent");

        const principal = criar("div", "projetos-aacd__card-main");
        principal.append(
            criar("h3", "", projeto.nome),
            criar("span", "projetos-aacd__card-id", `Projeto #${projeto.idCurto}`)
        );

        const tags = criar("div", "projetos-aacd__tags");

        [
            rotulosCategoria[projeto.categoria] || projeto.categoria,
            rotulosUrgencia[projeto.urgencia]
                ? `Prioridade ${rotulosUrgencia[projeto.urgencia].toLowerCase()}`
                : null
        ]
            .filter(Boolean)
            .forEach(texto => {
                tags.appendChild(criar("span", "projetos-aacd__tag", texto));
            });

        principal.appendChild(tags);

        const meta = criar("div", "projetos-aacd__card-meta");
        meta.append(
            criarMeta("projeto-calendario.svg", `Prazo: ${formatarData(projeto.prazo)}`),
            criarMeta(
                "projeto-data.svg",
                projeto.cadastro
                    ? `Cadastrado em ${formatarDataHora(projeto.cadastro)}`
                    : "Projeto cadastrado"
            ),
            criarMeta(
                "projeto-quantidade.svg",
                `${projeto.quantidade} ${projeto.quantidade === 1 ? "unidade" : "unidades"}`
            )
        );

        const situacao = criar("div", "projetos-aacd__card-status");

        const status = criar(
            "span",
            `projetos-aacd__status projetos-aacd__status--${projeto.status}`,
            statusAACDLista[projeto.status]
        );

        situacao.appendChild(status);

        const acoes = criar("div", "projetos-aacd__card-actions");

        const botaoMenu = criar("button", "projetos-aacd__menu-button");
        botaoMenu.type = "button";
        botaoMenu.dataset.action = "menu";
        botaoMenu.dataset.id = projeto.id;
        botaoMenu.setAttribute("aria-label", `Ações do projeto ${projeto.idCurto}`);
        botaoMenu.setAttribute("aria-expanded", "false");

        const menu = criar("div", "projetos-aacd__menu");
        menu.hidden = true;

        const verDetalhes = criar("button", "", "Ver detalhes");
        verDetalhes.type = "button";
        verDetalhes.dataset.action = "detalhes";
        verDetalhes.dataset.id = projeto.id;

        const excluir = criar("button", "", "Excluir");
        excluir.type = "button";
        excluir.dataset.action = "excluir";
        excluir.dataset.id = projeto.id;

        menu.append(verDetalhes, excluir);
        acoes.append(botaoMenu, menu);

        card.append(faixa, principal, meta, situacao, acoes);

        return card;
    }

    function renderizarProjetos() {
        const pesquisa = busca.value.trim().toLocaleLowerCase("pt-BR");
        const filtro = filtroAtual.trim().toLocaleLowerCase("pt-BR");

        const filtrados = projetos.filter(projeto => {
            const correspondeStatus =
                filtro === "todos" || projeto.status === filtro;

            const correspondeBusca =
                `${projeto.nome} ${projeto.idCurto} ${
                    rotulosCategoria[projeto.categoria] || projeto.categoria || ""
                }`
                    .toLocaleLowerCase("pt-BR")
                    .includes(pesquisa);

            return correspondeStatus && correspondeBusca;
        });

        lista.replaceChildren();

        filtrados.forEach(projeto => {
            lista.appendChild(criarCard(projeto));
        });

        if (estadoLista === "carregando") {
            vazio.textContent = "Carregando projetos...";
            vazio.hidden = false;
        } else if (estadoLista === "erro") {
            vazio.textContent = "Não foi possível carregar os projetos.";
            vazio.hidden = false;
        } else {
            vazio.textContent = "Nenhum projeto encontrado.";
            vazio.hidden = filtrados.length > 0;
        }

        atualizarContadores();
    }

    abas.forEach(aba => {
        const filtro = aba.dataset.filter?.trim().toLocaleLowerCase("pt-BR");
        aba.setAttribute("aria-pressed", String(filtro === filtroAtual));
        aba.classList.toggle("active", filtro === filtroAtual);

        aba.addEventListener("click", event => {
            event.preventDefault();
            filtroAtual = event.currentTarget.dataset.filter
                .trim()
                .toLocaleLowerCase("pt-BR");

            abas.forEach(item => {
                const ativo = item === aba;
                item.classList.toggle("active", ativo);
                item.setAttribute("aria-pressed", String(ativo));
            });

            renderizarProjetos();
        });
    });

    busca.addEventListener("input", renderizarProjetos);

    /* ---------- Modais ---------- */

    function abrirModal(modal) {
        if (!modal) return;

        focoAnterior = document.activeElement;
        modal.hidden = false;
        modalAberto = modal;
        document.body.style.overflow = "hidden";

        modal.querySelector(".projetos-modal__content")?.focus();
    }

    function fecharModal() {
        if (!modalAberto) return;

        modalAberto.hidden = true;
        modalAberto = null;
        detalheAtualId = null;
        document.body.style.overflow = "";

        if (focoAnterior?.isConnected) {
            focoAnterior.focus();
        }
    }

    document.getElementById("btn-novo-projeto")
        ?.addEventListener("click", () => {
            form.reset();
            limparErroForm();
            atualizarEstadoBotao();
            atualizarContadorDescricao();
            document.getElementById("nome-arquivo").textContent = "";
            abrirModal(modalAdicionar);
        });

    document.querySelectorAll("[data-close-modal]").forEach(botao => {
        botao.addEventListener("click", fecharModal);
    });

    /* ---------- Detalhes ---------- */

    function preencherTexto(id, valor) {
        const elemento = document.getElementById(id);
        if (elemento) elemento.textContent = valor ?? "—";
    }

    async function abrirDetalhes(id) {
        const projeto = projetos.find(p => p.id === id);
        if (!projeto) return;

        detalheAtualId = id;

        preencherTexto("detalhe-id", `Projeto #${projeto.idCurto}`);
        preencherTexto("detalhe-nome", projeto.nome);

        const status = document.getElementById("detalhe-status");
        status.textContent = statusAACDLista[projeto.status];
        status.className =
            `projetos-details__status projetos-details__status--${projeto.status}`;

        preencherTexto(
            "detalhe-parceiro",
            projeto.status === "aguardando" ? "Aguardando parceiro" : "Não informado"
        );
        preencherTexto("detalhe-localizacao", "—");
        preencherTexto("detalhe-contato", "Contato não informado");

        preencherTexto("detalhe-impressora", projeto.printerId ? "Carregando..." : "Não definida");
        preencherTexto("detalhe-tecnologia", "Tecnologia: —");

        const filamento = filamentos.find(
            f => f.filament_id === projeto.filamentId
        );
        preencherTexto("detalhe-material", `Material: ${filamento?.tipo || "—"}`);
        preencherTexto("detalhe-cor", "Cor: Não informada");
        preencherTexto("detalhe-previsao", formatarData(projeto.prazo));

        const progresso = document.getElementById("detalhe-progresso");
        const indiceAtual = projeto.etapaAtual;

        const porcentagem =
            indiceAtual >= 0
                ? indiceAtual / (etapasAACDLista.length - 1) * 100
                : 0;

        progresso.style.setProperty("--progresso", `${porcentagem}%`);

        progresso.querySelectorAll("li").forEach((etapa, indice) => {
            etapa.classList.remove("completed", "current");
            etapa.removeAttribute("aria-current");

            if (indice < indiceAtual) {
                etapa.classList.add("completed");
            } else if (indice === indiceAtual) {
                etapa.classList.add("current");
                etapa.setAttribute("aria-current", "step");
            }
        });

        const listaHistorico = document.getElementById("detalhe-historico");
        listaHistorico.replaceChildren();

        const historico = projeto.eventos.length
            ? projeto.eventos.map(evento => ({
                data: formatarDataHora(evento.timestamp),
                titulo: statusApi[evento.status].historico,
                descricao: statusApi[evento.status].detalhe
            }))
            : [{
                data: "—",
                titulo: "Projeto cadastrado na plataforma",
                descricao: "Histórico detalhado ainda não disponível."
            }];

        historico.forEach(evento => {
            const item = criar("li");
            const data = criar("span", "projetos-details__history-date", evento.data);
            const info = criar("div", "projetos-details__history-info");

            info.append(
                criar("strong", "", evento.titulo),
                criar("span", "", evento.descricao)
            );

            item.append(data, info);
            listaHistorico.appendChild(item);
        });

        abrirModal(modalDetalhes);

        if (projeto.printerId) {
            try {
                const resposta = await window.apiFetch(
                    `${API()}/printer/get/${encodeURIComponent(projeto.printerId)}`
                );
                if (!resposta.ok) throw new Error(String(resposta.status));
                const impressora = await resposta.json();

                if (detalheAtualId !== id) return;
                preencherTexto(
                    "detalhe-impressora",
                    impressora.apelido || impressora.modelo || "Não informada"
                );
                preencherTexto(
                    "detalhe-tecnologia",
                    `Tecnologia: ${impressora.tecnologia_impressao || "—"}`
                );

                // ---- dados do parceiro (dono da impressora) ----
                if (impressora.usuario_id) {
                    preencherTexto("detalhe-parceiro", "Carregando...");

                    const respParceiro = await window.apiFetch(
                        `${API()}/user/get_user/${encodeURIComponent(impressora.usuario_id)}`
                    );
                    if (!respParceiro.ok) throw new Error(String(respParceiro.status));
                    const parceiro = await respParceiro.json();

                    if (detalheAtualId !== id) return;
                    preencherTexto("detalhe-parceiro", parceiro.name || "Não informado");
                    preencherTexto("detalhe-contato", parceiro.phone || "Contato não informado");
                }
            } catch (erro) {
                console.error("Falha ao carregar impressora/parceiro:", erro);
                if (detalheAtualId === id) {
                    preencherTexto("detalhe-parceiro", "Não foi possível carregar");
                }
            }
        }
    }

    /* ---------- Excluir ---------- */

    async function excluirProjeto(id) {
        const projeto = projetos.find(p => p.id === id);
        if (!projeto) return;

        if (!window.confirm(`Deseja excluir o projeto "${projeto.nome}"?`)) return;

        let resposta;
        try {
            resposta = await window.apiFetch(
                `${API()}/projects/delete/${encodeURIComponent(id)}`,
                { method: "DELETE" }
            );
        } catch {
            window.showToast("Erro de conexão. Tente novamente.", "error");
            return;
        }

        if (!resposta.ok) {
            window.showToast(
                await lerErroDaApi(resposta, "Não foi possível excluir o projeto."),
                "error",
            );
            return;
        }

        projetos = projetos.filter(p => p.id !== id);
        renderizarProjetos();
        window.showToast("Projeto excluído com sucesso.");
    }

    /* ---------- Ações dos cards ---------- */

    lista.addEventListener("click", event => {
        const botao = event.target.closest("[data-action]");
        if (!botao) return;

        const id = botao.dataset.id;

        if (botao.dataset.action === "detalhes") {
            abrirDetalhes(id);
            return;
        }

        if (botao.dataset.action === "excluir") {
            excluirProjeto(id);
            return;
        }

        if (botao.dataset.action === "menu") {
            const menu = botao.parentElement.querySelector(".projetos-aacd__menu");
            const abrir = menu.hidden;

            lista.querySelectorAll(".projetos-aacd__menu").forEach(m => {
                m.hidden = true;
            });

            lista.querySelectorAll(".projetos-aacd__menu-button").forEach(b => {
                b.setAttribute("aria-expanded", "false");
            });

            menu.hidden = !abrir;
            botao.setAttribute("aria-expanded", String(abrir));
        }
    });

    document.addEventListener("click", event => {
        if (!pagina.isConnected) return;
        if (event.target.closest(".projetos-aacd__card-actions")) return;

        lista.querySelectorAll(".projetos-aacd__menu").forEach(menu => {
            menu.hidden = true;
        });

        lista.querySelectorAll(".projetos-aacd__menu-button").forEach(botao => {
            botao.setAttribute("aria-expanded", "false");
        });
    });

    /* ---------- Formulário de novo projeto ---------- */

    const descricao = document.getElementById("projeto-descricao");
    const contador = document.getElementById("contador-descricao");
    const arquivoInput = document.getElementById("projeto-arquivo");
    const botaoAdicionar = form.querySelector(".projetos-form__submit");

    const erroForm = criar("p", "projetos-form__error");
    erroForm.setAttribute("role", "alert");
    erroForm.style.color = "#9b1c2e";
    erroForm.hidden = true;
    botaoAdicionar.before(erroForm);

    function mostrarErroForm(texto) {
        erroForm.textContent = texto;
        erroForm.hidden = false;
        window.showToast(texto, "error");
    }

    function limparErroForm() {
        erroForm.textContent = "";
        erroForm.hidden = true;
    }

    function atualizarEstadoBotao() {
        const camposObrigatorios = Array.from(
            form.querySelectorAll("[required]")
        );

        const todosPreenchidos = camposObrigatorios.every((campo) => {
            return campo.checkValidity() &&
                String(campo.value).trim() !== "";
        });

        botaoAdicionar.disabled = !todosPreenchidos;
    }

    form.addEventListener("input", atualizarEstadoBotao);
    form.addEventListener("change", atualizarEstadoBotao);

    atualizarEstadoBotao();

    function atualizarContadorDescricao() {
        contador.textContent = `${descricao.value.length}/280 caracteres`;
    }

    descricao.addEventListener("input", atualizarContadorDescricao);

    arquivoInput.addEventListener("change", () => {
        const arquivos = Array.from(arquivoInput.files);
        document.getElementById("nome-arquivo").textContent =
            arquivos.map(arquivo => arquivo.name).join(", ");
    });

    // O mesmo content_type precisa ir na geração da URL e no PUT (ele fica assinado na URL).
    const tipoDoArquivo = (arquivo) => arquivo.type || "model/stl";

    // POST /projects/upload/generate_upload_url, depois PUT em cada URL assinada.
    async function enviarArquivos(nomeProjeto, arquivos) {
        const resposta = await window.apiFetch(`${API()}/projects/storage/upload`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                project_name: nomeProjeto,
                files: arquivos.map(arquivo => ({
                    file_name: arquivo.name,
                    size: arquivo.size,
                    content_type: tipoDoArquivo(arquivo)
                }))
            })
        });

        if (!resposta.ok) {
            throw new Error(await lerErroDaApi(resposta, "Não foi possível preparar o envio do arquivo."));
        }

        const urls = await resposta.json();

        await Promise.all(urls.map(async ({ upload_url }, i) => {
            const arquivo = arquivos[i];
            const envio = await fetch(upload_url, {
                method: "PUT",
                headers: { "Content-Type": tipoDoArquivo(arquivo) },
                body: arquivo
            });
            if (!envio.ok) {
                throw new Error(`Falha ao enviar o arquivo ${arquivo.name}.`);
            }
        }));

        return urls.map(({ object_key }, i) => ({
            title: arquivos[i].name,
            object_key,
            size: arquivos[i].size,
            content_type: tipoDoArquivo(arquivos[i])
        }));
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (!form.reportValidity()) return;

        limparErroForm();

        const dados = new FormData(form);
        const titulo = String(dados.get("nome")).trim();
        const arquivosSelecionados = Array.from(arquivoInput.files);

        const textoOriginal = botaoAdicionar.textContent;
        botaoAdicionar.disabled = true;
        botaoAdicionar.textContent = "Enviando...";

        try {
            const files = arquivosSelecionados.length
                ? await enviarArquivos(titulo, arquivosSelecionados)
                : [];

            // POST /projects/create (caminho ainda não confirmado no Swagger)
            const resposta = await window.apiFetch(`${API()}/projects/create`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: titulo,
                    date_end: String(dados.get("prazo")),
                    pieces_quantity: Number(dados.get("quantidade")),
                    category: String(dados.get("categoria")),
                    description: String(dados.get("descricao")).trim(),
                    urgency: String(dados.get("prioridade")),
                    filament_id: String(dados.get("filamento")),
                    files,
                    technical_info: String(dados.get("informacoesTecnicas") || "")
                })
            });

            if (!resposta.ok) {
                throw new Error(await lerErroDaApi(resposta, "Não foi possível adicionar o projeto."));
            }

            try {
                await carregarProjetos();
                estadoLista = "ok";
            } catch (erro) {
                console.error(erro);
            }

            filtroAtual = "todos";
            busca.value = "";

            abas.forEach(aba => {
                const ativa = aba.dataset.filter === "todos";
                aba.classList.toggle("active", ativa);
                aba.setAttribute("aria-pressed", String(ativa));
            });

            renderizarProjetos();
            fecharModal();
            form.reset();
            document.getElementById("nome-arquivo").textContent = "";
            atualizarContadorDescricao();
            window.showToast("Projeto adicionado com sucesso.");
        } catch (erro) {
            console.error(erro);
            mostrarErroForm(
                erro instanceof TypeError
                    ? "Erro de conexão. Tente novamente."
                    : erro.message || "Não foi possível adicionar o projeto."
            );
        } finally {
            botaoAdicionar.textContent = textoOriginal;
            atualizarEstadoBotao();
        }
    });

    /* ---------- Teclado ---------- */

    pagina.querySelectorAll("[data-filter]").forEach(aba => {
        aba.setAttribute(
            "aria-pressed",
            String(aba.dataset.filter === filtroAtual)
        );
    });

    document.addEventListener("keydown", event => {
        if (!pagina.isConnected) return;
        if (!modalAberto || event.key !== "Escape") return;
        fecharModal();
    });

    document.addEventListener("keydown", event => {
        if (!pagina.isConnected) return;
        if (!modalAberto || event.key !== "Tab") return;

        const elementos = Array.from(
            modalAberto.querySelectorAll(
                "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]"
            )
        ).filter(elemento => elemento.getClientRects().length > 0);

        if (!elementos.length) return;

        const primeiro = elementos[0];
        const ultimo = elementos[elementos.length - 1];

        if (event.shiftKey && document.activeElement === primeiro) {
            event.preventDefault();
            ultimo.focus();
        } else if (!event.shiftKey && document.activeElement === ultimo) {
            event.preventDefault();
            primeiro.focus();
        } else if (!elementos.includes(document.activeElement)) {
            event.preventDefault();
            primeiro.focus();
        }
    });

    /* ---------- Carga inicial ---------- */

    renderizarProjetos();

    const [resultadoProjetos] = await Promise.allSettled([
        carregarProjetos(),
        carregarFilamentos()
    ]);

    if (resultadoProjetos.status === "fulfilled") {
        estadoLista = "ok";
    } else {
        console.error(resultadoProjetos.reason);
        estadoLista = "erro";
    }

    renderizarProjetos();

    const projetoSolicitado = new URLSearchParams(window.location.search).get("projeto");
    if (projetoSolicitado) {
        const alvo = projetos.find(
            p => p.id === projetoSolicitado ||
                p.idCurto === projetoSolicitado.toUpperCase()
        );
        if (alvo) abrirDetalhes(alvo.id);
    }
};