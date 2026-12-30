let context: AudioContext | null = null;

/** Two short soft notes, made here so there is no sound file to load. Silent where the browser does not allow it yet. */
export async function chime(): Promise<void> {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') await context.resume();
    const start = context.currentTime;
    for (const [i, frequency] of [784, 1047].entries()) {
      const at = start + i * 0.16;
      const note = context.createOscillator();
      const volume = context.createGain();
      note.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
      note.connect(volume).connect(context.destination);
      note.start(at);
      note.stop(at + 0.5);
    }
  } catch {
    // Without sound the notice still shows.
  }
}
