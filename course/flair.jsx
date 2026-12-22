import { useEffect, useRef, useState } from 'react'
import { extras } from './progress'

// Motion rules for the whole site. Only opacity and transform move, nothing loops while
// someone reads, and one switch turns it all off.
const query = matchMedia('(prefers-reduced-motion: reduce)')
export const calm = () => query.matches || extras.comfort.calm
export function useCalm() {
  const [, tick] = useState(0)
  useEffect(() => {
    const update = () => tick((n) => n + 1)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return calm()
}
export const showCalm = () => {
  document.documentElement.toggleAttribute('data-calm', extras.comfort.calm)
  document.documentElement.toggleAttribute('data-noscore', !extras.comfort.score)
}

// A short burst from the thing that was just finished.
const colors = ['#b6a0ff', '#70dcc1', '#ffca79', '#7fd2ff', '#ffa99d']
export function celebrate(el, size = 22) {
  if (calm() || !el) return
  const box = el.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'burst'
  layer.setAttribute('aria-hidden', 'true')
  layer.style.left = Math.min(innerWidth - 20, Math.max(20, box.left + Math.min(box.width / 2, 180))) + 'px'
  layer.style.top = Math.min(innerHeight - 60, Math.max(60, box.top + 24)) + 'px'
  for (let i = 0; i < size; i++) {
    const bit = document.createElement('i')
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.6
    const reach = 60 + Math.random() * 110
    bit.style.cssText =
      `--x:${(Math.cos(angle) * reach).toFixed(0)}px;--y:${(Math.sin(angle) * reach).toFixed(0)}px;` +
      `--r:${(Math.random() * 540 - 270).toFixed(0)}deg;background:${colors[i % 5]};animation-delay:${(Math.random() * 60).toFixed(0)}ms`
    layer.append(bit)
  }
  document.body.append(layer)
  setTimeout(() => layer.remove(), 1300)
}

// Numbers that count up when they change.
export function Count({ value }) {
  const [shown, set] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = from.current
    from.current = value
    if (calm() || start === value) return set(value)
    const t0 = performance.now()
    let id = requestAnimationFrame(function step(t) {
      const p = Math.min(1, Math.max(0, (t - t0) / 500))
      set(Math.round(start + (value - start) * (1 - (1 - p) ** 3)))
      if (p < 1) id = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(id)
  }, [value])
  return shown.toLocaleString()
}

// Small sounds made in the browser. Off until someone turns them on.
let audio
export function tone(kind) {
  if (!extras.comfort.sound) return
  try {
    audio ||= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const notes = {
      good: [
        [660, 0],
        [990, 0.07],
      ],
      bad: [
        [190, 0],
        [140, 0.09],
      ],
      shot: [[880, 0]],
      hit: [[120, 0]],
      win: [
        [523, 0],
        [659, 0.1],
        [784, 0.2],
        [1047, 0.3],
      ],
      tick: [[420, 0]],
    }[kind]
    for (const [pitch, wait] of notes) {
      const t = audio.currentTime + wait
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.type = kind === 'bad' || kind === 'hit' ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(pitch, t)
      if (kind === 'shot') osc.frequency.exponentialRampToValueAtTime(260, t + 0.12)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(kind === 'shot' || kind === 'tick' ? 0.035 : 0.07, t + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + 0.22)
    }
  } catch {}
}
