# Fill me, if you can

Mini jogo autocontido para o portfólio. É HTML, CSS e JavaScript puro, sem dependências. A interface roda em Shadow DOM, a cena é desenhada em Canvas 2D e os botões e modais ficam no DOM.

## Estrutura

```
fill-me/
├── fill-me.js          ← o widget inteiro (um arquivo)
├── demo.html           ← página de teste com botão de troca de tema
├── README.md
└── assets/
    ├── manifest.json   ← contrato de sprites (id, src, anchor, layer, size)
    ├── character/      ← rig do copinho (corpo, olhos, bocas, braços, pernas, faixa)
    ├── pitcher/        ← jarra em 4 partes + gota
    ├── scenery/        ← 5 camadas × _light/_dark (1920×1080)
    ├── vfx/            ← fumaça, vapor, respingos, grãos, zzz, brilhos etc.
    ├── ui/             ← ui_fab_coffee, ui_close, ui_puddle
    ├── audio/          ← cover-music.mp3 (música da capa)
    └── decor/          ← enfeites opcionais do balcão
```

## Como incluir no portfólio

Copie a pasta `fill-me/` para o site e adicione uma tag antes de `</body>`:

```html
<script src="/fill-me/fill-me.js" defer></script>
```

O widget se monta sozinho: o botão "Quer um café?" aparece no canto inferior esquerdo. Por padrão os assets são buscados em `assets/`, ao lado do script.

### Opções na própria tag (todas opcionais)

| Atributo | Padrão | Para quê |
|---|---|---|
| `data-assets` | pasta do script + `assets/` | Outro caminho para os assets (CDN, por exemplo) |
| `data-theme-target` | `html` | Seletor do elemento que guarda o tema |
| `data-theme-attr` | `data-theme` | Atributo lido nesse elemento |
| `data-dark-value` | `dark` | Valor do atributo que significa escuro |
| `data-dark-class` | `dark` | Classe alternativa que significa escuro |
| `data-autostart` | `true` | Use `false` para posicionar `<fill-me-if-you-can>` manualmente |

Exemplo para um site que marca o tema com `<body class="theme-dark">`:

```html
<script src="/fill-me/fill-me.js" defer
        data-theme-target="body" data-dark-class="theme-dark"></script>
```

O tema é decidido nesta ordem: atributo do alvo, classe escura, classe `light` e, por fim, `prefers-color-scheme`. Um MutationObserver acompanha o alvo, então trocar o tema com o jogo aberto faz o crossfade de 400 ms entre a cafeteria de dia e a de noite.

> `fetch` do `manifest.json` precisa de um servidor HTTP. Abrir o arquivo com `file://` faz o jogo cair nos placeholders vetoriais.

## Decisões sobre os assets recebidos

- **`cup_front`** usa o arquivo `cup_front_window.svg` do pacote de níveis de café. Ele substitui o `cup_front.svg` original porque tem uma janela transparente de verdade para o líquido.
- **O líquido do copo e o fio de café são desenhados em código**, como pede a especificação: curvas de Bézier com clip pela janela do copo, nas cores `--coffee-dark` e `--coffee-mid`, com brilho `--crema`. Por isso os `coffee_level_*.svg` serviram só de referência de geometria.
- **Os SVGs animados de corpo** (`idle`, `run`, `jump`...) usam animação CSS, que não funciona dentro do canvas. As poses foram recriadas no rig com os mesmos pivôs do `pivots.json`.
- **Olhos e bocas extras** do pacote de expressões (`eyes_alert`, `eyes_focused`, `eyes_waking`, `mouth_gasp`, `mouth_determined`, `cheeks_warm`) entraram no manifest e são usados por estado e nível.
- **Olhos**: brancos com a pupila preta. Os SVGs `eyes_open`, `eyes_alert`, `eyes_focused`, `eyes_intense`, `eyes_waking`, `eyes_half` e `eyes_sleepy` foram redesenhados nesse estilo. No jogo, esses olhos são desenhados em código com as mesmas formas, para a pupila acompanhar a jarra dentro do olho (`cup.codeEyes: false` volta a usar os SVGs). As cores vêm dos tokens `--eye-white` e `--eye-ink`. Olhos fechados, felizes e tontos continuam sendo os SVGs originais.
- Quando o café sobe até o rosto, a boca e os olhos fechados ganham um contorno suave em `--crema` para continuarem legíveis.
- **Decoração**: o pote de grãos e o açucareiro ficam no balcão. À noite eles recebem uma camada de `--bg-page`. Ids de decoração sem arquivo são simplesmente omitidos, sem placeholder.
- **Qualquer outro id ausente** é desenhado como forma vetorial com as cores dos tokens. O jogo continua jogável mesmo com `assets/` vazio (teste com `data-assets="nada/"`).

## Comportamento implementado

- **Fluxo**: botão flutuante → abertura (cenário desfocado + véu de `--bg-page` a 55%, copinho cochilando) → "Iniciar" (ele acorda de susto) → fase única → fim → café para viagem (canto inferior direito, com o quanto você encheu, "×" para dispensar e estado em `sessionStorage`).
- **Fase única com dificuldade crescente**: não existem mais níveis. Quanto mais café entra no copo, mais acordado e rápido ele fica. Velocidade, reação, raio de detecção, distância e pausa entre esquivas sobem de forma contínua. O humor muda em cinco faixas, cada uma com aviso, pulinho de susto e troca de expressão no selo: Sonolento (0%), Despertando (25%), Alerta (50%), Focado (75%) e Turbo (90%).
- **Rodada**: o jogador segura para servir, e a jarra faz antecipação, inclina até 35° e solta o fio com gravidade. A boca do copo tem faixa de tolerância. O café que cai fora soma na barra e forma poças que crescem. "Estou satisfeito" aparece a partir de 35%. Com 100% a rodada termina em "Cheio!", e com a barra cheia termina em "Derramou demais!".
- **Copinho**: máquina de estados `idle · notice · dodge · recover · taunt · being_filled · sleeping · win · lose`. Sonolento e Despertando: anda arrastado, boceja e cochila. Alerta: corre com pulinhos e faz finta. Focado: saltos e giros de ninja. Turbo: também teleporta com fumaça. Ele fica 30% mais lento depois de 0,4 s sendo atingido, e o trajeto da fuga sempre tem variação.
- **12 princípios**: squash & stretch com volume preservado, antecipação no copinho e na jarra, poses por estado com springs, follow-through na faixa, nos braços e no líquido, easing em tudo, arcos, ação secundária (piscar, bocejo, suor, vapor, lâmpadas), timing por nível, exagero nas reações, sombra que reage à altura do pulo e expressões por nível.
- **Acessibilidade**: diálogo com `aria-modal`, foco preso no modal, `Tab` circula pelos botões, `Esc` fecha e o foco volta ao botão de origem. Também dá para jogar só com o teclado: setas movem a jarra e Espaço serve. Mensagens vão para uma região `aria-live` e a barra é um `progressbar`.
- **Movimento reduzido**: sem parallax nem balanço das lâmpadas, menos partículas e confete sem giro. As animações de CSS ficam praticamente instantâneas.
- **Som**: Web Audio sintetizado, ligado por padrão, com botão de mute (que também silencia a música da capa). A escolha vale só para a sessão.
- **Desempenho**: sprites rasterizados uma vez por escala e recortados, pools fixos de partículas, fio e poças, DPR limitado a 2, cache da cena por tema (o tema inativo é liberado depois do crossfade) e loop pausado com a aba oculta ou o jogo fechado.

## Balanceamento (teste automatizado)

Três robôs jogaram a fase única várias vezes. Todos encheram até 100%:

| Estratégia | Tempo | Derramado |
|---|---|---|
| Mira perfeita, serve só com ele parado | 9–11 s | 17–21% |
| Mira perfeita, serve o tempo todo | 7–8 s | 31–32% |
| Atraso humano de ~280 ms | 12–13 s | 48–58% |

O começo é tranquilo e o final (Focado e Turbo) é o trecho que exige atenção. Para deixar mais difícil, aumente os valores da âncora de 100% em `difficulty.anchors` ou reduza `difficulty.spillCapacity`.

## Tudo que é configurável

### `CONFIG` (topo do `fill-me.js`, também exposto em `window.FillMe.CONFIG`)

| Chave | O que controla |
|---|---|
| `stage.width/height/maxDpr` | Palco lógico 1280×720 e teto de densidade de pixels |
| `difficulty.anchors` | Valores em 0%, 50% e 100% de café, interpolados suavemente: `fleeSpeed` (px/s), `reaction` (s), `detectRadius` (px), `dodgeDistance` (px), `cooldown` (s) |
| `difficulty.spillCapacity` | Capacidade da barra de derramado (100) |
| `difficulty.spillMultiplier` | Multiplicador de derramamento (1,0) |
| `stages[i].from` | % de café em que o humor começa |
| `stages[i].name / announce` | Nome no selo e aviso que aparece na troca |
| `stages[i].style` | `walk` · `hop` · `ninja` |
| `stages[i].eyes / eyesAlert / mouth / mouthMove` | Expressão parado e fugindo |
| `stages[i].nap` | `{ duration, every }` do cochilo, ou `null` |
| `stages[i].yawns / teleport / tokenColor` | Bocejos, teleporte e cor de apoio do selo |
| `fill.ratePerSecond` | 14 %/s com o fio na boca |
| `fill.minimumToFinish` | 35% para "Estou satisfeito" |
| `fill.mouthTolerance` | Tolerância em torno do centro da boca (px) |
| `spill.unitsPerSecond` | 10 unidades/s fora do copo (× `difficulty.spillMultiplier`) |
| `spill.hotThreshold` | 0,70: a barra vira `--flower` e pulsa |
| `cup.scale` | Tamanho do copinho |
| `cup.codeEyes` | Olhos brancos com pupila que segue a jarra (true) ou SVGs estáticos (false) |
| `cup.hitSlowAfter / hitSlowFactor` | 0,4 s atingido → 0,70 da velocidade |
| `cup.teleportChance / teleportDistance` | Teleporte ninja (só no Turbo) |
| `cup.spinChance` | Chance de giro no salto (Focado e Turbo) |
| `cup.tauntChancePerSecond / feintChance` | Frequência de provocação e de finta |
| `cup.jitterDepth` | Variação de profundidade no trajeto |
| `table.xMin/xMax/yFar/yNear/depthScale` | Limites da mesa e escala por profundidade (±8%) |
| `pitcher.*` | Escala, spring de atraso, ângulos de antecipação e de servir, inclinação pela velocidade, limites de altura, deslocamento no touch (80 px) e velocidade no teclado |
| `stream.*` | Emissão por segundo, gravidade, ângulo em que o fio começa, espessura e pool |
| `puddles.*` | Máximo, distância de fusão, crescimento, raio máximo e opacidade (0,7) |
| `particles.*` | Máximo, fator em movimento reduzido e partículas de poeira |
| `parallax.*` | Deslocamento por camada (2 a 6 px) |
| `scene.*` | Atenuação do fundo, duração do crossfade (400 ms) e balanço das lâmpadas |
| `timing.*` | Atrasos dos modais de fim, entrada da rodada e duração do aviso |
| `audio.masterVolume` | Volume geral dos efeitos |
| `audio.musicVolume / musicFadeMs` | Volume da música da capa (0,5) e duração do fade ao parar (450 ms) |
| `storage.bestKey / sessionKey` | Chaves de `localStorage` e `sessionStorage` |
| `zIndex` | Camada do overlay |

Os textos da interface ficam no objeto `T`, logo abaixo do `CONFIG` (também em `window.FillMe.TEXT`).

### Tokens de cor (`:host` no CSS do widget)

- **Tema claro e escuro**: `--bg-page`, `--surface`, `--card`, `--primary`, `--on-primary`, `--text`, `--text-2`, `--accent`, `--badge-bg`, `--badge-text`, `--line`, `--line-strong`, `--hover`.
- **Apoio por tema**: `--lima`, `--salvia`, `--areia`, `--musgo`, `--argila`, `--menta`.
- **Fixos nos dois temas**: `--flower`, `--coffee-dark`, `--coffee-mid`, `--crema`, `--eye-white`, `--eye-ink`.

O canvas lê esses tokens do estilo computado sempre que o tema muda. Fio, líquido, poças, sombra, confete, poeira e placeholders seguem a paleta, e nenhuma cor de interface fica solta no código.

## Música da capa

`assets/audio/cover-music.mp3` ("Ghost", Eggy Toast) toca em loop quando o jogo é aberto, enquanto a capa está na tela. Ao clicar em Jogar (tela de instruções) ou fechar o jogo, ela para com um fade curto. O arquivo só é baixado na primeira abertura, e a música pausa com a aba oculta. Ela segue o botão de som: silenciar para a música, e religar com a capa aberta a faz voltar.
