/** Whether scroll motion may run: never when the visitor has asked for reduced motion. */
export function motionAllowed(matchMedia: (query: string) => { matches: boolean }): boolean {
  return !matchMedia('(prefers-reduced-motion: reduce)').matches
}
