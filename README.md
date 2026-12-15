# Laboratório de SQL Injection

API local de cadastro e busca de usuários, feita com **NestJS**, **Prisma** e **PostgreSQL**. Os dados são fictícios. A API e o banco escutam só em `127.0.0.1`. Uso acadêmico, no seu computador.

O objetivo é comparar duas versões do mesmo sistema:

| Branch | O que muda na busca |
| --- | --- |
| `vulneravel` | O texto digitado entra direto no SQL. |
| `main` | O texto entra como valor de uma consulta do Prisma. |

## O que você precisa

- Docker e Docker Compose
- Git
- Navegador ou `curl`

## 1. Escolha a versão

A `main` é a versão corrigida. Para ver a falha, troque de branch **antes** de subir os containers. A imagem copia o código no build, então cada troca pede um rebuild.

```bash
git switch vulneravel   # falha de propósito
git switch main         # correção
```

## 2. Suba o ambiente

Na pasta do projeto:

```bash
docker compose up -d --build
docker compose ps
```

Espere o Postgres ficar saudável. Na subida, a API cria as tabelas (`prisma db push`) e carrega o seed.

Abra [http://127.0.0.1:3000](http://127.0.0.1:3000). A interface permite buscar e cadastrar usuários.

Para encerrar:

```bash
docker compose down
```

O volume guarda o banco entre as subidas. Para zerar os dados:

```bash
docker compose down -v
```

## 3. Faça uma busca normal

O seed cria quatro usuários fictícios: Ana, Bruno, Carla e Admin.

Na tela, busque `Ana`. Pela API, na `main`:

```bash
curl -G "http://127.0.0.1:3000/usuarios/busca" --data-urlencode "nome=Ana"
```

A resposta traz `id`, `nome`, `email` e `createdAt` de Ana. A senha não volta.

Na `main`, o mesmo campo também procura por e-mail e, se o texto for um número, por `id`.

## 4. Cadastre um usuário

Na tela, use **Cadastrar**. Pela API:

```bash
curl -X POST "http://127.0.0.1:3000/usuarios/cadastro" \
  -H "Content-Type: application/json" \
  -d '{"nome":"Diego Teste","email":"diego@teste.local","senha":"senha1234"}'
```

O serviço exige nome de 2 a 80 caracteres, e-mail válido e senha de 8 a 128 caracteres. A senha é gravada com hash `scrypt`. E-mail repetido responde conflito.

Essa validação rejeita cadastro malformado. Ela não é o que impede SQL Injection na busca.

## 5. Veja a falha

Na branch `vulneravel`, `GET /usuarios/busca` chama `buscarPorNomeVulneravel`. Esse método monta o SQL colando o parâmetro `nome` numa cláusula `LIKE` e executa com `$queryRawUnsafe`.

O banco deixa de tratar o texto só como busca. Parte dele pode ser lida como SQL. Na exploração deste laboratório, isso fez a busca devolver registros além do nome pedido, inclusive a coluna `senha`, e alcançar a tabela `configuracoes`. Os resultados gravados estão em [`docs/evidencias/`](docs/evidencias/).

Para ler o código vulnerável sem sair da `main`:

```bash
git show vulneravel:src/usuarios/usuarios.service.ts
```

## 6. Veja a correção

Na `main`, a busca usa `findMany`. O termo vai em `contains`, separado do texto da consulta. O Prisma envia esse valor como dado. Aspas e palavras de SQL digitadas na busca não mudam o comando.

O `select` devolve só `id`, `nome`, `email` e `createdAt`.

Arquivo: [`src/usuarios/usuarios.service.ts`](src/usuarios/usuarios.service.ts).

Se uma consulta SQL crua for necessária, o caminho seguro no Prisma é o template marcado, que também separa o valor:

```typescript
return this.prisma.$queryRaw`
  SELECT id, nome, email, "createdAt" FROM "Usuario"
  WHERE nome ILIKE ${'%' + nome + '%'}
`;
```

Não use `$queryRawUnsafe` com texto vindo do cliente.

## 7. Confira os dois resultados

1. Suba a `vulneravel` com `docker compose up -d --build`.
2. Faça a busca por `Ana` e confirme que o usuário aparece.
3. Consulte as respostas já salvas em [`docs/evidencias/`](docs/evidencias/) para o que a busca vulnerável chegou a devolver.
4. Volte para a `main`, reconstrua e repita a busca por `Ana`. Ela continua funcionando.
5. Os mesmos testes, depois da correção, não devolvem o vazamento. O registro está em `docs/evidencias/05-pos-fix-bypass.json`, `06-pos-fix-union.json` e `07-sqlmap-pos-fix.log`.

## 8. Onde está cada coisa

| Caminho | Função |
| --- | --- |
| `src/usuarios/usuarios.service.ts` | Busca corrigida e cadastro |
| `src/usuarios/usuarios.controller.ts` | `GET /usuarios/busca` e `POST /usuarios/cadastro` |
| `public/` | Interface em [http://127.0.0.1:3000](http://127.0.0.1:3000) |
| `prisma/schema.prisma` | Tabelas `Usuario` e `configuracoes` |
| `docs/contramedidas.md` | O que já protege o projeto e o que adotar depois |
| `docs/evidencias/` | Respostas, capturas e vídeo do teste |
| `.github/workflows/security.yml` | Semgrep no push e no pull request da `main` |

Para regerar capturas e o vídeo, com o ambiente no ar:

```bash
./scripts/gerar-evidencias-visuais.sh
```

O detalhe de cada controle está em [Contramedidas](docs/contramedidas.md).

## Integrantes

Adriel e Samara — Projeto de SQL Injection, Prof. Paulo Roger, IFPE Campus Paulista.
