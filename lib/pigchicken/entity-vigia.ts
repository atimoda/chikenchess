// A Vigia, the first Entity (docs/mechanics/patio/entities.md): its parts on the sprite sheet
// public/pigchicken/entities/vigia/atlas.webp, bottom layer first. Made from the layered drawing in
// data/pigchicken/entities/vigia/entidade-partes.svg (one group a part), at 0.4 of its size: r is the part's box on
// the sheet, (x, y) where that box sits in the figure, (cx, cy) its middle and (px, py) where a hanging part is held.
// The voices are the parts that sing: each fires its notes and is tuned by `need` of them rebated back into it; the
// last one only opens once all the others are tuned.

import { msg } from '../i18n'
import type { EntityDef } from './entity'

export const VIGIA: EntityDef = {
  id: 'vigia', name: msg('A Vigia'),
  atlas: '/pigchicken/entities/vigia/atlas.webp', pixel: '/pigchicken/entities/vigia/pixel.png', echo: '/pigchicken/entities/vigia/echo.png',
  w: 800, h: 1024, base: [0, 0, 800, 1024], head: { x: 400, y: 400 },
  scale: 0.48, pixelScale: 2, echoScale: 2, echoes: 3,
  voices: [
    { part: 'olhoE', need: 2, voice: 'bells', octave: 0, motif: [0, 2, 4, 2] },
    { part: 'olhoD', need: 2, voice: 'bells', octave: 0, motif: [2, 4, 5, 4] },
    { part: 'boca', need: 3, voice: 'hum', octave: -1, motif: [0, 1, 2, 4] },
    { part: 'nariz', need: 2, voice: 'bells', octave: -1, motif: [0, 0, 3, 0] },
    { part: 'bochE', need: 2, voice: 'bells', octave: 0, motif: [4, 2, 0, 2] },
    { part: 'bochD', need: 2, voice: 'bells', octave: 0, motif: [5, 4, 2, 0] },
    { part: 'terceiro', need: 4, voice: 'bells', octave: 1, motif: [0, 2, 4, 7, 4, 2], last: true },
  ],
  parts: [
  { key: 'f1', label: 'Folhas da esquerda', kind: 'leaf', r: [1636, 1026, 122, 161], x: 50.0, y: 675.6, cx: 108.3, cy: 763.6, px: 61.0, py: 687.4, area: 8014 },
  { key: 'f1b', label: 'Folha solta', kind: 'leaf', r: [1626, 1266, 103, 68], x: 84.8, y: 807.2, cx: 133.7, cy: 840.7, px: 101.9, py: 814.8, area: 2695 },
  { key: 'ping', label: 'Pingente', kind: 'leaf', r: [1546, 1026, 88, 164], x: 152.0, y: 731.2, cx: 188.5, cy: 825.2, px: 167.2, py: 743.3, area: 3471 },
  { key: 'f2', label: 'Folha pequena', kind: 'leaf', r: [1407, 1266, 75, 86], x: 171.6, y: 759.6, cx: 208.5, cy: 801.2, px: 183.5, py: 768.0, area: 2828 },
  { key: 'f3', label: 'Folha verde e roxa', kind: 'leaf', r: [1280, 1026, 93, 166], x: 245.6, y: 730.4, cx: 289.8, cy: 802.1, px: 305.8, py: 742.6, area: 8751 },
  { key: 'f4', label: 'Folha laranja', kind: 'leaf', r: [120, 1266, 60, 142], x: 300.4, y: 796.0, cx: 326.5, cy: 870.5, px: 316.0, py: 807.1, area: 3817 },
  { key: 'f5', label: 'Folha longa', kind: 'leaf', r: [603, 1026, 87, 197], x: 321.2, y: 726.4, cx: 358.9, cy: 815.3, px: 348.1, py: 740.5, area: 6647 },
  { key: 'f5b', label: 'Folha oliva', kind: 'leaf', r: [1327, 0, 78, 294], x: 370.8, y: 658.0, cx: 408.8, cy: 808.8, px: 409.8, py: 677.0, area: 10837 },
  { key: 'f5c', label: 'Folha fina', kind: 'leaf', r: [1226, 1026, 52, 172], x: 407.6, y: 717.2, cx: 431.7, cy: 799.0, px: 436.2, py: 729.7, area: 3317 },
  { key: 'f5d', label: 'Folha azul', kind: 'leaf', r: [560, 1266, 71, 135], x: 432.8, y: 761.6, cx: 463.7, cy: 835.4, px: 444.1, py: 772.4, area: 3043 },
  { key: 'f5e', label: 'Folha lima', kind: 'leaf', r: [897, 1266, 61, 126], x: 438.0, y: 718.4, cx: 472.2, cy: 772.4, px: 472.3, py: 729.3, area: 3936 },
  { key: 'f6', label: 'Chama rosa', kind: 'leaf', r: [288, 1026, 101, 216], x: 484.8, y: 697.6, cx: 537.4, cy: 789.8, px: 545.6, py: 713.0, area: 12202 },
  { key: 'f7', label: 'Folha dourada', kind: 'leaf', r: [488, 1026, 113, 202], x: 572.4, y: 674.4, cx: 624.8, cy: 762.4, px: 642.6, py: 690.0, area: 11641 },
  { key: 'f8', label: 'Folha de raios', kind: 'leaf', r: [1620, 0, 142, 251], x: 624.4, y: 648.8, cx: 690.8, cy: 773.0, px: 750.0, py: 665.4, area: 10629 },
  { key: 'f9', label: 'Folha da ponta', kind: 'leaf', r: [1899, 1026, 95, 147], x: 660.4, y: 738.0, cx: 718.2, cy: 815.3, px: 731.8, py: 749.2, area: 4679 },
  { key: 'folhaD', label: 'Folha grande', kind: 'leaf', r: [391, 1026, 95, 207], x: 688.0, y: 490.0, cx: 744.3, cy: 600.4, px: 753.5, py: 503.8, area: 6849 },
  { key: 'gota', label: 'Broto', kind: 'leaf', r: [1760, 1026, 52, 157], x: 356.4, y: 616.0, cx: 380.2, cy: 687.2, px: 382.6, py: 627.7, area: 4199 },
  { key: 'colar', label: 'Colar de bolinhas', kind: 'face', r: [0, 1026, 286, 238], x: 52.8, y: 530.4, cx: 174.1, cy: 674.0, px: 174.1, py: 674.0, area: 17491 },
  { key: 'faixaR', label: 'Faixa roxa', kind: 'face', r: [692, 1026, 332, 183], x: 429.2, y: 550.4, cx: 607.5, cy: 661.6, px: 607.5, py: 661.6, area: 14277 },
  { key: 'zig', label: 'Folha zigue-zague', kind: 'face', r: [182, 1266, 216, 140], x: 112.4, y: 526.4, cx: 231.2, cy: 593.2, px: 231.2, py: 593.2, area: 15213 },
  { key: 'faixaE', label: 'Faixa esquerda', kind: 'orbit', r: [1407, 0, 211, 264], x: 54.4, y: 100.0, cx: 151.4, cy: 215.1, px: 151.4, py: 215.1, area: 15879 },
  { key: 'faixaD', label: 'Faixa direita', kind: 'orbit', r: [802, 0, 248, 324], x: 494.4, y: 29.6, cx: 657.8, cy: 174.5, px: 657.8, py: 174.5, area: 17136 },
  { key: 'cobra', label: 'Serpente', kind: 'face', r: [1052, 0, 273, 302], x: 496.0, y: 337.6, cx: 637.2, cy: 491.3, px: 637.2, py: 491.3, area: 51591 },
  { key: 'chamaE', label: 'Chamas (esq.)', kind: 'face', r: [1814, 1026, 83, 155], x: 228.8, y: 86.8, cx: 273.9, cy: 170.1, px: 273.9, py: 170.1, area: 6161 },
  { key: 'chamaD', label: 'Chamas (dir.)', kind: 'face', r: [1127, 1266, 168, 120], x: 450.4, y: 94.0, cx: 523.6, cy: 161.3, px: 523.6, py: 161.3, area: 11643 },
  { key: 'coroa', label: 'Flor da coroa', kind: 'face', r: [400, 1266, 158, 140], x: 316.0, y: 14.4, cx: 398.2, cy: 81.3, px: 398.2, py: 81.3, area: 13624 },
  { key: 'terceiro', label: 'Terceiro olho', kind: 'face', r: [1375, 1026, 169, 166], x: 297.2, y: 103.6, cx: 391.8, cy: 193.8, px: 391.8, py: 193.8, area: 13305 },
  { key: 'bochE', label: 'Bochecha esquerda', kind: 'face', r: [0, 1266, 118, 143], x: 251.6, y: 337.6, cx: 307.8, cy: 401.0, px: 307.8, py: 401.0, area: 10033 },
  { key: 'bochD', label: 'Bochecha direita', kind: 'face', r: [1297, 1266, 108, 108], x: 428.0, y: 339.2, cx: 483.4, cy: 387.0, px: 483.4, py: 387.0, area: 7147 },
  { key: 'queixo', label: 'Queixo', kind: 'face', r: [1484, 1266, 140, 77], x: 331.2, y: 488.8, cx: 399.6, cy: 524.4, px: 399.6, py: 524.4, area: 6102 },
  { key: 'boca', label: 'Boca', kind: 'face', r: [724, 1266, 171, 130], x: 328.8, y: 373.6, cx: 412.9, cy: 450.9, px: 412.9, py: 450.9, area: 10038 },
  { key: 'nariz', label: 'Nariz', kind: 'face', r: [633, 1266, 89, 132], x: 348.0, y: 292.8, cx: 389.2, cy: 368.5, px: 389.2, py: 368.5, area: 6244 },
  { key: 'olhoE', label: 'Olho esquerdo', kind: 'face', r: [960, 1266, 165, 123], x: 222.0, y: 222.0, cx: 308.1, cy: 285.9, px: 308.1, py: 285.9, area: 11419 },
  { key: 'olhoD', label: 'Olho direito', kind: 'face', r: [1026, 1026, 198, 173], x: 424.8, y: 167.2, cx: 518.5, cy: 272.1, px: 518.5, py: 272.1, area: 13601 },
  { key: 'totem', label: 'Olhinho do meio', kind: 'face', r: [1731, 1266, 83, 62], x: 361.6, y: 244.4, cx: 398.7, cy: 270.8, px: 398.7, py: 270.8, area: 2185 },
  ],
}
