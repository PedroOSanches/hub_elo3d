class ProjectRow extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    const name = this.getAttribute('name') || 'Projeto';
    const printer = this.getAttribute('printer') || '-';
    const status = this.getAttribute('status') || 'waiting';
    const statusLabel = this.getAttribute('status-label') || 'Status';
    const dueDate = this.getAttribute('due-date') || '-';
    const compact = this.hasAttribute('compact');
    const hideDetail = this.hasAttribute('hide-detail');
    const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[character]);
    const safeName = escapeHTML(name);
    const safePrinter = escapeHTML(printer);
    const safeStatus = escapeHTML(status.replace(/[^a-zA-Z0-9_-]/g, ''));
    const safeStatusLabel = escapeHTML(statusLabel);
    const safeDueDate = escapeHTML(dueDate);

    this.dataset.project = `${name} ${printer}`.toLowerCase();
    
    this.shadowRoot.innerHTML = `
      <link rel="stylesheet" href="style/components/project_row.css?v=4">
      <div class="row${compact ? ' row--compact' : ''}${hideDetail ? ' row--no-detail' : ''}" role="row">
        <div role="cell">${safeName}</div>
        <div role="cell">${safePrinter}</div>
        <div role="cell">${safeDueDate}</div>
        ${compact ? '' : `<div role="cell"><span class="status-label status-label--${safeStatus}">${safeStatusLabel}</span></div>`}
        ${compact || hideDetail ? '' : `<div role="cell">
          <button class="project-detail-link" type="button" aria-label="Ver ${safeName}">›</button>
        </div>`}
      </div>
    `;



    const detailLink = this.shadowRoot.querySelector('.project-detail-link');
    detailLink?.addEventListener('click', event => {
      event.preventDefault();
      this.dispatchEvent(new CustomEvent('project-detail-request', {
        bubbles: true,
        composed: true,
        detail: { name, printer, status, statusLabel, dueDate }
      }));
    });
  }
}

customElements.define('project-row', ProjectRow);
