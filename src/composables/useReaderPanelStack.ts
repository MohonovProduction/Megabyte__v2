import {computed, onMounted, onScopeDispose, ref, watch, type Ref} from 'vue'
import {usePlayerStore} from '@/stores/player'
import {useReaderPanelsStore} from '@/stores/readerPanels'
import {useReaderHotbarReveal} from '@/motion/readerReveal'
import {previewFrontScale, rearPanelScale, type PanelSize} from '@/utils/floatingPanels'
import {resolveMotionTokens} from '@/motion/tokens'
import {surfaceRevealFrames} from '@/motion/presets'
import {subscribeMotionPreferences} from '@/motion/preferences'

type Panel = 'player' | 'reader'

/** Coordinate the two app panels without taking ownership of either panel's state. */
export function useReaderPanelStack(paperIssue: Readonly<Ref<boolean>>) {
    const player = usePlayerStore()
    const reader = useReaderPanelsStore()
    const shell = ref<HTMLElement>()
    const podcastCard = ref<HTMLElement>()
    const readerCard = ref<HTMLElement>()
    const playerSize = ref<PanelSize>({width: 0, height: 0})
    const readerSize = ref<PanelSize>({width: 0, height: 0})
    const inset = ref(0)
    const previewInset = ref(0)
    const stackMotion = ref<Record<string,string>>({})
    const front = ref<Panel>('player')
    const preview = ref(false)
    const hasPlayer = computed(() => Boolean(player.track))
    const fullscreen = computed(() => paperIssue.value && reader.fullscreen)
    const readerEligible = computed(() => paperIssue.value && reader.readerVisible)
    const readerVisible = computed(() => readerEligible.value && !fullscreen.value)
    const shared = computed(() => hasPlayer.value && readerVisible.value)
    const sharedEligible = computed(() => hasPlayer.value && readerEligible.value)
    const playerInteractive = computed(() => hasPlayer.value && !fullscreen.value && (!shared.value || front.value === 'player'))
    const readerInteractive = computed(() => readerVisible.value && (!shared.value || front.value === 'reader'))
    const switchLabel = computed(() => front.value === 'player' ? 'Показать навигацию по PDF' : 'Показать плеер')
    useReaderHotbarReveal(readerCard,readerVisible,fullscreen,paperIssue)

    function measure() {
        const host = shell.value
        if (!host) return
        const style = getComputedStyle(host)
        inset.value = parseFloat(style.getPropertyValue('--space-2'))
        previewInset.value = parseFloat(style.getPropertyValue('--space-1'))
        function size(el?: HTMLElement): PanelSize {
            return {width: el?.offsetWidth ?? 0, height: el?.offsetHeight ?? 0}
        }
        playerSize.value = size(podcastCard.value)
        readerSize.value = size(readerCard.value)
    }

    const playerRear = computed(() => rearPanelScale(playerSize.value, readerSize.value, inset.value))
    const readerRear = computed(() => rearPanelScale(readerSize.value, playerSize.value, inset.value))
    const playerPreview = computed(() => rearPanelScale(playerSize.value, readerSize.value, previewInset.value))
    const readerPreview = computed(() => rearPanelScale(readerSize.value, playerSize.value, previewInset.value))

    function configureMotion() {
        const host = shell.value
        if (!host) return
        const tokens = resolveMotionTokens(host)
        const style = getComputedStyle(host)
        // The target shift is a resolved length even when the token is a calc.
        // Measure with a CSS length rather than parsing the text of the token.
        function length(name:string) {
            const probe=document.createElement('span')
            probe.style.cssText=`position:absolute;visibility:hidden;block-size:var(${name});inline-size:0`
            host!.append(probe)
            const value=probe.getBoundingClientRect().height
            probe.remove()
            return value
        }
        const peek=length('--panel-stack-peek')
        const lift=length('--panel-stack-preview-lift')
        const values:Record<string,string>={}
        // This watch runs before Vue patches the new role. Retarget from
        // the currently painted matrix, including interrupted native transitions.
        for (const id of ['player','reader'] as const) {
            const card=id==='player'?podcastCard.value:readerCard.value
            const size=id==='player'?playerSize.value:readerSize.value
            if (!card) continue
            const current=getComputedStyle(card).transform
            const matrix=current==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(current)
            const frontCard=front.value===id
            const scale=!shared.value?1:frontCard
                ?preview.value?previewFrontScale(size,previewInset.value):1
                :id==='player'?(preview.value?playerPreview.value:playerRear.value)
                    :(preview.value?readerPreview.value:readerRear.value)
            const shift=shared.value&&frontCard?-(peek+(preview.value?lift:0)):0
            // Bound the crest against real displacement of the top and side
            // edges, not just translate, since rear cards shrink appreciably.
            const scaleDelta=Math.abs(scale-matrix.m11)
            const travel=Math.max(Math.abs(shift-matrix.m42)+scaleDelta*size.height,
                scaleDelta*size.width/2)
            const plan=surfaceRevealFrames(tokens,travel)
            const linear=`linear(${plan.progress.map(p=>Number(p.toFixed(5))).join(', ')})`
            const supportsSpring=CSS.supports('transition-timing-function',linear)
            values[`--panel-${id}-motion-duration`]=(supportsSpring?plan.duration:tokens.spatialPanel*1000)+'ms'
            values[`--panel-${id}-motion-easing`]=supportsSpring?linear:style.getPropertyValue('--motion-symmetric').trim()
        }
        stackMotion.value=values
    }

    watch([shared,front,preview,playerSize,readerSize],configureMotion,{flush:'pre'})

    const geometry = computed(() => {
        const targetIsReader = front.value === 'player'
        const targetSize = targetIsReader ? readerSize.value : playerSize.value
        const targetScale = targetIsReader
            ? (preview.value ? readerPreview.value : readerRear.value)
            : (preview.value ? playerPreview.value : playerRear.value)
        return {
            '--panel-player-rear-scale': playerRear.value,
            '--panel-reader-rear-scale': readerRear.value,
            '--panel-player-preview-scale': playerPreview.value,
            '--panel-reader-preview-scale': readerPreview.value,
            '--panel-player-front-preview-scale': previewFrontScale(playerSize.value, previewInset.value),
            '--panel-reader-front-preview-scale': previewFrontScale(readerSize.value, previewInset.value),
            '--panel-switch-width': targetSize.width * targetScale + 'px',
            '--panel-reader-width': readerSize.value.width + 'px',
            ...stackMotion.value,
        }
    })

    watch(sharedEligible, (active) => {
        if (active && !fullscreen.value) front.value = 'player'
        preview.value = false
    })
    watch(fullscreen, () => { preview.value = false })
    watch([hasPlayer, readerVisible, fullscreen], measure, {flush: 'post'})

    function reveal(event: PointerEvent) {
        if (event.pointerType === 'mouse' && matchMedia('(hover: hover) and (pointer: fine)').matches) preview.value = true
    }

    function hidePreview() {
        preview.value = false
    }

    function swap(event: MouseEvent) {
        if (!shared.value) return
        front.value = front.value === 'player' ? 'reader' : 'player'
        preview.value = false
        // Keep the switch reachable for a reverse operation. Keyboard users can
        // Tab/Shift+Tab to the now-active controls without focus entering the rear.
        if (event.detail === 0) (event.currentTarget as HTMLElement)?.focus({preventScroll: true})
    }

    let observer: ResizeObserver | undefined
    let unsubscribe: (()=>void) | undefined
    onMounted(() => {
        observer = new ResizeObserver(measure)
        for (const element of [shell.value, podcastCard.value, readerCard.value]) {
            if (element) observer.observe(element)
        }
        window.addEventListener('resize', measure, {passive: true})
        unsubscribe=subscribeMotionPreferences(configureMotion)
        measure()
    })
    onScopeDispose(() => {
        unsubscribe?.()
        observer?.disconnect()
        window.removeEventListener('resize', measure)
    })

    return {shell, podcastCard, readerCard, hasPlayer, fullscreen, readerVisible, shared, front, preview,
        playerInteractive, readerInteractive, switchLabel, geometry, reveal, hidePreview, swap}
}
