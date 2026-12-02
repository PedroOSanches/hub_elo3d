const etapasProjetoAACD = [
  { status: "received", label: "Recebido" },
  { status: "in_progress", label: "Produção" },
  { status: "finalized", label: "Finalização" },
  { status: "delivered", label: "Entrega" },
];


const descricoesStatusAACD = {
  waiting_for_partner: {
    descricao: "Aguardando parceiro",
    icone: "atividade-aguardando.svg",
  },
  received: {
    descricao: "Projeto recebido pelo parceiro",
    icone: "atividade-producao.svg",
  },
  in_progress: {
    descricao: "Entrou em produção",
    icone: "atividade-producao.svg",
  },
  finalized: {
    descricao: "Projeto concluído",
    icone: "atividade-concluido.svg",
  },
  delivered: {
    descricao: "Projeto entregue",
    icone: "atividade-concluido.svg",
  },

};

function obterStatusAtualProjeto(project) {
  const statuses = Object.entries(project.order_status || {});
  if (!statuses.length) {
    return "waiting_for_partner";
  }

  return statuses.reduce((latest, current) =>
    Date.parse(current[1]) > Date.parse(latest[1]) ? current : latest
  )[0];
}

function obterIdCurtoProjeto(project) {
  return String(project.id || "").slice(0, 8).toUpperCase();
}

function criarCardProjeto(project) {
  const currentStatus = obterStatusAtualProjeto(project);
  const currentStageIndex = etapasProjetoAACD.findIndex(
    (stage) => stage.status === currentStatus
  );
  const card = document.createElement("article");
  card.className = "aacd-dashboard__project-card";

  const idContainer = document.createElement("div");
  idContainer.className = "aacd-dashboard__project-id";
  const idLabel = document.createElement("span");
  idLabel.textContent = `#${obterIdCurtoProjeto(project) || "—"}`;
  idContainer.append(idLabel);

  const projectInfo = document.createElement("div");
  projectInfo.className = "aacd-dashboard__project-info";
  const title = document.createElement("h3");
  title.textContent = project.title || "Projeto sem título";

  const progress = document.createElement("ol");
  progress.className = "aacd-dashboard__progress";
  progress.setAttribute(
    "aria-label",
    `Etapas do projeto ${obterIdCurtoProjeto(project)}`
  );
  progress.style.setProperty(
    "--progresso",
    `${Math.max(0, currentStageIndex) / (etapasProjetoAACD.length - 1) * 100}%`
  );

  etapasProjetoAACD.forEach((stage, index) => {
    const item = document.createElement("li");
    item.textContent = stage.label;
    if (index < currentStageIndex) {
      item.classList.add("completed");
    } else if (index === currentStageIndex) {
      item.classList.add("current");
      item.setAttribute("aria-current", "step");
    }
    progress.append(item);
  });


  projectInfo.append(title, progress);

  const link = document.createElement("a");
  link.className = "aacd-dashboard__project-link";
  link.href = `/projetos-aacd?status=andamento&projeto=${encodeURIComponent(project.id)}`;
  link.setAttribute("aria-label", `Ver detalhes do projeto ${title.textContent}`);
  link.textContent = "→";

  card.append(idContainer, projectInfo, link);
  return card;
}

function obterAtividadesRecentes(projects) {
  return projects
    .flatMap((project) =>
      Object.entries(project.order_status || {}).map(([status, timestamp]) => ({
        projeto: project,
        status,
        timestamp,
      }))
    )
    .filter((activity) => descricoesStatusAACD[activity.status])
    .sort(
      (left, right) =>
        Date.parse(right.timestamp) - Date.parse(left.timestamp)
    )
    .slice(0, 3);
}


function renderizarAtividades(projects) {
  const list = document.querySelector(".aacd-dashboard__activity-list");
  if (!list) {
    return;
  }


  list.replaceChildren();
  const activities = obterAtividadesRecentes(projects);


  if (!activities.length) {
    const emptyMessage = document.createElement("li");
    emptyMessage.className = "aacd-dashboard__empty";
    emptyMessage.textContent = "Nenhuma atividade registrada.";
    list.append(emptyMessage);
    return;
  }


  activities.forEach((activity) => {
    const item = document.createElement("li");
    item.className = "aacd-dashboard__activity-item";

    const iconContainer = document.createElement("span");
    iconContainer.className = "aacd-dashboard__activity-icon";
    const image = document.createElement("img");
    image.src = `assets/icons/${descricoesStatusAACD[activity.status].icone}`;
    image.alt = "";
    iconContainer.append(image);

    const info = document.createElement("div");
    info.className = "aacd-dashboard__activity-info";
    const projectName = document.createElement("strong");
    projectName.textContent =
      `${activity.projeto.title || "Projeto"} #${obterIdCurtoProjeto(activity.projeto)}`;
    const description = document.createElement("span");
    description.textContent = descricoesStatusAACD[activity.status].descricao;
    info.append(projectName, description);
    item.append(iconContainer, info);
    list.append(item);
  });
}

window.initDashboardAACD = async function () {
  const getData = window.getDashboardData;
  if (typeof getData !== "function") {
    throw new Error("O carregador de dados do dashboard não está disponível.");
  }

  const sessionUser = await getData("/auth/me", "a sessão");
  if (!sessionUser?.user_id) {
    throw new Error("A sessão não retornou o identificador do usuário.");
  }

  const userId = encodeURIComponent(sessionUser.user_id);
  const nomes = ["user", "projects", "printers", "users"];
  const [userRes, projectsRes, printersRes, usersRes] = await Promise.allSettled([
    getData(`/user/get_user/${userId}`, "o perfil da AACD"),
    getData("/projects/get_all", "os projetos"),
    getData("/printer/list", "as impressoras da rede"),
    getData("/user/get_all_users", "os parceiros", true),
  ]);

  const valor = (res, padrao) => (res.status === "fulfilled" ? res.value : padrao);

  const user = valor(userRes, {});
  const projects = valor(projectsRes, []);
  const printers = valor(printersRes, null);
  const users = valor(usersRes, null);

  [userRes, projectsRes, printersRes, usersRes].forEach((r) => {
    if (r.status === "rejected") console.error("Falha ao carregar:", r.reason);
  });

  const statusByProject = projects.map((project) => ({
    project,
    status: obterStatusAtualProjeto(project),
  }));
  const ongoingStatuses = new Set(["received", "in_progress"]);
  const completedStatuses = new Set(["finalized", "delivered"]);
  const ongoingProjects = statusByProject
    .filter(({ status }) => ongoingStatuses.has(status))
    .map(({ project }) => project)
    .sort(
      (left, right) => Date.parse(left.date_end) - Date.parse(right.date_end)
    );
  const availableCount = statusByProject.filter(
    ({ status }) => status === "waiting_for_partner"
  ).length;
  const completedCount = statusByProject.filter(
    ({ status }) => completedStatuses.has(status)
  ).length;
  const printerCounts = (printers || []).reduce(
    (counts, printer) => {
      if (printer.status === "disponivel") counts.disponiveis += 1;
      else if (printer.status === "em_uso") counts.emUso += 1;
      else if (printer.status === "inativa") counts.indisponiveis += 1;
      return counts;
    },
    { disponiveis: 0, emUso: 0, indisponiveis: 0 }
  );
  const partnerCount = Array.isArray(users)
    ? users.filter((item) => item.role === "user").length
    : "—";

  document.querySelector('[data-indicador="parceiros"]').textContent =
    Array.isArray(users)
      ? users.filter((item) => item.role === "user").length
      : "—";

  const formatar = (n) => (printers ? String(n).padStart(2, "0") : "—");
  document.querySelector('[data-impressora="disponiveis"]').textContent = formatar(printerCounts.disponiveis);
  document.querySelector('[data-impressora="emUso"]').textContent = formatar(printerCounts.emUso);
  document.querySelector('[data-impressora="indisponiveis"]').textContent = formatar(printerCounts.indisponiveis);
  
  document.getElementById("aacd-user-name").textContent =
    user.name || "Equipe AACD";
  document.querySelector('[data-indicador="andamento"]').textContent =
    ongoingProjects.length;
  document.querySelector('[data-indicador="concluidos"]').textContent =
    completedCount;
  document.querySelector('[data-indicador="disponiveis"]').textContent =
    availableCount;
  document.querySelector('[data-indicador="parceiros"]').textContent =
    users.filter((item) => item.role === "user").length;

  document.querySelector('[data-impressora="disponiveis"]').textContent =
    String(printerCounts.disponiveis).padStart(2, "0");
  document.querySelector('[data-impressora="emUso"]').textContent =
    String(printerCounts.emUso).padStart(2, "0");
  document.querySelector('[data-impressora="indisponiveis"]').textContent =
    String(printerCounts.indisponiveis).padStart(2, "0");


  const projectList = document.querySelector("[data-dashboard-projects]");
  projectList.replaceChildren();
  if (!ongoingProjects.length) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "aacd-dashboard__empty";
    emptyMessage.textContent = "Nenhum projeto em andamento.";
    projectList.append(emptyMessage);
  } else {
    ongoingProjects.slice(0, 3).forEach((project) => {
      projectList.append(criarCardProjeto(project));
    });
  }


  renderizarAtividades(projects);
};
