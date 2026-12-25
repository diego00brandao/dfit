# D.fit — Arquitetura

App pessoal, offline, sem servidor. Hospedado no GitHub Pages, instalável (PWA).

## Princípios
- Tudo roda no celular. Nada de API paga obrigatória.
- Nunca apagar dados nem funções existentes. Mudanças de formato só por migração (`migrate`, chaves `v2`…`v7`).
- Cada resultado mostrado é marcado como **medição**, **estimativa** ou **observação**. O app não faz diagnóstico.

## Arquivos
| Arquivo | Papel |
|---|---|
| `index.html` | App (interface, estado, telas) |
| `lib/exercicios.js` | Módulo de dados da biblioteca (`window.DFIT_LIB`) |
| `img/<Exercicio>/0.jpg, 1.jpg` | Fotos (free-exercise-db, domínio público) |
| `sw.js` | Cache offline (trocar o nome do cache a cada versão) |
| futuros: `lib/pose.js`, `vendor/mediapipe/` | RX postural e análise de vídeo, carregados só quando usados |

## Dados
- `localStorage['m4f_diego_v1']`: estado `S` (dias, treino, evolução, perfil, avaliações).
- IndexedDB `dfit/fotos`: fotos de evolução (e, no futuro, imagens das avaliações).
- Backup JSON exporta tudo, inclusive as fotos em base64.

### `S.perfil.limites`
Regiões sensíveis (`quadril`, `joelho`, `ombro`, `lombar`). A biblioteca avisa quando um exercício exige delas; o personal vai usar para filtrar.

### `S.aval` (base para RX, postura e vídeo)
```js
{ id, tipo: 'postura'|'movimento'|'medidas'|'rx',
  data: 'AAAA-MM-DD', metodo: 'MediaPipe Pose Landmarker (lite) v…',
  resultados: [{ chave, nome, valor, unidade, tipo: 'medicao'|'estimativa'|'observacao', confianca: 0..1 }],
  limitacoes: [..], recomendacoes: [..], midia: [ids no IndexedDB] }
```

### Exercício (`lib/exercicios.js`)
`id, n, ph, g, m, s, eq, nv, lc, pd, inst, erros, vr, alt, cuid, rs, vid` — descrição de cada campo no topo do arquivo.
`pd` (padrão de movimento) e `vid` (movimento avaliável por vídeo) ligam a biblioteca ao personal e à análise de movimento.

## Etapas
1. Biblioteca de exercícios ✔ (v10)
2. Treino adaptativo (esforço e sugestão de carga)
3. RX postural com fotos guiadas
4. Análise de movimento por vídeo
5. Visualização 3D
6. Personal trainer
7. Painel de evolução e comparação
