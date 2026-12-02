const app = document.getElementById("app");
const ROUTER_API_BASE_URL = window.ENV.API_BASE_URL;
let refreshPromise = null;
let sessionRedirectInProgress = false;
let routeLoadingCount = 0;

function beginRouteLoading() {
  routeLoadingCount += 1;
  const loader = document.getElementById("route-loading");
  if (!loader) return;
  loader.hidden = false;
  loader.setAttribute("aria-busy", "true");
}

function endRouteLoading() {
  routeLoadingCount = Math.max(0, routeLoadingCount - 1);
  if (routeLoadingCount > 0) return;
  const loader = document.getElementById("route-loading");
  if (!loader) return;
  loader.hidden = true;
  loader.setAttribute("aria-busy", "false");
}

const routes = {
  "/": {
    page: "pages/home.html",
    title: "Elo3D Hub",
    style: null,
    background: "#F6E8DA",
  },
  "/como-funciona": {
    page: "pages/home.html",
    title: "Como funciona - Elo3D Hub",
    style: null,
    background: "#F6E8DA",
    target: "como-funciona",
  },
  "/rede": {
    page: "pages/home.html",
    title: "Rede - Elo3D Hub",
    style: null,
    background: "#F6E8DA",
    target: "rede",
  },
  "/quem-somos": {
    page: "pages/home.html",
    title: "Quem somos - Elo3D Hub",
    style: null,
    background: "#F6E8DA",
    target: "quem-somos",
  },
  "/termos-de-uso": {
    page: "pages/termos-de-uso.html",
    title: "Termos de Uso - Elo3D Hub",
    style: "style/termos-de-uso.css?v=1",
    background: "#F6E8DA",
  },
  "/login": {
    page: "pages/login.html",
    title: "Login - Hub Elo3D",
    style: "style/login.css",
    background: "#F4F0E5",
  },
  "/cadastro": {
    page: "pages/login.html",
    title: "Cadastro - Elo3D",
    style: "style/login.css",
    background: "#F4F0E5",
  },
  "/cadastro/instituicao": {
    page: "pages/login.html",
    title: "Cadastro da instituição - Elo3D",
    style: "style/login.css",
    background: "#F4F0E5",
  },
  "/meus-projetos": {
    page: "pages/meus-projetos.html",
    title: "Meus Projetos - Elo3D",
    style: "style/meus-projetos.css?v=3",
    background: "#F6F0E4",
  },
  "/projetos-disponiveis": {
    page: "pages/ProjetosDisponiveis.html",
    title: "Projetos Disponíveis - Elo3D",
    style: "style/ProjetosDisponiveis.css?v=2",
    background: "#F6F0E4",
  },
  "/dashboard-aacd": {
    page: "pages/dashboard-aacd.html",
    title: "Dashboard AACD - Elo3D Hub",
    style: "style/dashboard-aacd.css?v=1",
    background: "#F4F0E5",
  },
  "/dashboard-parceiro": {
    page: "pages/dashboard-parceiro.html",
    title: "Dashboard - Elo3D Hub",
    style: "style/dashboard-parceiro.css?v=6",
    background: "#F4F0E5",
  },
  "/perfil": {
    page: "pages/perfil-parceiro.html",
    title: "Perfil - Elo3D Hub",
    style: "style/perfil-parceiro.css",
    background: "#F4F0E5",
  },
  "/perfil-hospital": {
    page: "pages/perfil-hospital.html",
    title: "Perfil - Elo3D Hub",
    style: "style/perfil-hospital.css",
    background: "#F4F0E5",
  },
  "/gerenciamento": {
    page: "pages/gerenciamento.html",
    title: "Membros da equipe - Elo3D Hub",
    style: "style/gerenciamento.css",
    background: "#F4F0E5",
  },
  "/minhas-impressoras": {
    page: "pages/MinhasImpressoras.html",
    title: "Minhas Impressoras - Elo3D Hub",
    style: "style/MinhasImpressoras.css",
    background: "#F4F0E5",
  },
  "/projetos-aacd": {
    page: "pages/projetos-aacd.html",
    title: "Projetos AACD - Elo3D Hub",
    style: "style/projetos-aacd.css",
    background: "#F4F0E5",
  },
  "/rede-aacd": {
    page: "pages/rede-aacd.html",
    title: "Projetos AACD - Elo3D Hub",
    style: "style/rede-aacd.css",
    background: "#F4F0E5",
  },
};
const api_router = axios.create({
  baseURL: ROUTER_API_BASE_URL,
  withCredentials: true,
});

const publicRoutes = new Set([
  "/",
  "/como-funciona",
  "/rede",
  "/quem-somos",
  "/termos-de-uso",
  "/login",
  "/cadastro",
  "/cadastro/instituicao",
]);
const protectedRoutes = new Set(
  Object.keys(routes).filter((route) => !publicRoutes.has(route)),
);
protectedRoutes.add("/dashboard");

function getUserRole() {
  const savedUser = localStorage.getItem("elo3d-user");

  if (savedUser) {
    try {
      const user = JSON.parse(savedUser);
      if (user?.role) return user.role;
    } catch (error) {
      console.error("Usuário salvo inválido:", error);
    }
  }

  return localStorage.getItem("elo3d-role") || "hospital_user";
}

function getDashboardRoute() {
  const role = getUserRole().toLowerCase();
  return role === "admin" || role === "user"
    ? "/dashboard-parceiro"
    : "/dashboard-aacd";
}

window.getUserRole = getUserRole;

function getCurrentRoute() {
  return window.location.pathname.replace(/\/+$/, "") || "/";
}

function showAuthMessage(title, text) {
  let message = document.getElementById("auth-route-message");

  if (!message) {
    message = document.createElement("div");
    message.id = "auth-route-message";
    message.setAttribute("role", "alert");
    message.setAttribute("aria-live", "assertive");
    document.body.appendChild(message);
  }

  message.innerHTML = `
    <strong>${title}</strong>
    <span>${text}</span>
  `;

  Object.assign(message.style, {
    alignItems: "center",
    background: "#fff4e5",
    border: "1px solid #e6a23c",
    borderRadius: "12px",
    boxShadow: "0 8px 24px rgba(67, 45, 28, 0.18)",
    color: "#6b4218",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    left: "50%",
    maxWidth: "calc(100% - 32px)",
    padding: "16px 22px",
    position: "fixed",
    textAlign: "center",
    top: "24px",
    transform: "translateX(-50%)",
    width: "360px",
    zIndex: "9999",
  });

  Object.assign(message.querySelector("strong").style, {
    color: "#8a4b08",
    fontSize: "16px",
  });
  Object.assign(message.querySelector("span").style, {
    fontSize: "14px",
    lineHeight: "1.4",
  });

  clearTimeout(showAuthMessage.timeoutId);
  message.hidden = false;
  message.style.display = "flex";
  showAuthMessage.timeoutId = setTimeout(() => {
    message.hidden = true;
    message.style.display = "none";
  }, 3000);
}

function handleExpiredSession() {
  localStorage.removeItem("elo3d-user");
  localStorage.removeItem("elo3d-role");
  showAuthMessage("Sessão expirada", "Faça login novamente para continuar.");

  if (!publicRoutes.has(getCurrentRoute()) && !sessionRedirectInProgress) {
    sessionRedirectInProgress = true;
    window.history.replaceState({}, "", "/login");
    renderRoute().finally(() => {
      sessionRedirectInProgress = false;
      showAuthMessage(
        "Sessão expirada",
        "Faça login novamente para continuar.",
      );
    });
  }
}

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${ROUTER_API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Não foi possível renovar a sessão.");
        }
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function apiFetch(url, options = {}) {
  const { retryOnUnauthorized = true, ...requestOptions } = options;
  const response = await fetch(url, {
    ...requestOptions,
    cache: requestOptions.cache ?? "no-store",
    credentials: "include",
  });

  if (response.status !== 401) {
    return response;
  }

  if (!retryOnUnauthorized) {
    handleExpiredSession();
    return response;
  }

  try {
    await refreshAccessToken();
    return apiFetch(url, {
      ...requestOptions,
      retryOnUnauthorized: false,
    });
  } catch (error) {
    console.error("Não foi possível renovar o token:", error);
    handleExpiredSession();
    return response;
  }
}

window.apiFetch = apiFetch;

async function ensureAuthenticated() {
  const response = await apiFetch(`${ROUTER_API_BASE_URL}/auth/me`);

  if (!response.ok) {
    if (response.status !== 401) {
      console.error(
        `Não foi possível validar a sessão. Status: ${response.status}`,
      );
    }
    return false;
  }

  const user = await response.json().catch(() => null);
  if (user?.role) {
    localStorage.setItem("elo3d-role", user.role);
  }

  return true;
}

function showLoginRequiredMessage() {
  showAuthMessage(
    "Acesso restrito",
    "Você precisa estar logado para acessar esta página.",
  );
}

function loadRouteStyle(stylePath) {
  document.getElementById("route-style")?.remove();

  if (!stylePath) {
    return;
  }

  const style = document.createElement("link");
  style.id = "route-style";
  style.rel = "stylesheet";
  style.href = stylePath;
  document.head.appendChild(style);
}

async function getDashboardData(endpoint, label, emptyOnNotFound = false) {
  const response = await window.apiFetch(`${ROUTER_API_BASE_URL}${endpoint}`);

  if (emptyOnNotFound && response.status === 404) {
    return [];
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = Array.isArray(body?.detail)
      ? body.detail.map((item) => item.msg).join(" ")
      : body?.detail || body?.message;
    throw new Error(detail || `Não foi possível carregar ${label}.`);
  }

  if (body === null) {
    throw new Error(`A API retornou uma resposta inválida para ${label}.`);
  }

  return body;
}

window.getDashboardData = getDashboardData;

function getCurrentProjectStatus(project) {
  const statuses = Object.entries(project.order_status || {});
  if (!statuses.length) {
    return "waiting_for_partner";
  }

  return statuses.reduce((latest, current) =>
    Date.parse(current[1]) > Date.parse(latest[1]) ? current : latest,
  )[0];
}

function formatDashboardDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    String(value || "").slice(0, 10),
  );
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "—";
}

window.initDashboardParceiro = async function () {
  await customElements.whenDefined("card-dashboard");

  const sessionUser = await getDashboardData("/auth/me", "a sessão");
  if (!sessionUser?.user_id) {
    throw new Error("A sessão não retornou o identificador do usuário.");
  }

  const userId = encodeURIComponent(sessionUser.user_id);
  const [user, projects, printers, availableProjects] = await Promise.all([
    getDashboardData(`/user/get_user/${userId}`, "o perfil do parceiro"),
    getDashboardData("/projects/get_all", "os projetos do parceiro"),
    getDashboardData("/printer/list", "as impressoras do parceiro"),
    getDashboardData(
      "/projects/available_projects",
      "os projetos disponíveis",
      true,
    ),
  ]);

  const currentStatus = (project) => getCurrentProjectStatus(project);
  const inProgressCount = projects.filter((project) =>
    ["received", "in_progress"].includes(currentStatus(project)),
  ).length;
  const completedCount = projects.filter((project) =>
    ["finalized", "delivered"].includes(currentStatus(project)),
  ).length;
  const activePrintersCount = printers.filter(
    (printer) => printer.status !== "inativa",
  ).length;

  document.getElementById("partner-name").textContent = user.name || "Parceiro";
  document.getElementById("partner-in-progress-count").textContent =
    inProgressCount;
  document.getElementById("partner-completed-count").textContent =
    completedCount;
  document.getElementById("partner-available-count").textContent =
    availableProjects.length;
  document.getElementById("partner-active-printers-count").textContent =
    activePrintersCount;

  const printersById = new Map(
    printers.map((printer) => [String(printer.id), printer]),
  );
  const statusLabels = {
    waiting_for_partner: { className: "waiting", label: "Aguardando parceiro" },
    received: { className: "progress", label: "Recebido" },
    in_progress: { className: "progress", label: "Em produção" },
    finalized: { className: "done", label: "Finalizado" },
    delivered: { className: "done", label: "Entregue" },
  };
  const projectList = document.getElementById("partner-project-list");
  projectList.replaceChildren();

  if (!projects.length) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "partner-project-empty";
    emptyMessage.textContent = "Nenhum projeto associado às suas impressoras.";
    projectList.append(emptyMessage);
  } else {
    const sortedProjects = [...projects].sort(
      (left, right) => Date.parse(left.date_end) - Date.parse(right.date_end),
    );

    sortedProjects.forEach((project) => {
      const currentProjectStatus = currentStatus(project);
      const status = statusLabels[currentProjectStatus] || {
        className: "waiting",
        label: currentProjectStatus,
      };
      const printer = printersById.get(String(project.printer_id));
      const row = document.createElement("project-row");

      row.setAttribute("name", project.title || "Projeto");
      row.setAttribute("printer", printer?.apelido || "—");
      row.setAttribute("status", status.className);
      row.setAttribute("status-label", status.label);
      row.setAttribute("due-date", formatDashboardDate(project.date_end));
      row.setAttribute("hide-detail", "");
      projectList.append(row);
    });
  }

  const printerStatusLabels = {
    disponivel: "Online",
    em_uso: "Em produção",
    inativa: "Pausa",
  };
  const printerCard = document.getElementById("card-impressoras");
  printerCard?.setItems(
    printers.map((printer) => ({
      nome: printer.apelido,
      status: printerStatusLabels[printer.status] || printer.status,
    })),
  );
};

async function renderRoute() {
  beginRouteLoading();
  try {
    await renderRouteContent();
  } finally {
    endRouteLoading();
  }
}

async function renderRouteContent() {
  const currentRoute = getCurrentRoute();

  if (protectedRoutes.has(currentRoute) && !(await ensureAuthenticated())) {
    return;
  }

  const route =
    currentRoute === "/dashboard" || currentRoute === "/dashboard-aacd"
      ? routes[getDashboardRoute()]
      : routes[currentRoute] || routes["/"];

  try {
    const response = await fetch(route.page, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`Não foi possível carregar a página: ${route.page}`);
    }

    app.innerHTML = await response.text();
    loadRouteStyle(route.style);
    document.title = route.title;
    document.body.style.backgroundColor = route.background;
    window.lucide?.createIcons();

    if (route.target) {
      document.getElementById(route.target)?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }

    if (route.page === "pages/login.html") {
      window.initLoginPage?.();
    }

    if (route.page === "pages/perfil-parceiro.html") {
      await window.initPerfilParceiro?.();
    }

    if (route.page === "pages/perfil-hospital.html") {
      await window.initPerfilHospital?.();
    }

    if (route.page === "pages/gerenciamento.html") {
      if (!document.getElementById("team-member-style")) {
        const teamMemberStyle = document.createElement("link");
        teamMemberStyle.id = "team-member-style";
        teamMemberStyle.rel = "stylesheet";
        teamMemberStyle.href = "style/components/team_member.css";
        document.head.appendChild(teamMemberStyle);
      }

      await customElements.whenDefined("team-member");
      await window.initGerenciamento?.();
    }

    if (route.page === "pages/meus-projetos.html") {
      await window.initProjectsPage?.();
    }

    if (route.page === "pages/MinhasImpressoras.html") {
      await window.initMinhasImpressoras?.();
    }

    if (route.page === "pages/ProjetosDisponiveis.html") {
      await window.initProjetosDisponiveis?.();
    }

    if (route.page === "pages/dashboard-aacd.html") {
      await window.initDashboardAACD?.();
    }

    if (route.page === "pages/dashboard-parceiro.html") {
      await window.initDashboardParceiro?.();
      await window.initProjectsPage?.();
    }

    if (route.page === "pages/projetos-aacd.html") {
      await window.initProjetosAACD?.();
    }

    if (route.page === "pages/rede-aacd.html") {
      await window.initRedeAACD?.();
    }
  } catch (error) {
    console.error(error);
    app.innerHTML = `
      <main class="route-error">
        <h1>Não foi possível carregar esta página.</h1>
        <a href="/">Voltar para o início</a>
      </main>`;
  }
}

document.addEventListener("click", async (event) => {
  if (event.defaultPrevented) {
    return;
  }

  const link = event
    .composedPath()
    .find((element) => element instanceof HTMLAnchorElement);

  if (
    !link ||
    link.origin !== window.location.origin ||
    !link.pathname.startsWith("/")
  ) {
    return;
  }

  if (link.hash && link.pathname === window.location.pathname) {
    return;
  }

  event.preventDefault();

  window.history.pushState({}, "", `${link.pathname}${link.search}`);
  renderRoute();
});

async function logout() {
  let logoutSucceeded = false;
  try {
    const response = await fetch(`${ROUTER_API_BASE_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("A API não conseguiu encerrar a sessão.");
    }
    logoutSucceeded = true;
  } catch (error) {
    console.error("Não foi possível fazer logout:", error);
    window.showToast(
      error instanceof Error ? error.message : "Não foi possível encerrar a sessão.",
      "error",
    );
  } finally {
    localStorage.removeItem("elo3d-user");
    localStorage.removeItem("elo3d-role");
    if (logoutSucceeded) {
      window.showToast("Você saiu da sua conta.");
    }
    window.history.pushState({}, "", "/");
    await renderRoute();
  }
}



document.addEventListener("app-logout", logout);
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-logout]")) {
    logout();
  }
});

window.addEventListener("popstate", renderRoute);
renderRoute();
