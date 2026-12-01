<div align="center">
  <img src="./logo_elo.svg" alt="Logo Elo3D Hub" width="600">
  <br>
  <h3>Conectando demanda assistiva, capacidade produtiva e fabricação colaborativa.</h3>
</div>

<div align="center">

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.14-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Neo4j](https://img.shields.io/badge/Neo4j-4581C3?style=for-the-badge&logo=neo4j&logoColor=white)
![AWS S3](https://img.shields.io/badge/AWS-S3-FF9900?style=for-the-badge&logo=amazons3&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

<br>

<table width="100%">
  <tr>
    <td width="25%" align="center"><strong>PARCEIROS</strong></td>
    <td width="25%" align="center"><strong>PROJETOS</strong></td>
    <td width="25%" align="center"><strong>IMPRESSORAS</strong></td>
    <td width="25%" align="center"><strong>AACD</strong></td>
  </tr>
  <tr>
    <td align="center">Rede colaborativa</td>
    <td align="center">Demandas assistivas</td>
    <td align="center">Capacidade produtiva</td>
    <td align="center">Gestao da operacao</td>
  </tr>
</table>

<br>

<h2 id="sumario"><font color="#C8102E">Sumário</font></h2>

- [Visão do projeto](#visao-do-projeto)
- [Funcionalidades](#funcionalidades)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Arquitetura](#arquitetura)
- [Como executar](#como-executar)
- [Documentação técnica](#documentacao-tecnica)

<h2 id="visao-do-projeto"><font color="#C8102E">Visão do projeto</font></h2>

O **Elo3D Hub** conecta a AACD a parceiros com infraestrutura de impressão 3D: laboratórios, instituições e pessoas voluntárias.

A plataforma distribui e acompanha projetos de próteses, órteses e dispositivos assistivos. A proposta é melhorar o aproveitamento de recursos, reduzir desperdícios e fortalecer uma rede colaborativa de fabricação digital.

Desenvolvido no Projeto Integrador de Ciência da Computação do Instituto Mauá de Tecnologia, o Elo3D Hub transforma demandas da AACD em projetos que podem ser assumidos por parceiros conforme suas capacidades produtivas.

<h2 id="funcionalidades"><font color="#C8102E">Funcionalidades</font></h2>

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <h3><font color="#E0A500">Parceiros</font></h3>
      <ul>
        <li>Cadastro e autenticação</li>
        <li>Consulta de projetos disponíveis</li>
        <li>Visualização de requisitos e arquivos</li>
        <li>Assunção de projetos compatíveis</li>
        <li>Acompanhamento da produção</li>
        <li>Gerenciamento de impressoras</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3><font color="#E0A500">AACD</font></h3>
      <ul>
        <li>Publicação e especificação de projetos</li>
        <li>Definição de prioridade e prazo</li>
        <li>Acompanhamento da execução</li>
        <li>Consulta ao histórico</li>
        <li>Gerenciamento de chamados</li>
        <li>Visão da rede e da capacidade produtiva</li>
      </ul>
    </td>
  </tr>
</table>

<h2 id="tecnologias-utilizadas"><font color="#C8102E">Tecnologias utilizadas</font></h2>

| Frontend | Backend | Infraestrutura |
|---|---|---|
| HTML5 | Python 3.14 | Docker e Docker Compose |
| CSS3 | FastAPI e Uvicorn | Git e GitHub |
| JavaScript | Pydantic | pytest e pytest-bdd |
| Node.js | PyJWT e bcrypt | Ruff |
| Axios | Neo4j | AWS S3 |
|  | boto3 | Figma |

<h2 id="arquitetura"><font color="#C8102E">Arquitetura</font></h2>

O Elo3D Hub é dividido em uma interface estática servida por Node.js e uma API REST desenvolvida em Python.

```mermaid
flowchart LR
    U[Parceiros e AACD] --> F[Frontend]
    F -->|API REST| B[Backend FastAPI]
    B --> N[(Neo4j)]
    B --> S[(AWS S3)]
    B --> J[JWT]

    classDef red fill:#C8102E,stroke:#C8102E,color:#fff
    classDef yellow fill:#E0A500,stroke:#E0A500,color:#111
```

```text
Elo3D Hub
├── frontend/
│   ├── src/app/       # Interfaces, estilos, scripts e assets
│   ├── api/config.js  # Configuração da URL da API
│   └── server.js      # Servidor estático
├── backend/
│   ├── src/app/       # Inicialização e composição da API
│   ├── src/modules/   # Contextos de domínio da aplicação
│   ├── src/shared/    # Serviços e erros compartilhados
│   └── tests/         # Testes unitários e de integração
└── docker-compose.yml
```

No backend, os módulos seguem a Clean Architecture:

| Camada | Responsabilidade |
|---|---|
| `application` | Rotas, schemas, controllers e casos de uso |
| `domain` | Entidades, regras, erros e contratos |
| `infra` | Repositórios Neo4j/mock e integrações externas |

<h2 id="como-executar"><font color="#C8102E">Como executar</font></h2>

Na raiz do repositório:

```powershell
docker compose up --build
```

| Serviço | Endereço |
|---|---|
| Frontend | `http://localhost` |
| Backend | `http://localhost:8000` |
| Swagger | `http://localhost:8000/docs` |
| ReDoc | `http://localhost:8000/redoc` |

Configure as variáveis de ambiente descritas em [`.env.example`](../.env.example).

<h2 id="documentacao-tecnica"><font color="#C8102E">Documentação técnica</font></h2>

- [README do Backend](../backend/docs/README.md)
- [README do Frontend](../frontend/docs/README.md)
- [Diagrama de pacotes do backend](../backend/docs/diagrama_pacotes.png)

<h2 id="contribuidores"><font color="#C8102E">Contribuidores</font></h2>


  [@arsriedel](https://github.com/arsriedel)
  [@Giu0601](https://github.com/Giu0601)
  [@luizadias1107](https://github.com/luizadias1107)
  [@MiguellReny](https://github.com/MiguellReny)
  [@PedroOsSanches](https://github.com/PedroOSanches)
  [@yyoshda](https://github.com/yyoshda)