# Evidências — exploração e revalidação

Artefatos gerados durante os testes do laboratório (ambiente local, dados fictícios).

## Vídeo de backup (~50 s)

Slideshow com busca legítima, bypass, `UNION SELECT` (branch `vulneravel`) e revalidação na `main` corrigida.

**Arquivo:** [`video/demo-sql-injection-lab.mp4`](video/demo-sql-injection-lab.mp4)

Para regerar (com Docker rodando):

```bash
./scripts/gerar-evidencias-visuais.sh
```

> Na apresentação ao vivo, use este vídeo se o ambiente falhar. Vocês podem gravar uma narração por cima no editor de vídeo da preferência.

## Capturas de tela

| Imagem | Descrição |
|--------|-----------|
| [00-titulo-vulneravel.png](screenshots/00-titulo-vulneravel.png) | Abertura — endpoint vulnerável |
| [01-busca-legitima.png](screenshots/01-busca-legitima.png) | Busca normal (`nome=Ana`) |
| [02-bypass-or.png](screenshots/02-bypass-or.png) | `' OR '1'='1' --` — vaza todos os usuários |
| [03-union-configuracoes.png](screenshots/03-union-configuracoes.png) | `UNION SELECT` em `configuracoes` |
| [04-titulo-corrigido.png](screenshots/04-titulo-corrigido.png) | Transição — após correção |
| [05-bypass-bloqueado.png](screenshots/05-bypass-bloqueado.png) | Mesmo bypass na API corrigida (`[]`) |
| [06-union-bloqueado.png](screenshots/06-union-bloqueado.png) | Mesmo UNION bloqueado |
| [07-busca-legitima-apos-fix.png](screenshots/07-busca-legitima-apos-fix.png) | Busca legítima ainda funciona |

## Logs e respostas JSON

| Arquivo | Descrição |
|---------|-----------|
| `01-busca-legitima.json` | Busca normal (`nome=Ana`) |
| `02-bypass-or.json` | Payload `' OR '1'='1' --` **antes** da correção |
| `03-union-configuracoes.json` | `UNION SELECT` **antes** da correção |
| `04-sqlmap-vulneravel.log` | sqlmap com endpoint vulnerável |
| `05-pos-fix-bypass.json` | Bypass **após** correção |
| `06-pos-fix-union.json` | UNION **após** correção |
| `07-sqlmap-pos-fix.log` | sqlmap com `--flush-session` no endpoint corrigido |