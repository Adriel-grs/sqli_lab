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

## 3. Use a tela

Abra [http://127.0.0.1:3000](http://127.0.0.1:3000). A página começa vazia: nada é listado até você buscar.

![Tela inicial do UserHub, com a busca vazia e o botão Cadastrar](docs/ui/01-tela-inicial.png)

O seed já cria quatro usuários fictícios: Ana, Bruno, Carla e Admin. Data e ID do cartão mudam conforme o banco local.

### Buscar

1. No campo **Buscar Usuário**, digite um nome, um e-mail ou um ID.
2. Clique em **Buscar**.
3. O cartão mostra nome, e-mail, ID e data de cadastro. A senha não aparece.

![Busca por Ana, com um usuário encontrado](docs/ui/02-busca-ana.png)

Se ninguém corresponder, a área de resultados avisa que a busca não achou usuário.

Na `main`, o mesmo campo procura por nome, por e-mail e, se o texto for só número, por ID. O mesmo pedido pela API:

```bash
curl -G "http://127.0.0.1:3000/usuarios/busca" --data-urlencode "nome=Ana"
```

### Cadastrar

1. Clique em **Cadastrar**.
2. Preencha nome (2 a 80 caracteres), e-mail e senha (8 a 128 caracteres). Use só dados fictícios.
3. Clique em **Cadastrar usuário**.

![Formulário de cadastro com nome, e-mail e senha fictícios](docs/ui/03-cadastro.png)

A senha é gravada com hash `scrypt`. E-mail repetido é recusado. Se o cadastro der certo, a tela fecha o formulário, busca o nome novo e mostra o cartão, com a mensagem de sucesso.

![Diego Teste cadastrado e exibido no resultado da busca](docs/ui/04-cadastrado.png)

O mesmo cadastro pela API:

```bash
curl -X POST "http://127.0.0.1:3000/usuarios/cadastro" \
  -H "Content-Type: application/json" \
  -d '{"nome":"Diego Teste","email":"diego@teste.local","senha":"senha1234"}'
```

Essa validação rejeita cadastro malformado. Ela não é o que impede SQL Injection na busca.

## 4. Repita a busca legítima nas duas branches

A tela, o endereço e o cadastro são os mesmos. Troque de branch, reconstrua e faça de novo a busca por `Ana`.

```bash
git switch vulneravel
docker compose up -d --build
```

| | `vulneravel` | `main` |
| --- | --- | --- |
| Campo da tela | pede só o nome | pede nome, e-mail ou ID |
| Consulta | `buscarPorNomeVulneravel` cola o texto num `LIKE` e executa com `$queryRawUnsafe` | `findMany` manda o texto separado, em `contains` |
| Resposta da busca | a consulta também seleciona a coluna `senha` | só `id`, `nome`, `email` e `createdAt` |

### Pela tela

1. Abra [http://127.0.0.1:3000](http://127.0.0.1:3000).
2. Digite `Ana` e clique em **Buscar**.
3. Confira o cartão. Na `main`, a senha não aparece. Na `vulneravel`, a resposta da API inclui a coluna `senha` porque a consulta a seleciona.

As capturas da seção 3 são da `main`. Na `vulneravel`, o placeholder do campo é “Digite o nome do usuário...”.

### Pelo navegador, direto na API

Com o ambiente no ar, abra:

[http://127.0.0.1:3000/usuarios/busca?nome=Ana](http://127.0.0.1:3000/usuarios/busca?nome=Ana)

O navegador mostra o JSON da busca. Use o mesmo endereço nas duas branches e compare os campos.

### Pelo curl

```bash
curl -G "http://127.0.0.1:3000/usuarios/busca" --data-urlencode "nome=Ana"
```

Na `vulneravel`, uma busca deixa de ser só filtro de nome quando o texto muda o sentido do SQL. Neste laboratório, isso chegou a devolver mais registros do que o nome pedido e a alcançar a tabela `configuracoes`. O registro dessa comparação está na `main`, em [`docs/evidencias/`](docs/evidencias/).

Para ler o código da falha sem sair da `main`:

```bash
git show vulneravel:src/usuarios/usuarios.service.ts
```

## 5. Veja a correção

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

## 6. Confira os dois resultados

1. Suba a `vulneravel` com `docker compose up -d --build`.
2. Faça a busca por `Ana` e confirme que o usuário aparece.
3. Consulte as respostas já salvas em [`docs/evidencias/`](docs/evidencias/) para o que a busca vulnerável chegou a devolver.
4. Volte para a `main`, reconstrua e repita a busca por `Ana`. Ela continua funcionando.
5. Os mesmos testes, depois da correção, não devolvem o vazamento. O registro está em `docs/evidencias/05-pos-fix-bypass.json`, `06-pos-fix-union.json` e `07-sqlmap-pos-fix.log`.

## 7. Onde está cada coisa

| Caminho | Função |
| --- | --- |
| `src/usuarios/usuarios.service.ts` | Busca corrigida e cadastro |
| `src/usuarios/usuarios.controller.ts` | `GET /usuarios/busca` e `POST /usuarios/cadastro` |
| `public/` | Interface em [http://127.0.0.1:3000](http://127.0.0.1:3000) |
| `docs/ui/` | Capturas do passo a passo na tela |
| `prisma/schema.prisma` | Tabelas `Usuario` e `configuracoes` |
| `docs/contramedidas.md` | O que já protege o projeto e o que adotar depois |
| `docs/evidencias/` | Respostas, capturas e vídeo do teste, na branch `main` |
| `.github/workflows/security.yml` | Semgrep no push e no pull request da `main` |

Para regerar capturas e o vídeo, com o ambiente no ar:

```bash
./scripts/gerar-evidencias-visuais.sh
```

O detalhe de cada controle está em [Contramedidas](docs/contramedidas.md).

## Integrantes

Adriel e Samara — Projeto de SQL Injection, Prof. Paulo Roger, IFPE Campus Paulista.
