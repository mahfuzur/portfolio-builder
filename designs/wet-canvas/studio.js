import { createStudio } from './engine'

// Every painting on the walls shares one off-screen WebGL context.
let shared
let users = 0

export function openStudio() {
  users++
  if (shared === undefined || shared?.gl.isContextLost()) shared = createStudio(document.createElement('canvas'))
  return shared
}

export function closeStudio() {
  users--
  setTimeout(() => {
    if (users > 0 || !shared) return
    shared.destroy()
    shared = undefined
  }, 500)
}

export function renderTo(studio, surface, w, h, options) {
  const c = studio.canvas
  if (c.width < w || c.height < h) {
    c.width = Math.max(c.width, w)
    c.height = Math.max(c.height, h)
  }
  surface.show(w, h, options)
  // WebGL draws from the bottom left corner
  return [c, 0, c.height - h, w, h]
}

export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
