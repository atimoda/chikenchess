# Mapa de código — fases da campanha no Pátio

Parte do [mapa de trabalho](../CODEBASE_MAP.md); o resto do Pátio está em [patio.md](patio.md). As cutscenes têm mapa próprio em [cutscenes.md](../mechanics/cutscenes.md).

| Pedido | Entrada principal | Dependências / contratos relevantes |
| --- | --- | --- |
| Playground de uma cidade (link, mesa que conquista, NPCs, layout) | `lib/campaign-playgrounds.ts`, `lib/pigchicken/playground-<cidade>.ts` | Entrada em `example-seed.ts`; regras em `docs/mechanics/patio/campaign-playgrounds.md`; `tests/campaign-playgrounds.cases.cjs` |
| Fábrica de mostarda: esteiras, máquinas, Pig, zumbis, placar | `lib/pigchicken/factory.ts` (puro), `components/pigchicken/factory-play.ts` | Medidas em `factory-building.ts`, música em `factory-score.ts`, desenho em `draw/factory.ts`, `draw/factory-machines.ts`, `draw/factory-pig.ts` e `factory-art.tsx`; esteira carrega pelo `engine.carry`, notas chegam por `combat.setNoteCatcher`; regras em `docs/mechanics/patio/factory.md` |
| Braço do violão: notas, rodadas, rachaduras, Chave | `lib/pigchicken/fretboard.ts` (puro), `lib/pigchicken/fretboard-store.ts` (jogo de cada um, quem decide, rede na chave `gt`), `components/pigchicken/fretboard-play.ts` | Desenho em `draw/fretboard.ts` e `fretboard-art.tsx`, trastes em `FretboardCollider` de `patio-layout.tsx`, Editar em `fretboard-fields.tsx`; regras em `docs/mechanics/patio/fretboard.md`; `tests/pigchicken-fretboard.cases.cjs` |
| Notas que o Filhote recolhe para voltar a adulto | `lib/pigchicken/grow-notes.ts` (puro) | Desenho em `draw/grow-notes.ts`, passo em `parquinho.tsx`; regras em `docs/mechanics/patio/grow-notes.md` |
| Regras de zumbi divididas entre Ópera e Fábrica | `components/pigchicken/zombie-rules.ts` | Único lugar que chama `combat.setZombieRules` |
| Casa de ópera: concerto da Batuta, plateia, placar | `lib/pigchicken/opera.ts` (puro), `components/pigchicken/opera-play.ts` | Partitura gerada em `opera-score.ts`; ganchos `setZombieRules` e `spawnZombieBody` em `combat.ts`; `docs/mechanics/patio/opera.md`; `tests/pigchicken-opera.cases.cjs` |
| Casa de ópera: medidas, paredes, tetos, escada, galeria e camarotes | `lib/pigchicken/opera-building.ts` (puro, px do elemento) | `OperaCollider` em `patio-layout.tsx` (casca dura com `data-chicken-shut`, linhas com `data-chicken-wire`), caixas para itens em `operaBoxes` de `layout.ts`; `tests/pigchicken-opera-colliders.cases.cjs` roda o engine de verdade |
| Casa de ópera: desenho | `components/pigchicken/opera/` (`foyer`, `hall`, `stage`, `building`, `parts`), montado por `opera-art.tsx` | O que muda durante o jogo (portas, poltronas, plateia, instrumentos, luz, placar) fica no canvas, em `draw/opera.ts` |
