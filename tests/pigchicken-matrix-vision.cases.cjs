const {test}=require('node:test')
const assert=require('node:assert/strict')
const {loadTs}=require('./helpers/music.cjs')
const M=loadTs('lib/pigchicken/matrix-vision.ts')
const F=M.MATRIX_FADE_MS

test('a timed hold turns it on for its seconds, then it fades away',()=>{
  let s=M.matrixOn(M.emptyMatrix(),'evento',1000,5)
  assert.equal(M.matrixActive(s,1000),true)
  assert.equal(M.matrixLeft(s,2000),4000)
  assert.equal(M.matrixActive(s,6000),false)
  assert.equal(M.matrixCovering(s,6000+F-1),true)
  assert.equal(M.matrixCovering(s,6000+F),false)
  assert.equal(M.matrixNextChange(s,1000),6000)
  assert.equal(M.matrixNextChange(s,6000),6000+F)
})

test('with no seconds (or 0) it has no end until something turns it off',()=>{
  for (const sec of [undefined,null,0,-3,NaN]) {
    const s=M.matrixOn(M.emptyMatrix(),'evento',0,sec)
    assert.equal(M.matrixActive(s,1e9),true)
    assert.equal(M.matrixLeft(s,1e9),null)
    assert.equal(M.matrixNextChange(s,1e9),null)
  }
})

test('each event holds it by its name: the same name starts over, another name keeps it on',()=>{
  let s=M.matrixOn(M.emptyMatrix(),'a',0,2)
  s=M.matrixOn(s,'a',1500,2)
  assert.equal(s.holds.length,1)
  assert.equal(M.matrixActive(s,3000),true)
  s=M.matrixOn(s,'b',1500)
  s=M.matrixOff(s,1600,'b')
  assert.equal(M.matrixActive(s,1600),true,'a is still on')
  s=M.matrixOn(s,'b',1700)
  s=M.matrixOff(s,1800,'a')
  assert.equal(M.matrixActive(s,99999),true,'b has no end')
})

test('turning off with no name ends every hold and fades away',()=>{
  let s=M.matrixOn(M.matrixOn(M.emptyMatrix(),'a',0),'b',0,60)
  s=M.matrixOff(s,1000)
  assert.equal(M.matrixActive(s,1000),false)
  assert.equal(s.holds.length,0)
  assert.equal(M.matrixCovering(s,1000+F-1),true)
  assert.equal(M.matrixCovering(s,1000+F),false)
  // (turning off while already fading keeps the fade)
  let t=M.matrixOn(M.emptyMatrix(),'a',0,1)
  t=M.matrixOff(t,1200)
  assert.equal(M.matrixCovering(t,1000+F-1),true)
})

test('a timed hold lasts at most an hour',()=>{
  const s=M.matrixOn(M.emptyMatrix(),'a',0,1e9)
  assert.equal(M.matrixLeft(s,0),M.MATRIX_MAX_SECONDS*1000)
})

const P=loadTs('lib/pigchicken/matrix-pill.ts')
const L=loadTs('lib/pigchicken/layout.ts')

test('Pílulas: saved values are cleaned; a red one by default',()=>{
  assert.deepEqual(P.normalizeMatrixPill({}),{color:'red',seconds:30,respawn:20})
  assert.deepEqual(P.normalizeMatrixPill({color:'blue',seconds:9999,respawn:-4}),{color:'blue',seconds:600,respawn:0})
  const el=L.normalizeElement({kind:'matrixpill',params:{matrixPill:{color:'blue',seconds:12,respawn:7}}})
  assert.deepEqual(el.params.matrixPill,{color:'blue',seconds:10,respawn:5})
  assert.equal(L.createElement('matrixpill',0,0).params.matrixPill.color,'red')
})

test('Pílulas: a chicken that touches one takes it; it comes back after its seconds (0: never)',()=>{
  const pill={id:'a',x:100,y:100,w:70,h:70,params:P.defaultMatrixPill('red')}
  const near={x:135,y:170,scale:.5}, far={x:600,y:170,scale:.5}
  assert.equal(P.touchesPill(pill,near),true)
  assert.equal(P.touchesPill(pill,far),false)
  const taken=new Map()
  assert.deepEqual(P.pillsTaken([pill],taken,[far,near],0).map(p=>p.id),['a'])
  taken.set('a',P.pillBack(pill.params,0))
  assert.equal(P.pillsTaken([pill],taken,[near],19999).length,0)
  assert.equal(P.pillsTaken([pill],taken,[near],20000).length,1)
  taken.set('a',P.pillBack({...pill.params,respawn:0},0))
  assert.equal(P.pillOut(taken,'a',1e12),false)
})

test('Pílulas: the red one turns the vision on for its seconds (0: no end), the blue one turns every hold off',()=>{
  const red={id:'r',x:0,y:0,w:70,h:70,params:{color:'red',seconds:0,respawn:20}}
  const blue={id:'b',x:1000,y:0,w:70,h:70,params:{color:'blue',seconds:30,respawn:20}}
  P.setMatrixPills([red,blue])
  P.stepMatrixPills([{x:35,y:60,scale:.5}],0)
  assert.equal(M.matrixVision.active(),true)
  assert.equal(M.matrixVision.left(),null)
  M.matrixVision.on('outro',60)
  P.stepMatrixPills([{x:1035,y:60,scale:.5}],10)
  assert.equal(M.matrixVision.active(),false)
  P.resetMatrixPills()
})
