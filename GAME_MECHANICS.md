# ChickenChess — mecânica em funcionamento

Índice. Leia só o arquivo do assunto (cada um tem até ~30 KB); ao mudar uma mecânica, atualize esse arquivo. Se um arquivo passar de ~30 KB, divida-o por subassunto e atualize esta tabela.

## Leitura por assunto

| Assunto | Arquivo |
| --- | --- |
| Ativação, captura, cheque, pausa e gesto | [Ações e movimento](docs/mechanics/actions-and-movement.md) |
| Piece/Board Params, Mixer DJ e knobs | [Piece Params](docs/mechanics/widgets/piece-params.md), [All / Section / Note](docs/mechanics/widgets/params-scopes.md), [Mixer](docs/mechanics/mixer.md) e [Chance de tocar](docs/mechanics/actions-and-movement.md) |
| Tabuleiro, layout, cabeçalho, Debug e widgets flutuantes | [Tabuleiro e layout](docs/mechanics/widgets/board-and-layout.md) |
| Análise, Stockfish, Best/Worst e bots | [Análise e bots](docs/mechanics/widgets/analysis-and-bots.md) |
| Barra de chance, abertura e apresentação da partida | [Cabeçalho e abertura](docs/mechanics/match-header-and-intro.md) |
| Kits, migração, laboratório | [Criativo e persistência](docs/mechanics/creative.md), [Escopo](docs/mechanics/scope-and-data.md), [Revisões de kits](docs/mechanics/kit-revisions.md), [Kit Tango](docs/mechanics/kit-tango.md), [Kits World ballads](docs/mechanics/kit-ballads.md) , [Kits Blues, Jazz & Rock](docs/mechanics/kit-blues-jazz-rock.md), [Kits Brazilian](docs/mechanics/kit-brazilian.md) [Kits Africa Cult e World](docs/mechanics/kit-world-africa.md) e [Kit Marseille 1997](docs/mechanics/kit-marseille.md) |
| Schema 7, migração do arranjo e LPF L/S/N | [MIDI-only e persistência](docs/mechanics/midi-persistence.md) |
| Forma global, atribuições por peça e harmonia por compasso | [Arranjo global](docs/mechanics/arrangement.md) |
| Regras, transições e BPM | [Estados e Eventos](docs/mechanics/states-and-events.md) e [editor de regras](docs/mechanics/states-and-events-editor.md) |
| Piano roll, seções e slides | [Editor](docs/mechanics/editor.md) e [Arranjo global](docs/mechanics/arrangement.md) |
| Globo, cidades e popups | [Mapa](docs/mechanics/map.md) |
| Galinha: movimento, pulo, shocking jump, portais do globo | [Movimento da galinha](docs/mechanics/chicken/movement.md) |
| Galinha: point and click (andar até o ponto clicado, escalando ou descendo conforme a altura do clique, também agarrada na parede) | [Point and click](docs/mechanics/chicken/point-and-click.md) |
| Galinha: paredes, teto e limites escaláveis, plataformas e fios por baixo, trocar e inverter de lado, Chocar agarrada, cair do grab por dano | [Paredes, teto e fios](docs/mechanics/chicken/climbing.md) |
| Galinha: controles, teclado, gamepad e Ajustes | [Controles da galinha](docs/mechanics/chicken/controls.md) |
| Símbolos de teclas, botões do gamepad e mouse (fonte PromptFont): painel Controles, marcas `[A]` / `[pad:A]` no texto do Quadro de lousa | [Símbolos de teclas e botões](docs/mechanics/input-glyphs.md) |
| Galinha: analógicos (zona morta, ímãs, caminhada lenta, profundidade da mira pelo analógico de movimento) | [Analógicos](docs/mechanics/chicken/analog.md) |
| Galinha: controles de toque no celular (posição dos botões, deslizar entre botões, Correr e Pular com analógico, Throw ao soltar, avatar no canto, tela como mira, analógico de mira) | [Controles de toque](docs/mechanics/chicken/touch.md) |
| Pintinhos: espécie de ave menor, estilos de cor, bots que seguem a galinha, captura como almas e Pátio online | [Pintinhos](docs/mechanics/chicken/chicks.md) |
| Raças de galinha do Vestiário (Caipira, Galinha-d'angola, Onagadori, Sedosa, Polonesa, Sebright, Ayam Cemani, Risograph, Chi Tech e Chiridescense): peças, raridade, origem e pintinho de cada uma | [Raças de galinha](docs/mechanics/chicken/breeds.md) |
| Seleção de personagem no portal do globo: Classe (Chi, Pig, Ken, Muié, Homi), Raça, Especialidade em etapas (diagramas de Destreza de instrumentos, armas e habilidades), bonecos bloqueados e influência das habilidades (Healer, Crowd Control, Tank, Fragger) no boneco | [Seleção de personagem](docs/mechanics/chicken/character-select.md) |
| Personagens Pig (porco) e Ken (raposa): raças do Vestiário, estilos, classe da espécie, desenho no esqueleto da galinha; painéis Personagem e Ajustes; limites do inventário por categoria | [Personagens](docs/mechanics/chicken/characters.md) |
| Porco capitalista (raça de porco que já vem de cartola, monóculo, charuto e terno) e roupas que servem em qualquer porco; nomes das seções e miniaturas do Vestiário com porco ou raposa; avatar de cabeça por classe | [Porco capitalista](docs/mechanics/chicken/pig-banker.md) |
| Boneco humanoide (classe Humano): mulher, homem, crianças e zumbis no Vestiário, esqueleto próprio, caminhadas, pulo correndo, expressões por situação e fala no chat, editor Boneco (admin) e giro da cabeça por classe, peças avulsas e pessoas sorteadas, itens na mão e Pontos Hum, Soco, Kids, coluna Hum e Hit-area | [Boneco humanoide](docs/mechanics/chicken/humanoid.md) |
| Pátio: mundo, limites e botão Sol, parallax, portais, árvores, trampolim, volume e desempenho | [Mundo do Pátio](docs/mechanics/patio/world.md) |
| Pátio: Domo geodésico, Vila dos Telhados, criador de casas, pisos das fachadas, entrar nas casas pela porta (cômodo, andares, fachada que esconde quem está dentro, tiros que ficam no cômodo) | [Vila e casas](docs/mechanics/patio/houses.md) |
| Pátio: espaço abaixo do chão, Salvar no game (Configurações do Pátio, Camadas, Câmera de Mira, Volume, Ajustes) ícones do cabeçalho dos painéis e botão de próximo item dos dropdowns | [Padrões do jogo](docs/mechanics/patio/game-defaults.md) |
| Pátio: modo editor, layout, chãos e paredes, Objeto duro, pares de portais, Item solto | [Editor do Pátio](docs/mechanics/patio/editor.md) |
| Pátio: Suportes de item (tempo e limite de reposição, contador, mesa como plataforma e pouso dos itens) | [Suportes de item](docs/mechanics/patio/racks.md) |
| Pátio: câmera, zoom e panorama, faixa de zoom (Full Size a 800%), câmera que vai junto para o portal e corre entre os portais de um par | [Câmera do Pátio](docs/mechanics/patio/camera.md) |
| Pátio: seleção múltipla, atalhos, duplicação e giro no Modo editor, arraste, zoom e panorama | [Gestos, seleção e câmera no Modo editor](docs/mechanics/patio/editor-camera.md) |
| Pátio: abas do Modo editor (Elementos, Zonas, Camadas, Grade, Pátio, Câmera), aba do elemento e painel fixo à direita, em cima ou embaixo | [Abas e painel fixo do Modo editor](docs/mechanics/patio/editor-tabs.md) |
| Pátio: Portais de nascimento (vários lugares para nascer, chance de cada um, sorteio ao entrar) | [Portais de nascimento](docs/mechanics/patio/spawn-portals.md) |
| Pátio: Grade de blocos do Campo minado (blocos fechados e abertos, bombas, vão, paredes, lado aberto e fechado, trocar de bloco) | [Grade de blocos](docs/mechanics/patio/mine-grid.md) |
| Pátio: Ativador de grid de campo minado (barras de música e dano, Trancado e Chave de ouro, opções da grade por slam, contagem 3, 2, 1) | [Ativador de grid](docs/mechanics/patio/mine-activator.md) |
| Pátio: rodada do Campo minado (gangorra de música e dano, bandeira, dúvida, bombas, Chave dourada, detonador, instalar bomba, Filhote, fim da rodada e títulos, rodada no online, Pátio de exemplo Campo minado) | [Rodada do Campo minado](docs/mechanics/patio/mine-round.md) |
| Pátio: salvar/abrir, Playgrounds, Destaques, Pátios de exemplo | [Lobbies do Pátio](docs/mechanics/patio/lobbies.md) |
| Pátio: instrumentos fixos (Harpa de pedais: sentar, tocar parada, duas mãos, dedos na tela, levantar; Bateria: peças, baquetas, atalhos, pedal do chimbal, rufo, editor do kit; Piano de cauda: Estrela sentada, dinâmica pelas binds, levantar com Golpe) | [Instrumentos fixos](docs/mechanics/patio/fixed-instruments.md) |
| Pátio: Baú do Modo editor (abrir por chave ou merecimento, itens com chance, raridade, Pátio online) e item Chave | [Baú e Chave](docs/mechanics/patio/chests.md) |
| Pátio: Quadro de lousa, Texto (sem moldura), fantasma de treino e o Pátio Training room | [Treino](docs/mechanics/patio/training.md) |
| Pátio: Mesa de chickenchess (fila nos banquinhos, partida contra bot ou entre dois players sobre o Pátio, online pelo dono do lobby, quem assiste, trocar o bot, Minimizar/Encerrar, peças da mesa, opções por slam no tampo, raio do som, Chave de ouro) | [Mesa de chickenchess](docs/mechanics/patio/chess-table.md) |
| Pátio: Arquipélago das Almas (Pátio de exemplo de faixas, inspirado em Deadlock: bases, três faixas de ilhas e fios, centro com prêmios e Baús de chave) | [Arquipélago das Almas](docs/mechanics/patio/arquipelago.md) |
| Pátio: Avenida das Almas (Pátio de exemplo com partida de Caça às Almas: lobby fechado no céu, duas bases com Ninho de almas, três avenidas de fios, selva e centro) | [Avenida das Almas](docs/mechanics/patio/avenida.md) |
| Pátio: céu e luz (hora, degradê, Randomize, contraluz), profundidade de cenário, postes e torres com fios, presos às camadas do fundo, pássaros nos fios, Pátio de exemplo | [Céu, postes e torres](docs/mechanics/patio/sky-and-power.md) |
| Pátio: aurora no céu (Configurações do Pátio → Aurora) | [Aurora](docs/mechanics/patio/aurora.md) |
| Pátio: brilho dos itens caídos no chão (Configurações do Pátio → Brilho dos itens: coluna de luz, contorno aceso, cor) | [Brilho dos itens](docs/mechanics/patio/item-glow.md) |
| Pátio: mata do fundo (Configurações do Pátio → Mata: Mata ao longe e Mata perto) | [Mata](docs/mechanics/patio/forest.md) |
| Pátio: prédios do fundo (Configurações do Pátio → Prédios: fileiras, modelos, data-centers) | [Prédios](docs/mechanics/patio/skyline.md) |
| Pátio: players, lobby, cores, chat e Pátio online | [Players e online](docs/mechanics/patio/players-and-online.md) |
| Pátio: bots com IA (Adicionar bot e coluna Bot / Level do painel Players; modos seguir, musical e danoso; níveis 1 a 5) | [Bots](docs/mechanics/patio/bots.md) |
| Pátio: painel unificado de Lobby, Amigos, Perfil e Vestiário (chamar um amigo para o lobby, perfil e visual) | [Amigos](docs/mechanics/patio/friends.md) |
| Pátio online: itens no chão e bonecos de treino compartilhados (dono do lobby, pedir, largar) | [Itens e bonecos compartilhados](docs/mechanics/patio/online-share.md) |
| Pátio: itens, inventário, roda, consumíveis e explosões | [Itens](docs/mechanics/patio/items.md) |
| Pátio: pegar itens do chão (botão Pegar, Pegar segurando, Correr guarda sem equipar, alcance, Golpe e Bicada que coletam) | [Pegar itens do chão](docs/mechanics/patio/pickup.md) |
| Pátio: alinhamento da barra do inventário (Separado, Centralizado, Esquerda, Direita), munição, recarga, desgaste, trocas de item que repetem enquanto segura e roda do inventário | [Barra do inventário](docs/mechanics/patio/inventory-bar.md) |
| Pátio: almas capturadas (identidade, raridade, abdução, soltar, bot amigo, Callback, ajudas e atrapalhos, Pátio online) | [Almas](docs/mechanics/patio/souls.md) |
| Pátio: Piks, o dinheiro (nota do Porco, bolo de notas pelo valor, saco pendurado abaixo das Gaiolas, morte com notas voando, recompensas configuráveis, Pátio online; ovos de ouro e cesto; números que aparecem só quando mudam; carteira e Cofre do globo) | [Piks e saco de dinheiro](docs/mechanics/patio/piks.md) |
| Pátio: Gaiolas (modelos e limite de almas, até três por player, captura, negação, espanto sem gaiola, soltar e trocar, contadores e avatares dos players, binds, Pátio online) | [Gaiolas](docs/mechanics/patio/cages.md) |
| Pátio: pássaros e almas que exploram o mapa, lugares de pouso (árvores, plataformas, telhados, objetos), fuga das almas soltas dos outros players, poder de cagar | [Pássaros e almas que exploram](docs/mechanics/patio/birds-explore.md) |
| Pátio: Beija-flor-dourado (flor do Modo editor, pássaro fujão com IA editável, alma que vale por várias) e almas caçadoras (“Caçar almas”: capturar almas livres, capturar ou libertar as dos rivais, velocidade e intervalo, Pátio online) | [Beija-flor-dourado e caçadoras](docs/mechanics/patio/gold-bird.md) |
| Pátio: Trator com caçamba (elemento do Modo editor; modos Desligado, Ligado, Andando automático e Dirigido; caçamba que leva os players; eventos: abrir o Pátio, início da partida, alguém na caçamba; pôr os players da partida na caçamba; Usar para dirigir; Pátio online) | [Trator com caçamba](docs/mechanics/patio/tractor.md) |
| Pátio: Parquinho (Balanço de 1 a 4 assentos com empurrão em pé, sentar com Usar, embalo com inércia e giro 360°, salto tangencial; Gangorra por peso dos bonecos, super-queda com alavanca, repouso caída e catapulta; Escorregador com escada, degraus, corrimão e calha acelerada; Trepa-trepa em Ponte reta, Arco e Escada em pirâmide; Star Flyer de Edimburgo com cadeiras duplas; Roda-gigante com cabines duplas em pêndulo, controle tangencial 2D, modos automático/contínuo/manual com Shift e inversão e câmera configurável; parâmetro Peso por classe em Ajustes; Pátio online) | [Parquinho e Peso](docs/mechanics/patio/playground.md) |
| Pátio: Fogos de artifício (motor físico realista com 7 estilos, paletas, som e qualidade gráfica; configuráveis no Baú, Fogueira da Miração, Jukebox/Vitrola, Gerenciador de partida, Mesa de chickenchess e elemento Lançador de fogos por evento) | [Fogos de artifício](docs/mechanics/patio/fireworks.md) |
| Pátio: Partida (Gerenciador de partida e suas regras, Botão de partida, Placa de time, Ninho de almas, Portal de nascimento com Time, fases, times, depósito de almas, placar, colegas de time, Pátio online) e Lobbies e bases prontos de arrastar | [Partida](docs/mechanics/patio/soul-match.md) |
| Pátio: biblioteca de almas (catálogo fixo, receitas raras, desenho de cada alma, coleção no navegador e na conta, painel com Receita, Inspiration e som, editor de fichas para admin) | [Biblioteca de almas](docs/mechanics/patio/soul-library.md) |
| Pátio: Guia de pássaros (aves reais, a ave que inspira cada alma, cantos gravados e créditos, canto real das almas soltas) | [Guia de pássaros](docs/mechanics/patio/bird-guide.md) |
| Pátio: como a galinha segura itens: eixo de giro, boca, mãos das asas, Arco e Flecha e editor de pontos | [Itens na asa](docs/mechanics/patio/held-items.md) |
| Pátio: luneta da Sniper (mirar com Atirar segurado: câmera avança e afasta, retícula mais longe, lupa na ponta da mira; números por arma) | [Luneta](docs/mechanics/patio/scope.md) |
| Pátio: escalas dos instrumentos (primária, ciclo de quintas, tensão e resolução, Cordas soltas da harpa), troca de escala no inventário, editor de escalas e standby | [Escalas dos instrumentos](docs/mechanics/patio/instrument-scales.md) |
| Pátio: Arpejador (desenho sobre a casa do instrumento, Nota única, Slide, Repetir e os padrões; segurando Atirar toca na Velocidade do arpejo, em notas por tempo da zona, em qualquer modo de disparo; pizzicato do violino) | [Arpejador](docs/mechanics/patio/arpeggiator.md) |
| Pátio: Aim Assist dos instrumentos (o tiro vira para o inimigo na mesma célula da escala que a mira) | [Aim Assist](docs/mechanics/patio/aim-assist.md) |
| Pátio: notas giratórias do Hangdrum (nota que vai até a bola e gira nela, Giro na bola, viagem até a região, cada nota interrompe a anterior da mesma bola, online) | [Notas giratórias](docs/mechanics/patio/hang-spin.md) |
| Pátio: arpejo ao arrastar a mira da Harpa de Lira (notas que flutuam em volta e saem com a nota principal, degraus nas folhas do leque, velocidade pela distância da mira, bolinhas na mira) | [Arpejo ao arrastar](docs/mechanics/patio/harp-arpeggio.md) |
| Pátio: Flauta tripla (três tubos soprados juntos: melodia pela altura da mira, bordão e harmonia pelo alcance, notas lado a lado, voz Flauta nativa) | [Flauta tripla](docs/mechanics/patio/triple-flute.md) |
| Pátio: Marimbula (madeirinhas de comprimentos diferentes em volta do boneco, em ziguezague como numa kalimba; só a direção da mira escolhe; voz Marimbula (madeira), percussiva) | [Marimbula](docs/mechanics/patio/marimbula.md) |
| Pátio: Trompa (instrumento de Metais com gravações reais de trompa em três camadas pp, mf e ff escolhidas pela força da nota, nota sustentada no clique ligada, notas seguradas em loop, síntese até as gravações chegarem) | [Trompa](docs/mechanics/patio/horn.md) |
| Pátio: Fagote, Oboé e Clarinete (madeiras com gravações reais em pp, mf e ff, nota sustentada e ligadura) e a escala Registros (leque de uma oitava em faixas pelo alcance da mira, cada uma um registro acima, na escala da zona) | [Fagote, Oboé e Clarinete](docs/mechanics/patio/woodwinds.md) |
| Pátio: Harmônica (gaita de dez furos gravada, afinada na tônica da zona) e a escala Gaita (furo pela altura da mira; longe sopra o acorde da tônica, perto puxa as outras notas da escala; puxada segurada só entorta para baixo; soprar empurra para trás e gasta fôlego, puxar puxa para a frente e devolve; furos vizinhos por estado) | [Harmônica](docs/mechanics/patio/harmonica.md) |
| Pátio: Didgeridoo (drone contínuo na tônica da zona, com som gravado) e a escala Didgeridoo (a mira molda o timbre: longe a Boca realça harmônicos do drone, perto a Voz canta dentro do tubo; cada célula solta uma nota pequena; toot no Correr; respiração circular no Recarregar, cheia no tempo) | [Didgeridoo](docs/mechanics/patio/didgeridoo.md) |
| Pátio: Harpejji (Cordas tocadas por toque, som sintetizado) e a escala Harpejji (o braço do U12 com as notas reais, 12 cordas de Dó2 e 15 trastes: um leque por corda de cada lado como no Violão, o lado esquerdo invertido, um tom inteiro por corda; traste pelo alcance, um semitom por anel; casas brancas e pretas; ligadura só na mesma corda, tremolo atravessando a corda, desenhos de acorde por estado); Notas cromáticas de qualquer instrumento, por estado (desligado: nota fora da escala da zona vira a mais próxima; Harpejji ligado em todos, Piano de cauda só Chocando) | [Harpejji](docs/mechanics/patio/harpejji.md) |
| Pátio: Violão (escala Violão: um leque por corda de cada lado pela altura da mira, o lado esquerdo invertido, Cordas 4 a 8; 12 casas pelo alcance: com Notas cromáticas um braço real, um semitom cada, sem elas um grau da escala da zona cada; nota segurada com tremolo atravessando a corda e Slide de bottleneck; Notas da escala ressaltadas), afinações (Padrão, Drop D, Double drop D, DADGAD, Open D, Open G, Open C, Quartas; pela ficha, por estado ou por evento), notas pelo estado (1 de pé, 2 agachado, 3 chocando, 4 dedilhadas no ar, 4 juntas no Slide, sem diferença de volume) e o Dedilhado de qualquer instrumento (intervalo no andamento da zona; Correr deixa pela metade) | [Violão](docs/mechanics/patio/guitar.md) |
| Pátio: Synth de mão (sintetizador de bolso; o estado do boneco muda o timbre no lugar do volume: corte, ressonância e envelope do filtro, LFO no tempo da zona, desafinação dos osciladores, sub-oscilador, distorção e eco; nota segurada acompanha o estado; números em Itens → Synth; Som Synth em qualquer instrumento) | [Synth de mão](docs/mechanics/patio/hand-synth.md) |
| Pátio: Balalaika (Cordas, leque estreito de 3 cordas; Bordão: a nota da mira e duas cordas soltas iguais na quinta da zona; Tremolo de rasgueado segurando Atirar, para baixo e para cima; Velocidade do tremolo por estado) | [Balalaika](docs/mechanics/patio/balalaika.md) |
| Pátio: Tubas e Vuvuzela (Metais: Tuba Iberian grave e pesada, Tuba Elgar ágil e ligada, Cimbasso rasgado e reto, sobre a mesma base de Nota sustentada, som gravado em camadas e Fôlego curto; Transposição do registro; Vuvuzela numa nota só, a tônica da zona, em cone que paralisa, com Desafinação de fábrica e nunca abaixo de mf) | [Tubas e Vuvuzela](docs/mechanics/patio/tubas.md) |
| Pátio: nota sustentada no clique do Trompete (a nota segue soando e sai devagar com rastro enquanto Atirar está apertado, volume pelo ponto de partida, Slide máximo ao longo da célula, troca de célula começa outra nota, Ligadura sem ataque, Fôlego que gasta o pente como segundos de sopro, online) | [Nota sustentada](docs/mechanics/patio/sustain-note.md) |
| Pátio: escala Estrela (12 notas numa estrela de hexágonos, eixo do trítono, realce da escala da zona, toque e arraste, RT analógico, dinâmica pelo movimento, acumulador no Correr: rajada, cascata, tercinas) | [Escala Estrela](docs/mechanics/patio/star-scale.md) |
| Pátio: dinâmica pelo estado do boneco (chocando, agachado, planando, parado, correndo, pulando, voando, slide: volume das notas de Pianississimo a Fortississimo somado ao Volume pela distância, parâmetros do instrumento por estado, tabela por instrumento no painel Itens) | [Dinâmica pelo estado](docs/mechanics/patio/stance-dynamics.md) |
| Pátio: Próxima variação (escala, tambor), os checkboxes “Incluir variações” das trocas de item, tambores e pentes das armas (na mira e em volta), a mira espacial dos instrumentos e itens e a Granada de pente infinito | [Variações dos itens](docs/mechanics/patio/item-variations.md) |
| Pátio: bicada, mira, arremesso e bonecos de treino | [Combate](docs/mechanics/patio/combat.md) |
| Pátio: Dano entre jogadores (chave por Pátio; tiros, golpes, arremessos e gancho de um player tiram vida dos outros; online) | [Dano entre jogadores](docs/mechanics/patio/pvp.md) |
| Pátio: recuo no ar ao atirar (Recuo no ar de cada arma e instrumento; sopros os mais fortes) | [Recuo no ar](docs/mechanics/patio/recoil.md) |
| Pátio: golpe rápido em quatro tempos, rastro, combo (direção, ângulo, duração, cooldown e alcance de cada golpe; golpe relativo à mira; barra da janela), interrupção, golpe com Atirar segurado, Golpe desenhado e lâmina em tempo real seguindo o arraste | [Golpe e combo](docs/mechanics/patio/melee.md) |
| Pátio: armas de bastão (Taco, Passaguá): pose no corpo e editor, golpe rápido, golpe forte carregado, dano do Passaguá | [Armas de bastão](docs/mechanics/patio/staffs.md) |
| Pátio: Martelo de Thor e Cajado de Odin: choque em cadeia, estado de choque (raio-x), especial com intervalo no slot, arremesso que volta | [Armas de raio](docs/mechanics/patio/lightning.md) |
| Pátio: Boomerang (dois de uma vez) e baralhos de cartas explosivas (vermelho: dano físico; azul: nota guardada e harmonia): ordem, estacionar, estouro, cadeia, retorno | [Boomerang e baralhos](docs/mechanics/patio/boomerangs.md) |
| Pátio: Corrente-gancho (girar a corrente na carga, bolinha laranja de onde gruda, puxar a si até o cenário ou puxar alguém até você) | [Corrente-gancho](docs/mechanics/patio/hook.md) |
| Pátio: dano e fragmentos dos robôs, sangue e corpos em Boneco → Inimigos, zumbis humanoides, perseguição, mordida e ronda | [Zumbis e hordas](docs/mechanics/patio/enemies.md) |
| Pátio: Templo do Gongo, fase de notas, mortes, pássaros e catálogo de aliens | [Templo](docs/mechanics/patio/temple.md) |
| Pátio: Entidades (chefe musical A Vigia: Fogueira da Miração, forma pixel, Expansão, partes soltas, vozes afinadas pelas próprias notas, ecos) | [Entidades](docs/mechanics/patio/entities.md) |
| Pátio: rebate, transformações, zonas sonoras, jukebox, editor de músicas, MIDI | [Músicas](docs/mechanics/patio/songs.md) |
| Pátio: músicas de Exemplo (Disco, Samba, Rock, Jazz e Baião Relâmpago), fundo da música por estilo, Timbre do rebate dos aliens | [Músicas de Exemplo](docs/mechanics/patio/example-songs.md) |
| Pátio: fases de notas por zona (prévia e limites da área, pedido, várias zonas ao mesmo tempo, recusa, meta de precisão e corações, parar), Jukebox, Vitrola toca-discos e Gongo como sequenciadores, Debug da fase de notas | [Fases de notas por zona](docs/mechanics/patio/note-stages.md) |
| Pátio: bolas de notas (tiro-nota rebatido que gruda em outro e vira bola de geleia, tamanho e notas acumuladas, rumo pela soma dos vetores, rebate por Golpe, estouro por tiro de dano físico ou explosão, notas soltas) | [Bolas de notas](docs/mechanics/patio/note-fusion.md) |
| Pátio: zonas (nome, gravidade dos planetas, câmera lenta e raio-x), camadas (olho), tags das zonas, música ambiente (drone e percussão), zonas das cenas, paredes com vida | [Zonas e camadas](docs/mechanics/patio/zones.md) |
| Pátio: ritmos das zonas: microtempo (swing) de cada ritmo, timbres gravados, variações, grade com notas arrastáveis, blocos de variação, knobs do painel | [Ritmos das zonas](docs/mechanics/patio/rhythms.md) |
| Admin e catálogos locais | [Admin](docs/mechanics/admin.md) |
| Online 1v1: salas, lobby e convites | [Lobby](docs/mechanics/online/lobby.md) |
| Online 1v1: partidas simultâneas e retorno ao globo | [Globo e recuperação](docs/mechanics/online/globe-and-recovery.md) |
| Online 1v1: contas, perfil e amigos | [Contas](docs/mechanics/online/accounts.md) |
| Online 1v1: partida, confirmação, análise e rede | [Partida online](docs/mechanics/online/match.md) |
| Perfil, pontuação e ovos | [Progresso](docs/mechanics/progression.md) |
| Copiar o histórico completo da partida para relatar bugs | [Match log](docs/mechanics/match-log.md) |
| Páginas legais, links do login/globo e analytics | [Páginas públicas](docs/mechanics/public-pages.md) |
| Freeze, Shield e casas especiais | [Poderes](docs/mechanics/powers.md) |
| Idioma do jogo (oito idiomas, onde trocar, primeira visita, o que não é traduzido) | [Idioma](docs/mechanics/language.md) |
| Processamento | [Gestos e custo](docs/mechanics/performance.md) |
| Pátio: renderização (camadas que seguem a câmera, qualidade Baixíssima, recorte do cenário, canvas, mira, geometria) | [Renderização do Pátio](docs/mechanics/patio/rendering.md) |

Localização do código e checks: `docs/CODEBASE_MAP.md`. A agenda completa não é pré-requisito de toda alteração.

## Arquivos

| Arquivo | Tamanho |
| --- | --- |
| [Ações, efeitos e movimento](docs/mechanics/actions-and-movement.md) | 11 KB |
| [Admin e catálogos locais](docs/mechanics/admin.md) | 4 KB |
| [Arranjo global e atribuições por peça](docs/mechanics/arrangement.md) | 18 KB |
| [Galinha: controles, teclado, gamepad e ajustes](docs/mechanics/chicken/controls.md) | 29 KB |
| [Símbolos de teclas e botões](docs/mechanics/input-glyphs.md) | 5 KB |
| [Galinha: analógicos](docs/mechanics/chicken/analog.md) | 4 KB |
| [Galinha: controles de toque](docs/mechanics/chicken/touch.md) | 12 KB |
| [Galinha: movimento, globo e portais](docs/mechanics/chicken/movement.md) | 27 KB |
| [Galinha: point and click](docs/mechanics/chicken/point-and-click.md) | 8 KB |
| [Galinha: paredes, teto, plataformas por baixo e fios](docs/mechanics/chicken/climbing.md) | 17 KB |
| [Pintinhos: espécie, estilos, IA de seguir, captura e online](docs/mechanics/chicken/chicks.md) | 6 KB |
| [Personagens: Pig e Ken](docs/mechanics/chicken/characters.md) | 29 KB |
| [Seleção de personagem no portal](docs/mechanics/chicken/character-select.md) | 12 KB |
| [Porco capitalista e as roupas dos porcos](docs/mechanics/chicken/pig-banker.md) | 5 KB |
| [Boneco humanoide (classe Humano)](docs/mechanics/chicken/humanoid.md) | 14 KB |
| [Criativo e persistência](docs/mechanics/creative.md) | 14 KB |
| [Editor de variações](docs/mechanics/editor.md) | 15 KB |
| [Kits: revisões e reconstruções por campanha](docs/mechanics/kit-revisions.md) | 29 KB |
| [Kit Tango — Buenos Aires 1913](docs/mechanics/kit-tango.md) | 6 KB |
| [Kits World ballads — Manchester, Dublin, New Orleans, Memphis e London](docs/mechanics/kit-ballads.md) | 7 KB |
| [Kits Blues, Jazz & Rock](docs/mechanics/kit-blues-jazz-rock.md) | 6 KB |
| [Kits Brazilian — formato por seção, os doze kits](docs/mechanics/kit-brazilian.md) | 9 KB |
| [Kits Africa Cult e World — formato por seção, 29 kits](docs/mechanics/kit-world-africa.md) | 12 KB |
| [Kit Marseille 1997 — clássico sampleado sobre hip hop](docs/mechanics/kit-marseille.md) | 5 KB |
| [Manutenção, ideias e histórico](docs/mechanics/maintenance.md) | 7 KB |
| [Mapa, globo e popups das cidades](docs/mechanics/map.md) | 27 KB |
| [Cabeçalho, barra de chance e abertura da partida](docs/mechanics/match-header-and-intro.md) | 5 KB |
| [Histórico completo da partida (Match log)](docs/mechanics/match-log.md) | 5 KB |
| [MIDI-only e persistência](docs/mechanics/midi-persistence.md) | 5 KB |
| [Mixer DJ na partida](docs/mechanics/mixer.md) | 7 KB |
| [Online 1v1: contas, perfil, amigos e nomes](docs/mechanics/online/accounts.md) | 15 KB |
| [Online 1v1: partidas simultâneas, globo, salas recentes e indisponibilidade](docs/mechanics/online/globe-and-recovery.md) | 8 KB |
| [Online 1v1: salas, lobby, convites e popup](docs/mechanics/online/lobby.md) | 14 KB |
| [Online 1v1: partida, confirmação, análise, áudio e rede](docs/mechanics/online/match.md) | 14 KB |
| [Pátio: combate, mira, bicada e arremesso](docs/mechanics/patio/combat.md) | 24 KB |
| [Pátio: Dano entre jogadores](docs/mechanics/patio/pvp.md) | 4 KB |
| [Pátio: bots com IA](docs/mechanics/patio/bots.md) | 8 KB |
| [Pátio: recuo no ar ao atirar](docs/mechanics/patio/recoil.md) | 2 KB |
| [Pátio: golpe e combo](docs/mechanics/patio/melee.md) | 25 KB |
| [Pátio: armas de bastão](docs/mechanics/patio/staffs.md) | 7 KB |
| [Pátio: armas de raio e estado de choque](docs/mechanics/patio/lightning.md) | 9 KB |
| [Pátio: Boomerang e baralhos de cartas](docs/mechanics/patio/boomerangs.md) | 8 KB |
| [Pátio: zumbis e hordas](docs/mechanics/patio/enemies.md) | 9 KB |
| [Pátio: modo editor e layout](docs/mechanics/patio/editor.md) | 21 KB |
| [Pátio: Portais de nascimento](docs/mechanics/patio/spawn-portals.md) | 4 KB |
| [Pátio: Grade de blocos](docs/mechanics/patio/mine-grid.md) | 24 KB |
| [Pátio: Ativador de grid](docs/mechanics/patio/mine-activator.md) | 7 KB |
| [Pátio: Rodada do Campo minado](docs/mechanics/patio/mine-round.md) | 11 KB |
| [Pátio: salvar/abrir, Playgrounds, Destaques](docs/mechanics/patio/lobbies.md) | 10 KB |
| [Pátio: Baú e Chave](docs/mechanics/patio/chests.md) | 6 KB |
| [Pátio: Suportes de item](docs/mechanics/patio/racks.md) | 4 KB |
| [Pátio: instrumentos fixos](docs/mechanics/patio/fixed-instruments.md) | 22 KB |
| [Pátio: Quadro de lousa, fantasma e Training room](docs/mechanics/patio/training.md) | 4 KB |
| [Pátio: Arquipélago das Almas](docs/mechanics/patio/arquipelago.md) | 6 KB |
| [Pátio: Avenida das Almas](docs/mechanics/patio/avenida.md) | 7 KB |
| [Pátio: padrões do jogo e painéis de configuração](docs/mechanics/patio/game-defaults.md) | 7 KB |
| [Pátio: brilho dos itens](docs/mechanics/patio/item-glow.md) | 2 KB |
| [Pátio: luneta da Sniper](docs/mechanics/patio/scope.md) | 4 KB |
| [Pátio: itens, inventário e consumíveis](docs/mechanics/patio/items.md) | 26 KB |
| [Pátio: pegar itens do chão](docs/mechanics/patio/pickup.md) | 7 KB |
| [Pátio: barra do inventário e trocas que repetem](docs/mechanics/patio/inventory-bar.md) | 15 KB |
| [Pátio: almas capturadas](docs/mechanics/patio/souls.md) | 23 KB |
| [Pátio: Gaiolas](docs/mechanics/patio/cages.md) | 9 KB |
| [Pátio: Piks e saco de dinheiro](docs/mechanics/patio/piks.md) | 15 KB |
| [Pátio: pássaros e almas que exploram, fuga, cagar](docs/mechanics/patio/birds-explore.md) | 10 KB |
| [Pátio: Beija-flor-dourado e almas caçadoras](docs/mechanics/patio/gold-bird.md) | 9 KB |
| [Pátio: Partida e lobbies prontos](docs/mechanics/patio/soul-match.md) | 14 KB |
| [Pátio: Trator com caçamba](docs/mechanics/patio/tractor.md) | 7 KB |
| [Pátio: Parquinho e Peso](docs/mechanics/patio/playground.md) | 4 KB |
| [Pátio: Fogos de artifício](docs/mechanics/patio/fireworks.md) | 4 KB |
| [Pátio: biblioteca de almas](docs/mechanics/patio/soul-library.md) | 14 KB |
| [Pátio: Guia de pássaros](docs/mechanics/patio/bird-guide.md) | 6 KB |
| [Pátio: escalas dos instrumentos](docs/mechanics/patio/instrument-scales.md) | 29 KB |
| [Pátio: Arpejador](docs/mechanics/patio/arpeggiator.md) | 6 KB |
| [Pátio: Aim Assist](docs/mechanics/patio/aim-assist.md) | 2 KB |
| [Pátio: notas giratórias do Hangdrum](docs/mechanics/patio/hang-spin.md) | 4 KB |
| [Pátio: arpejo ao arrastar da Harpa de Lira](docs/mechanics/patio/harp-arpeggio.md) | 4 KB |
| [Pátio: Flauta tripla](docs/mechanics/patio/triple-flute.md) | 5 KB |
| [Pátio: Marimbula](docs/mechanics/patio/marimbula.md) | 4 KB |
| [Pátio: Trompa](docs/mechanics/patio/horn.md) | 7 KB |
| [Pátio: Fagote, Oboé e Clarinete; escala Registros](docs/mechanics/patio/woodwinds.md) | 7 KB |
| [Pátio: Harmônica; escala Gaita](docs/mechanics/patio/harmonica.md) | 7 KB |
| [Pátio: Didgeridoo; escala Didgeridoo](docs/mechanics/patio/didgeridoo.md) | 8 KB |
| [Pátio: Harpejji; escala Harpejji; Notas cromáticas](docs/mechanics/patio/harpejji.md) | 9 KB |
| [Pátio: Violão; escala Violão; afinações; Dedilhado](docs/mechanics/patio/guitar.md) | 15 KB |
| [Pátio: Synth de mão](docs/mechanics/patio/hand-synth.md) | 7 KB |
| [Pátio: Balalaika](docs/mechanics/patio/balalaika.md) | 4 KB |
| [Pátio: Tubas e Vuvuzela](docs/mechanics/patio/tubas.md) | 8 KB |
| [Pátio: nota sustentada no clique do Trompete](docs/mechanics/patio/sustain-note.md) | 7 KB |
| [Pátio: escala Estrela](docs/mechanics/patio/star-scale.md) | 7 KB |
| [Pátio: dinâmica pelo estado do boneco](docs/mechanics/patio/stance-dynamics.md) | 6 KB |
| [Pátio: Próxima variação, variações nas trocas e tambores](docs/mechanics/patio/item-variations.md) | 7 KB |
| [Pátio: players, lobby, chat e online](docs/mechanics/patio/players-and-online.md) | 27 KB |
| [Pátio: painel unificado de Lobby, Amigos, Perfil e Vestiário](docs/mechanics/patio/friends.md) | 5 KB |
| [Pátio online: itens e bonecos compartilhados](docs/mechanics/patio/online-share.md) | 4 KB |
| [Pátio: rebate, zonas sonoras, jukebox e músicas](docs/mechanics/patio/songs.md) | 20 KB |
| [Pátio: músicas de Exemplo, fundo por estilo e timbre do rebate](docs/mechanics/patio/example-songs.md) | 6 KB |
| [Pátio: zonas sonoras, camadas e música ambiente](docs/mechanics/patio/zones.md) | 17 KB |
| [Pátio: ritmos das zonas (microtempo, timbres, variações e blocos)](docs/mechanics/patio/rhythms.md) | 10 KB |
| [Pátio: Templo do Gongo, fase de notas, mortes e catálogo de aliens](docs/mechanics/patio/temple.md) | 28 KB |
| [Pátio: Entidades (A Vigia)](docs/mechanics/patio/entities.md) | 6 KB |
| [Pátio: mundo, cenário, portais, árvores e trampolim](docs/mechanics/patio/world.md) | 25 KB |
| [Pátio: câmera, zoom e portal](docs/mechanics/patio/camera.md) | 7 KB |
| [Pátio: Vila dos Telhados, casas e interior](docs/mechanics/patio/houses.md) | 14 KB |
| [Idioma do jogo](docs/mechanics/language.md) | 3 KB |
| [Gestos e custo de processamento](docs/mechanics/performance.md) | 23 KB |
| [Pátio: renderização e qualidade Baixíssima](docs/mechanics/patio/rendering.md) | 10 KB |
| [Poderes da partida](docs/mechanics/powers.md) | 25 KB |
| [Progresso e ovos dourados](docs/mechanics/progression.md) | 28 KB |
| [Páginas públicas, privacidade e analytics](docs/mechanics/public-pages.md) | 5 KB |
| [Escopo, dados e kits](docs/mechanics/scope-and-data.md) | 18 KB |
| [Estados e Eventos: editor no Criativo](docs/mechanics/states-and-events-editor.md) | 20 KB |
| [Estados e Eventos](docs/mechanics/states-and-events.md) | 9 KB |
| [Widgets: análise, Stockfish, Best/Worst e bots](docs/mechanics/widgets/analysis-and-bots.md) | 18 KB |
| [Widgets: tabuleiro, layout, cabeçalho e Debug](docs/mechanics/widgets/board-and-layout.md) | 20 KB |
| [Widgets: Piece Params, Mixer, Spectrogram e knobs](docs/mechanics/widgets/piece-params.md) | 28 KB |
| [Widgets: parâmetros All / Section / Note](docs/mechanics/widgets/params-scopes.md) | 5 KB |
