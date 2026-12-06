# PowerFit API

![Interior de uma academia com halteres e equipamentos de musculação](./docs/images/powerfit-cover.jpg)

*Foto de capa: [Unsplash](https://images.unsplash.com/photo-1534438327276-14e5300c3a48).*

![Node.js 24](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)

API REST para a plataforma fictícia **PowerFit**: uma solução de backend para gerir utilizadores, academias e check-ins, com autenticação e validação de localização.

O projeto demonstra uma API organizada em camadas, com regras de negócio testáveis, persistência PostgreSQL e testes automatizados — uma base para evoluir uma aplicação de gestão de academias.

## O problema

Uma plataforma de academias precisa de mais do que guardar utilizadores e locais. Também precisa de controlar quem acede às operações administrativas, encontrar unidades por nome ou proximidade e registar visitas de forma consistente.

A PowerFit API reúne esses fluxos num único serviço:

- registo e autenticação de utilizadores;
- pesquisa de academias por nome ou localização;
- check-ins associados ao utilizador e à academia;
- validação de check-ins por administradores;
- histórico e métricas de utilização.

## Funcionalidades

- Autenticação com JWT e renovação por cookie.
- Palavra-passe armazenada com hash bcrypt.
- Perfis `USER` e `ADMIN`, com rotas administrativas protegidas.
- Validação de entrada com Zod.
- Regra de check-in: até 100 metros da academia e um check-in por utilizador por dia.
- Validação de check-in até 20 minutos após a criação.
- Pesquisa paginada de academias (20 resultados por página).
- Pesquisa de academias num raio de 10 km.
- Testes unitários e testes E2E com PostgreSQL.

## Tecnologias

| Tecnologia | Utilização |
|---|---|
| Node.js e TypeScript | Runtime e linguagem da aplicação |
| Fastify | Servidor HTTP e definição das rotas |
| Prisma ORM 7 | Acesso à base de dados e migrações |
| PostgreSQL | Persistência de utilizadores, academias e check-ins |
| Zod | Validação de dados e variáveis de ambiente |
| JWT (`@fastify/jwt`) | Autenticação e autorização |
| bcryptjs | Hash e verificação de palavras-passe |
| Vitest e Supertest | Testes unitários e E2E HTTP |
| Docker Compose | PostgreSQL local para desenvolvimento e testes |

## Requisitos

- Node.js 24 ou compatível com as dependências do projeto.
- npm.
- Docker e Docker Compose para executar PostgreSQL localmente.

## Executar localmente

1. Instale as dependências e crie o ficheiro de ambiente:

   ```bash
   npm ci
   cp .env.exemple .env
   ```

2. No `.env`, confirme a URL do banco e defina um segredo local para JWT:

   ```env
   NODE_ENV=development
   DATABASE_URL="postgresql://docker:docker@localhost:5433/apisolid?schema=public"
   PORT=3333
   JWT_SECRET="substitua-por-um-segredo-local"
   CLIENT="pg"
   ```

   Não partilhe nem faça commit do `.env`. O `docker-compose.yml` publica o PostgreSQL na porta `5433` do computador e usa credenciais destinadas apenas ao desenvolvimento local.

3. Inicie o banco, aplique as migrações e gere o Prisma Client:

   ```bash
   docker compose up -d
   npx prisma migrate deploy
   npx prisma generate
   ```

4. Inicie a API:

   ```bash
   npm run start:dev
   ```

Por padrão, a API fica disponível em `http://localhost:3333`.

## Rotas da API

As rotas protegidas recebem o token de acesso no cabeçalho:

```http
Authorization: Bearer <access-token>
```

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `POST` | `/users` | Público | Regista um utilizador |
| `POST` | `/sessions` | Público | Autentica e devolve um JWT |
| `PATCH` | `/token/refresh` | Cookie de refresh | Renova o token de acesso |
| `GET` | `/me` | Utilizador autenticado | Devolve o perfil atual |
| `POST` | `/gyms` | `ADMIN` | Cadastra uma academia |
| `GET` | `/gyms/search?q=<termo>&page=<n>` | Utilizador autenticado | Pesquisa academias por nome |
| `GET` | `/gyms/nearby?latitude=<lat>&longitude=<lon>` | Utilizador autenticado | Lista academias num raio de 10 km |
| `POST` | `/gyms/:gymId/check-ins` | Utilizador autenticado | Regista um check-in |
| `GET` | `/check-ins/history?page=<n>` | Utilizador autenticado | Consulta o próprio histórico |
| `GET` | `/check-ins/metrics` | Utilizador autenticado | Devolve a contagem dos próprios check-ins |
| `PATCH` | `/check-ins/:checkInId/validate` | `ADMIN` | Valida um check-in |

### Registar e autenticar

O campo `role` é opcional e assume `USER` por padrão.

```bash
curl -X POST http://localhost:3333/users \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Ana Souza",
    "email": "ana@example.com",
    "password": "senha-forte"
  }'
```

Autentique-se para obter o token de acesso:

```bash
curl -X POST http://localhost:3333/sessions \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "ana@example.com",
    "password": "senha-forte"
  }'
```

Resposta de sucesso:

```json
{
  "token": "<access-token>"
}
```

A rota também define o cookie `refreshToken`. O token de acesso expira em 10 minutos; o refresh token expira em 7 dias. O cookie é `HttpOnly` e `Secure`, pelo que a renovação deve ser feita por HTTPS.

Use o token de acesso nas chamadas autenticadas:

```bash
curl http://localhost:3333/me \
  -H 'Authorization: Bearer <access-token>'
```

### Pesquisar academias PowerFit

A pesquisa por nome e a pesquisa geográfica exigem autenticação. A busca por nome aceita `page` (padrão `1`) e devolve até 20 resultados:

```bash
curl --get http://localhost:3333/gyms/search \
  --data-urlencode 'q=PowerFit' \
  --data-urlencode 'page=1' \
  -H 'Authorization: Bearer <access-token>'
```

Para pesquisar unidades num raio de 10 km, envie coordenadas válidas:

```bash
curl --get http://localhost:3333/gyms/nearby \
  --data-urlencode 'latitude=-23.5505' \
  --data-urlencode 'longitude=-46.6333' \
  -H 'Authorization: Bearer <access-token>'
```

As duas rotas respondem com um objeto `gyms`, por exemplo:

```json
{
  "gyms": [
    {
      "id": "<gym-id>",
      "title": "PowerFit Centro",
      "description": "Unidade central",
      "phone": "11999999999",
      "latitude": "-23.5505",
      "longitude": "-46.6333"
    }
  ]
}
```

### Cadastrar uma academia

Esta operação exige um JWT de um utilizador `ADMIN`. `description` e `phone` devem ser enviados como texto ou `null`.

```bash
curl -X POST http://localhost:3333/gyms \
  -H 'Authorization: Bearer <admin-access-token>' \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "PowerFit Centro",
    "description": "Treino e bem-estar no centro da cidade",
    "phone": "11999999999",
    "latitude": -23.5505,
    "longitude": -46.6333
  }'
```

Resposta: `201 Created`.

### Check-ins

Um check-in requer autenticação, um `gymId` válido e as coordenadas atuais do utilizador. A distância máxima é de 100 metros; cada utilizador pode criar um check-in por dia.

```bash
GYM_ID='<gym-id>'
curl -X POST "http://localhost:3333/gyms/$GYM_ID/check-ins" \
  -H 'Authorization: Bearer <access-token>' \
  -H 'Content-Type: application/json' \
  -d '{
    "latitude": -23.5505,
    "longitude": -46.6333
  }'
```

O utilizador pode consultar o próprio histórico (20 registos por página) e a contagem total:

```bash
curl 'http://localhost:3333/check-ins/history?page=1' \
  -H 'Authorization: Bearer <access-token>'

curl http://localhost:3333/check-ins/metrics \
  -H 'Authorization: Bearer <access-token>'
```

Um administrador pode validar um check-in nos primeiros 20 minutos:

```bash
CHECK_IN_ID='<check-in-id>'
curl -X PATCH "http://localhost:3333/check-ins/$CHECK_IN_ID/validate" \
  -H 'Authorization: Bearer <admin-access-token>'
```

Resposta: `204 No Content`.

## Respostas de erro

As respostas de erro incluem `error` e, em geral, `message`. Os códigos mais comuns são:

| Código | Significado |
|---|---|
| `400` | Dados inválidos, coordenadas fora dos limites ou credenciais inválidas |
| `401` | Token de acesso ausente ou inválido |
| `403` | Utilizador sem o papel necessário |
| `409` | E-mail já registado ou tentativa de segundo check-in no mesmo dia |
| `500` | Erro inesperado no servidor |

## Testes e build

Os testes unitários usam repositórios em memória e não precisam de PostgreSQL:

```bash
npm test
```

Os testes E2E exercitam a API HTTP com PostgreSQL. Inicie o Compose e configure `DATABASE_URL` e `JWT_SECRET` no `.env` antes de os executar:

```bash
docker compose up -d
npx vitest run --project e2e
```

O ambiente E2E aplica as migrações num schema temporário e remove esse schema ao terminar. Use sempre uma base de dados local/de testes; nunca execute os testes contra produção. Consulte [a documentação de testes E2E](./docs/testes-e2e.md).

Para gerar a build:

```bash
npm run build
```

## Organização do projeto

```text
src/
├── app.ts                  # Configuração do Fastify e registo das rotas
├── server.ts               # Inicialização do servidor
├── config/                 # Validação das variáveis de ambiente
├── http/
│   ├── controllers/        # Rotas e adaptação HTTP
│   └── middlewares/        # Autenticação e autorização por papel
├── repositories/
│   ├── in-memory/          # Implementações para testes unitários
│   └── prisma/             # Implementações com persistência
├── use-cases/              # Regras e operações da aplicação
└── schemas/                # Validação de entradas com Zod

prisma/
├── schema.prisma           # Modelos User, Gym e CheckIn
└── migrations/             # Histórico de alterações da base de dados
```

O fluxo principal separa HTTP, casos de uso e repositórios. Assim, os casos de uso podem ser testados com implementações em memória, enquanto a API usa repositórios Prisma e PostgreSQL.

## Estado e cuidados antes de produção

Este é um projeto de portfólio e demonstração. Antes de disponibilizar a API publicamente, é necessário rever alguns pontos do código atual:

- `POST /users` aceita `role` no corpo; a atribuição de `ADMIN` deve ser restrita a um fluxo administrativo.
- A resposta de `POST /users` inclui atualmente o objeto de utilizador, incluindo `password_hash`; esse campo deve ser removido da resposta.
- `DELETE /users/:id` está registada, mas a implementação ainda está incompleta; não é apresentada como rota funcional.
- O cookie de refresh token é `Secure`; use HTTPS para esse fluxo.
- Configure segredos e credenciais próprios para cada ambiente e nunca use os valores de desenvolvimento em produção.

## Licença

Este projeto está sob a licença ISC.
