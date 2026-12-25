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
| `lib/taco.js` | Tabela TACO 4ª ed. (NEPA/Unicamp), `window.DFIT_TACO` |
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
2. Perfil, objetivos e calculadora ✔ (v10.1) — Mifflin-St Jeor, Katch-McArdle, US Navy, ajuste pela tendência do peso
3. Registro de treino completo ✔ (v10.2) — RIR por série, sugestão de carga (dupla progressão), recordes (Epley), flag de dor, cardio semanal
4. Volume semanal por músculo + mapa muscular clicável ✔ (v10.3) — direta 1, secundária 0,5; faixas por objetivo/experiência/prioridade; ficha de 16 músculos
5. Personal automático ✔ (v10.4) — escolhe a divisão, monta por slots, pontua (continuidade, limitações, dor, prioridade), equilibra volume e tempo; `S.plano` sobrepõe o treino da fase, `S.planoAnt` permite voltar
6. Diário alimentar ✔ (v10.5) — `lib/taco.js` (595 alimentos, por 100 g), medidas caseiras, alimentos do rótulo (`S.alimC`), refeições salvas (`S.refSalvas`), `day.diario=[{ref,n,gr,ref_m,kcal,p,c,g,f}]`
7. RX postural ✔ (v10.6) — `lib/rx.js` + `vendor/mediapipe/` (tasks-vision 1.5.0, modelo full, CPU). Fotos guiadas com câmera, timer e checagem ao vivo; métricas 2D com confiança; fotos no IndexedDB com `rx`; cache `dfit-vendor-mp150` permanente no SW
8. ~~Análise de movimento por vídeo~~ (descartada pelo usuário)
9. Visualização 3D ✔ (v11) — `lib/corpo3d.js` + `vendor/three/` (three.js 0.188, MIT): boneco paramétrico pelas medidas (comparação de datas) e esqueleto dos worldLandmarks do RX (`aval.pts3`)
10. Painel de transformação ✔ (v11) — painel na Evolução, comparação entre datas, força por grupo, e RX → personal (achados priorizam exercícios corretivos)

### `S.perfil` (v10.1)
`sexo, nasc, altura, meta, exp (ini|int|ava), diasSem, tempo, onde, prio[], limites[], ativ, obj (emag|defi|recomp|hiper), ajuste (kcal), ajusteEm`
Medidas (incl. `pescoco`) ficam em `S.evo`.

### Dia (`S.days[AAAA-MM-DD]`, v10.2)
`wk[id] = [{r, c, rir, ok}]` · `dor[id] = true` · `cardio = [{t, i: leve|mod|int, min}]` · `walk` (min de esteira) · `cross` (CrossFit feito)

## Visual (v12)
Tema escuro quase preto com cards grafite, azul em degradê (`--grad`, `--ac`, `--ac2`), títulos de card em caixa alta pequena, números grandes, gráficos com área em degradê. Fonte Inter local em `vendor/fonts/` (offline). Resumo do dia com anéis no topo da Alimentação (`resumoDia()`).
