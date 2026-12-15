# Laboratório SQL Injection — IFPE Segurança da Informação

API **NestJS + Prisma + PostgreSQL** em Docker, com dados **fictícios**, para estudo de SQL Injection em ambiente **isolado** (`127.0.0.1` apenas). Uso estritamente acadêmico.

## Stack e arquitetura

- **API**: NestJS (`/usuarios/busca?nome=`)
- **ORM**: Prisma
- **Banco**: PostgreSQL 16
- **Rede**: `lab-net` (bridge Docker); portas `3000` e `5432` só no localhost

## Subir o ambiente

```bash
docker compose up -d --build
docker compose ps
```

Aguarde o healthcheck do Postgres. A API executa `prisma db push` e o seed na inicialização.

Busca legítima:

```bash
curl -G "http://127.0.0.1:3000/usuarios/busca" --data-urlencode "nome=Ana"
```

## Antes e depois no Git

| Referência | Conteúdo |
|------------|----------|
| Branch **`vulneravel`** | Código com `$queryRawUnsafe` e concatenação na query |
| Branch **`main`** (atual) | Correção com `findMany` parametrizado |

```bash
git show vulneravel:src/usuarios/usuarios.service.ts   # código vulnerável
git show main:src/usuarios/usuarios.service.ts        # código corrigido
```

## Parte 1 — Exploração manual

Endpoint (versão vulnerável — usar branch `vulneravel` ou os logs em `docs/evidencias/`):

```text
GET /usuarios/busca?nome=<entrada>
```

A query montada era equivalente a:

```sql
SELECT id, nome, email, senha FROM "Usuario" WHERE nome LIKE '%<entrada>%'
```

### Payloads clássicos

**Quebra de lógica** (retorna todos os usuários, inclusive senhas):

```bash
curl -G "http://127.0.0.1:3000/usuarios/busca" \
  --data-urlencode "nome=' OR '1'='1' --"
```

**Extração via UNION** (dados da tabela `configuracoes`):

```bash
curl -G "http://127.0.0.1:3000/usuarios/busca" \
  --data-urlencode "nome=' UNION SELECT id, chave, valor, 'x' FROM configuracoes --"
```

Evidências JSON e logs: [`docs/evidencias/`](docs/evidencias/).

## Parte 2 — sqlmap (automatizado)

Instale o sqlmap clonando o repositório oficial (não versionado neste projeto):

```bash
git clone --depth 1 https://github.com/sqlmapproject/sqlmap.git tools/sqlmap
python3 tools/sqlmap/sqlmap.py \
  -u "http://127.0.0.1:3000/usuarios/busca?nome=1" \
  --batch --level=2 --risk=1
```

**Comparação resumida**

| Aspecto | Manual | sqlmap |
|---------|--------|--------|
| Bypass booleano | Payload explícito `' OR '1'='1' --` | Detecta boolean-based, time-based e UNION |
| UNION | Montagem manual das 4 colunas | Infere 4 colunas e técnicas automaticamente |
| DBMS | Conhecimento do PostgreSQL ajuda | Identifica PostgreSQL sozinho |

Log completo (endpoint vulnerável): `docs/evidencias/04-sqlmap-vulneravel.log`.

> Em ambiente de laboratório, execute sqlmap **somente** contra esta API local.

## Parte 3 — Correção técnica

Substituição da concatenação por consulta parametrizada via Prisma Client (`findMany` com `contains`), sem interpolação de SQL cru.

Arquivo: `src/usuarios/usuarios.service.ts` na branch `main`.

Alternativa aceitável: `$queryRaw` com template tagged do Prisma, por exemplo:

```typescript
return this.prisma.$queryRaw`
  SELECT id, nome, email, senha FROM "Usuario"
  WHERE nome ILIKE ${'%' + nome + '%'}
`;
```

## Parte 4 — Revalidação

Repita os mesmos `curl` e o sqlmap (use `--flush-session` após a correção):

```bash
python3 tools/sqlmap/sqlmap.py \
  -u "http://127.0.0.1:3000/usuarios/busca?nome=1" \
  --batch --flush-session --level=2 --risk=1
```

Resultado esperado: payloads manuais não retornam vazamento; sqlmap reporta parâmetro **não injetável** (`docs/evidencias/07-sqlmap-pos-fix.log`).

## Parte 5 — Contramedidas

O projeto usa consultas pelo Prisma, valida os dados do cadastro, executa Semgrep no CI e mantém API e banco acessíveis apenas em `127.0.0.1`. O documento de [contramedidas](docs/contramedidas.md) distingue esses controles das recomendações de revisão, treinamento e resposta a incidentes.

## Parte 6 — Vídeo de contingência

Vídeo automático (~50 s) com capturas da API vulnerável e corrigida:

[`docs/evidencias/video/demo-sql-injection-lab.mp4`](docs/evidencias/video/demo-sql-injection-lab.mp4)

Capturas em [`docs/evidencias/screenshots/`](docs/evidencias/screenshots/). Para regerar:

```bash
./scripts/gerar-evidencias-visuais.sh
```

Na apresentação, complemente com narração ao vivo ou grave um áudio por cima deste vídeo.

## Integrantes

Adriel e Samara — Projeto SQL Injection, Prof. Paulo Roger, IFPE Campus Paulista.