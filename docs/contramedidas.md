# Contramedidas contra SQL Injection e outras ameaças

Este guia explica o que o projeto já faz e como adotar medidas adicionais. Ferramentas de análise ajudam a encontrar problemas, mas não substituem consultas seguras, controle de acesso e configuração correta.

## Controles já presentes

- **Consultas pelo Prisma:** a busca usa `findMany` e `contains`, em vez de montar SQL concatenando a entrada. O Prisma envia os valores como dados da consulta. Evite APIs de SQL cru inseguras, como `$queryRawUnsafe` ([`usuarios.service.ts`](../src/usuarios/usuarios.service.ts)).
- **Validação do cadastro:** o serviço verifica formato e tamanho de nome, e-mail e senha. Isso rejeita dados inválidos, mas não é a defesa principal contra SQL Injection: consultas parametrizadas continuam necessárias.
- **Minimização dos dados retornados:** cadastro e busca retornam somente os campos necessários; o hash da senha não é enviado ao cliente ([`usuarios.service.ts`](../src/usuarios/usuarios.service.ts)).
- **SAST com Semgrep no CI:** o workflow executa Semgrep em pushes e pull requests para `main` ([`security.yml`](../.github/workflows/security.yml)).
- **Isolamento local:** Docker publica API e banco somente em `127.0.0.1`. Isso reduz exposição externa do laboratório; não torna uma consulta vulnerável segura ([`docker-compose.yml`](../docker-compose.yml)).

## Conceitos técnicos

- **SAST** (*Static Application Security Testing*): análise do código sem executar a aplicação. Procura padrões suspeitos antes de integrar uma mudança. Pode gerar falsos positivos e não encontra todos os defeitos.
- **Semgrep:** ferramenta SAST que verifica o código usando regras. Neste projeto, o workflow usa regras para TypeScript, Node.js e OWASP Top 10. Para adicioná-la a outro projeto, crie um workflow no CI que instale/execute Semgrep nas alterações e selecione regras adequadas à linguagem e às tecnologias. Revise os alertas e configure conscientemente quais níveis falham o pipeline; não presuma que qualquer configuração bloqueia todo achado.
- **CI/CD:** automação que testa e verifica o código ao abrir pull requests ou publicar mudanças. Aqui, GitHub Actions inicia o Semgrep em alterações direcionadas a `main`.
- **ORM e consultas parametrizadas:** um ORM como Prisma permite consultar o banco usando métodos e valores separados. Não concatene dados do usuário em SQL. Se SQL cru for indispensável, use parâmetros vinculados e revise cuidadosamente nomes de colunas/tabelas dinâmicos, que devem vir de uma lista permitida.
- **SCA** (*Software Composition Analysis*): verificação das bibliotecas de terceiros e de suas versões vulneráveis. É diferente de SAST, que analisa o código escrito no projeto.
- **DAST** (*Dynamic Application Security Testing*): testa a aplicação em execução por meio de requisições. O sqlmap automatiza a verificação de parâmetros HTTP para identificar possíveis SQL injections; precisa alcançar um ambiente ativo e autorizado.

### Comparação das análises

| Abordagem | Ferramenta neste contexto | O que analisa | Quando e onde executar | Limitações |
|-----------|---------------------------|---------------|------------------------|------------|
| **SAST** | Semgrep | Código-fonte e padrões potencialmente inseguros, sem iniciar a aplicação. | No CI, em pushes e pull requests para `main`. | Pode gerar falsos positivos e não observa o comportamento real da aplicação. |
| **SCA** | Ferramenta de análise de dependências (por exemplo, `npm audit` ou Dependabot) | Bibliotecas declaradas e versões com vulnerabilidades conhecidas. | Na instalação/atualização de dependências e no CI; revisar alertas e aplicar versões corrigidas compatíveis. | Não encontra falhas na lógica própria da aplicação e depende de vulnerabilidades catalogadas. |
| **DAST** | sqlmap | Aplicação em execução e parâmetros HTTP que possam permitir SQL Injection. | Em ambiente local ou de teste isolado, com autorização, antes de liberar mudanças. Este laboratório registra a execução e a revalidação em [`evidencias/`](./evidencias/). | Só cobre os endpoints e fluxos exercitados; um resultado sem achados não prova que a aplicação está livre de falhas. |

As abordagens são complementares: SAST e SCA ajudam a encontrar problemas no código e nas dependências; DAST verifica comportamentos observáveis na aplicação em execução. Nenhuma delas substitui consultas parametrizadas, revisão e testes.

## Recomendações eficazes e como adotá-las

### 1. Manter consultas seguras

- Prefira os métodos do Prisma. Não use `$queryRawUnsafe` com dados externos nem construa consultas por concatenação.
- Para filtros ou ordenações dinâmicas, aceite somente opções de uma lista permitida; parâmetros SQL não servem para substituir nomes de tabelas ou colunas.
- Adicione testes de integração para as rotas que consultam o banco. Teste entradas comuns, vazias, longas e com caracteres especiais; confirme que elas são tratadas como dados e não alteram a consulta.
- Inclua revisão de consultas e desses testes na checklist de pull request. Semgrep complementa essa revisão, não a substitui.

### 2. Reduzir o acesso do banco

Use uma conta própria para a aplicação, com apenas as permissões necessárias nas tabelas do projeto. Não execute a API com a conta proprietária do banco nem com permissões administrativas. Em produção, remova a publicação da porta do PostgreSQL para o host e permita acesso ao banco somente pela rede interna da aplicação.

**Como adotar:** crie um usuário/role de runtime com privilégios mínimos, configure a aplicação para usar essa conta e mantenha uma conta separada para migrações administrativas. Restrinja também quais serviços e ambientes podem alcançar o banco.

### 3. Proteger segredos e configurações

Não mantenha senhas reais, chaves ou tokens no código, no Compose ou nos logs. O Compose deste laboratório contém credenciais fixas de exemplo: não as reutilize fora do ambiente local.

**Como adotar:** leia credenciais por variáveis de ambiente; localmente, use um arquivo `.env` ignorado pelo Git; em CI e produção, use o cofre de segredos do provedor. Se um segredo for enviado ao repositório, removê-lo do arquivo não basta: revogue-o e gere outro.

### 4. Evitar exposição de dados

Continue retornando somente os campos necessários e nunca envie senhas ou hashes de senha ao cliente. Adicione um teste de integração que confirme que o campo `senha` não aparece nas respostas de cadastro ou busca ([`usuarios.service.ts`](../src/usuarios/usuarios.service.ts)).

### 5. Atualizar e verificar dependências

Bibliotecas desatualizadas podem conter falhas conhecidas.

**Como adotar:** habilite alertas e atualizações automatizadas de dependências (por exemplo, Dependabot) e execute `npm audit` no processo de atualização/CI. Avalie cada alerta e atualize para uma versão corrigida compatível; não ignore alertas sem justificativa.

### 6. Controlar acesso e abuso da API

Em uma implantação real, exija autenticação nas rotas privadas e autorização para cada operação. Limite tentativas e volume de requisições para reduzir abuso e indisponibilidade. Esses controles não corrigem SQL Injection.

**Como adotar:** configure autenticação e autorização com guards do NestJS e aplique limites de requisição adequados às rotas. Defina os limites considerando o uso esperado e teste os casos de excesso.

### 7. Tratar erros e registrar eventos com segurança

Não devolva mensagens internas do banco, consultas, credenciais ou stack traces ao cliente. Registre erros relevantes para investigação, mas não grave senhas, tokens ou dados pessoais desnecessários.

**Como adotar:** devolva mensagens genéricas ao cliente, mantenha detalhes técnicos apenas nos logs protegidos do servidor e restrinja quem pode consultá-los. Alerte sobre falhas repetidas e padrões anormais.

### 8. Proteger o tráfego e preparar recuperação

Em produção, use HTTPS entre clientes e API e mantenha o banco fora da rede pública. Faça backups protegidos e teste periodicamente a restauração; um backup não verificado pode não ser recuperável.

**Como adotar:** configure TLS no proxy/API, regras de rede restritivas, backups com acesso limitado e testes documentados de restauração. Mantenha um plano para detectar, conter, corrigir, recuperar e registrar incidentes.

### 9. Testar a aplicação em execução (DAST)

Use sqlmap somente contra a própria aplicação em um ambiente local ou de teste isolado, com autorização explícita. Mantenha dados fictícios, limite o teste aos endpoints previstos e não execute varreduras contra sistemas de terceiros ou produção. Para este laboratório, o [README](../README.md) documenta como executar o sqlmap contra `127.0.0.1` e comparar a versão vulnerável com a corrigida; os resultados estão em [`evidencias/`](./evidencias/).

Após corrigir um achado, repita o teste no mesmo ambiente e confirme também que as buscas legítimas continuam funcionando. Ausência de detecção pelo sqlmap é evidência complementar, não garantia de segurança; mantenha consultas parametrizadas e os testes de integração.

## Referências e evidências

- [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- A implementação vulnerável está na branch `vulneravel`, para fins didáticos.
- Os testes de exploração e revalidação estão em [`evidencias/`](./evidencias/).
- A arquitetura e o passo a passo estão no [README](../README.md).
