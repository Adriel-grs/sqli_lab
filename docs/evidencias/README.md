# Evidências — exploração e revalidação

Artefatos gerados durante os testes do laboratório (ambiente local, dados fictícios).

| Arquivo | Descrição |
|---------|-----------|
| `01-busca-legitima.json` | Busca normal (`nome=Ana`) |
| `02-bypass-or.json` | Payload `' OR '1'='1' --` **antes** da correção (vaza todos os usuários) |
| `03-union-configuracoes.json` | `UNION SELECT` em `configuracoes` **antes** da correção |
| `04-sqlmap-vulneravel.log` | Saída do sqlmap com endpoint vulnerável |
| `05-pos-fix-bypass.json` | Mesmo bypass **após** correção (sem resultados indevidos) |
| `06-pos-fix-union.json` | Mesmo UNION **após** correção |
| `07-sqlmap-pos-fix.log` | sqlmap com `--flush-session` no endpoint corrigido |

Para capturas de tela ou vídeo da apresentação, complemente esta pasta ou use o vídeo de backup gravado pela dupla.