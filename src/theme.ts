const cache = new Map<string, string>()

export function token(name: string) {
  let v = cache.get(name)
  if (!v) {
    v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    cache.set(name, v)
  }
  return v
}
