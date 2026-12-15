# Guia seguro para avaliar a busca

Este guia é para o laboratório local com dados fictícios. Não inclui comandos de exploração ou entradas SQLi prontas para copiar e colar.

## Preparar a interface

1. Na branch `vulneravel`, inicie o ambiente com `docker compose up -d --build`.
2. Abra `http://127.0.0.1:3000/`.
3. Use o campo **Buscar Usuário**. Nesta branch, a busca é pelo nome.

## Comparar o comportamento

- Busque um nome fictício existente, como `Ana`, e confirme que o usuário correspondente aparece.
- Busque um nome fictício que não esteja cadastrado e confirme que a tela informa que não encontrou resultados.
- Repita os mesmos testes na branch `main`. Buscas legítimas devem continuar funcionando nas duas versões.

Uma busca comum retornar o resultado esperado não significa que a branch `vulneravel` esteja protegida. Nela, a entrada é concatenada à consulta SQL; na `main`, o Prisma separa os valores da consulta. A vulnerabilidade só se manifesta quando uma entrada consegue alterar a interpretação da consulta, não em toda busca.

Execute testes somente neste laboratório local, sem dados reais e sem apontar ferramentas ou entradas de teste a sistemas de terceiros.

nome=' UNION SELECT id, chave, valor, 'x' FROM configuracoes --
nome=' OR '1'='1' --