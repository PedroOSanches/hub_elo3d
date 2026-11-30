<div align="center">
  <img src="logo_elo.svg" alt="Logo Elo3D Hub" width="600">
  <br>
  <h3>Interface web da plataforma Elo3D Hub</h3>
</div>

<div align="center">

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

<br>

<table width="100%">
  <tr>
    <td width="25%" align="center"><strong>PÁGINAS</strong></td>
    <td width="25%" align="center"><strong>COMPONENTES</strong></td>
    <td width="25%" align="center"><strong>ROTEAMENTO</strong></td>
    <td width="25%" align="center"><strong>API</strong></td>
  </tr>
  <tr>
    <td align="center">Experiências por perfil</td>
    <td align="center">Web Components</td>
    <td align="center">SPA em JavaScript</td>
    <td align="center">Integração REST</td>
  </tr>
</table>

<br>

<h2 id="sumario"><font color="#C8102E">Sumário</font></h2>

- [Visão geral](#visao-geral)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Arquitetura](#arquitetura)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Roteamento e perfis](#roteamento-e-perfis)
- [Integração com a API](#integracao-com-a-api)
- [Engenharia e padrões](#engenharia-e-padroes)
- [Execução local](#execucao-local)
- [Deploy e infraestrutura](#deploy-e-infraestrutura)
- [Documentação técnica](#documentacao-tecnica)

<h2 id="visao-geral"><font color="#C8102E">Visão geral</font></h2>

O frontend do Elo3D Hub oferece as interfaces públicas e privadas da plataforma para a AACD e seus parceiros.

Ele permite autenticação, cadastro, gestão de perfil, consulta e acompanhamento de projetos, gerenciamento de impressoras, visualização da rede e acesso aos dashboards de operação.

O projeto utiliza HTML, CSS e JavaScript puro, com renderização dinâmica em uma SPA implementada pelo próprio JavaScript da aplicação. A interface é entregue por um servidor HTTP simples desenvolvido em Node.js.

<h2 id="tecnologias-utilizadas"><font color="#C8102E">Tecnologias utilizadas</font></h2>

| Tecnologia | Uso |
|---|---|
| HTML5 | Estrutura das páginas e templates |
| CSS3 | Identidade visual, responsividade e estilos por tela |
| JavaScript | Roteamento, estado, eventos e integração |
| Node.js 22 | Servidor estático e configuração em runtime |
| Axios | Dependência disponível para integrações HTTP |
| Fetch API | Chamadas REST com cookies e tratamento de respostas |
| Web Components | Componentes reutilizáveis como navbar, cards e modais |
| Sora | Tipografia principal da interface |
| Font Awesome, Remix Icon e Lucide | Ícones da interface |
| Docker | Empacotamento e execução do frontend |

<h2 id="arquitetura"><font color="#C8102E">Arquitetura</font></h2>

```mermaid
flowchart LR
    U[Usuário] --> N[Servidor Node.js]
    N --> I[index.html]
    I --> R[Router SPA]
    R --> P[Páginas HTML]
    R --> C[Web Components]
    R --> J[JavaScript por funcionalidade]
    J -->|Fetch| A[API FastAPI]
    J -->|window.ENV| CFG[/config.js/]

    classDef red fill:#C8102E,stroke:#C8102E,color:#fff
    classDef yellow fill:#E0A500,stroke:#E0A500,color:#111
```

O frontend é organizado em responsabilidades de apresentação e interação:

| Responsabilidade | Localização |
|---|---|
| Composição inicial | `src/app/index.html` |
| Roteamento SPA | `src/app/js/app.js` |
| Funcionalidades | `src/app/js/*.js` |
| Componentes reutilizáveis | `src/app/js/components/*.js` |
| Templates | `src/app/pages/*.html` |
| Estilos das páginas | `src/app/style/*.css` |
| Estilos dos componentes | `src/app/style/components/*.css` |
| Assets visuais | `src/app/assets/` |

<h2 id="estrutura-do-projeto"><font color="#C8102E">Estrutura do projeto</font></h2>

```text
frontend/
├── api/
│   └── config.js
├── docs/
│   └── README.md
├── iac/
│   └── Dockerfile
├── src/app/
│   ├── assets/
│   ├── js/
│   │   ├── app.js
│   │   ├── login.js
│   │   ├── dashboard-aacd.js
│   │   ├── projetos-aacd.js
│   │   └── components/
│   ├── pages/
│   │   ├── home.html
│   │   ├── login.html
│   │   ├── dashboard-aacd.html
│   │   ├── dashboard-parceiro.html
│   │   └── components/
│   ├── style/
│   │   ├── home.css
│   │   ├── login.css
│   │   ├── dashboard-aacd.css
│   │   └── components/
│   └── index.html
├── package.json
└── server.js
```

<h2 id="roteamento-e-perfis"><font color="#C8102E">Roteamento e perfis</font></h2>

O arquivo [`app.js`](../src/app/js/app.js) mantém o mapa de rotas, os templates associados, os estilos específicos e as regras de acesso.

| Tipo de rota | Exemplos |
|---|---|
| Pública | `/`, `/login`, `/cadastro`, `/como-funciona`, `/rede` |
| Parceiro | `/dashboard-parceiro`, `/meus-projetos`, `/projetos-disponiveis`, `/minhas-impressoras` |
| AACD | `/dashboard-aacd`, `/projetos-aacd`, `/rede-aacd`, `/gerenciamento` |
| Perfil | `/perfil`, `/perfil-hospital` |

A identificação do perfil é armazenada localmente em `localStorage`. Rotas protegidas verificam a sessão antes da navegação e redirecionam quando ela expira.

<h2 id="integracao-com-a-api"><font color="#C8102E">Integração com a API</font></h2>

A URL da API é fornecida em tempo de execução por [`config.js`](../api/config.js) e exposta como `window.ENV.API_BASE_URL`.

O servidor Node.js atende `/config.js` com o endereço configurado pela variável `API_BASE_URL`, adicionando o prefixo `/api` quando necessário.

```javascript
const API_BASE_URL = window.ENV.API_BASE_URL;

fetch(`${API_BASE_URL}/auth/login`, {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json" },
});
```

As requisições autenticadas utilizam cookies, refresh de sessão e tratamento centralizado de erros. Os recursos comuns da API estão disponíveis em `/auth`, `/user`, `/printer`, `/projects`, `/filament` e `/network`.

<h2 id="engenharia-e-padroes"><font color="#C8102E">Engenharia e padrões</font></h2>

### Componentização

Elementos repetidos são implementados como Web Components customizados, como navegação, cards de dashboard, cartões da rede, linhas de projeto e modais.

### Separação de responsabilidades

- HTML contém o conteúdo e a estrutura das telas.
- CSS é separado por página e por componente.
- JavaScript concentra navegação, estado, eventos e chamadas HTTP.
- Assets permanecem centralizados em `src/app/assets`.

### Experiência do usuário

- Navegação SPA com atualização de título e URL.
- Layout responsivo e controle de overflow horizontal.
- Estados de autenticação e sessão expirada.
- Modais e feedback visual por formulários.
- Identificadores semânticos e atributos ARIA em componentes críticos.

### Configuração

A configuração é desacoplada do código por meio de `window.ENV`, permitindo alterar a API sem regenerar os arquivos estáticos.

<h2 id="execucao-local"><font color="#C8102E">Execução local</font></h2>

Na raiz do repositório:

```powershell
cd frontend
npm install
npm start
```

Por padrão, o frontend fica disponível em `http://localhost:3000`.

Para apontar o frontend para outra API:

```powershell
$env:API_BASE_URL = "http://localhost:8000"
npm start
```

Exemplo com Docker Compose:

```powershell
docker compose up --build
```

Neste modo, o frontend fica disponível em `http://localhost` e o backend em `http://localhost:8000`.

<h2 id="deploy-e-infraestrutura"><font color="#C8102E">Deploy e infraestrutura</font></h2>

O frontend possui uma imagem Docker baseada em `node:22-alpine`.

O container:

- instala as dependências do `package.json`;
- copia os arquivos estáticos;
- expõe a porta 3000;
- inicia o servidor com `npm start`.

No Docker Compose, o frontend depende do backend e recebe a configuração por meio do arquivo `.env` da raiz do repositório.

<h2 id="documentacao-tecnica"><font color="#C8102E">Documentação técnica</font></h2>

- [README do repositório](../../docs/README.md)
- [README da API](../../backend/docs/README.md)
- [Páginas do frontend](../src/app/pages)
- [Estilos do frontend](../src/app/style)
