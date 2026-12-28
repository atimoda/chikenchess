const {test}=require('node:test')
const assert=require('node:assert/strict')
const {loadTs}=require('./helpers/music.cjs')
const T=loadTs('lib/pigchicken/chess-table.ts')
const S=loadTs('lib/pigchicken/chess-table-store.ts')
const L=loadTs('lib/pigchicken/layout.ts')
const I=loadTs('lib/pigchicken/items.ts')

const box=(id='t1',x=0)=>({id,x,y:810,w:T.CHESS_TABLE_BOX.w,h:T.CHESS_TABLE_BOX.h,params:T.defaultChessTable()})
const near=()=>true

test('Mesa de chickenchess: params, shape and the options a slam on the top steps through',()=>{
  const fw=T.defaultChessTable().fireworks
  const locked={chicken:'key',bot:'easy'}
  assert.deepEqual(T.defaultChessTable(),{...locked,city:'random',radius:1200,prize:'winner',piks:200,photo:true,tags:true,fireworks:fw})
  assert.deepEqual(T.normalizeChessTable({city:'Leipzig!',radius:999,prize:'both',chicken:'open',bot:'god'}),{...locked,city:'random',radius:1200,prize:'winner',piks:200,photo:true,tags:true,fireworks:fw})
  assert.deepEqual(T.normalizeChessTable({city:'leipzig',radius:0,prize:'loser',piks:0,chicken:'free',bot:'jedi'}),{chicken:'free',bot:'jedi',city:'leipzig',radius:0,prize:'loser',piks:0,photo:true,tags:true,fireworks:fw})
  const el={x:100,y:810,w:440,h:190}
  const top=T.chessTop(el), left=T.chessStool(el,0), right=T.chessStool(el,1)
  assert.equal(top.top,1000-92)
  assert.ok(left.r<top.l&&top.r<right.l)
  assert.equal(left.face,1); assert.equal(right.face,-1)
  // the city on the left half of the top, the radius on the right half, nothing off it
  assert.equal(T.chessSlamOption(el,top.l+10),'city')
  assert.equal(T.chessSlamOption(el,top.r-10),'radius')
  assert.equal(T.chessSlamOption(el,top.l-10),null)
  // with its ChickenChess open, the middle changes the game; over the whole top when the other two are fixed
  assert.equal(T.chessSlamOption(el,(top.l+top.r)/2+5),'radius'); assert.equal(T.chessSlamOption(el,(top.l+top.r)/2+5,true),'mode')
  assert.equal(T.chessSlamOption(el,top.l+10,true),'city'); assert.equal(T.chessSlamOption(el,top.l+10,true,false),'mode'); assert.equal(T.chessSlamOption(el,top.l+10,false,false),null)
  assert.ok(T.onChessTop(el,(top.l+top.r)/2,top.top))
  assert.ok(!T.onChessTop(el,(top.l+top.r)/2,1000))
  // Random, then each city, back to Random; the radius goes up and back to 0 (no music)
  let p=T.defaultChessTable()
  p=T.nextChessOption(p,'city',['a','b']); assert.equal(p.city,'a')
  p=T.nextChessOption(p,'city',['a','b']); assert.equal(p.city,'b')
  p=T.nextChessOption(p,'city',['a','b']); assert.equal(p.city,'random')
  const radii=[]; for(let i=0;i<T.CHESS_RADII.length;i++){p=T.nextChessOption(p,'radius',[]);radii.push(p.radius)}
  assert.deepEqual(radii,[1600,2400,3200,0,400,800,1200])
  assert.equal(T.chessRadiusLabel(0),'som desligado')
  // the element of the editor: fixed size, its options kept, a solid top
  const e=L.normalizeElement({id:'c',kind:'chesstable',x:0,y:0,w:10,h:10,params:{chessTable:{city:'leipzig',radius:400}}})
  assert.equal(e.w,440); assert.equal(e.h,190)
  assert.deepEqual(e.params.chessTable,{...locked,city:'leipzig',radius:400,prize:'winner',piks:200,photo:true,tags:true,fireworks:fw})
  assert.equal(L.ELEMENT_DEFS.chesstable.group,'Jogos')
})

test('Mesa de chickenchess: the queue, the bot and the bot\'s place',()=>{
  let s=T.idleChessTable()
  assert.equal(T.chessPrompt(s,0,'p1'),'join')
  s=T.chessUse(s,0,'p1',0)
  assert.equal(T.chessPrompt(s,0,'p1'),'leave')
  // ready, on the other stool: against a bot
  assert.equal(T.chessPrompt(s,1,'p1'),'bot')
  assert.equal(T.chessPrompt(s,1,'p2'),'join')
  // someone else's stool: nothing
  assert.equal(T.chessPrompt(s,0,'p2'),null)
  const bot=T.chessUse(s,1,'p1',50)
  assert.equal(bot.phase,'countdown'); assert.ok(T.isBot(bot.seats[1]))
  assert.equal(T.chessPlayers(bot).hotseat,false)
  // during the match against the bot: another player takes its place, the one playing cannot
  assert.equal(T.chessPrompt(bot,1,'p2'),'replace')
  assert.equal(T.chessPrompt(bot,1,'p1'),null)
  const two=T.chessUse(bot,1,'p2',60)
  assert.equal(T.whoOf(two.seats[1]),'p2'); assert.equal(two.phase,'countdown')
  assert.equal(T.whoOf(bot.seats[0]),'p1')
  assert.equal(T.chessPlayers(two).hotseat,true)
  // two players: the count, then the match
  const pair=T.chessUse(T.chessUse(T.idleChessTable(),0,'p1',0),1,'p2',10)
  assert.equal(pair.phase,'countdown')
  assert.equal(T.chessTick(pair,10+T.CHESS_COUNTDOWN_MS-1).phase,'countdown')
  assert.equal(T.chessTick(pair,10+T.CHESS_COUNTDOWN_MS).phase,'playing')
  // walking away leaves the queue, not a match
  assert.equal(T.chessLeave(s,'p1').seats[0],null)
  assert.equal(T.chessLeave(pair,'p1'),pair)
  // the winner: the player of the winning side, none for a draw or the bot
  assert.equal(T.chessWinner(pair,'w'),'p1'); assert.equal(T.chessWinner(pair,'b'),'p2')
  assert.equal(T.chessWinner(pair,'draw'),null); assert.equal(T.chessWinner(bot,'b'),null)
})

test('Mesa de chickenchess: Usar works on the table too, for its nearer stool or the one with something to do',()=>{
  const idle=T.idleChessTable()
  assert.deepEqual(T.chessTopPrompt(idle,0,'p1'),{side:0,prompt:'join'})
  assert.deepEqual(T.chessTopPrompt(idle,1,'p1'),{side:1,prompt:'join'})
  const one=T.chessUse(idle,0,'p1',0)
  assert.deepEqual(T.chessTopPrompt(one,0,'p1'),{side:0,prompt:'leave'})
  assert.deepEqual(T.chessTopPrompt(one,1,'p1'),{side:1,prompt:'bot'})
  // the nearer stool taken by someone: the free one
  assert.deepEqual(T.chessTopPrompt(one,0,'p2'),{side:1,prompt:'join'})
  assert.equal(T.chessTopPrompt(T.chessUse(one,1,'p2',0),0,'p3'),null)
  // at the table: on it, on a stool or jumping there, not beside it
  const el=box(), top=T.chessTop(el), left=T.chessStool(el,0)
  assert.ok(T.atChessTable(el,(top.l+top.r)/2,top.top)); assert.ok(T.atChessTable(el,left.cx,left.top)); assert.ok(T.atChessTable(el,left.cx,left.floor-120))
  assert.ok(!T.atChessTable(el,left.l-40,left.floor)); assert.ok(!T.atChessTable(el,left.cx,top.top-300))
})

test('Mesa de chickenchess: with its options fixed no slam changes them, here or asked by another browser',()=>{
  const off=T.normalizeChessTable({city:'leipzig',tags:false,photo:false})
  assert.equal(off.tags,false); assert.equal(off.photo,false)
  S.resetChessTables(); S.setChessRole('owner',1); S.setChessCities(['leipzig','dortmund'])
  S.setChessTables([{...box(),params:off}])
  S.chessTableSlam('t1','city',0); S.receiveChessNet(2,{q:[['s','t1','city'],['s','t1','radius']]},false,0)
  assert.deepEqual(S.chessTableStore.params('t1'),off)
  // changed by a slam, then fixed in the editor: the saved ones again
  S.setChessTables([{...box(),params:{...off,tags:true}}]); S.chessTableSlam('t1','city',0)
  assert.equal(S.chessTableStore.params('t1').city,'dortmund'); assert.equal(S.chessTableStore.params('t1').photo,false)
  S.setChessTables([{...box(),params:off}])
  assert.equal(S.chessTableStore.params('t1').city,'leipzig')
  S.setChessRole('local',-1); S.resetChessTables()
})

test('Mesa de chickenchess: every piece, messed up or taken, rests whole on the table',()=>{
  const P=loadTs('lib/pigchicken/chess-pieces.ts'), kinds=[...'rnbqkbnrpppppppp']
  const fits=(kind,p)=>{const r=P.pieceReach(kind,p.tip); assert.ok(p.x-r.l>=P.CHESS_TOP_X.min-1e-9&&p.x+r.r<=P.CHESS_TOP_X.max+1e-9,`${kind} ${JSON.stringify(p)}`); assert.ok(p.z>=0&&p.z<=7.5)}
  let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
  for(let i=0;i<40;i++) P.messPlaces([...kinds,...kinds],[],rnd).forEach((p,j)=>fits(kinds[j%16],p))
  for(const white of [true,false]) for(let n=0;n<15;n++) fits('q',P.takenPlace(white,n))
})

test('Mesa de chickenchess: the Chave de ouro goes to whoever wins, or to whoever is checkmated',()=>{
  const start={serial:1,city:'random'}
  let s=T.chessTick(T.chessStart(T.chessUse(T.chessUse(T.idleChessTable(),0,'1:p1',0),1,'2:p1',10),20,start),20+T.CHESS_COUNTDOWN_MS)
  const mate=T.chessResultOf(s,1,1,'w')
  assert.equal(mate.match.end,'board')
  // "Quem vence" (the default): the winning side
  assert.equal(T.chessPrized(mate,'w'),'1:p1'); assert.equal(T.chessPrized(mate,'w','winner'),'1:p1')
  // "Quem perde": the checkmated side; a draw gives nothing
  assert.equal(T.chessPrized(mate,'w','loser'),'2:p1'); assert.equal(T.chessPrized(mate,'draw','loser'),null)
  // giving up or leaving is no way to lose: nobody gets the key (the winner would, with "Quem vence")
  const quit=T.chessQuit(s,'2:p1',30)
  assert.equal(quit.match.result,'w')
  assert.equal(T.chessPrized(quit,'w','loser'),null); assert.equal(T.chessPrized(quit,'w','winner'),'1:p1')
  const left=T.chessQuit(s,'1:p1',30,'left')
  assert.equal(T.chessPrized(left,'b','loser'),null)
  // against the bot: checkmated by it, she gets the key; beating it gives nothing
  let b=T.chessTick(T.chessStart(T.chessUse(T.chessUse(T.idleChessTable(),0,'1:p1',0),1,'1:p1',10),20,start),20+T.CHESS_COUNTDOWN_MS)
  assert.equal(T.chessPrized(T.chessResultOf(b,1,1,'b'),'b','loser'),'1:p1')
  assert.equal(T.chessPrized(T.chessResultOf(b,1,1,'w'),'w','loser'),null)
  assert.equal(T.chessPrized(T.chessResultOf(b,1,1,'b'),'b','winner'),null)
})

test('Mesa de chickenchess: its music fades out to nothing at the radius, and 0 turns it off',()=>{
  assert.equal(T.chessVolume(1200,0),1)
  assert.equal(T.chessVolume(1200,600),1)
  const mid=T.chessVolume(1200,900); assert.ok(mid>0&&mid<1)
  assert.equal(T.chessVolume(1200,1200),0)
  assert.equal(T.chessVolume(0,0),0)
})

test('Mesa de chickenchess: the bot plays Black, moves only on the mover\'s turn, quitting gives the win',()=>{
  // ready on the right stool, the bot from the left one: she goes to White
  let s=T.chessUse(T.idleChessTable(),1,'1:p1',0)
  s=T.chessUse(s,0,'1:p1',10,{serial:7,city:'leipzig',mode:'chicken'})
  assert.equal(T.whoOf(s.seats[0]),'1:p1'); assert.ok(T.isBot(s.seats[1]))
  assert.equal(s.match.serial,7); assert.equal(s.match.city,'leipzig'); assert.equal(s.match.fen,T.CHESS_START_FEN)
  // no move before the count is over
  assert.equal(T.chessAct(s,1,7,0,'e2e4','x'),s)
  s=T.chessTick(s,10+T.CHESS_COUNTDOWN_MS)
  const fen1='rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'
  // the browser of the player moves White, and the bot's Black too (it runs the bot); nobody else, only the next one
  assert.equal(T.chessAct(s,2,7,0,'e2e4',fen1),s)
  assert.equal(T.chessAct(s,1,7,1,'e2e4',fen1),s)
  assert.equal(T.chessAct(s,1,8,0,'e2e4',fen1),s)
  assert.equal(T.chessAct(s,1,7,0,'zz',fen1),s)
  s=T.chessAct(s,1,7,0,'e2e4',fen1)
  assert.deepEqual(s.match.acts,['e2e4'])
  assert.equal(T.chessMover(s,'b'),1)
  // the Mulligan (U:<half-moves left>): against the bot, by the player's browser, only back, to White's turn
  assert.equal(T.chessPly(['e2e4','P:freeze:e4','e7e5','U:0','d2d4']),1)
  assert.equal(T.chessAct(s,2,7,1,'U:0',T.CHESS_START_FEN),s)
  assert.equal(T.chessAct(s,1,7,1,'U:1',fen1),s)
  assert.equal(T.chessAct(s,1,7,1,'U:0',fen1),s)
  const undone=T.chessAct(s,1,7,1,'U:0',T.CHESS_START_FEN)
  assert.deepEqual(undone.match.acts,['e2e4','U:0']); assert.equal(undone.match.fen,T.CHESS_START_FEN)
  assert.deepEqual(T.importChessTable(JSON.parse(JSON.stringify(T.exportChessTable(undone,20))),20).match.acts,['e2e4','U:0'])
  assert.equal(T.chessAct({...s,match:{...s.match,result:'b'}},1,7,1,'U:0',T.CHESS_START_FEN).match.acts.length,1)
  // plain chess: no Mulligan and no power, only moves
  const plainOne={...s,match:{...s.match,mode:'chess'}}
  assert.equal(T.chessAct(plainOne,1,7,1,'U:0',T.CHESS_START_FEN),plainOne); assert.equal(T.chessAct(plainOne,1,7,1,'P:freeze:e4',fen1),plainOne)
  assert.equal(T.chessAct(plainOne,1,7,1,'e7e5',T.CHESS_START_FEN).match.acts.length,2)
  // a player of another browser takes the bot's place: Black is hers now
  assert.equal(T.chessPrompt(s,1,'2:p1'),'replace')
  s=T.chessUse(s,1,'2:p1',20)
  assert.equal(T.chessMover(s,'b'),2)
  assert.equal(T.chessAct(s,1,7,1,'e7e5','x b - - 0 1'),s)
  // two players: no Mulligan
  assert.equal(T.chessAct(s,2,7,1,'U:0',T.CHESS_START_FEN),s)
  s=T.chessAct(s,2,7,1,'P:freeze:e4','rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1')
  assert.deepEqual(s.match.acts,['e2e4','P:freeze:e4'])
  // Encerrar partida against a player: she leaves, the other one wins
  const quit=T.chessQuit(s,'2:p1',30)
  assert.equal(quit.match.result,'w'); assert.equal(quit.match.end,'resign'); assert.equal(quit.seats[1],null)
  assert.equal(T.chessWinner(quit,'w'),'1:p1')
  // and the winner closing it frees the table
  assert.equal(T.chessQuit(quit,'1:p1',40).phase,'idle')
  // against the bot: ending it frees the table, nobody wins
  const bot=T.chessUse(T.chessUse(T.idleChessTable(),0,'1:p1',0),1,'1:p1',0)
  assert.equal(T.chessQuit(T.chessTick(bot,T.CHESS_COUNTDOWN_MS),'1:p1',50).phase,'idle')
  // a browser that left the lobby: its player quits (the other one wins), and the verdict counts once, from a player
  const left=T.chessKeep(s,pid=>pid!==2,60)
  assert.equal(left.match.result,'w'); assert.equal(left.match.end,'left')
  assert.equal(T.chessResultOf(s,3,7,'b'),s)
  const mate=T.chessResultOf(s,2,7,'b')
  assert.equal(mate.match.result,'b'); assert.equal(T.chessResultOf(mate,1,7,'w'),mate)
  // as it travels
  const back=T.importChessTable(JSON.parse(JSON.stringify(T.exportChessTable(s,s.since+990))),5000)
  assert.deepEqual(back.seats,s.seats); assert.deepEqual(back.match,s.match); assert.equal(back.phase,'playing')
  assert.equal(back.since,5000-990)
  assert.equal(T.importChessTable(['<b>','x','playing',0,{serial:1,city:'..',acts:[],fen:'?'}],0).phase,'idle')
})

test('Mesa de chickenchess: the store decides offline, gives the key once and frees the table',()=>{
  S.resetChessTables(); S.setChessRole('local',-1); S.setChessCities(['leipzig','dusseldorf'])
  S.setChessTables([box('t1'),box('t2',1000)])
  S.setChessListener(220,1000)
  // joining another table's queue leaves the first one
  assert.ok(S.chessTableUse('t1',0,'p1',0))
  assert.ok(S.chessTableUse('t2',0,'p1',0))
  assert.equal(S.chessTableStore.state('t1').seats[0],null)
  // a city picked by a slam is the match's city
  S.chessTableSlam('t2','city',0)
  assert.equal(S.chessTableStore.params('t2').city,'leipzig')
  S.chessTableUse('t2',1,'p2',100)
  const st=S.chessTableStore.state('t2')
  assert.equal(st.phase,'countdown'); assert.equal(st.match.city,'leipzig')
  // this screen shows it (both sides are its players)
  assert.equal(S.chessTableStore.view.tableId,'t2'); assert.equal(S.chessTableStore.view.side,'both')
  // two of this screen ready at another table wait for this match to end
  S.chessTableUse('t1',0,'p3',150); S.chessTableUse('t1',1,'p4',150)
  assert.equal(S.chessTableStore.state('t1').phase,'idle')
  S.stepChessTables(100+T.CHESS_COUNTDOWN_MS,near)
  assert.equal(S.chessTableStore.state('t2').phase,'playing')
  assert.equal(S.chessTableStore.state('t1').phase,'idle')
  // a move played here
  const serial=st.match.serial
  S.chessMatchAct('t2',serial,0,'e2e4','rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1')
  assert.deepEqual(S.chessMatchOf('t2').acts,['e2e4'])
  // minimized here only: the match is still on
  S.chessMinimize(true)
  assert.equal(S.chessTableStore.view.minimized,true)
  S.chessTableUse('t2',0,'p1',200)
  assert.equal(S.chessTableStore.view.minimized,false)
  // checkmate: the key once, to the winner of this screen
  S.chessMatchResult('t2',serial,'w'); S.chessMatchResult('t2',serial,'b')
  // (plain chess: the Piks of a match between two players, half of them to whoever loses, and no Chave de ouro)
  const got={tableId:'t2',key:false,mode:'chess',city:'leipzig',npc:false}
  assert.deepEqual([...S.takeChessRewards()],[{who:'p1',piks:200,...got,won:{outcome:'win',rival:'player'}},{who:'p2',piks:100,...got,won:{outcome:'loss',rival:'player'}}])
  assert.deepEqual([...S.takeChessRewards()],[])
  // Encerrar partida: the table is free; the pair waiting at the other one starts
  S.chessMatchQuit('t2',serial)
  assert.equal(S.chessTableStore.state('t2').phase,'idle')
  S.stepChessTables(5000,near)
  assert.equal(S.chessTableStore.state('t1').phase,'countdown')
  // a removed table takes its match along
  S.setChessTables([box('t2',1000)])
  assert.equal(S.chessTableStore.view,null)
  // whoever went too far leaves the queue
  S.chessTableUse('t2',0,'p1',6000)
  S.stepChessTables(6001,()=>false)
  assert.equal(S.chessTableStore.state('t2').seats[0],null)
  S.resetChessTables()
})

test('Modo chickenchess: on while this screen plays with the board open, until the match is decided',()=>{
  const playing={phase:'playing',since:0,seats:[{who:'-1:p1'},{bot:true}],match:{serial:1,mode:'chicken',city:'leipzig',acts:[],fen:T.CHESS_START_FEN,result:null,end:null}}
  const view={phase:'playing',side:'w',minimized:false}
  assert.equal(T.chessMode(view,playing),true)
  // not during the count, not for whoever only watches, not with the board minimized, not once it is decided
  assert.equal(T.chessMode({...view,phase:'countdown'},playing),false)
  assert.equal(T.chessMode({...view,side:null},playing),false)
  assert.equal(T.chessMode({...view,minimized:true},playing),false)
  assert.equal(T.chessMode(view,{...playing,match:{...playing.match,result:'w',end:'board'}}),false)
  assert.equal(T.chessMode(null,playing),false); assert.equal(T.chessMode(view,null),false)
  // the hand of power cards: a table's player, seated on her own stool, from the count on (never the bot's stool)
  const el=box('t1'), left=T.chessStool(el,0), right=T.chessStool(el,1)
  assert.equal(T.chessHoldsCards(el,playing,-1,left.cx,left.floor),true)
  assert.equal(T.chessHoldsCards(el,{...playing,match:{...playing.match,mode:'chess'}},-1,left.cx,left.floor),false)
  assert.equal(T.chessHoldsCards(el,{...playing,phase:'countdown'},-1,left.cx,left.floor-40),true)
  assert.equal(T.chessHoldsCards(el,playing,-1,right.cx,right.floor),false)
  assert.equal(T.chessHoldsCards(el,playing,7,left.cx,left.floor),false)
  assert.equal(T.chessHoldsCards(el,playing,-1,left.cx+200,left.floor),false)
  assert.equal(T.chessHoldsCards(el,{...playing,phase:'idle'},-1,left.cx,left.floor),false)
  // the store: the mode of this screen and of each of its players
  S.resetChessTables(); S.setChessRole('local',-1); S.setChessCities(['leipzig'])
  S.setChessTables([box('t1')]); S.setChessListener(220,1000); S.chessTableUnlock('t1',0)
  S.chessTableUse('t1',0,'p1',0); S.chessTableUse('t1',1,'p1',10)
  assert.equal(S.chessTableStore.state('t1').phase,'countdown')
  assert.equal(S.chessTableStore.mode(),false)
  S.stepChessTables(10+T.CHESS_COUNTDOWN_MS,near)
  assert.equal(S.chessTableStore.mode(),true)
  assert.equal(S.chessTableStore.modeFor('p1'),true); assert.equal(S.chessTableStore.modeFor('p2'),false)
  assert.equal(S.chessTableStore.holdsCards(-1,left.cx,left.floor),true)
  assert.equal(S.chessTableStore.holdsCards(-1,right.cx,right.floor),false)
  S.chessMinimize(true); assert.equal(S.chessTableStore.mode(),false)
  S.chessMinimize(false); assert.equal(S.chessTableStore.mode(),true)
  // checkmate: the mode ends with the match, even with the board still open
  const serial=S.chessMatchOf('t1').serial
  S.chessMatchResult('t1',serial,'b')
  assert.equal(S.chessTableStore.view.minimized,false); assert.equal(S.chessTableStore.mode(),false)
  S.chessMatchQuit('t1',serial)
  assert.equal(S.chessTableStore.mode(),false); assert.equal(S.chessTableStore.modeFor('p1'),false)
  S.resetChessTables()
})

test('Mesa de chickenchess online: a follower asks the owner, the owner sends the tables to everyone',()=>{
  // two browsers in one process: what one sends reaches the other as the server relays it
  const wire=v=>JSON.parse(JSON.stringify(v))
  S.resetChessTables(); S.setChessCities(['leipzig'])
  S.setChessTables([box('t1')])
  S.setChessListener(220,1000)
  // the owner (pid 1) has a player on the left stool
  S.setChessRole('owner',1)
  S.chessTableUse('t1',0,'p1',0)
  const ownerOut=wire(S.chessNetOut(true,0))
  assert.equal(ownerOut.t[0][0],'t1'); assert.equal(ownerOut.t[0][1][0],'1:p1')
  // the follower (pid 2) now: it shows the owner's table, and its Usar is only a request
  const ownerTables=new Map([['t1',S.chessTableStore.state('t1')]])
  S.setChessRole('follower',2)
  S.receiveChessNet(1,ownerOut,true,0)
  assert.equal(T.whoOf(S.chessTableStore.state('t1').seats[0]),'1:p1')
  assert.equal(T.chessPrompt(S.chessTableStore.state('t1'),1,S.chessTableStore.who('p1')),'join')
  S.chessTableUse('t1',1,'p1',10)
  assert.equal(S.chessTableStore.state('t1').seats[1],null)
  const asks=wire(S.chessNetOut(false,10))
  assert.deepEqual(asks.q,[['u','t1',1,'p1']])
  // the owner applies it: the count starts with both browsers' players
  S.setChessRole('owner',1)
  S.receiveChessNet(1,ownerOut,true,0) // (an owner takes no tables)
  S.receiveChessNet(2,asks,false,20)
  const st=S.chessTableStore.state('t1')
  assert.equal(st.phase,'countdown'); assert.equal(T.whoOf(st.seats[1]),'2:p1')
  S.stepChessTables(20+T.CHESS_COUNTDOWN_MS,near,()=>true)
  assert.equal(S.chessTableStore.state('t1').phase,'playing')
  // the owner's browser plays White and shows its side
  assert.equal(S.chessTableStore.view.side,'w')
  // a browser that leaves: its player quits, the owner's wins and gets the key
  S.stepChessTables(5000,near,pid=>pid!==2)
  assert.equal(S.chessTableStore.state('t1').match.result,'w')
  assert.deepEqual([...S.takeChessRewards()].map(r=>[r.who,r.piks,r.key,r.won.outcome]),[['p1',200,false,'win']])
  S.setChessRole('local',-1); S.resetChessTables()
  void ownerTables
})

test('Chave de ouro: a consumable of the Chaves, only won, that does not open chests',()=>{
  const key=I.DEFAULT_ITEMS.chesskey
  assert.ok(I.ITEM_IDS.includes('chesskey'))
  assert.ok(I.TROPHY_IDS.includes('chesskey'))
  assert.ok(!I.KEY_IDS.includes('chesskey'))
  // only won at a table: no suporte, Item solto or Baú gives one
  assert.ok(!I.RACK_ITEM_IDS.includes('chesskey'))
  assert.equal(key.name,'Chave de ouro')
  assert.equal(I.CONSUMABLE_LIMITS.chesskey,9)
})

test('Arquipélago das Almas: the Mesa de chickenchess stands on the floor in the middle of the arena',()=>{
  const D=loadTs('lib/pigchicken/example-deadlock.ts')
  const layout=D.deadlockLayout()
  const tables=layout.elements.filter(e=>e.kind==='chesstable')
  assert.equal(tables.length,1)
  const t=tables[0], worldW=10*1920
  assert.ok(Math.abs(t.x+t.w/2-worldW/2)<1)
  // the arena's things beside it, not over it
  const arena=layout.elements.filter(e=>['jukebox','gong','chest','rack'].includes(e.kind)&&e.y>500&&Math.abs(e.x-t.x)<1000)
  assert.ok(arena.length>=4)
  assert.ok(arena.every(e=>e.x+e.w<=t.x||e.x>=t.x+t.w))
  // elsewhere on the map, an Ativador de grid locked: only the Chave de ouro won here opens it
  const acts=layout.elements.filter(e=>e.kind==='mineactivator')
  assert.equal(acts.length,1)
  assert.equal(acts[0].params.mineActivator.lock,true)
  assert.ok(Math.abs(acts[0].x-t.x)>1000)
})

test('Mesa de chickenchess: an NPC\'s invitation puts the two on the stools, or sends her to whoever waits, or finds no room',()=>{
  S.resetChessTables(); S.setChessRole('local',-1); S.setChessTables([box('t1',0),box('t2',2000)])
  const P=S.chessTableStore, step=t=>S.stepChessTables(t,near)
  // ready on the right stool: White against the NPC, as against the bot
  S.chessTableUse('t1',1,'p1',0)
  assert.equal(S.chessWaiting('p1'),'t1')
  assert.deepEqual(S.chessNpcOffer(['t2','t1'],'p1'),{id:'t1',join:null})
  S.chessTableNpc('t1','npc-1','p1','chess',10)
  const s=P.state('t1')
  assert.equal(s.phase,'countdown'); assert.equal(T.whoOf(s.seats[0]),'-1:p1'); assert.ok(T.isBot(s.seats[1])); assert.equal(T.npcOf(s.seats[1]),'npc-1')
  assert.deepEqual(S.chessNpcSeat('npc-1'),{id:'t1',side:1}); assert.ok(S.chessInMatch('p1')); assert.equal(S.chessWaiting('p1'),null)
  assert.equal(P.view.botHere,true)
  assert.equal(T.npcOf(T.importChessTable(JSON.parse(JSON.stringify(T.exportChessTable(s,10))),10).seats[1]),'npc-1')
  // the table taken: no room; and the same NPC does not sit at two tables
  assert.equal(S.chessNpcOffer(['t1'],'p2'),null)
  S.chessTableNpc('t2','npc-1','p2','chess',20); assert.equal(P.state('t2').phase,'idle')
  // online: someone of another browser waits with a stool free: she goes there, and the match is between the two
  S.resetChessTables(); S.setChessRole('owner',1)
  S.receiveChessNet(2,{q:[['u','t1',0,'p1']]},false,30)
  assert.deepEqual(S.chessNpcOffer(['t1'],'p1'),{id:'t1',join:1})
  // (a free table comes before that)
  assert.deepEqual(S.chessNpcOffer(['t1','t2'],'p1'),{id:'t2',join:null})
  S.chessTableUse('t1',1,'p1',40)
  assert.deepEqual(P.state('t1').seats.map(T.whoOf),['2:p1','1:p1']); assert.equal(P.state('t1').phase,'countdown')
  // another browser's invitation travels as a request to the owner
  S.receiveChessNet(3,{q:[['n','t2','npc-1','p1']]},false,50)
  assert.equal(T.npcOf(P.state('t2').seats[1]),'npc-1'); assert.equal(T.whoOf(P.state('t2').seats[0]),'3:p1')
  step(60); S.resetChessTables(); S.setChessRole('local',-1)
})

test('Mesa de xadrez: plain chess until a Chave opens its ChickenChess, for everyone and for good',()=>{
  const P=S.chessTableStore
  S.resetChessTables(); S.setChessCities(['leipzig']); S.setChessRole('owner',1); S.setChessTables([box('t1'),{...box('t2',1000),params:{...T.defaultChessTable(),chicken:'free',bot:'hard'}}]); S.setChessListener(220,1000)
  assert.equal(P.game('t1'),'chess'); assert.equal(P.isOpen('t1'),false); assert.equal(P.game('t2'),'chicken')
  // no slam opens it; a Chave does (another browser's too), and a slam then goes back and forth
  S.chessTableSlam('t1','mode',0); assert.equal(P.game('t1'),'chess')
  S.receiveChessNet(2,{q:[['k','t1']]},false,0); assert.equal(P.game('t1'),'chicken')
  S.chessTableSlam('t1','mode',0); assert.equal(P.game('t1'),'chess'); assert.equal(P.isOpen('t1'),true)
  // a browser that comes later sees the same
  const out=JSON.parse(JSON.stringify(S.chessNetOut(true,0)))
  S.setChessRole('follower',2); assert.equal(P.isOpen('t1'),false)
  S.receiveChessNet(1,out,true,0); assert.equal(P.isOpen('t1'),true); assert.equal(P.game('t1'),'chess')
  S.setChessRole('local',-1); S.resetChessTables(); S.setChessTables([box('t1'),{...box('t2',1000),params:{...T.defaultChessTable(),chicken:'free',bot:'hard'}}])
  // the match keeps the game and the bot's difficulty it started with; ChickenChess against the bot gives more and the Chave de ouro
  S.chessTableUse('t2',0,'p1',0); S.chessTableUse('t2',1,'p1',1)
  assert.equal(S.chessMatchOf('t2').mode,'chicken'); assert.equal(S.chessMatchOf('t2').bot,'hard')
  S.stepChessTables(1+T.CHESS_COUNTDOWN_MS,near); S.chessMatchResult('t2',S.chessMatchOf('t2').serial,'w')
  const [r]=S.takeChessRewards(); assert.equal(r.piks,1000); assert.equal(r.key,true); assert.equal(r.mode,'chicken')
  S.resetChessTables()
})

test('Mesa de xadrez: the board stays for whoever watches while a player is still at the match',()=>{
  const P=S.chessTableStore
  S.resetChessTables(); S.setChessRole('owner',1); S.setChessTables([box('t1')]); S.setChessListener(220,1000)
  S.receiveChessNet(2,{q:[['u','t1',0,'p1']]},false,0); S.receiveChessNet(3,{q:[['u','t1',1,'p1']]},false,1)
  S.stepChessTables(1+T.CHESS_COUNTDOWN_MS,near)
  // whoever is near only sees it over the table, until Usar opens it here
  assert.equal(P.view.side,null); assert.equal(P.view.minimized,true); assert.equal(P.view.silent,false)
  assert.equal(S.chessWatchPrompt(P.state('t1'),0,P.who('p1')),'watch')
  S.chessTableUse('t1',0,'p1',5000); assert.equal(P.view.minimized,false)
  const serial=S.chessMatchOf('t1').serial
  S.receiveChessNet(2,{q:[['x','t1',serial,'p1']]},false,5001); assert.equal(P.state('t1').phase,'playing')
  S.receiveChessNet(3,{q:[['x','t1',serial,'p1']]},false,5002); assert.equal(P.state('t1').phase,'idle')
  S.setChessRole('local',-1); S.resetChessTables()
})

test('Mesa de xadrez: the NPC of the city sets the game, its difficulty and what wins the phase',()=>{
  S.resetChessTables(); S.setChessTables([box('t1')]); S.chessNpcs.clear()
  assert.equal(S.chessWinsPhase('chess'),true)
  S.chessNpcs.set('drummer',{game:'key',bot:'medium',breed:'caipira'})
  assert.equal(S.chessWinsPhase('chess'),false); assert.equal(S.chessWinsPhase('chicken'),true)
  // it plays ChickenChess only once the Chave opened the table
  S.chessTableNpc('t1','drummer','p1','chicken',0)
  assert.equal(S.chessMatchOf('t1').mode,'chess'); assert.equal(S.chessMatchOf('t1').bot,'medium')
  S.resetChessTables(); S.setChessTables([box('t1')]); S.chessTableUnlock('t1',0); S.chessTableNpc('t1','drummer','p1','chicken',1)
  assert.equal(S.chessMatchOf('t1').mode,'chicken')
  S.chessNpcs.set('keeper',{game:'chess',bot:'easy',breed:'caipira'}); assert.equal(S.chessWinsPhase('chess'),true)
  S.chessNpcs.clear(); S.resetChessTables()
})

test('Mesa de xadrez: a match between two browsers goes to the ranking, once, from each side with the same id',()=>{
  const wire=v=>JSON.parse(JSON.stringify(v)), P=S.chessTableStore
  const begin=()=>{
    S.resetChessTables(); S.setChessRole('owner',1); S.setChessTables([box('t1')])
    S.chessTableUse('t1',0,'p1',0); S.receiveChessNet(2,{q:[['u','t1',1,'p1']]},false,1)
    S.stepChessTables(1+T.CHESS_COUNTDOWN_MS,near)
    return S.chessMatchOf('t1')
  }
  // checkmate on the board: the owner's side, and the other browser's from the tables it was sent
  let m=begin(); assert.match(m.duel,/^[0-9a-f-]{36}$/)
  const on=wire(S.chessNetOut(true,0)); S.chessMatchResult('t1',m.serial,'w'); const over=wire(S.chessNetOut(true,0))
  assert.deepEqual([...S.takeChessDuels()],[{id:m.duel,rival:2,outcome:'win'}]); assert.deepEqual([...S.takeChessDuels()],[])
  S.resetChessTables(); S.setChessRole('follower',2); S.receiveChessNet(1,on,true,0); S.receiveChessNet(1,over,true,1)
  assert.deepEqual([...S.takeChessDuels()],[{id:m.duel,rival:1,outcome:'loss'}])
  // giving up counts for both only once the match was on (ten half-moves); whoever quits is off her stool by then
  m=begin(); S.receiveChessNet(2,{q:[['x','t1',m.serial,'p1']]},false,5000); assert.deepEqual([...S.takeChessDuels()],[])
  const again=begin(), moves=['g1f3','g8f6','f3g1','f6g8']
  for(let i=0;i<10;i++) {
    const fen=`8/8/8/8/8/8/8/8 ${i%2?'w':'b'} - - 0 1`
    if(i%2) S.receiveChessNet(2,{q:[['a','t1',again.serial,i,moves[i%4],fen]]},false,5000)
    else S.chessMatchAct('t1',again.serial,i,moves[i%4],fen)
  }
  assert.equal(S.chessMatchOf('t1').acts.length,10)
  S.receiveChessNet(2,{q:[['x','t1',again.serial,'p1']]},false,5000)
  assert.deepEqual([...S.takeChessDuels()],[{id:again.duel,rival:2,outcome:'win'}])
  // two players of one browser, or the bot, are not for the ranking
  S.resetChessTables(); S.setChessRole('local',-1); S.setChessTables([box('t1')])
  S.chessTableUse('t1',0,'p1',0); S.chessTableUse('t1',1,'p2',1); S.stepChessTables(1+T.CHESS_COUNTDOWN_MS,near)
  S.chessMatchResult('t1',S.chessMatchOf('t1').serial,'b'); assert.deepEqual([...S.takeChessDuels()],[])
  S.resetChessTables(); S.setChessTables([box('t1')]); S.chessTableUse('t1',0,'p1',0); S.chessTableUse('t1',1,'p1',1)
  assert.equal(S.chessMatchOf('t1').duel,''); assert.equal(P.state('t1').phase,'countdown')
  S.resetChessTables()
})
