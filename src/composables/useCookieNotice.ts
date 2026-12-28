import {ref} from 'vue'

export const COOKIE_NOTICE_KEY = 'megabyte-cookie-notice-v1'
const acknowledgement = 'acknowledged'

/** Notification only: no analytics or third-party cookies are enabled here. */
export function useCookieNotice() {
    const acknowledged = ref(false)
    try { acknowledged.value = localStorage.getItem(COOKIE_NOTICE_KEY) === acknowledgement }
    catch { /* Storage may be disabled; the notice remains usable for this visit. */ }
    function dismiss() {
        acknowledged.value = true
        try { localStorage.setItem(COOKIE_NOTICE_KEY, acknowledgement) }
        catch { /* Keep the in-memory acknowledgement across SPA navigation. */ }
    }
    return {acknowledged,dismiss}
}
