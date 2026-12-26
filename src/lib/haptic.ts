/** A short tick under the finger. iPhones don't offer this to web pages, so there it does nothing. */
export const haptic = (milliseconds = 10): void => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate?.(milliseconds);
};
