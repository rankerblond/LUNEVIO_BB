import chair from './assets/chair.jpg'
import desk from './assets/desk.jpg'
import drawer from './assets/drawer.jpg'

export const demoPhotos = { chair, desk, drawer }

// Hashes identify the original bundled files chosen from the phone gallery.
const originals = new Map([
  ['d22d91e0f9f3dc94839847e80c859c93618fd09971811aa7b6a416f6550d877c', 'chair'],
  ['3cf8bc2fbb4d4f34f700db79d5e4ee1c5f92cbfcb602705762bcb83d4271bcf6', 'desk'],
  ['e5154f989e98336b78bcc775e722abf36e95379bf752b8c97c6af40d0c6fe6a3', 'drawer'],
])

export async function matchDemoPhoto(file) {
  if (!globalThis.crypto?.subtle) return ''
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  return originals.get(hash) || ''
}
