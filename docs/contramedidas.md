# Contramedidas

A correção da SQL Injection é separar o texto do usuário do comando SQL. Os outros controles diminuem o estrago ou ajudam a achar o erro antes. Nenhum deles substitui essa separação.

A branch `main` já faz a consulta segura. A branch `vulneravel` existe só para mostrar a falha.

## O que a main já faz

| Controle | Onde | Efeito | Limite |
| --- | --- | --- | --- |
| Consulta pelo Prisma | `findMany` com `contains` em [`usuarios.service.ts`](../src/usuarios/usuarios.service.ts) | O termo da busca vai como dado, não como parte do SQL | Não protege outro ponto que volte a concatenar SQL |
| Resposta enxuta | `select` do cadastro e da busca | O cliente não recebe a senha | Não impede uma consulta vulnerável de ler essa coluna |
| Validação do cadastro | Mesmo serviço | Nome, e-mail e senha fora do formato são recusados | Não impede injeção na busca |
| Hash da senha | `scrypt` no cadastro | A senha nova não fica em texto puro | O seed de demonstração grava senhas fictícias direto na tabela |
| Semgrep no CI | [`.github/workflows/security.yml`](../.github/workflows/security.yml) | Analisa o código em push e pull request para `main` | Pode falhar em silêncio ou apontar algo que não é falha |
| Portas só locais | [`docker-compose.yml`](../docker-compose.yml) | API e Postgres em `127.0.0.1` | Não conserta a consulta |

## A consulta segura

Há duas formas de escrever a busca. Só uma é segura.

**Insegura.** O parâmetro entra no meio da frase SQL e o Prisma executa a frase pronta. É o que `buscarPorNomeVulneravel` faz com `$queryRawUnsafe` na branch `vulneravel`. O banco pode interpretar parte do texto como comando.

**Segura.** O comando fica fixo e o termo viaja à parte. É o que `findMany` faz na `main`. O que a pessoa digitou continua sendo texto de busca, mesmo que contenha aspas ou palavras de SQL.

Se precisar de SQL cru, use o template marcado do Prisma (`$queryRaw`), como no [README](../README.md). Não concatene o valor. Nome de tabela, coluna ou ordenação não entra como parâmetro: escolha esses nomes numa lista fixa do código.

Ao revisar uma rota nova, confira três coisas:

1. Nenhum dado do cliente é colado numa string SQL.
2. A resposta lista só os campos que a tela precisa.
3. Existe um teste com texto vazio, texto longo e texto com aspas, e a busca continua filtrando em vez de mudar a consulta.

## O que adotar em seguida

Faça nesta ordem. O primeiro item é o que impede a injeção. Os seguintes reduzem impacto e exposição.

### 1. Travar a consulta na revisão

Inclua na checklist do pull request: nada de `$queryRawUnsafe` com dado externo, e teste da rota que lê o banco. O Semgrep avisa padrão suspeito. A leitura humana confirma se a consulta está parametrizada.

### 2. Dar ao banco só o acesso da aplicação

Crie um usuário só para a API, com permissão nas tabelas do projeto. Migração usa outra conta. Em produção, não publique a porta do Postgres no host. A API fala com o banco pela rede interna.

Se a consulta falhar e o usuário do banco for administrador, o invasor herda esse poder. Com permissão mínima, o alcance é menor. A falha em si continua existindo até a consulta ser corrigida.

### 3. Tirar segredo do repositório

As senhas do Compose são de laboratório. Não as reuse. Fora deste ambiente, leia usuário e senha de variável de ambiente. No seu computador, use um `.env` fora do Git. No CI e em produção, use o cofre do provedor.

Apagar um segredo do arquivo não o invalida. Se ele chegou ao Git, troque o segredo.

### 4. Não devolver dado sensível

Mantenha o `select` sem a senha. Um teste de integração pode falhar se `senha` aparecer no JSON de cadastro ou busca.

### 5. Atualizar dependências com critério

SAST olha o código deste repositório, parado. SCA olha bibliotecas de terceiros. DAST olha a API enquanto ela está no ar. São checagens diferentes e nenhuma substitui a consulta parametrizada.

| Checagem | O que olha | Neste laboratório |
| --- | --- | --- |
| SAST | Código-fonte | Semgrep no CI, em push e pull request da `main` |
| SCA | Dependências e versões conhecidas como falhas | Ainda é recomendação: Dependabot ou `npm audit` |
| DAST | Requisições na aplicação em execução | Feito só em `127.0.0.1`, com dados fictícios. O registro está em [`evidencias/`](./evidencias/) |

Habilite alerta de dependência, por exemplo o Dependabot, e rode `npm audit` ao atualizar. Atualize o que tiver correção compatível. Se um alerta ficar, registre o motivo.

O teste dinâmico cobre só os fluxos que foram exercitados. Um resultado limpo não prova que o sistema está livre de falhas. Depois de corrigir algo, repita o teste local e confirme que a busca por um nome real continua funcionando.

### 6. Exigir identidade nas rotas privadas

Este laboratório não tem login. Num sistema real, rota de cadastro e de busca de dados pessoais pede autenticação e autorização. Limite de requisições reduz abuso. Nenhum dos dois corrige SQL Injection.

No NestJS, isso entra em guards nas rotas e num limite coerente com o uso esperado.

### 7. Esconder o erro interno

O cliente recebe uma mensagem curta. Consulta, senha, token e stack trace ficam no log do servidor, com acesso restrito. Vale alertar quando a mesma falha se repete.

### 8. Proteger o tráfego e o backup

Em produção, HTTPS na API e banco fora da internet pública. Backup com acesso limitado, e um teste real de restauração. Backup que ninguém restaurou não conta como recuperação.

## Palavras usadas aqui

| Termo | Significado neste projeto |
| --- | --- |
| ORM | Biblioteca que consulta o banco por métodos. Aqui, o Prisma. |
| Consulta parametrizada | O SQL fica fixo e o valor vai separado. |
| SAST | Análise do código sem rodar a API. Aqui, o Semgrep. |
| Semgrep | Roda no GitHub Actions com regras de TypeScript, Node.js e OWASP Top 10. |
| CI | A automação que roda esse Semgrep em push e pull request da `main`. |
| SCA | Análise das bibliotecas instaladas, não do código escrito no projeto. |
| DAST | Teste da API em execução, por requisições. Aqui, só no ambiente local. |

## Onde continuar

- Passo a passo do laboratório: [README](../README.md)
- Resultados dos testes: [`evidencias/`](./evidencias/)
- [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
