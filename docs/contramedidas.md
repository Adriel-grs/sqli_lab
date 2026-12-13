# Contramedidas organizacionais — SQL Injection

Complemento à correção técnica (queries parametrizadas / ORM). Medidas acordadas para o contexto do projeto e analogia com um time de desenvolvimento real.

## Revisão de código obrigatória para SQL cru

- Todo uso de `$queryRaw`, `$executeRaw`, `$queryRawUnsafe` ou SQL montado manualmente exige **revisão por pelo menos um segundo desenvolvedor** antes do merge.
- Checklist na PR: entrada do usuário nunca é interpolada em string SQL; há testes cobrindo o endpoint; não há regressão de performance injustificada.
- Em auditoria de PR, rejeitar automaticamente padrões como `` `... ${variavel} ...` `` em camadas de acesso a dados.

## SAST no pipeline de CI

- Ferramenta: **Semgrep** com regras para JavaScript/TypeScript e padrões inseguros do Prisma (`queryRawUnsafe`, concatenação em SQL).
- O workflow em `.github/workflows/security.yml` roda em todo push e pull request para `main`.
- Falhas de severidade **ERROR** bloqueiam o merge até correção ou exceção documentada (somente em código de laboratório explicitamente marcado).

## Treinamento da equipe

- Sessão periódica (ex.: trimestral) sobre OWASP Top 10, com foco em **A03 Injection**.
- Exercício hands-on interno usando este laboratório (ambiente isolado, dados fictícios).
- Material de apoio: [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html).

## Plano básico de resposta a incidentes

1. **Detecção**: alertas de WAF/SIEM, relatório de cliente ou achado em pentest.
2. **Contenção**: isolar instância afetada, rotacionar credenciais de banco e APIs, habilitar modo manutenção se necessário.
3. **Erradicação**: corrigir a query vulnerável, implantar patch em todos os ambientes, revisar outros pontos com `$queryRawUnsafe`.
4. **Recuperação**: restaurar serviço, validar integridade dos dados (logs, checksums, backups).
5. **Lições aprendidas**: post-mortem em até 5 dias úteis; atualizar checklist de revisão e regras do SAST.

## Referência técnica no repositório

- Código vulnerável preservado na branch **`vulneravel`** (antes da correção).
- Evidências de exploração e revalidação em `docs/evidencias/`.
- Passo a passo completo no [README](../README.md).