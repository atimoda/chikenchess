const {test}=require('node:test')
const assert=require('node:assert/strict')
const {loadTs}=require('./helpers/music.cjs')
const S=loadTs('lib/pigchicken/horde-switch.ts')
const {createCombat}=loadTs('lib/pigchicken/combat.ts')
const L=loadTs('lib/pigchicken/layout.ts')
const {createLayoutSync}=loadTs('lib/pigchicken/layout-sync.ts')
const body={x:0,y:1000,face:1,scale:1,grounded:true,state:'idle',vx:0}
const input={fire:false,firePressed:false,melee:false,throwHeld:false,throwReleased:false,reload:false,pick:0,slot:0}
const step=(c,dt)=>c.step(dt,body,{x:0,y:0},{x:0,y:0},0,input,[],1000,()=>{},{world:true})

test('defaults: 6 every 10 s, up to 24 alive; saved values are cleaned; only Aliens and Zumbis keep the switch',()=>{
  assert.deepEqual(S.switchRules({}),{count:6,every:10,max:24})
  assert.deepEqual(S.switchRules({autoCount:99,autoEvery:.2,autoMax:500}),{count:24,every:1,max:60})
  assert.equal(S.switchRules({autoMax:0}).max,0)
  const el=L.normalizeElement({kind:'button',params:{action:'zombies',hordeSwitch:true,autoCount:3.4,autoEvery:20,autoMax:12}})
  assert.equal(el.params.hordeSwitch,true);assert.equal(el.params.autoCount,3);assert.equal(el.params.autoEvery,20);assert.equal(el.params.autoMax,12)
  assert.equal(L.normalizeElement({kind:'button',params:{action:'pattern',hordeSwitch:true}}).params.hordeSwitch,undefined)
  assert.equal(L.normalizeElement({kind:'button',params:{action:'aliens'}}).params.hordeSwitch,undefined)
})

test('on: the first ones at once, then every X s; the limit trims a call and skips it when full',()=>{
  const s=S.withSwitchRules(undefined,{count:4,every:5,max:10})
  assert.equal(s.on,false);assert.equal(S.stepSwitch(s,1,0),0)
  S.toggleSwitch(s);assert.equal(s.on,true)
  assert.equal(S.stepSwitch(s,.01,0),4)
  assert.equal(S.stepSwitch(s,4.9,4),0)
  assert.equal(S.stepSwitch(s,.1,4),4)
  // room for 2 only
  S.stepSwitch(s,4.9,8);assert.equal(S.stepSwitch(s,.1,8),2)
  // full: skipped, it waits for the next call
  S.stepSwitch(s,4.9,10);assert.equal(S.stepSwitch(s,.1,10),0)
  assert.equal(S.stepSwitch(s,4.9,3),0);assert.equal(S.stepSwitch(s,.1,3),4)
  // no limit
  S.withSwitchRules(s,{count:4,every:5,max:0});S.stepSwitch(s,4.9,500);assert.equal(S.stepSwitch(s,.1,500),4)
  // off: nothing
  S.toggleSwitch(s);assert.equal(S.stepSwitch(s,50,0),0)
})

test('in the world: only a melee hit toggles it, and it calls its kind while on',()=>{
  const c=createCombat(),sync=createLayoutSync(c)
  const zombies=L.createElement('button',100,900,{action:'zombies',hordeSwitch:true,autoCount:3,autoEvery:2,autoMax:5})
  const aliens=L.createElement('button',300,900,{action:'aliens',hordeSwitch:true})
  sync.sync([zombies,aliens],1)
  const [z,a]=c.targets.filter(t=>t.kind==='button')
  assert.ok(z.hordeSwitch);assert.ok(a.hordeSwitch);assert.equal(a.press,undefined)
  // a shot does nothing to a switch
  z.net=901
  c.applyNetHit({id:901,d:1,px:0,x:z.x,y:z.y})
  assert.equal(z.hordeSwitch.on,false);assert.deepEqual(c.pressed.splice(0),[])
  S.toggleSwitch(z.hordeSwitch)
  step(c,.01)
  assert.deepEqual(c.autoSpawns.splice(0),[{what:'zombies',n:3,b:z.key}])
  c.spawnZombies(1000,0,3)
  step(c,2)
  // 3 alive, the limit is 5: only 2
  assert.deepEqual(c.autoSpawns.splice(0),[{what:'zombies',n:2,b:z.key}])
  // switch mode off in the editor: a normal button again
  sync.sync([{...zombies,params:{action:'zombies'}},aliens],1)
  assert.equal(z.hordeSwitch,undefined)
})

test('a partial alien formation: only that many, row by row',()=>{
  const c=createCombat(), classic={pattern:'follow',shape:'grid',move:'march'}
  c.spawnAliens(1000,0,{l:0,r:1000},undefined,8,classic)
  const al=c.targets.filter(t=>t.kind==='alien')
  assert.equal(al.length,8)
  assert.equal(al[0].data.f.total,8)
  assert.deepEqual(al.map(t=>t.data.row),[0,0,0,0,0,0,1,1])
  c.spawnAliens(1000,0,{l:0,r:1000},undefined,undefined,classic)
  assert.equal(c.targets.filter(t=>t.kind==='alien').length,26)
})
