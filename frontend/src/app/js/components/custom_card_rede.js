class LabCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  escapar(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }

  connectedCallback() {
    const variant = this.getAttribute('variant');
    const css = this.getAttribute('css') || '../style/components/card_rede.css';

    if (variant === 'category') {
      const title = this.escapar(this.getAttribute('title') || '');
      const description = this.escapar(this.getAttribute('description') || '');
      const icon = this.escapar(this.getAttribute('icon') || 'ri-flask-line');

      this.shadowRoot.innerHTML = `
        <link href="https://cdn.jsdelivr.net/npm/remixicon@3.5.0/fonts/remixicon.css" rel="stylesheet">
        <link rel="stylesheet" href="${css}">

        <div class="card category-card">
          <div class="card-content">
            <div class="card-header">
              <div class="icon-badge">
                <i class="${icon}"></i>
              </div>
              <h3 class="card-title">${title}</h3>
            </div>

            ${description ? `<p class="card-description">${description}</p>` : ''}
          </div>
        </div>
      `;
    } else {
      const title = this.escapar(this.getAttribute('title') || 'Laboratório');
      const location = this.escapar(this.getAttribute('location') || '');
      const image = this.getAttribute('image') || '';
      const href = this.getAttribute('href') || '#';
      const rawMaterials = this.getAttribute('materials') || '';

      const materialsHTML = rawMaterials
        .split(',')
        .map(m => m.trim())
        .filter(Boolean)
        .map(m => `<span class="material-tag">${this.escapar(m)}</span>`)
        .join('');

      this.shadowRoot.innerHTML = `
        <link href="https://cdn.jsdelivr.net/npm/remixicon@3.5.0/fonts/remixicon.css" rel="stylesheet">
        <link rel="stylesheet" href="${css}">

        <a href="${href}" class="card">
          ${image ? `
            <div class="card-image-wrapper">
              <img src="${image}" alt="${title}">
            </div>
          ` : ''}
          <div class="card-content">
            <h3 class="card-title">${title}</h3>
            ${location ? `
              <div class="card-location">
                <i class="ri-map-pin-line"></i>
                <span>${location}</span>
              </div>
            ` : ''}
            ${materialsHTML ? `<div class="materials-list">${materialsHTML}</div>` : ''}
          </div>
        </a>
      `;
    }
  }
}

customElements.define('lab-card', LabCard);