export function milliseconds(token: string) {
  const value = Number.parseFloat(token)
  return token.trim().endsWith('ms') ? value : value * 1000
}
