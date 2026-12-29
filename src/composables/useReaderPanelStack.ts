import {computed, onMounted, onScopeDispose, ref, watch, type Ref} from 'vue'
import {usePlayerStore} from '@/stores/player'
import {useReaderPanelsStore} from '@/stores/readerPanels'
import {useReaderHotbarReveal} from '@/motion/readerReveal'
import {previewFrontScale, rearPanelScale, type PanelSize} from '@/utils/floatingPanels'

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
    const readerNeedsLift = ref(false)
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
    const raisedReader = computed(() => !hasPlayer.value && readerNeedsLift.value)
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

        // Normally the solo PDF bar is exactly centered. On narrow phones only,
        // raise it if its measured width would actually intersect the menu button.
        const menu = host.closest('.site-shell')?.querySelector<HTMLElement>('.mobile-menu-button')
        const hostBox = host.getBoundingClientRect()
        readerNeedsLift.value = Boolean(menu?.offsetWidth && readerSize.value.width &&
            hostBox.left + hostBox.width / 2 + readerSize.value.width / 2 + inset.value > menu.getBoundingClientRect().left)
    }

    const playerRear = computed(() => rearPanelScale(playerSize.value, readerSize.value, inset.value))
    const readerRear = computed(() => rearPanelScale(readerSize.value, playerSize.value, inset.value))
    const playerPreview = computed(() => rearPanelScale(playerSize.value, readerSize.value, previewInset.value))
    const readerPreview = computed(() => rearPanelScale(readerSize.value, playerSize.value, previewInset.value))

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
    onMounted(() => {
        observer = new ResizeObserver(measure)
        for (const element of [shell.value, podcastCard.value, readerCard.value]) {
            if (element) observer.observe(element)
        }
        window.addEventListener('resize', measure, {passive: true})
        measure()
    })
    onScopeDispose(() => {
        observer?.disconnect()
        window.removeEventListener('resize', measure)
    })

    return {shell, podcastCard, readerCard, hasPlayer, fullscreen, readerVisible, shared, front, preview,
        playerInteractive, readerInteractive, switchLabel, raisedReader, geometry, reveal, hidePreview, swap}
}
