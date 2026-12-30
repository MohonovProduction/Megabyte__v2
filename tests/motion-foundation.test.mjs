import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { spring } from 'motion-v'
import { readMotionTokens, seconds } from '../src/motion/tokens.ts'
import { controlScale, controlTransition, resizeAnticipation, resizeTransition, segmentTransition, spatialTransition, surfaceRevealFrames } from '../src/motion/presets.ts'

const styles = readFileSync(new URL('../src/assets/styles/tokens.motion.css', import.meta.url), 'utf8')
const oldStyles = readFileSync(new URL('../src/assets/styles/tokens.css', import.meta.url), 'utf8')
const normal = styles.split('@media (prefers-reduced-motion: reduce)')[0]
const reduced = styles.split('@media (prefers-reduced-motion: reduce)')[1]
const oldNormal = oldStyles.split('@media (prefers-reduced-motion: reduce)')[0]
const oldReduced = oldStyles.split('@media (prefers-reduced-motion: reduce)')[1]
function defs(text) {
  return Object.fromEntries([...text.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([,name,value]) => [name,value.trim()]))
}
function reader(reduce = false, overrides = {}) {
  const values = { ...defs(oldNormal), ...defs(normal), ...(reduce ? { ...defs(oldReduced), ...defs(reduced) } : {}), ...overrides }
  const read = name => {
    const value = values[name] ?? ''
    const alias = value.match(/^var\((--[\w-]+)\)$/)
    return alias ? read(alias[1]) : value
  }
  return read
}

test('motion runtime consumes central token values and converts CSS time units', () => {
  const tokens = readMotionTokens(reader())
  assert.equal(tokens.control.releaseDuration, 0.24)
  assert.equal(tokens.control.releaseBounce, 0.15)
  assert.equal(tokens.contentSwap, .18)
  assert.deepEqual(tokens.model, {idlePeriod:4.8, inertiaDecay:.23, dragResponse:.065, dragGain:.78, returnDelay:3, returnDuration:.8})
  assert.equal(tokens.spatialPanel, .4)
  assert.equal(tokens.spatialList, .32)
  assert.equal(tokens.spatialExit, .18)
  assert.deepEqual(tokens.spatialEasing, [.22,1,.36,1])
  assert.equal(seconds(() => '0.32s', '--sample'), .32)
  assert.throws(() => seconds(() => '300px', '--sample'), /Invalid motion token/)
  assert.throws(() => readMotionTokens(reader(false, { '--motion-control-press-scale': '2' })), /outside/)
  assert.throws(() => readMotionTokens(reader(false, { '--motion-segment-bounce': '' })), /Invalid motion token/)
})

test('role-specific springs, feedback and shrink preparation are independent', () => {
  const tokens = readMotionTokens(reader())
  assert.equal(controlScale(tokens, true, false, false, false), tokens.control.hoverScale)
  assert.equal(controlScale(tokens, true, true, false, false), tokens.control.pressScale)
  assert.equal(controlScale(tokens, true, true, true, false), 1)
  assert.equal(controlTransition(tokens, 'press').bounce, 0)
  assert.equal(controlTransition(tokens, 'release').bounce, tokens.control.releaseBounce)
  assert.equal(segmentTransition(tokens).bounce, tokens.segment.bounce)
  assert.equal(resizeTransition(tokens).bounce, tokens.resize.bounce)
  assert.equal(resizeTransition(tokens, false, true).bounce, tokens.resize.growBounce)
  assert.ok(tokens.resize.growBounce > tokens.resize.bounce)
  assert.ok(resizeAnticipation(tokens, 200, 150) > 200)
  assert.equal(resizeAnticipation(tokens, 200, 500), undefined)
  assert.equal(resizeAnticipation(tokens, 1000, 100), 1000 + tokens.resize.anticipationMax)
})

test('reduced motion is instant even when a candidate scope overrides CSS values', () => {
  const tokens = readMotionTokens(reader(true))
  assert.deepEqual(tokens.model, {idlePeriod:0, inertiaDecay:0, dragResponse:0, dragGain:.78, returnDelay:0, returnDuration:0})
  assert.equal(tokens.control.hoverScale, 1)
  assert.equal(tokens.control.pressScale, 1)
  assert.equal(tokens.contentSwap, 0)
  assert.equal(tokens.spatialPanel, 0)
  assert.equal(tokens.spatialList, 0)
  assert.equal(tokens.spatialExit, 0)
  assert.equal(spatialTransition(tokens, 'panel').duration, 0)
  assert.equal(spatialTransition(readMotionTokens(reader()), 'list', true).duration, 0)
  assert.deepEqual(controlTransition(tokens, 'release'), {type:'tween',duration:0})
  assert.deepEqual(segmentTransition(tokens), {type:'tween',duration:0})
  assert.deepEqual(resizeTransition(tokens), {type:'tween',duration:0})
  assert.deepEqual(resizeTransition(tokens, false, true), {type:'tween',duration:0})
  assert.equal(resizeAnticipation(tokens, 200, 150), undefined)
  const normal = readMotionTokens(reader())
  assert.equal(controlScale(normal, true, true, false, true), 1)
  assert.deepEqual(controlTransition(normal, 'release', true), {type:'tween',duration:0})
  assert.deepEqual(segmentTransition(normal, true), {type:'tween',duration:0})
  assert.deepEqual(resizeTransition(normal, true), {type:'tween',duration:0})
  assert.equal(resizeAnticipation(normal, 200, 150, true), undefined)
})

test('foundation uses only the free runtime and no Studio or agent dependencies', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const deps = {...pkg.dependencies,...pkg.devDependencies}
  assert.ok(deps['motion-v'])
  assert.ok(!deps['motion-studio'])
  assert.ok(!deps['@openai/codex-sdk'])
  assert.ok(!deps['@cursor/sdk'])
})

test('spatial tweens use shared monotonic timing without a control spring', () => {
  const tokens = readMotionTokens(reader())
  assert.deepEqual(spatialTransition(tokens,'panel'),{type:'tween',duration:.4,ease:[.22,1,.36,1]})
  assert.deepEqual(spatialTransition(tokens,'list'),{type:'tween',duration:.32,ease:[.22,1,.36,1]})
  assert.throws(()=>readMotionTokens(reader(false,{'--motion-easing':'cubic-bezier(.2,1.3,.4,1)'})),/Invalid spatial easing/)
  assert.throws(()=>readMotionTokens(reader(false,{'--motion-easing':'cubic-bezier(,1,.4,1)'})),/Invalid spatial easing/)
})


test('filter entrance uses a separate positional spring with a bounded overshoot', () => {
  const tokens = readMotionTokens(reader())
  assert.deepEqual(tokens.surfaceReveal, {duration:.32,bounce:.4,offset:24,maxOvershoot:4})
  const frames = surfaceRevealFrames(tokens)
  assert.ok(frames.duration>=320 && frames.duration<1000)
  const values = frames.progress
  assert.equal(values[0], 0)
  assert.equal(values.at(-1), 1)
  assert.ok(Math.max(...values) > 1.06 && Math.max(...values) < 1.15)
  assert.deepEqual(surfaceRevealFrames(tokens,24,true),{duration:0,progress:[1]})
  assert.deepEqual(surfaceRevealFrames(readMotionTokens(reader(true))),{duration:0,progress:[1]})
  assert.deepEqual(spatialTransition(tokens,'panel'),{type:'tween',duration:.4,ease:[.22,1,.36,1]})
  assert.throws(()=>readMotionTokens(reader(false,{'--motion-surface-reveal-bounce':'.8'})),/outside/)
})


test('all surface reveals share the filter spring with smooth bounded large-travel crest', () => {
  const tokens=readMotionTokens(reader())
  const reference=surfaceRevealFrames(tokens)
  for(const travel of [24,72,200,800]) {
    const plan=surfaceRevealFrames(tokens,travel)
    assert.equal(plan.duration,reference.duration)
    const positions=plan.progress.map(p=>(1-p)*travel)
    assert.equal(positions[0],travel)
    assert.equal(positions.at(-1),0)
    const crest=Math.min(...positions)
    assert.ok(crest < -2 && crest >= -4.00001)
    assert.equal(positions.indexOf(crest),reference.progress.indexOf(Math.max(...reference.progress)))
    const last=positions.slice(-2)
    assert.ok(Math.abs(last[0]-last[1])<.02)
    // Do not flatten the positive peak: sampled position still moves
    // smoothly into and away from the single main crest.
    const index=positions.indexOf(crest)
    assert.ok(positions[index-1]>crest && positions[index+1]>crest)
    assert.ok(Math.max(...positions.slice(index))<.5)
  }
  assert.equal(readMotionTokens(reader(true)).surfaceReveal.maxOvershoot,0)
  assert.throws(()=>readMotionTokens(reader(false,{'--motion-surface-reveal-max-overshoot':'2rem'})),/Invalid motion token/)
})

test('overshooting springs use role-specific near-zero landing thresholds without changing their peak', () => {
  const tokens = readMotionTokens(reader())
  const cases = [
    {transition: controlTransition(tokens,'release'), from:.97, to:1.025, rest:tokens.landing.scalar},
    {transition: segmentTransition(tokens), from:0, to:130, rest:tokens.landing.pixel},
    {transition: resizeTransition(tokens,false,true), from:100, to:150, rest:tokens.landing.pixel},
    {transition: resizeTransition(tokens), from:200, to:150, rest:tokens.landing.pixel},
  ]
  for (const {transition,from,to,rest} of cases) {
    assert.equal(transition.restDelta,rest.restDelta)
    assert.equal(transition.restSpeed,rest.restSpeed)
    const generator = spring({keyframes:[from,to],visualDuration:transition.visualDuration,bounce:transition.bounce,...rest})
    let peak = from
    let previous = from
    let beforePrevious = from
    let elapsed = 0
    for (;elapsed<3000;elapsed++) {
      const frame=generator.next(elapsed)
      if(frame.done) break
      beforePrevious=previous
      previous=frame.value
      peak=from<to?Math.max(peak,frame.value):Math.min(peak,frame.value)
    }
    assert.ok(elapsed<3000)
    assert.ok(from<to?peak>to:peak<to)
    assert.ok(Math.abs(previous-to)<=rest.restDelta+rest.restSpeed/1000*2)
    assert.ok(Math.abs(previous-beforePrevious)*1000<=rest.restSpeed*1.1)
  }
  assert.equal(controlTransition(tokens,'press').restDelta,undefined)
  assert.equal(controlTransition(tokens,'hover').restSpeed,undefined)
})

test('native sheet exit retains its independent anticipation curve', () => {
  const curve=reader()('--motion-sheet-exit-easing').slice('cubic-bezier('.length,-1).split(',').map(Number)
  assert.ok(curve[1]<0)
  assert.equal(curve[3],1)
})
