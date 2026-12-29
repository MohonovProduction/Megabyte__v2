import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {asciiFrame,ASCII_FRAME_COUNT} from '../src/utils/asciiArt.ts'

test('the supplied ASCII source is byte-exact and loop preserves occupied cells and density',()=>{
  const source=readFileSync(new URL('../src/content/ascii-art.txt',import.meta.url),'utf8')
  assert.equal(Buffer.byteLength(source),574)
  assert.equal(createHash('sha256').update(source).digest('hex'),'5c23d6f9e3de93eee88ca15d41181449559267f52e0e7465d81af7df29a28e04')
  assert.deepEqual(source.slice(0,-1).split('\n').map(line=>line.length),Array(14).fill(40))
  const group=c=>['.:','-+=','*#','%@'].findIndex(s=>s.includes(c))
  let changes=0
  for(let n=0;n<ASCII_FRAME_COUNT;n++){
    const current=asciiFrame(source,n)
    assert.equal(current.length,source.length)
    for(let i=0;i<source.length;i++) {
      if(source[i]===' '||source[i]==='\n') assert.equal(current[i],source[i])
      else {assert.equal(group(current[i]),group(source[i])); if(current[i]!==source[i]) changes++}
    }
    assert.equal(current,asciiFrame(source,n+ASCII_FRAME_COUNT))
  }
  assert.equal(asciiFrame(source,0),source)
  assert.equal(asciiFrame(source,ASCII_FRAME_COUNT),source)
  assert.ok(changes>0)
})


test('the five added footer masks are byte-exact and animate without changing their shape',()=>{
  const hashes=[
    'a863022f3bcfa905ceb40cef65c488f1a277dcef332398b3af6d24b546a325e1',
    '3795c7346ac833daa86e9ee2f36163709e837d0b35361f8890cd678ec8f19add',
    '09eeaddfb706b193312ce891382a95b1af0dbcdddd70fc10ad8323ebf29cec5c',
    '1147b52d255c766e3ff8eeb1ac7c376d755fbd33b55abd210fe21dd88125e561',
    '721198282559e0ecd4fd4c0554e456fff267da5626b3214f729e3f6e0dca09a2'
  ]
  const silhouette=source=>source.replace(/[^\s]/g,'x')
  for(const [index,hash] of hashes.entries()){
    const source=readFileSync(new URL(`../src/content/footer-art/${index+6}.txt`,import.meta.url),'utf8')
    assert.equal(createHash('sha256').update(source).digest('hex'),hash)
    assert.ok(source.trim())
    const frames=Array.from({length:ASCII_FRAME_COUNT},(_,frame)=>asciiFrame(source,frame))
    assert.ok(new Set(frames).size>1)
    for(const frame of frames) assert.equal(silhouette(frame),silhouette(source))
    assert.equal(frames[0],source)
    assert.equal(asciiFrame(source,ASCII_FRAME_COUNT),source)
  }
})
