export type PaperType = 'newspaper' | 'newton'

export const paperRoot = '/paper-materials'

export function paperType(value: unknown): PaperType | undefined {
    return value === 'newspaper' || value === 'newton' ? value : undefined
}

export function paperCatalogPath(type: PaperType = 'newspaper') {
    return paperRoot + (type === 'newton' ? '/newtone' : '/newspaper')
}

export function paperIssuePath(type: PaperType, id: string | number) {
    return paperCatalogPath(type) + '/' + encodeURIComponent(String(id))
}

// The current production archive uses ?tab=newtone or ?tab=newspaper.
// The unpublished v2 ?type parameter is not a production contract.
export function legacyPaperType(tab: unknown): PaperType {
    return tab === 'newtone' ? 'newton' : 'newspaper'
}
