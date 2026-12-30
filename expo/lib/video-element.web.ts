/** Quick view: the browser's video element can fail before the player is listening, so its own error is read too. */
export function videoElementFailed(): boolean {
  return document.querySelector("video")?.error != null;
}
