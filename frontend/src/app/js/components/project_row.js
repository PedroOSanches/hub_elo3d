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

    this.dataset.project = `${name} ${printer}`.toLowerCase();
    this.shadowRoot.innerHTML = `
      <link rel="stylesheet" href="style/components/project_row.css?v=2">
      <div class="row${compact ? ' row--compact' : ''}" role="row">
        <div role="cell" data-label="Projeto">${name}</div>
        <div role="cell" data-label="Impressora">${printer}</div>
        <div role="cell" data-label="Prazo">${dueDate}</div>
        ${compact ? '' : `<div role="cell" data-label="Status"><span class="status-label status-label--${status}">${statusLabel}</span></div>`}
        ${compact ? '' : `<div role="cell" class="project-action">
          <button class="project-detail-link" type="button" aria-label="Ver ${name}">›</button>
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
