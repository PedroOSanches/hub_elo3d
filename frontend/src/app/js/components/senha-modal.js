async function initPasswordModal(userId) {
  const modalResponse = await fetch('pages/components/senha-modal.html', {
    cache: 'no-store',
  });
  if (!modalResponse.ok) {
    throw new Error('Não foi possível carregar o modal de senha.');
  }

  document.getElementById('app').insertAdjacentHTML(
    'beforeend',
    await modalResponse.text()
  );

  if (!document.getElementById('senha-modal-style')) {
    const modalStyle = document.createElement('link');
    modalStyle.id = 'senha-modal-style';
    modalStyle.rel = 'stylesheet';
    modalStyle.href = 'style/components/senha-modal.css?v=2';
    document.head.appendChild(modalStyle);
  }

  const dialog = document.getElementById('dlg-senha');
  const form = document.getElementById('form-senha');
  const novaSenha = document.getElementById('s-nova');
  const confirmarSenha = document.getElementById('s-conf');
  const erro = document.getElementById('senha-erro');
  const botaoSalvar = document.getElementById('senha-submit');

  const clearFeedback = () => {
    erro.hidden = true;
    erro.textContent = '';
  };

  document.querySelector('[data-open-password]')?.addEventListener('click', () => {
    form.reset();
    clearFeedback();
    dialog.showModal();
  });

  dialog.querySelector('[data-close-password]')?.addEventListener('click', () => {
    form.reset();
    clearFeedback();
    dialog.close();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFeedback();

    const senha = novaSenha.value;
    const confirmacao = confirmarSenha.value;
    const requisitosPendentes = [];
    if (senha.length < 8) requisitosPendentes.push('ao menos 8 caracteres');
    if (!/[a-z]/.test(senha)) requisitosPendentes.push('uma letra minúscula');
    if (!/[A-Z]/.test(senha)) requisitosPendentes.push('uma letra maiúscula');
    if (!/\d/.test(senha)) requisitosPendentes.push('um número');
    if (!/[@$!%*?&]/.test(senha)) {
      requisitosPendentes.push('um símbolo (@$!%*?&)');
    }

    if (requisitosPendentes.length) {
      erro.textContent = `A senha precisa ter ${requisitosPendentes.join(', ')}.`;
      erro.hidden = false;
      novaSenha.focus();
      return;
    }

    if (senha !== confirmacao) {
      erro.textContent = 'A confirmação não confere com a nova senha.';
      erro.hidden = false;
      confirmarSenha.focus();
      return;
    }

    botaoSalvar.disabled = true;
    botaoSalvar.textContent = 'Salvando...';
    form.setAttribute('aria-busy', 'true');

    try {
      const response = await window.apiFetch(
        `${window.ENV.API_BASE_URL}/user/update_user`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userId,
            new_password: senha,
          }),
        }
      );
      const body = await response.json().catch(() => null);

      if (!response.ok) {
        const detail = body?.detail;
        const message = typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((item) => item.msg).join(' ')
            : body?.message;
        throw new Error(message || 'Não foi possível alterar a senha.');
      }

      dialog.close();
      form.reset();
      window.showToast('Senha alterada com sucesso.');
    } catch (error) {
      console.error('Falha ao alterar a senha:', error);
      erro.textContent = error instanceof Error
        ? error.message
        : 'Erro de conexão. Tente novamente.';
      erro.hidden = false;
      window.showToast(erro.textContent, 'error');
    } finally {
      botaoSalvar.disabled = false;
      botaoSalvar.textContent = 'Salvar senha';
      form.setAttribute('aria-busy', 'false');
    }
  });
}

window.initPasswordModal = initPasswordModal;
