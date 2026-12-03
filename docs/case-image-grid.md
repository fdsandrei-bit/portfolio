# Case image grid

Every image set on a case page follows one grid (from `direcionamento_grid.pdf`).
The frames are fixed; images fill them and are cropped, anchored to the top.

## Layouts

The number of images in a set picks the columns. All frames in a row share the
same height.

| Images in the set | Columns | Each frame's width |
|---|---|---|
| 1 | 1 | 100% |
| 2 | 2 | 49.4% |
| 3 | 3 | 32.6% |
| 4 | 2 × 2 | 49.4% |

Gap between frames: 1.16% of the set width. Corner radius: 1.53%.

## Heights

Each set uses one of three heights (`size` in `src/content/cases.ts`, default `l`).
Ratios are width : height of each frame.

| Size | Height (of a 5245-wide set) | 1 image | 2 images | 3 images |
|---|---|---|---|---|
| `l` tall | 3072 | 1.707 : 1 | 0.844 : 1 | 0.556 : 1 |
| `m` medium | 1800 | 2.914 : 1 | 1.440 : 1 | 0.949 : 1 |
| `s` short | 1400 | 3.746 : 1 | 1.851 : 1 | 1.220 : 1 |

## Exporting images

Export each image at the frame's proportion so nothing important is cropped.
For sharp results on retina screens, frames are at most about 860 px wide on
screen, so export at 2× or more:

| Size | 1 image | 2 images (each) | 3 images (each) |
|---|---|---|---|
| `l` | 2400 × 1406 | 1186 × 1406 | 782 × 1406 |
| `m` | 2400 × 824 | 1186 × 824 | 782 × 824 |
| `s` | 2400 × 641 | 1186 × 641 | 782 × 641 |

Example in `cases.ts`:

```ts
{ cap: 'Home: before and after', ba: ['assets/a.avif', 'assets/b.avif'], size: 'm' }
```

Clicking a frame still opens the full, uncropped image in the lightbox.
