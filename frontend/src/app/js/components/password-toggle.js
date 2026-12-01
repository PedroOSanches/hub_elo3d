document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;

  const toggle = event.target.closest('[data-password-toggle]');
  if (!toggle) return;

  const input = document.getElementById(toggle.getAttribute('aria-controls'));
  if (!(input instanceof HTMLInputElement)) return;

  const visible = input.type === 'password';
  input.type = visible ? 'text' : 'password';
  toggle.setAttribute('aria-pressed', String(visible));
  toggle.setAttribute(
    'aria-label',
    visible ? 'Ocultar senha' : 'Mostrar senha'
  );
});

document.addEventListener('reset', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;

  form.querySelectorAll('[data-password-toggle]').forEach((toggle) => {
    const input = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!(input instanceof HTMLInputElement)) return;

    input.type = 'password';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-label', 'Mostrar senha');
  });
});
