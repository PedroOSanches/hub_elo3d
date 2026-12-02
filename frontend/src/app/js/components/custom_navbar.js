class CustomNavbar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.handleOutsideClick = this.handleOutsideClick.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
    this.handleResize = this.handleResize.bind(this);
  }

  connectedCallback() {
    const logo = this.getAttribute('logo');
    const logoAlt = this.getAttribute('logo-alt') || 'HUB Elo3D Logo';
    const logoHref = this.getAttribute('logo-href') || '/dashboard';
    const profileHref = this.getAttribute('profile-href') || '#perfil';
    const css = this.getAttribute('css') || '../../style/components/navbar.css';
    const icon = this.getAttribute('icon');
    const firstText = this.getAttribute('first-text');
    const firstHref = this.getAttribute('first-href');
    const secondText = this.getAttribute('second-text');
    const secondHref = this.getAttribute('second-href');
    const thirdText = this.getAttribute('third-text');
    const thirdHref = this.getAttribute('third-href');
    const fourthText = this.getAttribute('fourth-text');
    const fourthHref = this.getAttribute('fourth-href');
    const hasFourthItem = Boolean(fourthText && fourthHref);

    if (!logo || !icon || !firstText || !firstHref || !secondText || !secondHref || !thirdText || !thirdHref) {
      console.error('O componente app-navbar precisa dos atributos "logo", "icon", "first-text", "first-href", "second-text", "second-href", "third-text" e "third-href".');
      return;
    }

    const iconUrl = new URL(icon, document.baseURI).href;

    this.shadowRoot.innerHTML = `
      <link rel="stylesheet" href="${css}">
      <nav class="navbar${hasFourthItem ? ' navbar--with-fourth' : ''}" aria-label="Navegação principal">
        <a href="${logoHref}" class="nav-logo">
          <img src="${logo}" alt="${logoAlt}">
        </a>
        <a href="${firstHref}" class="nav-item dark-first">${firstText}</a>
        <a href="${secondHref}" class="nav-item light">${secondText}</a>
        <a href="${thirdHref}" class="nav-item dark">${thirdText}</a>
        ${hasFourthItem ? `<a href="${fourthHref}" class="nav-item fourth">${fourthText}</a>` : ''}
        <button class="nav-menu-toggle" type="button" aria-expanded="false" aria-controls="nav-mobile-menu" aria-label="Abrir menu">
          <svg class="nav-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16"></path>
          </svg>
          <svg class="nav-close-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19"></path>
          </svg>
        </button>
        <div class="nav-user">
          <a href="${profileHref}" class="user-btn" title="Perfil" aria-label="Perfil">
            <img class="icon-image" src="${iconUrl}" alt="">
          </a>
        </div>
        <div class="nav-mobile-menu" id="nav-mobile-menu" hidden>
          <a href="${firstHref}" class="nav-mobile-item nav-mobile-item--dark">${firstText}</a>
          <a href="${secondHref}" class="nav-mobile-item nav-mobile-item--light">${secondText}</a>
          <a href="${thirdHref}" class="nav-mobile-item nav-mobile-item--dark">${thirdText}</a>
          ${hasFourthItem ? `<a href="${fourthHref}" class="nav-mobile-item nav-mobile-item--light">${fourthText}</a>` : ''}
        </div>
      </nav>
    `;

    this.menuToggle = this.shadowRoot.querySelector('.nav-menu-toggle');
    this.mobileMenu = this.shadowRoot.querySelector('.nav-mobile-menu');
    this.menuToggle.addEventListener('click', () => this.setMenuOpen(this.mobileMenu.hidden));
    this.mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => this.setMenuOpen(false));
    });
    document.addEventListener('click', this.handleOutsideClick);
    document.addEventListener('keydown', this.handleKeydown);
    window.addEventListener('resize', this.handleResize);
  }

  disconnectedCallback() {
    document.removeEventListener('click', this.handleOutsideClick);
    document.removeEventListener('keydown', this.handleKeydown);
    window.removeEventListener('resize', this.handleResize);
  }

  setMenuOpen(open) {
    if (!this.mobileMenu || !this.menuToggle) return;
    this.mobileMenu.hidden = !open;
    this.menuToggle.setAttribute('aria-expanded', String(open));
    this.menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    this.classList.toggle('menu-open', open);
  }

  handleOutsideClick(event) {
    if (this.mobileMenu?.hidden) return;
    if (!event.composedPath().includes(this)) this.setMenuOpen(false);
  }

  handleKeydown(event) {
    if (event.key === 'Escape' && this.mobileMenu && !this.mobileMenu.hidden) {
      this.setMenuOpen(false);
      this.menuToggle.focus();
    }
  }

  handleResize() {
    if (window.innerWidth > 900 && this.mobileMenu && !this.mobileMenu.hidden) {
      this.setMenuOpen(false);
    }
  }
}

customElements.define('app-navbar', CustomNavbar);
