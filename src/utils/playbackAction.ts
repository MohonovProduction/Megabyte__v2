import type { PlaybackStatus } from '@/types/content'

const actions = {
  idle: { icon: 'play_arrow', label: 'Воспроизвести', text: 'Слушать' },
  loading: { icon: 'close', label: 'Отменить загрузку', text: 'Отменить загрузку' },
  playing: { icon: 'pause', label: 'Пауза', text: 'Пауза' },
  error: { icon: 'play_arrow', label: 'Повторить воспроизведение', text: 'Попробовать ещё раз' },
} satisfies Record<PlaybackStatus, { icon: string; label: string; text: string }>

export function playbackAction(status: PlaybackStatus, idleText?: string) {
  const action = actions[status]
  return { ...action, text: status === 'idle' ? idleText ?? action.text : action.text }
}
