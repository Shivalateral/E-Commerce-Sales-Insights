import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export type ThemeKey = 'onyx-gold' | 'emerald-vault' | 'alabaster'

interface SpatialCanvasProps {
  theme: ThemeKey
  isVoiceActive: boolean
}

const THEME_WAVE_COLORS: Record<ThemeKey, { primary: string; secondary: string; opacity: number }> = {
  'onyx-gold': { primary: '#E6B86A', secondary: '#10B981', opacity: 0.28 },
  'emerald-vault': { primary: '#00E599', secondary: '#D4A373', opacity: 0.28 },
  alabaster: { primary: '#1D4ED8', secondary: '#C59B27', opacity: 0.16 },
}

export function SpatialCanvas({ theme, isVoiceActive }: SpatialCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const voiceActiveRef = useRef(isVoiceActive)
  const materialsRef = useRef<{
    primary: THREE.MeshBasicMaterial | null
    secondary: THREE.MeshBasicMaterial | null
  }>({ primary: null, secondary: null })

  useEffect(() => {
    voiceActiveRef.current = isVoiceActive
  }, [isVoiceActive])

  useEffect(() => {
    const palette = THEME_WAVE_COLORS[theme]
    if (materialsRef.current.primary) {
      materialsRef.current.primary.color.set(palette.primary)
      materialsRef.current.primary.opacity = palette.opacity
    }
    if (materialsRef.current.secondary) {
      materialsRef.current.secondary.color.set(palette.secondary)
      materialsRef.current.secondary.opacity = palette.opacity * 0.72
    }
  }, [theme])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const isMobile = window.innerWidth < 768
    const segW1 = isMobile ? 28 : 68
    const segH1 = isMobile ? 18 : 44
    const segW2 = isMobile ? 22 : 52
    const segH2 = isMobile ? 14 : 36

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    )
    camera.position.set(0, 14, 34)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMobile })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5))
    renderer.setSize(window.innerWidth, window.innerHeight)
    container.appendChild(renderer.domElement)

    const planeGeo1 = new THREE.PlaneGeometry(110, 72, segW1, segH1)
    planeGeo1.rotateX(-Math.PI / 2.25)
    const basePos1 = Float32Array.from(planeGeo1.attributes.position.array as Float32Array)

    const palette = THEME_WAVE_COLORS[theme]
    const mat1 = new THREE.MeshBasicMaterial({
      color: palette.primary,
      wireframe: true,
      transparent: true,
      opacity: palette.opacity,
    })
    const mesh1 = new THREE.Mesh(planeGeo1, mat1)
    mesh1.position.set(0, -4, -6)
    scene.add(mesh1)

    const planeGeo2 = new THREE.PlaneGeometry(100, 64, segW2, segH2)
    planeGeo2.rotateX(-Math.PI / 2.35)
    const basePos2 = Float32Array.from(planeGeo2.attributes.position.array as Float32Array)

    const mat2 = new THREE.MeshBasicMaterial({
      color: palette.secondary,
      wireframe: true,
      transparent: true,
      opacity: palette.opacity * 0.72,
    })
    const mesh2 = new THREE.Mesh(planeGeo2, mat2)
    mesh2.position.set(0, -6.5, -10)
    scene.add(mesh2)

    materialsRef.current = { primary: mat1, secondary: mat2 }

    let mouseX = 0
    let mouseY = 0
    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMouseMove, { passive: true })

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener('resize', onResize)

    let animId = 0
    let clock = 0

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const voiceBoost = voiceActiveRef.current ? 1.65 : 1.0
      clock += 0.015 * voiceBoost

      const pos1 = planeGeo1.attributes.position as THREE.BufferAttribute
      const arr1 = pos1.array as Float32Array
      for (let i = 0; i < arr1.length; i += 3) {
        const x = basePos1[i]
        const z = basePos1[i + 2]
        const wave =
          Math.sin(x * 0.09 + clock + mouseX * 1.4) * 1.85 * voiceBoost +
          Math.cos(z * 0.11 - clock * 0.8 + mouseY * 1.2) * 1.45
        arr1[i + 1] = basePos1[i + 1] + wave
      }
      pos1.needsUpdate = true

      const pos2 = planeGeo2.attributes.position as THREE.BufferAttribute
      const arr2 = pos2.array as Float32Array
      for (let i = 0; i < arr2.length; i += 3) {
        const x = basePos2[i]
        const z = basePos2[i + 2]
        const wave =
          Math.cos(x * 0.08 - clock * 0.9 + mouseX) * 1.4 * voiceBoost +
          Math.sin(z * 0.1 + clock * 0.7) * 1.2
        arr2[i + 1] = basePos2[i + 1] + wave
      }
      pos2.needsUpdate = true

      camera.position.x += (mouseX * 4.5 - camera.position.x) * 0.03
      camera.position.y += (14 - mouseY * 2.5 - camera.position.y) * 0.03
      camera.lookAt(0, -2, -6)
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', onResize)
      planeGeo1.dispose()
      planeGeo2.dispose()
      mat1.dispose()
      mat2.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <>
      <div
        ref={mountRef}
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.8) 0.5px, transparent 0.5px)',
          backgroundSize: '3px 3px',
        }}
      />
    </>
  )
}
