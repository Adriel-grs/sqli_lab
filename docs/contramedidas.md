# 🛡️ Contramedidas contra SQL Injection

> **Objetivo:** complementar a correção técnica — uso de consultas parametrizadas e ORM — com práticas de equipe, revisão e resposta a incidentes.
>
> **Contexto:** recomendações pensadas para este projeto acadêmico e adaptáveis a um time de desenvolvimento real.

---

## 🧭 Controles em resumo

| Camada | Controle | Resultado esperado |
|---|---|---|
| Desenvolvimento | Revisão obrigatória de SQL cru | Interpolação insegura não chega ao merge |
| CI/CD | Análise estática com Semgrep | Padrões perigosos bloqueiam o pipeline |
| Equipe | Treinamento recorrente | Vulnerabilidades são reconhecidas e prevenidas |
| Operações | Plano de resposta a incidentes | Contenção e recuperação seguem etapas claras |

---

## 🔍 Revisão de código para SQL cru

> **Regra principal:** qualquer SQL construído manualmente precisa de uma segunda revisão antes do merge.

- Todo uso de `$queryRaw`, `$executeRaw`, `$queryRawUnsafe` ou SQL montado manualmente exige revisão por pelo menos **um segundo desenvolvedor**.
- Inclua na checklist da pull request:
  - [ ] Nenhuma entrada do usuário é interpolada diretamente em uma string SQL.
  - [ ] Há testes cobrindo o endpoint alterado.
  - [ ] Não foi introduzida regressão de performance injustificada.
- Rejeite padrões como `` `... ${variavel} ...` `` em camadas de acesso a dados, salvo exceção de laboratório claramente identificada e revisada.

---

## 🚦 Análise estática no pipeline de CI

| Configuração | Política |
|---|---|
| **Ferramenta** | Semgrep, com regras para JavaScript/TypeScript e padrões inseguros do Prisma, como `queryRawUnsafe` e concatenação de SQL |
| **Execução** | Em todo push e pull request para `main`, pelo workflow [`security.yml`](../.github/workflows/security.yml) |
| **Bloqueio** | Achados de severidade **ERROR** impedem o merge até serem corrigidos |
| **Exceções** | Permitidas somente com justificativa documentada em código de laboratório explicitamente marcado |

> **Critério de aprovação:** nenhum achado `ERROR` sem correção ou exceção aprovada e documentada.

---

## 🎓 Treinamento da equipe

- Realize sessões periódicas — por exemplo, **trimestrais** — sobre OWASP Top 10, com foco em **A03: Injection**.
- Pratique em exercícios internos usando este laboratório, sempre em ambiente isolado e com dados fictícios.
- Consulte o material de referência: [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html).

---

## 🚨 Plano básico de resposta a incidentes

| Etapa | Ação |
|---|---|
| **1. Detecção** | Investigue alertas de WAF/SIEM, relatos de clientes ou achados em pentests. |
| **2. Contenção** | Isole a instância afetada, rotacione credenciais de banco e APIs e, se necessário, habilite o modo de manutenção. |
| **3. Erradicação** | Corrija a consulta vulnerável, implante o patch em todos os ambientes e revise outros usos de `$queryRawUnsafe`. |
| **4. Recuperação** | Restaure o serviço e valide a integridade dos dados usando logs, checksums e backups. |
| **5. Aprendizado** | Conduza um post-mortem em até **5 dias úteis** e atualize a checklist de revisão e as regras do SAST. |

---

## 📚 Referências do projeto

- A implementação vulnerável está preservada na branch **`vulneravel`**, para fins didáticos.
- As [evidências de exploração e revalidação](./evidencias/) registram os testes realizados.
- O passo a passo do laboratório está no [README do projeto](../README.md).
