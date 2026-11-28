import jwt
from fastapi.testclient import TestClient
from pytest import fixture
from datetime import UTC, datetime, timedelta
from src.app.app import app
from src.shared.environments.environments import env
from src.modules.auth.infra.security.jwt_service import JWTService

@fixture
def valid_request():
    return {
        "apelido": "string",
        "modelo": "string",
        'usuario_id': 'b189d11a-25d1-430e-b5a1-c53db528337e',
        "tecnologia_impressao": "string",
        "filamentos_aceitos": [
            "3fa85f64-5717-4562-b3fc-2c963f66afa6"
        ],
        "status": "disponivel",
        "altura": 100,
        "largura": 100,
        "profundidade": 100,
}

@fixture
def access_token():
    now = datetime.now(tz=UTC)
    payload = {
        "type": "access",
        "sub": "b189d11a-25d1-430e-b5a1-c53db528337e",
        "role": "user",
        "iat": now,
        "exp": (now + timedelta(minutes=15))
        }

    return jwt.encode(
        payload=payload,
        key=env.jwt_secret,
        algorithm='HS256'
    )

def test_create_printer(valid_request, access_token):

    client = TestClient(app=app)
    client.cookies.set('access_token', access_token)
    response = client.post(
        '/api/printer/create',
        json=valid_request
    )

    data = response.json()

    response_esperada = {
        'apelido': 'string', 
        'modelo': 'string', 
        'tecnologia_impressao': 'string', 
        'usuario_id': 'b189d11a-25d1-430e-b5a1-c53db528337e', 
        'filamentos_aceitos': [
            '3fa85f64-5717-4562-b3fc-2c963f66afa6'
        ], 
        'status': 'disponivel',
        'altura': 100,
        'largura': 100,
        'profundidade': 100,
            }


    assert data.get('apelido') == response_esperada.get('apelido')
    assert data.get('usuario_id') in response_esperada.get('usuario_id')