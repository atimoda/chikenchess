# ChickenChess — mecânica em funcionamento

Índice. Leia só o arquivo do assunto (cada um tem até ~30 KB); ao mudar uma mecânica, atualize esse arquivo. Se passar de ~30 KB, divida por subassunto e atualize esta tabela. Localização do código e checks: `docs/CODEBASE_MAP.md`.

## Leitura por assunto

| Assunto | Arquivo |
| --- | --- |
| Ativação, captura, cheque, pausa e gesto | [actions-and-movement.md](docs/mechanics/actions-and-movement.md) |
| Piece/Board Params, Mixer DJ, knobs e Chance de tocar | [piece-params.md](docs/mechanics/widgets/piece-params.md), [params-scopes.md](docs/mechanics/widgets/params-scopes.md), [mixer.md](docs/mechanics/mixer.md), [actions-and-movement.md](docs/mechanics/actions-and-movement.md) |
| Tabuleiro, layout, cabeçalho, Debug e widgets flutuantes | [board-and-layout.md](docs/mechanics/widgets/board-and-layout.md) |
| Posições iniciais da partida (desktop) e painel do kit de baixo | [match-layout-and-kit.md](docs/mechanics/widgets/match-layout-and-kit.md) |
| Análise, Stockfish, Best/Worst e bots | [analysis-and-bots.md](docs/mechanics/widgets/analysis-and-bots.md) |
| Barra de chance, abertura e apresentação da partida | [match-header-and-intro.md](docs/mechanics/match-header-and-intro.md) |
| Kits, migração e laboratório | [creative.md](docs/mechanics/creative.md), [scope-and-data.md](docs/mechanics/scope-and-data.md), [kit-revisions.md](docs/archive/kit-revisions.md), [kit-tango.md](docs/mechanics/kit-tango.md), [kit-ballads.md](docs/mechanics/kit-ballads.md), [kit-blues-jazz-rock.md](docs/mechanics/kit-blues-jazz-rock.md), [kit-brazilian.md](docs/mechanics/kit-brazilian.md), [kit-world-africa.md](docs/mechanics/kit-world-africa.md), [kit-marseille.md](docs/mechanics/kit-marseille.md), [kit-dortmund.md](docs/mechanics/kit-dortmund.md) |
| Schema 7, migração do arranjo e LPF L/S/N | [midi-persistence.md](docs/mechanics/midi-persistence.md) |
| Forma global, atribuições por peça e harmonia por compasso | [arrangement.md](docs/mechanics/arrangement.md) |
| Regras, transições e BPM | [states-and-events.md](docs/mechanics/states-and-events.md), [states-and-events-editor.md](docs/mechanics/states-and-events-editor.md) |
| Piano roll, seções e slides | [editor.md](docs/mechanics/editor.md), [arrangement.md](docs/mechanics/arrangement.md) |
| Globo, cidades e popups | [map.md](docs/mechanics/map.md) |
| Cabeçalho do globo: hover dos botões e som | [map-header.md](docs/mechanics/map-header.md) |
| Galinha: movimento, pulo, shocking jump, super pulo | [movement.md](docs/mechanics/chicken/movement.md) |
| Galinha: portais globo/Pátio, arraste no celular, scroll lock, clicar em Enter | [portals-and-globe.md](docs/mechanics/chicken/portals-and-globe.md) |
| Galinha: point and click (andar, escalar, descer, parede) | [point-and-click.md](docs/mechanics/chicken/point-and-click.md) |
| Galinha: paredes, teto, plataformas e fios por baixo, trocar lado, grab | [climbing.md](docs/mechanics/chicken/climbing.md) |
| Galinha: controles, teclado, gamepad e Ajustes | [controls.md](docs/mechanics/chicken/controls.md) |
| Navegação da interface pelo gamepad (Jogo/Interface, foco, binds de menu por tela) | [gamepad-ui.md](docs/mechanics/gamepad-ui.md) |
| Símbolos de teclas, gamepad e mouse (PromptFont, marcas em lousas) | [input-glyphs.md](docs/mechanics/input-glyphs.md) |
| Galinha: analógicos (zona morta, ímãs, caminhada lenta, mira) | [analog.md](docs/mechanics/chicken/analog.md) |
| Galinha: controles de toque no celular | [touch.md](docs/mechanics/chicken/touch.md) |
| Pintinhos: espécie, cores, bots que seguem, captura e online | [chicks.md](docs/mechanics/chicken/chicks.md) |
| Raças de galinha e acessórios universais do Vestiário | [breeds.md](docs/mechanics/chicken/breeds.md) |
| Seleção de personagem no portal (Classe, Raça, Especialidade, Destreza) | [character-select.md](docs/mechanics/chicken/character-select.md) |
| Personagens Pig e Ken: raças, estilos, painéis, limites do inventário | [characters.md](docs/mechanics/chicken/characters.md) |
| Movimento do Pig e do Ken: pernas, braços, corrida, pulo, freada; reação ao dano de todos os bonecos | [beast-movement.md](docs/mechanics/chicken/beast-movement.md) |
| Porco capitalista, roupas dos porcos e avatar de cabeça por classe | [pig-banker.md](docs/mechanics/chicken/pig-banker.md) |
| Boneco humanoide (mulher, homem, crianças, zumbis, editor Boneco, Pontos Hum) | [humanoid.md](docs/mechanics/chicken/humanoid.md) |
| Pátio: mundo, limites, botão Sol, parallax, portais, árvores, trampolim | [world.md](docs/mechanics/patio/world.md) |
| Pátio: Domo, Vila dos Telhados, criador de casas, cômodos e portas | [houses.md](docs/mechanics/patio/houses.md) |
| Pátio: Salvar no game, Reverter para o padrão, painéis e dropdowns | [game-defaults.md](docs/mechanics/patio/game-defaults.md) |
| Pátio: Modo editor, layout, chãos/paredes, Objeto duro, portais, Item solto | [editor.md](docs/mechanics/patio/editor.md) |
| Pátio: botões e baús trancados por missão (contador), notas da horda e dano musical e a fase Subida das Ilhas | [button-chain.md](docs/mechanics/patio/button-chain.md) |
| Pátio: barra de música dos bonecos e o Refrão | [music-bar.md](docs/mechanics/patio/music-bar.md) |
| Pátio: Suportes de item (reposição, limite, mesa) | [racks.md](docs/mechanics/patio/racks.md) |
| Pátio: câmera, zoom (até 800%), panorama e transição de portal | [camera.md](docs/mechanics/patio/camera.md) |
| Pátio: seleção múltipla, atalhos, duplicação, giro e câmera no editor | [editor-camera.md](docs/mechanics/patio/editor-camera.md) |
| Pátio: abas e painel fixo do Modo editor | [editor-tabs.md](docs/mechanics/patio/editor-tabs.md) |
| Pátio: Portais de nascimento e sorteio de chances | [spawn-portals.md](docs/mechanics/patio/spawn-portals.md) |
| Pátio e globo: formato (Ovo ou Redondo) e estilo visual dos portais | [portal-look.md](docs/mechanics/patio/portal-look.md) |
| Pátio: Grade de blocos do Campo minado | [mine-grid.md](docs/mechanics/patio/mine-grid.md) |
| Pátio: Ativador de grid de campo minado | [mine-activator.md](docs/mechanics/patio/mine-activator.md) |
| Pátio: rodada do Campo minado (gangorra, bandeira, bombas, Filhote, online) | [mine-round.md](docs/mechanics/patio/mine-round.md) |
| Pátio: salvar/abrir, Playgrounds, Destaques e Pátios de exemplo | [lobbies.md](docs/mechanics/patio/lobbies.md) |
| Pátio: instrumentos fixos (Harpa de pedais, Bateria, Piano de cauda, Clavemusicum) | [fixed-instruments.md](docs/mechanics/patio/fixed-instruments.md) |
| Pátio: Baú (chave/merecimento, raridade) e Chave | [chests.md](docs/mechanics/patio/chests.md) |
| Pátio: Quadro de lousa, Texto, fantasma e Training room | [training.md](docs/mechanics/patio/training.md) |
| Pátio: Mesa de xadrez (fila, bot/2p, online, Chave de ouro) | [chess-table.md](docs/mechanics/patio/chess-table.md) |
| Pátio: itens estéticos e placar das mesas de xadrez (o quadro no globo) | [chess-ranking.md](docs/mechanics/patio/chess-ranking.md) |
| Pátio: prêmios de uma fase da campanha (skin, acessório, ovos, kit e a cerimônia) | [campaign-rewards.md](docs/mechanics/patio/campaign-rewards.md) |
| Pátio: playgrounds de campanha (botão no popup da cidade, Paris 1913, Dortmund 1966) | [campaign-playgrounds.md](docs/mechanics/patio/campaign-playgrounds.md) |
| Pátio: Casa de ópera (concerto, plateia, placar) | [opera.md](docs/mechanics/patio/opera.md) |
| Pátio: Fábrica de mostarda (esteiras, máquinas no tempo, Pig a caminho da prensa) | [factory.md](docs/mechanics/patio/factory.md) |
| Pátio: notas que o Filhote recolhe para voltar a adulto | [grow-notes.md](docs/mechanics/patio/grow-notes.md) |
| Cutscenes da campanha (tocador, pular, “A entrega”) | [cutscenes.md](docs/mechanics/cutscenes.md) |
| Pátio: Arquipélago das Almas (exemplo de faixas e fios) | [arquipelago.md](docs/mechanics/patio/arquipelago.md) |
| Pátio: Avenida das Almas (exemplo de Caça às Almas) | [avenida.md](docs/mechanics/patio/avenida.md) |
| Pátio: céu, luz, montanhas, nuvens, gaivotas, neve, vagalumes e fundo | [sky-and-power.md](docs/mechanics/patio/sky-and-power.md) |
| Pátio: profundidade (parallax), postes, torres, fios, pássaros nos fios e exemplos | [power-lines.md](docs/mechanics/patio/power-lines.md) |
| Pátio: Poste de luz, Luminária dos postes de energia e horário em que se apagam | [street-lamps.md](docs/mechanics/patio/street-lamps.md) |
| Pátio: tempo correndo, chuva (tipos e efeito no som), vento, furacão e raios | [weather.md](docs/mechanics/patio/weather.md) |
| Pátio: Galo dos ventos (cata-vento que segue o vento) | [wind-vane.md](docs/mechanics/patio/wind-vane.md) |
| Pátio: paleta de cores (filtro sobre a cena) e pergunta de paleta e hora ao entrar | [palette.md](docs/mechanics/patio/palette.md) |
| Pátio: aurora no céu | [aurora.md](docs/mechanics/patio/aurora.md) |
| Pátio: brilho dos itens no chão | [item-glow.md](docs/mechanics/patio/item-glow.md) |
| Pátio: mata do fundo (ao longe e perto) | [forest.md](docs/mechanics/patio/forest.md) |
| Pátio: rua alemã (casas com lojas), Paralelepípedo, Calçada, árvore sem folhas e cidade ao fundo | [town.md](docs/mechanics/patio/town.md) |
| Pátio: prédios do fundo (fileiras, modelos, data-centers) | [skyline.md](docs/mechanics/patio/skyline.md) |
| Pátio: players, lobby, cores, chat e Pátio online | [players-and-online.md](docs/mechanics/patio/players-and-online.md) |
| Pátio: bots com IA (modos seguir, musical, danoso; níveis 1–5) e editor de bots | [bots.md](docs/mechanics/patio/bots.md) |
| Pátio: NPCs (elemento do Modo editor com nome, raça, rotina, nível, IA própria, conversa com respostas e frases soltas) | [npcs.md](docs/mechanics/patio/npcs.md) |
| Pátio: painel unificado de Lobby, Amigos, Perfil e Vestiário | [friends.md](docs/mechanics/patio/friends.md) |
| Pátio online: itens no chão e bonecos de treino compartilhados | [online-share.md](docs/mechanics/patio/online-share.md) |
| Pátio: itens, inventário, roda, consumíveis e explosões | [items.md](docs/mechanics/patio/items.md) |
| Pátio: pegar itens do chão (Pegar, Correr, Golpe, Bicada) | [pickup.md](docs/mechanics/patio/pickup.md) |
| Pátio: plaquinhas de Usar clicáveis e tocáveis | [use-labels.md](docs/mechanics/patio/use-labels.md) |
| Pátio: barra do inventário, munição, recarga, desgaste e trocas | [inventory-bar.md](docs/mechanics/patio/inventory-bar.md) |
| Pátio: almas capturadas (raridade, abdução, Callback, online) | [souls.md](docs/mechanics/patio/souls.md) |
| Pátio: Piks, saco de dinheiro, ovos de ouro, cesto e Cofre do globo | [piks.md](docs/mechanics/patio/piks.md) |
| Partituras: peças escritas tocadas por NPCs, uma parte por instrumento (o Prelúdio de Bach no chão do globo) | [scores.md](docs/mechanics/scores.md) |
| Pátio: Gaiolas (modelos, limites, captura, negação, espanto, online) | [cages.md](docs/mechanics/patio/cages.md) |
| Pátio: pássaros e almas que exploram, pousos, fuga e cocô | [birds-explore.md](docs/mechanics/patio/birds-explore.md) |
| Pátio: beija-flores e almas caçadoras | [gold-bird.md](docs/mechanics/patio/gold-bird.md) |
| Pátio: Trator com caçamba (modos, eventos, dirigir, online) | [tractor.md](docs/mechanics/patio/tractor.md) |
| Pátio: Parquinho (Balanço, Gangorra, Escorregador, Trepa-trepa, Star Flyer, Roda-gigante, Montanha-russa, Peso) | [playground.md](docs/mechanics/patio/playground.md) |
| Pátio: Quadra de futebol, bola, gols e placar | [football.md](docs/mechanics/patio/football.md) |
| Pátio: Braço do violão (achar a mesma nota, quebrar, Chave) | [fretboard.md](docs/mechanics/patio/fretboard.md) |
| Pátio: Jogos musicais (13 jogos: clave, acordes, pauta, blues, timbres, polirritmo, contorno, afinação, intervalos, dinâmica, compasso, escalas, metades) | [lessons.md](docs/mechanics/patio/lessons.md) |
| Pátio: o que acontece ao vencer um jogo (fogos, prêmio, Piks), para todo jogo e boss novo | [win-event.md](docs/mechanics/patio/win-event.md) |
| Pátio: Galinheiro (galinhas brasileiras que seguem de longe) e peças de sítio | [farm.md](docs/mechanics/patio/farm.md) |
| Pátio: Fogos de artifício (motor físico, estilos, gatilhos) | [fireworks.md](docs/mechanics/patio/fireworks.md) |
| Pátio: Partida (Gerenciador, times, Ninho, placar, lobbies prontos, online) | [soul-match.md](docs/mechanics/patio/soul-match.md) |
| Pátio: biblioteca de almas (catálogo, receitas raras, editor admin) | [soul-library.md](docs/mechanics/patio/soul-library.md) |
| Pátio: Guia de pássaros (aves reais, cantos gravados, créditos) | [bird-guide.md](docs/mechanics/patio/bird-guide.md) |
| Pátio: itens na asa (eixo, boca, mãos, Arco e Flecha, editor de pontos) | [held-items.md](docs/mechanics/patio/held-items.md) |
| Pátio: luneta da Sniper | [scope.md](docs/mechanics/patio/scope.md) |
| Pátio: escalas dos instrumentos, troca, editor e standby | [instrument-scales.md](docs/mechanics/patio/instrument-scales.md) |
| Pátio: Arpejador (Nota única, Slide, Repetir, andamento, pizzicato) | [arpeggiator.md](docs/mechanics/patio/arpeggiator.md) |
| Pátio: Aim Assist dos instrumentos | [aim-assist.md](docs/mechanics/patio/aim-assist.md) |
| Pátio: notas giratórias do Hangdrum | [hang-spin.md](docs/mechanics/patio/hang-spin.md) |
| Pátio: arpejo ao arrastar a mira da Harpa de Lira | [harp-arpeggio.md](docs/mechanics/patio/harp-arpeggio.md) |
| Pátio: Flauta tripla | [triple-flute.md](docs/mechanics/patio/triple-flute.md) |
| Pátio: Marimbula | [marimbula.md](docs/mechanics/patio/marimbula.md) |
| Pátio: Trompa (camadas pp/mf/ff, nota sustentada) | [horn.md](docs/mechanics/patio/horn.md) |
| Pátio: Fagote, Oboé, Clarinete e escala Registros | [woodwinds.md](docs/mechanics/patio/woodwinds.md) |
| Pátio: Harmônica (gaita 10 furos, soprar/puxar, fôlego, escala Gaita) | [harmonica.md](docs/mechanics/patio/harmonica.md) |
| Pátio: Didgeridoo (drone, harmônicos, toot, respiração circular) | [didgeridoo.md](docs/mechanics/patio/didgeridoo.md) |
| Pátio: Trombone de vara e Trombone baixo (escala Vara, parciais, posições, gatilho, glissando, surdina) | [trombone.md](docs/mechanics/patio/trombone.md) |
| Pátio: Harpejji U12 e Notas cromáticas | [harpejji.md](docs/mechanics/patio/harpejji.md) |
| Pátio: Violão (braço, afinações, tremolo, Slide bottleneck, Dedilhado) | [guitar.md](docs/mechanics/patio/guitar.md) |
| Pátio: Clavemusicum (cravo fixo, 31 teclas por oitava em anel, acorde por estado, registros) | [clavemusicum.md](docs/mechanics/patio/clavemusicum.md) |
| Pátio: Violão horizontal (cordas em anéis, acorde por estado) e arrastar na Nota única | [guitar-ring.md](docs/mechanics/patio/guitar-ring.md) |
| Pátio: Baixo elétrico e Campo de força das notas | [electric-bass.md](docs/mechanics/patio/electric-bass.md) |
| Pátio: intervalos, afastamento e delay das notas simultâneas; munição dos instrumentos salva antes | [chord-intervals.md](docs/mechanics/patio/chord-intervals.md) |
| Pátio: Synth de mão (timbre por estado, Som Synth) | [hand-synth.md](docs/mechanics/patio/hand-synth.md) |
| Pátio: Balalaika (bordão, rasgueado, tremolo) | [balalaika.md](docs/mechanics/patio/balalaika.md) |
| Pátio: Tubas (Iberian, Elgar, Cimbasso) e Vuvuzela | [tubas.md](docs/mechanics/patio/tubas.md) |
| Pátio: nota sustentada no clique (Trompete, Ligadura, Fôlego, online) | [sustain-note.md](docs/mechanics/patio/sustain-note.md) |
| Pátio: escala Estrela (hexágonos, trítono, acumulador no Correr) | [star-scale.md](docs/mechanics/patio/star-scale.md) |
| Pátio: dinâmica pelo estado do boneco | [stance-dynamics.md](docs/mechanics/patio/stance-dynamics.md) |
| Pátio: Próxima variação, variações nas trocas, tambores e Granada infinita | [item-variations.md](docs/mechanics/patio/item-variations.md) |
| Pátio: bicada, mira, arremesso e bonecos de treino | [combat.md](docs/mechanics/patio/combat.md) |
| Pátio: Dano entre jogadores (PvP) | [pvp.md](docs/mechanics/patio/pvp.md) |
| Pátio: Headshot (cabeça de cada boneco, dano, o que conta) | [headshot.md](docs/mechanics/patio/headshot.md) |
| Pátio: recuo no ar ao atirar | [recoil.md](docs/mechanics/patio/recoil.md) |
| Pátio: golpe, combo, Golpe desenhado, lâmina em tempo real e golpe a cada flick | [melee.md](docs/mechanics/patio/melee.md) |
| Pátio: armas de bastão (Taco, Passaguá) | [staffs.md](docs/mechanics/patio/staffs.md) |
| Pátio: Baquetas (batida, golpe, uso nos jogos) | [sticks.md](docs/mechanics/patio/sticks.md) |
| Pátio: Martelo de Thor, Cajado de Odin e estado de choque | [lightning.md](docs/mechanics/patio/lightning.md) |
| Pátio: Boomerang e baralhos de cartas explosivas | [boomerangs.md](docs/mechanics/patio/boomerangs.md) |
| Pátio: Corrente-gancho | [hook.md](docs/mechanics/patio/hook.md) |
| Pátio: Espada de esgrima (estocadas, parada, resposta, afundo) | [fencing.md](docs/mechanics/patio/fencing.md) |
| Pátio: zumbis, hordas, fragmentos de robôs e Boneco → Inimigos | [enemies.md](docs/mechanics/patio/enemies.md) |
| Pátio: Templo do Gongo, fase de notas, mortes e catálogo de aliens | [temple.md](docs/mechanics/patio/temple.md) |
| Pátio: Entidades (A Vigia, Fogueira da Miração) | [entities.md](docs/mechanics/patio/entities.md) |
| Pátio: rebate, transformações, zonas sonoras, jukebox, editor e MIDI | [songs.md](docs/mechanics/patio/songs.md) |
| Pátio: músicas de Exemplo e timbre do rebate | [example-songs.md](docs/mechanics/patio/example-songs.md) |
| Pátio: fases de notas por zona, Jukebox, Vitrola, Gongo e Debug | [note-stages.md](docs/mechanics/patio/note-stages.md) |
| Pátio: notas de defesa e de ataque (rebate, o que entra na bola, estouro) | [note-fusion.md](docs/mechanics/patio/note-fusion.md) |
| Pátio: força das notas musicais, barra de 100 e Nota rebatida vira | [note-force.md](docs/mechanics/patio/note-force.md) |
| Pátio: Batuta | [baton.md](docs/mechanics/patio/baton.md) |
| Pátio: zonas (gravidade, câmera lenta, raio-x), camadas, tags, ambiente e paredes com vida | [zones.md](docs/mechanics/patio/zones.md) |
| Pátio: ritmos das zonas (microtempo, kits gravados, variações, grade, ritmos do Groove MIDI) | [rhythms.md](docs/mechanics/patio/rhythms.md) |
| Pátio: drones gravados das zonas (Harmônio, Órgão) | [drones.md](docs/mechanics/patio/drones.md) |
| Pátio: renderização (camadas, Baixíssima, recorte, canvas, mira) | [rendering.md](docs/mechanics/patio/rendering.md) |
| Pátio: Visão Matrix (cena em código verde caindo, ligada por eventos) | [matrix-vision.md](docs/mechanics/patio/matrix-vision.md) |
| Admin e catálogos locais | [admin.md](docs/mechanics/admin.md) |
| Manutenção, ideias e histórico | [maintenance.md](docs/mechanics/maintenance.md) |
| Online 1v1: salas, lobby, papéis e popup | [lobby.md](docs/mechanics/online/lobby.md) |
| Online 1v1: convites, avisos, prévia de kits e dado no lobby | [lobby-kits-and-invites.md](docs/mechanics/online/lobby-kits-and-invites.md) |
| Online 1v1: partidas simultâneas, globo e recuperação | [globe-and-recovery.md](docs/mechanics/online/globe-and-recovery.md) |
| Online 1v1: contas, perfil e amigos | [accounts.md](docs/mechanics/online/accounts.md) |
| Online 1v1: partida, confirmação, análise e rede | [match.md](docs/mechanics/online/match.md) |
| Perfil, pontuação e ovos | [progression.md](docs/mechanics/progression.md) |
| Histórico completo da partida (Match log) | [match-log.md](docs/mechanics/match-log.md) |
| Páginas legais, links do login/globo e analytics | [public-pages.md](docs/mechanics/public-pages.md) |
| Freeze, Shield e casas especiais | [powers.md](docs/mechanics/powers.md) |
| Mulligan pelo histórico de jogadas (prévia no tabuleiro, carta com preço, cadeia no BPM) | [history-mulligan.md](docs/mechanics/history-mulligan.md) |
| Idioma do jogo (8 idiomas, seletor, fallback) | [language.md](docs/mechanics/language.md) |
| Processamento e custo de execução | [performance.md](docs/mechanics/performance.md) |
