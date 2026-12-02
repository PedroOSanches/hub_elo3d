async function initGerenciamento() {
  const sessionResponse = await window.apiFetch(
    `${window.ENV.API_BASE_URL}/auth/me`,
  );
  if (!sessionResponse.ok) {
    throw new Error("Não foi possível validar a permissão do usuário.");
  }

  const sessionUser = await sessionResponse.json();
  const role = sessionUser.role || window.getUserRole?.() || "";
  const isHospitalUser = role.toLowerCase() === "user_hospital";
  const currentUserResponse = await window.apiFetch(
    `${window.ENV.API_BASE_URL}/user/get_user/${encodeURIComponent(sessionUser.user_id)}`,
  );
  if (!currentUserResponse.ok) {
    throw new Error("Não foi possível carregar os dados da instituição.");
  }
  const currentUser = await currentUserResponse.json();
  // Usuário "hospital" é a própria instituição: o id dele é o institution_id dos funcionários.
  const institutionId =
    currentUser.institution_id ||
    (currentUser.role === "hospital" ? currentUser.user_id : null);
  const institutionAddress = currentUser.address;

  // Backend guarda telefone como "tel:+55-11-5576-0777".
  // Para exibir/editar, tira o "tel:" e os separadores.
  function telefoneParaExibir(phone) {
    return String(phone || "").replace(/^tel:/i, "");
  }

  // Para enviar, normaliza para +55DDDNUMERO.
  function telefoneParaEnvio(phone) {
    const digits = String(phone || "").replace(/^tel:/i, "").replace(/\D/g, "");
    if (!digits) return "";
    return digits.startsWith("55") && digits.length >= 12
      ? `+${digits}`
      : `+55${digits}`;
  }

  // Lê a mensagem de erro do backend (aceita "detail" ou "message").
  async function lerErroDaApi(response, mensagemPadrao) {
    try {
      const error = await response.json();
      if (error.detail) {
        return typeof error.detail === "string"
          ? error.detail
          : JSON.stringify(error.detail);
      }
      return error.message || mensagemPadrao;
    } catch {
      return mensagemPadrao;
    }
  }

  // A lista de membros não derruba mais a página se a rota falhar (500).
  let allUsers = [];
  try {
    const membersResponse = await window.apiFetch(
      `${window.ENV.API_BASE_URL}/user/get_all_users`,
    );
    if (membersResponse.ok) {
      allUsers = await membersResponse.json();
    } else {
      console.error("Falha ao listar membros:", membersResponse.status);
    }
  } catch (error) {
    console.error("Falha ao listar membros:", error);
  }

  let members = allUsers
    .filter(
      (user) =>
        user.role === "user_hospital" &&
        institutionId &&
        user.institution_id === institutionId,
    )
    .map((user) => ({
      userId: user.user_id,
      name: user.name,
      email: user.email,
      phone: telefoneParaExibir(user.phone),
    }));

  const list = document.getElementById("member-list");
  const search = document.getElementById("member-search");
  const addButton = document.querySelector(".team-page__add");
  if (isHospitalUser) {
    addButton?.remove();
  }

  const modalResponse = await fetch("pages/components/membro-modal.html?v=2");
  if (!modalResponse.ok) {
    throw new Error("Não foi possível carregar o modal de membro.");
  }

  document
    .getElementById("app")
    .insertAdjacentHTML("beforeend", await modalResponse.text());

  if (!document.getElementById("membro-modal-style")) {
    const modalStyle = document.createElement("link");
    modalStyle.id = "membro-modal-style";
    modalStyle.rel = "stylesheet";
    modalStyle.href = "style/components/membro-modal.css?v=3";
    document.head.appendChild(modalStyle);
  }

  const modal = document.getElementById("member-modal");
  const form = document.getElementById("member-form");
  const modalTitle = document.getElementById("member-modal-title");
  const passwordField = document.getElementById("member-password-field");
  const passwordLabel = passwordField.querySelector("label");
  const passwordInput = document.getElementById("member-password");
  const emailInput = form.elements.email;
  const message = document.getElementById("member-form-message");
  const submitButton = modal.querySelector("[data-submit-member]");
  let editingMember = null;
  let enviando = false;

  function setButtonText(button, text) {
    const textElement = button?.shadowRoot?.querySelector(".custom-btn span");
    if (textElement) textElement.textContent = text;
  }

  function mostrarErro(texto) {
    message.textContent = texto;
    message.hidden = false;
    window.showToast(texto, "error");
  }

  function openMemberModal(member = null) {
    editingMember = member;
    form.reset();
    message.hidden = true;
    message.textContent = "";
    modalTitle.textContent = member ? "Editar membro" : "Adicionar membro";
    setButtonText(submitButton, member ? "Salvar" : "Adicionar");
    passwordLabel.textContent = member
      ? "Nova senha (opcional):"
      : "Senha do primeiro acesso:";
    passwordInput.required = !member;
    emailInput.readOnly = Boolean(member);

    if (member) {
      form.elements.name.value = member.name;
      form.elements.email.value = member.email;
      form.elements.phone.value = telefoneParaExibir(member.phone);
    }

    modal.showModal();
  }

  function renderMembers(query = "") {
    const normalizedQuery = query.trim().toLowerCase();
    list.replaceChildren(
      ...members
        .filter((member) =>
          `${member.name} ${member.email}`
            .toLowerCase()
            .includes(normalizedQuery),
        )
        .map((member) => {
          const element = document.createElement("team-member");
          element.setAttribute("user-id", member.userId || "");
          element.setAttribute("name", member.name);
          element.setAttribute("email", member.email);
          element.setAttribute("phone", member.phone);
          if (isHospitalUser) element.setAttribute("readonly", "");
          return element;
        }),
    );
  }

  search.addEventListener("input", () => renderMembers(search.value));

  addButton?.addEventListener("click", () => {
    openMemberModal();
  });

  modal.querySelectorAll("[data-close-member-modal]").forEach((button) => {
    button.addEventListener("click", () => {
      editingMember = null;
      modal.close();
    });
  });

  modal
    .querySelector("[data-submit-member]")
    ?.addEventListener("click", () => form.requestSubmit());

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (enviando) return;

    const data = new FormData(form);
    const updatedMember = {
      name: data.get("name"),
      email: data.get("email"),
      phone: telefoneParaEnvio(data.get("phone")),
    };

    enviando = true;
    try {
      // ---------- EDITAR ----------
      if (editingMember) {
        if (!editingMember.userId) {
          mostrarErro("Não foi possível identificar o membro para atualização.");
          return;
        }

        let response;
        try {
          response = await window.apiFetch(
            `${window.ENV.API_BASE_URL}/user/update_user`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                user_id: editingMember.userId,
                new_name: updatedMember.name,
                new_phone: updatedMember.phone,
                ...(passwordInput.value && {
                  new_password: passwordInput.value,
                }),
              }),
            },
          );
        } catch {
          mostrarErro("Erro de conexão. Tente novamente.");
          return;
        }

        if (!response.ok) {
          mostrarErro(
            await lerErroDaApi(response, "Não foi possível atualizar o membro."),
          );
          return;
        }

        Object.assign(editingMember, {
          name: updatedMember.name,
          phone: updatedMember.phone,
        });
        renderMembers(search.value);
        modal.close();
        editingMember = null;
        window.showToast("Membro atualizado.");
        return;
      }

      // ---------- CRIAR ----------
      // O institution_id vem do usuário logado (carregado no início da página).
      if (!institutionId) {
        mostrarErro("Seu usuário não está vinculado a uma instituição.");
        return;
      }

      const request = {
        name: updatedMember.name,
        email: updatedMember.email,
        password: passwordInput.value,
        phone: updatedMember.phone,
        role: "user_hospital",
        institution_id: institutionId,
        address: institutionAddress,
      };

      // Log temporário para depuração (remova depois).
      console.log("payload create:", { ...request, password: "***" });

      let response;
      try {
        response = await window.apiFetch(
          `${window.ENV.API_BASE_URL}/user/create`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
          },
        );
      } catch {
        mostrarErro("Erro de conexão. Tente novamente.");
        return;
      }

      if (!response.ok) {
        // Log temporário para depuração (remova depois).
        console.log("status:", response.status, await response.clone().text());
        mostrarErro(
          await lerErroDaApi(response, "Não foi possível adicionar o membro."),
        );
        return;
      }

      const createdUser = await response.json();
      members.push({
        ...updatedMember,
        userId: createdUser.user_id,
      });
      renderMembers(search.value);
      modal.close();
      editingMember = null;
      window.showToast("Membro adicionado.");
    } finally {
      enviando = false;
    }
  });

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      editingMember = null;
      modal.close();
    }
  });

  list.addEventListener("member-edit", (event) => {
    const member = members.find((item) => item.userId === event.detail.userId);
    if (member) openMemberModal(member);
  });

  list.addEventListener("member-delete", async (event) => {
    const member = members.find((item) => item.userId === event.detail.userId);
    if (!member?.userId) {
      window.showToast("Não foi possível identificar o membro para exclusão.", "error");
      return;
    }

    if (!window.confirm(`Deseja excluir o membro ${member.name}?`)) {
      return;
    }

    let response;
    try {
      response = await window.apiFetch(
        `${window.ENV.API_BASE_URL}/user/delete_user/${encodeURIComponent(member.userId)}`,
        { method: "DELETE" },
      );
    } catch {
      window.showToast("Erro de conexão. Tente novamente.", "error");
      return;
    }

    if (!response.ok) {
      window.showToast(
        await lerErroDaApi(response, "Não foi possível excluir o membro."),
        "error",
      );
      return;
    }

    members = members.filter((item) => item.userId !== member.userId);
    renderMembers(search.value);
    window.showToast("Membro excluído.");
  });

  renderMembers();
}

window.initGerenciamento = initGerenciamento;