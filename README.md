# Fable Skies

Jogo 3D de voo com dragão, em terceira pessoa. Canvas com WebGL (Three.js 0.160, guardado em `vendor/`), sem build, sem servidor, funciona offline. Todo modelo, terreno e som é gerado por código. Criado em 2026-12-24.

## Abrir

`open index.html`

## Controles

| Entrada | Ação |
| --- | --- |
| Mouse | guia o voo |
| Clique esquerdo ou F | bolas de fogo, uma por cabeça |
| E ou botão direito | segurar e soltar: bola de fogo gigante |
| W ou Shift / S | acelerar / frear |
| A, D | deslizar para os lados |
| Espaço | giro invulnerável |
| Q | Juízo, com a barra cheia |
| Esc ou P / M / I | pausa / som / inverter o mouse |

## Partida

Quatro fortes, cada um com quatro torres e um castelo; três têm um dirigível de guarda. Os dois primeiros fortes destruídos dão uma cabeça nova; todos dão mais vida e curam. Com os quatro no chão, Nocthar sai do vulcão. Abates curam e enchem o Juízo; seis segundos sem apanhar regeneram vida.

## Arquivos

- `js/sim.js`: regras, voo e altura do terreno, sem DOM nem WebGL
- `js/models.js`: dragões, construções e dirigíveis
- `js/world.js`: céu, mar, ilhas, árvores, nuvens e partículas
- `js/audio.js`, `js/main.js`: som, câmera, HUD, entrada e telas

A resolução cai sozinha se o jogo ficar abaixo de cerca de 40 fps.

## Testes

```sh
node test/bot.mjs 1 4      # um bot voa partidas inteiras (sementes 1 a 4)
PW=/caminho/playwright-core CHROME=/caminho/chromium node test/browser.mjs /tmp/telas
```
