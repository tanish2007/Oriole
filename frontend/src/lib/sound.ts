// Holds the browser's audio system so we only create it once.
let ctx: AudioContext | null = null;

// Gets the audio system, creating it the first time.
// Returns null if the browser has no audio.
function getContext(): AudioContext | null {
  try {
    return (ctx ??= new AudioContext());
  } catch {
    return null;
  }
}

// Call this at the start of the Complete click so the browser allows sound later.
export function primeSound() {
  const audio = getContext();
  if (audio?.state === "suspended") void audio.resume();
}

// Plays a short two-note "ding".
export function playChoreComplete() {
  const audio = getContext();
  if (!audio) return; // No audio available, so do nothing.

  try {
    // Wake up the audio system if the browser paused it.
    if (audio.state === "suspended") void audio.resume();

    const start = audio.currentTime;

    // Two notes: a lower one, then a higher one right after.
    [660, 880].forEach((freq, i) => {
      // A tone, and a volume control for it.
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;

      // Fade in quickly, then fade out so it sounds like a soft ding.
      const t = start + i * 0.12;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

      // Connect the tone to the volume control, then to the speakers.
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  } catch {
    // If the sound fails, ignore it. The chore is still completed.
  }
}