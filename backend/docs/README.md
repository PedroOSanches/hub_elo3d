<div align="center">
  <img src="./logo_api.svg" alt="Logo Elo3D Hub API" width="600">
  <br>
  <h3>API REST da plataforma Elo3D Hub</h3>
</div>

<div align="center">

![Python](https://img.shields.io/badge/Python-3.14-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Neo4j](https://img.shields.io/badge/Neo4j-4581C3?style=for-the-badge&logo=neo4j&logoColor=white)
![AWS S3](https://img.shields.io/badge/AWS-S3-FF9900?style=for-the-badge&logo=amazons3&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

<br>

<table width="100%">
  <tr>
    <td width="25%" align="center"><strong>AUTH</strong></td>
    <td width="25%" align="center"><strong>PROJECTS</strong></td>
    <td width="25%" align="center"><strong>PRINTERS</strong></td>
    <td width="25%" align="center"><strong>NETWORK</strong></td>
  </tr>
  <tr>
    <td align="center">JWT e usuários</td>
    <td align="center">Demandas assistivas</td>
    <td align="center">Equipamentos</td>
    <td align="center">Rede colaborativa</td>
  </tr>
</table>

<br>

<h2 id="sumario"><font color="#C8102E">Sumário</font></h2>

- [Visão geral](#visao-geral)
- [Arquitetura](#arquitetura)
- [Módulos da API](#modulos-da-api)
- [Endpoints](#endpoints)
- [Configuração](#configuracao)
- [Execução local](#execucao-local)
- [Testes](#testes)
- [Outras Documentações](#documentacao-tecnica)

<h2 id="visao-geral"><font color="#C8102E">Visão geral</font></h2>

A API do Elo3D Hub fornece os recursos de autenticação, usuários, projetos, impressoras, filamentos, armazenamento e rede utilizados pela plataforma.

O serviço é desenvolvido com **Python 3.14**, **FastAPI** e **Clean Architecture**, integrando **Neo4j** para persistência, **AWS S3** para arquivos e **JWT** para autenticação.

<h2 id="arquitetura"><font color="#C8102E">Arquitetura</font></h2>

```mermaid
flowchart LR
    F[Frontend] -->|HTTP| A[API FastAPI]
    A -->|JWT| J[Autenticação]
    A -->|Persistência| N[(Neo4j)]
    A -->|Arquivos| S[(AWS S3)]

    classDef red fill:#C8102E,stroke:#C8102E,color:#fff
    classDef yellow fill:#E0A500,stroke:#E0A500,color:#111
```

O código é organizado por contexto de domínio em `src/modules`:

```text
src/
├── app/
│   ├── app.py                 # Aplicação, CORS e middleware
│   ├── router.py              # Registro dos routers
│   ├── auth_middleware.py     # Autenticação por cookie JWT
│   └── easter_egg.py
├── modules/
│   ├── auth/
│   ├── filaments/
│   ├── network/
│   ├── printers/
│   ├── project/
│   ├── storage/
│   └── user/
└── shared/
    ├── environments/
    ├── errors/
    └── web/
```

Cada módulo separa as responsabilidades em três camadas:

| Camada | Responsabilidade |
|---|---|
| `application` | Rotas, schemas, controllers e casos de uso |
| `domain` | Entidades, regras, erros, gateways e repositórios |
| `infra` | Implementações Neo4j, mock e integrações externas |

```text
application -> domain <- infra
```

- `domain` não conhece FastAPI, bancos ou frameworks externos.
- `application` orquestra os casos de uso por meio das interfaces do domínio.
- `infra` implementa persistência e integrações externas.

<h2 id="modulos-da-api"><font color="#C8102E">Módulos da API</font></h2>

| Módulo | Responsabilidade |
|---|---|
| `auth` | Login, logout, refresh de token e usuário autenticado |
| `user` | Usuários e instituições |
| `printers` | Cadastro e gerenciamento de impressoras 3D |
| `project` | Projetos, disponibilidade e aceitação |
| `storage` | Geração de URLs para upload no AWS S3 |
| `filaments` | Consulta de materiais disponíveis |
| `network` | Visão da rede de projetos e parceiros |

<h2 id="endpoints"><font color="#C8102E">Endpoints</font></h2>

Todas as rotas são registradas sob o prefixo `/api`.

| Prefixo | Recursos principais |
|---|---|
| `/api/auth` | Login, logout, refresh de token e usuário atual |
| `/api/user` | Cadastro, consulta, atualização e exclusão de usuários |
| `/api/printer` | Listagem e gerenciamento de impressoras |
| `/api/projects` | CRUD, disponibilidade e aceitação de projetos |
| `/api/projects/upload` | Geração de URLs de upload |
| `/api/filament` | Consulta de filamentos |
| `/api/network` | Informações da rede |

O middleware exige o cookie `access_token` na maioria das rotas. Login, logout, refresh, criação de usuário e documentação são públicos.

<h2 id="configuracao"><font color="#C8102E">Configuração</font></h2>

Use o [`.env.example`](../../.env.example) como referência.

| Variável | Finalidade |
|---|---|
| `STAGE` | `DOTENV`, `TEST` ou `PROD` |
| `JWT_SECRET` | Chave dos tokens JWT |
| `FRONTEND_ORIGINS` | Origens autorizadas pelo CORS |
| `NEO_HOST` | Host do Neo4j |
| `NEO_PORT` | Porta do Neo4j local |
| `NEO_USER` | Usuário do Neo4j |
| `NEO_PASS` | Senha do Neo4j |
| `NEO_DATABASE` | Banco do Neo4j |
| `AWS_ACCESS_KEY_ID` | Chave de acesso da AWS |
| `AWS_SECRET_ACCESS_KEY` | Chave secreta da AWS |
| `AWS_DEFAULT_REGION` | Região da AWS |
| `AWS_S3_BUCKET_NAME` | Bucket utilizado para uploads |

`JWT_SECRET` e `AWS_S3_BUCKET_NAME` são obrigatórios na inicialização.

<h2 id="execucao-local"><font color="#C8102E">Execução local</font></h2>

### Python

Na raiz do repositório:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip install -r requirements-dev.txt
uvicorn src.app.app:app --reload --host 0.0.0.0 --port 8000
```

### Docker

Na raiz do repositório:

```powershell
docker compose up --build
```

| Serviço | Endereço |
|---|---|
| API | `http://localhost:8000` |
| Swagger | `http://localhost:8000/docs` |
| ReDoc | `http://localhost:8000/redoc` |
| OpenAPI | `http://localhost:8000/openapi.json` |

<h2 id="testes"><font color="#C8102E">Testes</font></h2>

Os testes ficam em `backend/tests` e espelham `backend/src`.

```powershell
cd backend
pytest
```

Executar um módulo:

```powershell
pytest tests/modules/project
```

Verificar o lint:

```powershell
ruff check .
```

<h2 id="documentacao-tecnica"><font color="#C8102E">Outras Documentações</font></h2>

- [README do repositório](../../docs/README.md)
- [Diagrama de pacotes](./diagrama_pacotes.png)
