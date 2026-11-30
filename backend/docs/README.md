# Elo3D Hub - Backend

API do Elo3D Hub desenvolvida com **Python 3.14**, **FastAPI** e **Clean Architecture**.
O backend atende ao frontend da plataforma e integra Neo4j para persistência, AWS S3 para arquivos e JWT para autenticação.

## Stack

- Python 3.14
- FastAPI e Uvicorn
- Pydantic
- Neo4j
- boto3 / AWS S3
- PyJWT e bcrypt
- pytest, pytest-bdd e Ruff

## Arquitetura

O código em `src/modules` é organizado por contexto de domínio. Cada módulo segue três camadas principais:

```text
src/
├── app/
│   ├── app.py                 # Aplicação FastAPI, CORS e middleware
│   ├── router.py              # Registro das rotas da API
│   ├── auth_middleware.py     # Autenticação JWT por cookie
│   └── easter_egg.py
├── modules/
│   ├── auth/                  # Login, logout, refresh e usuário autenticado
│   ├── filaments/             # Consulta de filamentos
│   ├── network/               # Visão da rede de projetos e parceiros
│   ├── printers/              # Cadastro e consulta de impressoras
│   ├── project/               # Projetos, disponibilidade e aceitação
│   ├── storage/               # Geração de URLs para upload no S3
│   └── user/                  # Usuários e instituições
└── shared/
    ├── environments/          # Configuração de ambiente e conexões
    ├── errors/                # Erros e mapeamento HTTP compartilhados
    └── web/                   # Tratamento global de erros
```

Cada módulo pode conter:

```text
<modulo>/
├── application/
│   ├── controllers/           # Orquestra casos de uso
│   ├── usecases/              # Regras de aplicação
│   └── web/
│       ├── routes/            # Definição das rotas HTTP
│       ├── schemas/           # Entrada e saída da API
│       └── dependencies.py
├── domain/
│   ├── entities/              # Objetos e regras de negócio
│   ├── enums/
│   ├── errors/
│   ├── gateways/              # Contratos com outros módulos ou serviços
│   └── repositories/          # Contratos de persistência
└── infra/
    ├── dto/
    ├── external/gateways/     # Implementações de S3 e outros módulos
    └── repositories/          # Implementações mock e Neo4j
```

### Fluxo de dependências

```text
application -> domain <- infra
```

- `domain` não depende de FastAPI, banco ou implementações externas.
- `application` implementa a orquestração dos casos de uso por meio das interfaces do domínio.
- `infra` implementa os contratos de repositórios e gateways.
- Repositórios podem possuir implementações mock e Neo4j, selecionadas pelas dependências de cada módulo.

## Executando localmente

Execute os comandos a partir da raiz do repositório.

### Com Python

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install -r requirements-dev.txt
```

Configure as variáveis de ambiente descritas abaixo e inicie o servidor:

```powershell
uvicorn src.app.app:app --reload --host 0.0.0.0 --port 8000
```

Após iniciar, acesse:

- API: `http://localhost:8000`
- Swagger: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI: `http://localhost:8000/openapi.json`

### Com Docker Compose

A partir da raiz do repositório:

```powershell
docker compose up --build
```

Os serviços expõem:

- Backend: `http://localhost:8000`
- Frontend: `http://localhost`

O Compose utiliza o arquivo `.env` da raiz do repositório.

## Variáveis de ambiente

Use `.env.example` como referência.

| Variável | Finalidade |
|---|---|
| `STAGE` | Ambiente: `DOTENV`, `TEST` ou `PROD` |
| `JWT_SECRET` | Chave usada para assinar e validar tokens JWT |
| `FRONTEND_ORIGINS` | Origens permitidas pelo CORS, separadas por vírgulas |
| `NEO_HOST` | Host do Neo4j |
| `NEO_PORT` | Porta do Neo4j em ambiente local |
| `NEO_USER` | Usuário do Neo4j |
| `NEO_PASS` | Senha do Neo4j |
| `NEO_DATABASE` | Banco ou database do Neo4j |
| `AWS_ACCESS_KEY_ID` | Chave de acesso da AWS |
| `AWS_SECRET_ACCESS_KEY` | Chave secreta da AWS |
| `AWS_DEFAULT_REGION` | Região padrão da AWS |
| `AWS_S3_BUCKET_NAME` | Bucket usado pelo módulo de storage |

O backend exige `JWT_SECRET` e `AWS_S3_BUCKET_NAME` durante a inicialização.
Em `PROD`, o Neo4j é configurado por uma conexão segura baseada em `NEO_HOST`.

## API

Todas as APIs da aplicação são registradas sob o prefixo `/api`.

| Prefixo | Módulo | Principais recursos |
|---|---|---|
| `/api/auth` | auth | Login, logout, refresh de token e usuário atual |
| `/api/user` | user | Cadastro, consulta, atualização e exclusão de usuários |
| `/api/printer` | printers | Cadastro, consulta, listagem e atualização de impressoras |
| `/api/projects` | project | CRUD de projetos, projetos disponíveis e aceitação |
| `/api/projects/upload` | storage | Geração de URLs para upload |
| `/api/filament` | filament | Consulta de filamentos |
| `/api/network` | network | Informações da rede de projetos e parceiros |

O middleware de autenticação exige o cookie `access_token` na maioria das rotas.
As rotas públicas incluem login, logout, refresh, criação de usuário e a documentação.
A origem das requisições é controlada por `FRONTEND_ORIGINS`.

## Testes

Os testes ficam em `backend/tests` e espelham a organização de `backend/src`:

```text
tests/
├── app/                       # Testes de integração da aplicação
├── modules/
│   ├── auth/
│   ├── filaments/
│   ├── printers/
│   ├── project/
│   ├── storage/
│   └── user/
└── shared/
```

Execute a partir de `backend`:

```powershell
pytest
```

Exemplo para executar um módulo:

```powershell
pytest tests/modules/project
```

Lint:

```powershell
ruff check .
```

## Testes por camada

- **domain:** regras de entidades e erros, sem dependência de framework.
- **application:** casos de uso e controllers com repositórios substituídos por mocks.
- **infra:** implementação mock/Neo4j e integrações externas.
- **routes:** contratos HTTP e serialização das respostas.
- **app:** integração das rotas no FastAPI.

## Convenções

- Dependências devem apontar para o domínio.
- Módulos não devem importar entidades uns dos outros; use gateways para comunicação entre módulos.
- Interfaces ficam em `domain/repositories` ou `domain/gateways`.
- Implementações concretas ficam em `infra`.
- `application/web/schemas` define formatos HTTP e não deve ser usado pela infraestrutura.
- DTOs e models de persistência não devem ser retornados diretamente pelas rotas.
- Erros de domínio não conhecem status HTTP; o mapeamento fica na camada web.
- Testes de cada arquivo devem seguir a estrutura correspondente em `src`.

## Diagrama de pacotes

![Diagrama de pacotes do backend](diagrama_pacotes.png)
