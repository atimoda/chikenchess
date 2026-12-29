# Pátio: formato e estilo dos portais

Parte da mecânica em funcionamento; índice em [GAME_MECHANICS.md](../../../GAME_MECHANICS.md). O que os portais fazem fica em [world.md](world.md), [spawn-portals.md](spawn-portals.md) e [portals-and-globe.md](../chicken/portals-and-globe.md).

Código: `lib/pigchicken/portal-look.ts` (puro: formatos, estilos, padrão, o que se guarda), `components/pigchicken/portal-look-fields.tsx` (miniaturas e sliders), `components/chicken/chicken-portal.tsx` (prop `look`), desenho em `components/pigchicken/draw/portal-*.ts`. Testes: `tests/pigchicken-portal-look.cases.cjs`.

## Formato (29/12, v2.43.0)

- **Ovo** é o padrão de todos os portais: globo, Portal de entrada, Portais de nascimento, pares e portais para outro Pátio. **Redondo** é o anel de antes.
- **Quem herda:** um portal sem formato guardado é um Ovo, inclusive os de Pátios salvos antes desta versão. Nada é gravado neles.
- **Medidas:** o elemento continua com 150 × 150 unidades e o pé no mesmo lugar. A metade de baixo do Ovo é a do anel; a de cima é 1,6 vez mais alta (`EGG_TOP`), então ele sobe 45 unidades acima da caixa do elemento. No Modo editor, o contorno da seleção cobre o Ovo inteiro.
- **Contato:** entrar, sair por completo, clicar e passar o ponteiro seguem o contorno do Ovo (`portalReach` em `lib/chicken/portal.ts`): quem voa perto da ponta também encosta. O centro por onde o boneco entra e nasce não mudou.
- **Globo:** o portal é um Ovo de eletricidade e não tem edição. O Placar da semana sobe para ficar acima dele.

## Estilo

- Dez estilos: **Eletricidade** (padrão, os raios azuis de sempre), Cristal, Galáxia, Estrelas, Vórtice, Faíscas, Fogo, Buraco negro, Gelo e fogo e Feixes de luz. Só a aparência muda.
- **Intensidade:** 20% a 200% (padrão 100%), a força da luz do estilo.
- **Matiz:** 0° a 359° girados a partir das cores do próprio estilo (0° = originais). As faíscas soltas e o clarão da entrada acompanham a cor.
- A aproximação, a entrada e o fechamento do anel valem para todos: a luz fica mais forte, o movimento acelera e as faíscas são puxadas para dentro. Os pequenos arcos elétricos só existem na Eletricidade.

## Edição

- **Onde:** no Editar de qualquer portal do Pátio. O Portal de entrada passou a ter o lápis sempre, não só quando há Portais de nascimento.
- **Como:** uma fileira com os dois formatos, outra com os dez estilos, em miniaturas do próprio portal, e os sliders Intensidade e Matiz. Um clique aplica. As miniaturas acompanham o formato, a intensidade e o matiz escolhidos. O nome aparece só ao passar o mouse. Duplo clique no slider volta ao padrão.
- **Cada portal é um:** num par, os dois lados podem ser diferentes. Duplicar copia a aparência. Desfazer vale para tudo.
- **O que se guarda:** `params.portalLook` com só o que difere do padrão (`storedPortalLook`). Vai com o layout, portanto vale no local, no online e para quem visita.

## Desenho

- Todos os estilos menos a Eletricidade são um shader em WebGL. No modo Clássico, ou sem WebGL, o mesmo cálculo roda no processador em resolução menor, cerca de 12 vezes por segundo: mesma imagem, um pouco mais suave. A Eletricidade continua em Canvas 2D nos dois modos.
- Fora da tela, o desenho para (ver [rendering.md](rendering.md)). Com movimento reduzido, os estilos andam a um quarto da velocidade e as miniaturas ficam paradas. Sem WebGL, as miniaturas também ficam paradas.
