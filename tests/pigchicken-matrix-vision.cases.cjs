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
