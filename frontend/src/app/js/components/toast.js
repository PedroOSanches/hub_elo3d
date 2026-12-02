window.showToast = (message, type = 'success') => {
  if (typeof window.Toastify !== 'function') {
    console.error('Toastify não está disponível.');
    return;
  }

  const colors = {
    success: '#287a45',
    error: '#b3261e',
    info: '#9f002d',
  };

  window.Toastify({
    text: String(message),
    duration: type === 'error' ? 5000 : 3500,
    close: true,
    gravity: 'top',
    position: 'right',
    stopOnFocus: true,
    style: {
      background: colors[type] || colors.info,
      borderRadius: '8px',
      boxShadow: '0 4px 14px rgba(40, 30, 20, 0.2)',
      fontFamily: 'Sora, sans-serif',
    },
  }).showToast();
};

window.getToastErrorMessage = (error, fallback) => {
  const detail = error?.response?.data?.detail ?? error?.response?.data?.message;
  const message = Array.isArray(detail)
    ? detail.map((item) => item.msg || item.message || String(item)).join(' ')
    : detail || error?.message;

  if (typeof message === 'string' && message.trim()) return message;
  if (message != null) return JSON.stringify(message);
  return fallback;
};
