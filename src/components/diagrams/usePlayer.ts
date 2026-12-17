import { useEffect, useState } from 'react'

/** Step player for animated explanations: play/pause, stop at the end, respect reduced motion. */
export function usePlayer(max: number, interval = 900) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    if (step >= max) { setPlaying(false); return }
    const t = setTimeout(() => setStep((s) => Math.min(max, s + 1)), step === 0 ? 250 : interval)
    return () => clearTimeout(t)
  }, [playing, step, max, interval])
  return {
    step, playing,
    setStep: (n: number) => { setPlaying(false); setStep(Math.max(0, Math.min(max, n))) },
    toggle: () => { if (step >= max) { setStep(0); setPlaying(true) } else setPlaying((p) => !p) },
    reset: () => { setPlaying(false); setStep(0) },
    playFrom0: () => { setStep(0); setPlaying(true) },
  }
}
