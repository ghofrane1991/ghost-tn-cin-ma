/** On a phone the player reports every failure itself; only the browser's video element needs asking. */
export function videoElementFailed(): boolean {
  return false;
}
