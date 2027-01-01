// Two-note chime for a completed payment, synthesised so there's no audio file to load.

const NOTES = [
  { hz: 784, at: 0 }, // G5
  { hz: 1175, at: 0.13 }, // D6
];
/** How long a blocked chime may still play on the shopper's first tap; later it would just be odd. */
const GRACE_MS = 6000;

/**
 * Plays the chime, then calls `onPlayed`. The shopper arrives straight from ICICI's page, and
 * browsers often block sound until the page is touched, so it may play on the first tap, or not at
 * all. Returns a cleanup.
 */
export function playSuccessSound(onPlayed: () => void): () => void {
  if (typeof AudioContext === "undefined") return () => {};
  const audio = new AudioContext();
  let played = false;

  const play = () => {
    if (played || audio.state !== "running") return;
    played = true;
    stopWaiting();
    for (const { hz, at } of NOTES) {
      const start = audio.currentTime + at;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = hz;
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(0.18, start + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.6);
    }
    onPlayed();
  };

  const unlock = () => void audio.resume().then(play, () => {});
  const timer = setTimeout(() => stopWaiting(), GRACE_MS);
  function stopWaiting() {
    clearTimeout(timer);
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  }

  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  unlock();

  return () => {
    stopWaiting();
    void audio.close();
  };
}
