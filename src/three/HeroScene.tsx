import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

import type { Hotspot } from '../app/landing/hotspots'

export interface OrbitState {
  yaw: number
  pitch: number
  dragging: boolean
  lastInteraction: number
}

interface HeroSceneProps {
  activeStage: string
  hotspots: Hotspot[]
  hotspotRefs: RefObject<Record<string, HTMLButtonElement | null>>
  orbitRef: RefObject<OrbitState>
  reduced: boolean
}

type Vec3 = [number, number, number]

/* ------------------------------------------------------------------ */
/* Procedural textures                                                 */
/* ------------------------------------------------------------------ */

function makeBlueprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 560
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height

  ctx.fillStyle = '#0B1730'
  ctx.fillRect(0, 0, w, h)

  // Fine and major grid
  ctx.lineWidth = 1
  for (let x = 0; x <= w; x += 24) {
    ctx.strokeStyle = x % 96 === 0 ? 'rgba(120, 170, 255, 0.16)' : 'rgba(120, 170, 255, 0.06)'
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let y = 0; y <= h; y += 24) {
    ctx.strokeStyle = y % 96 === 0 ? 'rgba(120, 170, 255, 0.16)' : 'rgba(120, 170, 255, 0.06)'
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(190, 220, 255, 0.75)'
  ctx.lineWidth = 2
  ctx.strokeRect(22, 22, w - 44, h - 44)

  // Outer walls
  ctx.strokeStyle = '#CFE4FF'
  ctx.lineWidth = 7
  ctx.strokeRect(80, 92, 440, 310)

  // Internal wall + extension
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(300, 92)
  ctx.lineTo(300, 248)
  ctx.lineTo(80, 248)
  ctx.stroke()
  ctx.strokeRect(520, 180, 156, 222)

  // Opening between kitchen and extension
  ctx.strokeStyle = '#0B1730'
  ctx.lineWidth = 13
  ctx.beginPath()
  ctx.moveTo(520, 300)
  ctx.lineTo(520, 392)
  ctx.stroke()
  ctx.strokeStyle = '#CFE4FF'
  ctx.lineWidth = 3
  for (let y = 288; y <= 402; y += 19) {
    ctx.beginPath()
    ctx.moveTo(509, y)
    ctx.lineTo(531, y)
    ctx.stroke()
  }

  // Kitchen island
  ctx.fillStyle = 'rgba(77, 139, 255, 0.28)'
  ctx.strokeStyle = '#7FB2FF'
  ctx.lineWidth = 3
  ctx.fillRect(152, 292, 230, 62)
  ctx.strokeRect(152, 292, 230, 62)

  // Counter run
  ctx.strokeStyle = 'rgba(207, 228, 255, 0.7)'
  ctx.lineWidth = 3
  ctx.strokeRect(104, 116, 172, 44)
  ctx.strokeRect(104, 116, 44, 116)
  ctx.strokeRect(560, 214, 74, 152)

  // Sink + hob
  ctx.strokeRect(188, 124, 70, 28)
  ctx.beginPath()
  ctx.arc(128, 142, 15, 0, Math.PI * 2)
  ctx.stroke()

  // Door swing
  ctx.strokeStyle = 'rgba(207, 228, 255, 0.5)'
  ctx.setLineDash([5, 5])
  ctx.beginPath()
  ctx.moveTo(487, 92)
  ctx.lineTo(487, 42)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(440, 92, 47, -Math.PI / 2, 0)
  ctx.stroke()
  ctx.setLineDash([])

  // Dimension lines
  ctx.strokeStyle = '#7FB2FF'
  ctx.lineWidth = 2
  const dim = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x1 - 7, y1 + 7)
    ctx.lineTo(x1 + 7, y1 - 7)
    ctx.moveTo(x2 - 7, y2 + 7)
    ctx.lineTo(x2 + 7, y2 - 7)
    ctx.stroke()
  }
  dim(80, 438, 520, 438)
  dim(80, 470, 520, 470)
  dim(706, 180, 706, 402)
  dim(748, 92, 748, 402)

  // Labels
  ctx.fillStyle = '#DCEBFF'
  ctx.font = '600 24px "Instrument Sans", sans-serif'
  ctx.fillText('KITCHEN', 188, 204)
  ctx.font = '500 17px "Instrument Sans", sans-serif'
  ctx.fillStyle = 'rgba(207, 228, 255, 0.72)'
  ctx.fillText('5.6 x 4.2 m', 188, 228)
  ctx.fillText('EXTENSION', 545, 152)
  ctx.fillText('ISLAND', 244, 328)
  ctx.fillText('4.80 m', 250, 432)
  ctx.fillText('1.40 m', 656, 296)
  ctx.save()
  ctx.translate(742, 300)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText('3.20 m', 0, 0)
  ctx.restore()

  // North arrow
  ctx.strokeStyle = '#7FB2FF'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(668, 84, 26, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(668, 100)
  ctx.lineTo(668, 66)
  ctx.lineTo(658, 80)
  ctx.moveTo(668, 66)
  ctx.lineTo(678, 80)
  ctx.stroke()
  ctx.fillStyle = '#7FB2FF'
  ctx.font = '600 16px "Instrument Sans", sans-serif'
  ctx.fillText('N', 698, 90)

  // Title block
  ctx.strokeStyle = 'rgba(190, 220, 255, 0.5)'
  ctx.lineWidth = 2
  ctx.strokeRect(520, 444, 226, 82)
  ctx.fillStyle = '#DCEBFF'
  ctx.font = '600 15px "Instrument Sans", sans-serif'
  ctx.fillText('WHITFIELD / REAR EXTENSION', 534, 468)
  ctx.fillStyle = 'rgba(207, 228, 255, 0.66)'
  ctx.font = '500 13px "Instrument Sans", sans-serif'
  ctx.fillText('GROUND FLOOR · PROPOSED', 534, 490)
  ctx.fillText('DWG 04 · REV C · 1:50', 534, 510)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function makeSitePlanTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 480
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#0D1628'
  ctx.fillRect(0, 0, 640, 480)

  ctx.lineWidth = 1
  for (let x = 0; x <= 640; x += 32) {
    ctx.strokeStyle = 'rgba(130, 180, 255, 0.08)'
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 480)
    ctx.stroke()
  }
  for (let y = 0; y <= 480; y += 32) {
    ctx.strokeStyle = 'rgba(130, 180, 255, 0.08)'
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(640, y)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(190, 220, 255, 0.55)'
  ctx.lineWidth = 2
  ctx.setLineDash([10, 8])
  ctx.strokeRect(46, 44, 548, 392)
  ctx.setLineDash([])

  // Building footprint
  ctx.fillStyle = 'rgba(77, 139, 255, 0.2)'
  ctx.strokeStyle = '#BBD8FF'
  ctx.lineWidth = 4
  ctx.fillRect(150, 160, 250, 132)
  ctx.strokeRect(150, 160, 250, 132)
  ctx.fillStyle = 'rgba(77, 139, 255, 0.38)'
  ctx.fillRect(400, 190, 88, 102)
  ctx.strokeRect(400, 190, 88, 102)

  // Garden + pool
  ctx.strokeStyle = '#7FB2FF'
  ctx.lineWidth = 3
  ctx.strokeRect(214, 322, 140, 54)
  ctx.strokeStyle = 'rgba(190, 220, 255, 0.6)'
  ctx.beginPath()
  ctx.moveTo(90, 360)
  ctx.bezierCurveTo(140, 300, 110, 250, 160, 210)
  ctx.stroke()

  // Trees
  ctx.strokeStyle = '#7FB2FF'
  ctx.lineWidth = 2
  for (const [x, y, r] of [
    [100, 120, 26],
    [530, 110, 32],
    [548, 350, 22],
  ]) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.fillStyle = '#DCEBFF'
  ctx.font = '600 22px "Instrument Sans", sans-serif'
  ctx.fillText('SITE PLAN · 18 RALEIGH ROAD', 58, 86)
  ctx.fillStyle = 'rgba(207, 228, 255, 0.7)'
  ctx.font = '500 15px "Instrument Sans", sans-serif'
  ctx.fillText('REAR GARDEN · SOUTH-WEST', 214, 408)
  ctx.fillText('EXISTING', 232, 230)
  ctx.fillText('NEW', 420, 246)
  ctx.fillStyle = '#7FB2FF'
  ctx.fillText('SCALE 1:100', 494, 64)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function makeQuoteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 560
  canvas.height = 720
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#EFE9DD'
  ctx.fillRect(0, 0, 560, 720)

  // Letterhead
  ctx.fillStyle = '#14171C'
  ctx.fillRect(0, 0, 560, 12)
  ctx.fillStyle = '#14171C'
  ctx.font = '700 30px Archivo, sans-serif'
  ctx.fillText('Quotation', 42, 78)
  ctx.fillStyle = '#4D8BFF'
  ctx.font = '600 18px "Instrument Sans", sans-serif'
  ctx.fillText('Q-1048', 430, 76)

  ctx.strokeStyle = 'rgba(20, 23, 28, 0.2)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(42, 100)
  ctx.lineTo(518, 100)
  ctx.stroke()

  ctx.fillStyle = '#5C616A'
  ctx.font = '500 15px "Instrument Sans", sans-serif'
  ctx.fillText('PREPARED FOR', 42, 138)
  ctx.fillText('PROJECT', 300, 138)
  ctx.fillStyle = '#14171C'
  ctx.font = '600 18px "Instrument Sans", sans-serif'
  ctx.fillText('Emma Whitfield', 42, 164)
  ctx.fillText('Kitchen & rear', 300, 162)
  ctx.fillText('extension', 300, 184)
  ctx.fillStyle = '#5C616A'
  ctx.font = '500 15px "Instrument Sans", sans-serif'
  ctx.fillText('18 Raleigh Avenue, Toronto', 42, 186)
  ctx.fillText('Sent 10 Dec · Valid to 24 Dec', 300, 212)

  ctx.fillStyle = '#14171C'
  ctx.font = '700 60px Archivo, sans-serif'
  ctx.fillText('$42,500', 42, 306)
  ctx.fillStyle = '#5C616A'
  ctx.font = '500 15px "Instrument Sans", sans-serif'
  ctx.fillText('TOTAL INCLUDING HST', 44, 332)

  ctx.strokeStyle = 'rgba(20, 23, 28, 0.16)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(42, 360)
  ctx.lineTo(518, 360)
  ctx.stroke()

  const rows = [
    ['Structure & glazing', '$14,200'],
    ['Kitchen supply & install', '$18,600'],
    ['Finishes & drywall repair', '$9,700'],
  ]
  rows.forEach(([label, value], index) => {
    const y = 398 + index * 44
    ctx.fillStyle = '#1F2329'
    ctx.font = '500 18px "Instrument Sans", sans-serif'
    ctx.fillText(label, 42, y)
    ctx.fillStyle = '#14171C'
    ctx.font = '600 18px "Instrument Sans", sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(value, 518, y)
    ctx.textAlign = 'left'
    ctx.strokeStyle = 'rgba(20, 23, 28, 0.1)'
    ctx.beginPath()
    ctx.moveTo(42, y + 14)
    ctx.lineTo(518, y + 14)
    ctx.stroke()
  })

  // Status stamp
  ctx.save()
  ctx.translate(496, 632)
  ctx.rotate(-0.13)
  ctx.strokeStyle = '#2D66E8'
  ctx.lineWidth = 3
  ctx.strokeRect(-122, -30, 190, 56)
  ctx.fillStyle = '#2D66E8'
  ctx.font = '700 22px "Instrument Sans", sans-serif'
  ctx.fillText('FOLLOW-UP SENT', -106, 8)
  ctx.restore()

  ctx.fillStyle = 'rgba(20, 23, 28, 0.42)'
  ctx.font = '500 13px "Instrument Sans", sans-serif'
  ctx.fillText('RecoverAI Renovations · demo quotation document', 42, 688)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/* ------------------------------------------------------------------ */
/* Studio environment                                                  */
/* ------------------------------------------------------------------ */

function StudioEnvironment() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const target = pmrem.fromScene(room, 0.04)
    scene.environment = target.texture
    scene.environmentIntensity = 0.42
    return () => {
      scene.environment = null
      target.dispose()
      pmrem.dispose()
      ;(room as unknown as { dispose?: () => void }).dispose?.()
    }
  }, [gl, scene])

  return null
}

/* ------------------------------------------------------------------ */
/* Reusable meshes                                                     */
/* ------------------------------------------------------------------ */

interface MeshKit {
  box: THREE.BoxGeometry
  ico: THREE.IcosahedronGeometry
  trunk: THREE.CylinderGeometry
  disc: THREE.CircleGeometry
  materials: ReturnType<typeof createMaterials>
}

function createMaterials() {
  const standard = (parameters: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(parameters)
  return {
    plaster: standard({ color: '#D2C9BA', roughness: 0.86 }),
    plasterLight: standard({ color: '#E2DACD', roughness: 0.88 }),
    concrete: standard({ color: '#8D8982', roughness: 0.9 }),
    concreteLight: standard({ color: '#B9B3A8', roughness: 0.9 }),
    charcoal: standard({ color: '#23262D', roughness: 0.72 }),
    darkWood: standard({ color: '#26282C', roughness: 0.82 }),
    woodSlat: standard({ color: '#34363A', roughness: 0.76 }),
    oak: standard({ color: '#9C6E47', roughness: 0.66 }),
    roof: standard({ color: '#1D2128', roughness: 0.42, metalness: 0.55 }),
    roofSeam: standard({ color: '#343A45', roughness: 0.38, metalness: 0.6 }),
    frame: standard({ color: '#121418', roughness: 0.45, metalness: 0.25 }),
    glow: standard({ color: '#FFC978', emissive: '#FF9A3D', emissiveIntensity: 1.55, roughness: 0.65 }),
    glowSoft: standard({ color: '#FFE2B8', emissive: '#FFBE77', emissiveIntensity: 1.0, roughness: 0.7 }),
    water: standard({ color: '#1E7DA8', emissive: '#0E4F80', emissiveIntensity: 0.35, roughness: 0.1, metalness: 0.3 }),
    waterGlint: standard({ color: '#B7E4FF', emissive: '#7FC8FF', emissiveIntensity: 0.7, roughness: 0.15 }),
    foliage: standard({ color: '#2F4438', roughness: 0.92, flatShading: true }),
    foliageLight: standard({ color: '#415949', roughness: 0.92, flatShading: true }),
    brass: standard({ color: '#C0A16B', roughness: 0.3, metalness: 0.85 }),
    stone: standard({ color: '#75726D', roughness: 0.9 }),
    glass: standard({ color: '#91BCE2', roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.32 }),
  }
}

function Box({
  p,
  s,
  m,
  r,
  kit,
  cast = true,
  receive = true,
}: {
  p: Vec3
  s: Vec3
  m: THREE.Material
  r?: Vec3
  kit: MeshKit
  cast?: boolean
  receive?: boolean
}) {
  return <mesh geometry={kit.box} material={m} position={p} rotation={r} scale={s} castShadow={cast} receiveShadow={receive} />
}

function Tree({
  kit,
  position,
  scale = 1,
}: {
  kit: MeshKit
  position: Vec3
  scale?: number
}) {
  const { materials: m } = kit
  return (
    <group position={position} scale={scale}>
      <mesh geometry={kit.trunk} material={m.oak} position={[0, 0.72, 0]} castShadow receiveShadow />
      <mesh geometry={kit.ico} material={m.foliage} position={[0.06, 1.72, 0]} scale={[0.58, 0.62, 0.56]} castShadow receiveShadow />
      <mesh geometry={kit.ico} material={m.foliageLight} position={[-0.26, 1.55, 0.2]} scale={[0.38, 0.4, 0.36]} castShadow receiveShadow />
      <mesh geometry={kit.ico} material={m.foliage} position={[0.3, 1.98, -0.12]} scale={[0.34, 0.36, 0.32]} castShadow receiveShadow />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Floating props                                                      */
/* ------------------------------------------------------------------ */

function FloatingSheet({
  texture,
  position,
  rotation,
  size,
  phase,
  reduced,
  kind,
}: {
  texture: THREE.CanvasTexture
  position: Vec3
  rotation: Vec3
  size: [number, number]
  phase: number
  reduced: boolean
  kind: 'blueprint' | 'quote'
}) {
  const ref = useRef<THREE.Group>(null)
  const [width, height] = size

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    if (reduced) {
      ref.current.position.y = position[1]
      ref.current.rotation.z = rotation[2]
      ref.current.rotation.y = rotation[1]
      return
    }
    ref.current.position.y = position[1] + Math.sin(t * 0.52 + phase) * 0.11
    ref.current.rotation.z = rotation[2] + Math.sin(t * 0.36 + phase * 1.3) * 0.035
    ref.current.rotation.y = rotation[1] + Math.sin(t * 0.28 + phase) * 0.07
  })

  if (kind === 'quote') {
    return (
      <group ref={ref} position={position} rotation={rotation}>
        <mesh castShadow>
          <boxGeometry args={[width, height, 0.03]} />
          <meshStandardMaterial color="#CFC7B9" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[width - 0.025, height - 0.025]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
    )
  }

  return (
    <group ref={ref} position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[width + 0.03, height + 0.03, 0.025]} />
        <meshStandardMaterial color="#17263F" roughness={0.55} metalness={0.15} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {/* Corner registration marks make the sheet read as a drafting print. */}
      {[
        [-width / 2 - 0.08, height / 2 + 0.05],
        [width / 2 + 0.05, height / 2 + 0.05],
        [-width / 2 - 0.08, -height / 2 - 0.05],
        [width / 2 + 0.05, -height / 2 - 0.05],
      ].map(([x, y], index) => (
        <mesh key={index} position={[x, y, 0]}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshBasicMaterial color="#6FA5FF" toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* The house                                                           */
/* ------------------------------------------------------------------ */

function HouseModel({
  kit,
  hotspots,
  activeStage,
  reduced,
}: {
  kit: MeshKit
  hotspots: Hotspot[]
  activeStage: string
  reduced: boolean
}) {
  const m = kit.materials
  const gable = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-2.0, 0)
    shape.lineTo(2.0, 0)
    shape.lineTo(0, 1.18)
    shape.closePath()
    return new THREE.ShapeGeometry(shape)
  }, [])

  useEffect(() => () => gable.dispose(), [gable])

  const seamZ = [-1.6, -1.05, -0.5, 0.05, 0.6, 1.15, 1.7]
  const slatX = [2.22, 2.36, 2.5, 2.64, 2.78, 2.92, 3.06, 3.2]
  const pergolaX = [1.68, 1.92, 2.16, 2.4, 2.64, 2.88, 3.12, 3.36]
  const slope = Math.atan(1.18 / 2.0)

  return (
    <group>
      {/* Plinth and shadow reveal */}
      <Box kit={kit} p={[0, 0.02, 0.35]} s={[9.42, 0.04, 6.62]} m={m.frame} />
      <Box kit={kit} p={[0, 0.14, 0.35]} s={[9.3, 0.28, 6.5]} m={m.concrete} />

      {/* Main gable volume */}
      <Box kit={kit} p={[-1.8, 1.54, 0.05]} s={[4.0, 2.52, 3.1]} m={m.plaster} />
      <Box kit={kit} p={[-1.8, 0.4, 1.64]} s={[4.0, 0.24, 0.08]} m={m.charcoal} />

      {/* Gable walls */}
      <mesh geometry={gable} material={m.plaster} position={[-1.8, 2.8, 1.6]} castShadow receiveShadow />
      <mesh geometry={gable} material={m.plaster} position={[-1.8, 2.8, -1.5]} rotation={[0, Math.PI, 0]} castShadow receiveShadow />

      {/* Roof slabs */}
      <Box kit={kit} p={[-0.8, 3.39, 0.05]} s={[2.66, 0.12, 3.74]} r={[0, 0, -slope]} m={m.roof} />
      <Box kit={kit} p={[-2.8, 3.39, 0.05]} s={[2.66, 0.12, 3.74]} r={[0, 0, slope]} m={m.roof} />
      <Box kit={kit} p={[-1.8, 4.08, 0.05]} s={[0.34, 0.08, 3.8]} m={m.roofSeam} />
      {seamZ.map((z) => (
        <group key={z}>
          <Box kit={kit} p={[-0.8 + 0.039, 3.39 + 0.068, z]} s={[2.62, 0.022, 0.032]} r={[0, 0, -slope]} m={m.roofSeam} cast={false} />
          <Box kit={kit} p={[-2.8 - 0.039, 3.39 + 0.068, z]} s={[2.62, 0.022, 0.032]} r={[0, 0, slope]} m={m.roofSeam} cast={false} />
        </group>
      ))}

      {/* Round gable window */}
      <mesh position={[-1.8, 3.44, 1.625]} material={m.frame} castShadow>
        <torusGeometry args={[0.255, 0.055, 10, 30]} />
      </mesh>
      <mesh position={[-1.8, 3.44, 1.618]}>
        <circleGeometry args={[0.215, 28]} />
        <meshStandardMaterial color="#FFD694" emissive="#FF9F44" emissiveIntensity={1.7} roughness={0.6} />
      </mesh>
      <Box kit={kit} p={[-1.8, 3.44, 1.635]} s={[0.035, 0.43, 0.035]} m={m.frame} cast={false} />
      <Box kit={kit} p={[-1.8, 3.44, 1.635]} s={[0.43, 0.035, 0.035]} m={m.frame} cast={false} />

      {/* Chimney */}
      <Box kit={kit} p={[-2.7, 3.62, -1.05]} s={[0.48, 1.56, 0.5]} m={m.plaster} />
      <Box kit={kit} p={[-2.7, 4.43, -1.05]} s={[0.6, 0.09, 0.62]} m={m.roof} />
      <Box kit={kit} p={[-2.7, 4.5, -1.05]} s={[0.3, 0.08, 0.32]} m={m.charcoal} />

      {/* Front sliders */}
      <Box kit={kit} p={[-0.95, 1.63, 1.615]} s={[1.86, 1.92, 0.07]} m={m.frame} />
      <Box kit={kit} p={[-0.95, 1.63, 1.655]} s={[1.72, 1.78, 0.03]} m={m.glow} cast={false} />
      {[-1.38, -0.95, -0.52].map((x) => (
        <Box key={x} kit={kit} p={[x, 1.63, 1.685]} s={[0.045, 1.82, 0.05]} m={m.frame} cast={false} />
      ))}
      <Box kit={kit} p={[-0.95, 2.55, 1.68]} s={[1.84, 0.05, 0.05]} m={m.frame} cast={false} />
      <Box kit={kit} p={[-0.95, 0.71, 1.68]} s={[1.84, 0.05, 0.05]} m={m.frame} cast={false} />

      {/* Front door */}
      <Box kit={kit} p={[-2.98, 1.56, 1.615]} s={[0.92, 2.08, 0.08]} m={m.frame} />
      <Box kit={kit} p={[-2.98, 1.56, 1.645]} s={[0.82, 1.96, 0.05]} m={m.oak} />
      <Box kit={kit} p={[-2.68, 1.56, 1.672]} s={[0.1, 1.42, 0.02]} m={m.glowSoft} cast={false} />
      <Box kit={kit} p={[-3.16, 1.6, 1.69]} s={[0.035, 0.46, 0.05]} m={m.brass} cast={false} />

      {/* Porch canopy and posts */}
      <Box kit={kit} p={[-2.98, 2.46, 2.18]} s={[1.96, 0.11, 1.18]} m={m.charcoal} />
      <Box kit={kit} p={[-2.98, 2.39, 2.36]} s={[1.46, 0.025, 0.05]} m={m.glowSoft} cast={false} />
      <Box kit={kit} p={[-3.84, 1.33, 2.64]} s={[0.085, 2.1, 0.085]} m={m.frame} />
      <Box kit={kit} p={[-2.12, 1.33, 2.64]} s={[0.085, 2.1, 0.085]} m={m.frame} />

      {/* Entrance steps */}
      <Box kit={kit} p={[-2.98, 0.26, 2.86]} s={[1.72, 0.15, 0.34]} m={m.concreteLight} />
      <Box kit={kit} p={[-2.98, 0.19, 3.12]} s={[1.86, 0.14, 0.34]} m={m.concreteLight} />
      <Box kit={kit} p={[-2.98, 0.12, 3.38]} s={[2.0, 0.13, 0.34]} m={m.concreteLight} />

      {/* Single-storey timber wing */}
      <Box kit={kit} p={[1.75, 1.16, 0.15]} s={[3.1, 1.76, 2.9]} m={m.darkWood} />
      {slatX.map((x) => (
        <Box key={x} kit={kit} p={[x, 1.16, 1.63]} s={[0.042, 1.68, 0.035]} m={m.woodSlat} cast={false} />
      ))}
      <Box kit={kit} p={[1.16, 1.2, 1.635]} s={[1.8, 1.52, 0.07]} m={m.frame} />
      <Box kit={kit} p={[1.16, 1.2, 1.675]} s={[1.66, 1.38, 0.03]} m={m.glow} cast={false} />
      {[0.74, 1.16, 1.58].map((x) => (
        <Box key={x} kit={kit} p={[x, 1.2, 1.705]} s={[0.045, 1.44, 0.05]} m={m.frame} cast={false} />
      ))}
      <Box kit={kit} p={[1.16, 1.92, 1.7]} s={[1.78, 0.05, 0.05]} m={m.frame} cast={false} />

      {/* Wing flat roof */}
      <Box kit={kit} p={[1.8, 2.12, 0.15]} s={[3.58, 0.12, 3.32]} m={m.roof} />

      {/* Upper storey */}
      <Box kit={kit} p={[1.15, 3.14, 0.05]} s={[1.8, 2.0, 2.4]} m={m.plasterLight} />
      <Box kit={kit} p={[1.15, 4.2, 0.05]} s={[2.06, 0.12, 2.66]} m={m.roof} />
      <Box kit={kit} p={[1.2, 3.2, 1.265]} s={[1.44, 1.24, 0.07]} m={m.frame} />
      <Box kit={kit} p={[1.2, 3.2, 1.305]} s={[1.3, 1.1, 0.03]} m={m.glow} cast={false} />
      <Box kit={kit} p={[1.2, 3.2, 1.335]} s={[0.045, 1.18, 0.05]} m={m.frame} cast={false} />
      <Box kit={kit} p={[1.2, 3.2, 1.33]} s={[1.4, 0.045, 0.05]} m={m.frame} cast={false} />
      {/* Dark vertical fins on the upper gable-facing corner */}
      {[0.5, 0.62, 0.74].map((x) => (
        <Box key={x} kit={kit} p={[x, 3.14, 1.27]} s={[0.055, 1.94, 0.07]} m={m.woodSlat} cast={false} />
      ))}

      {/* Pergola */}
      {[
        [1.55, 2.97],
        [3.45, 2.97],
      ].map(([x, z]) => (
        <Box key={x} kit={kit} p={[x, 1.26, z]} s={[0.1, 1.96, 0.1]} m={m.oak} />
      ))}
      <Box kit={kit} p={[1.55, 2.29, 2.37]} s={[0.08, 0.12, 1.42]} m={m.oak} />
      <Box kit={kit} p={[3.45, 2.29, 2.37]} s={[0.08, 0.12, 1.42]} m={m.oak} />
      <Box kit={kit} p={[2.5, 2.29, 3.06]} s={[2.02, 0.12, 0.08]} m={m.oak} />
      {pergolaX.map((x) => (
        <Box key={x} kit={kit} p={[x, 2.38, 2.38]} s={[0.05, 0.07, 1.4]} m={m.oak} cast={false} />
      ))}

      {/* Pool */}
      <Box kit={kit} p={[-0.2, 0.305, 2.8]} s={[2.58, 0.05, 1.22]} m={m.concreteLight} />
      <Box kit={kit} p={[-0.2, 0.335, 2.8]} s={[2.32, 0.03, 0.96]} m={m.water} cast={false} />
      {[
        [-0.55, 2.64, 0.95],
        [0.1, 2.84, 1.2],
        [-0.35, 3.02, 0.7],
      ].map(([x, z, width], index) => (
        <Box key={index} kit={kit} p={[x, 0.352, z]} s={[width, 0.012, 0.028]} m={m.waterGlint} cast={false} receive={false} />
      ))}

      {/* Planting and model trees */}
      <Box kit={kit} p={[-4.15, 0.6, -1.55]} s={[0.44, 0.66, 1.95]} m={m.foliage} />
      <Box kit={kit} p={[-2.2, 0.6, -2.55]} s={[2.2, 0.66, 0.46]} m={m.foliage} />
      <Box kit={kit} p={[-4.12, 0.52, 2.35]} s={[0.5, 0.5, 1.35]} m={m.concreteLight} />
      <Box kit={kit} p={[-4.12, 0.86, 2.35]} s={[0.4, 0.26, 1.2]} m={m.foliageLight} />
      <Tree kit={kit} position={[-4.02, 0.28, 3.02]} scale={0.92} />
      <Tree kit={kit} position={[4.06, 0.28, -1.75]} scale={1.05} />
      <mesh geometry={kit.ico} material={m.foliageLight} position={[3.95, 0.68, 2.95]} scale={[0.48, 0.38, 0.45]} castShadow receiveShadow />
      <mesh geometry={kit.ico} material={m.foliage} position={[4.25, 0.6, 2.55]} scale={[0.34, 0.3, 0.34]} castShadow receiveShadow />

      {/* Warm glow on the terrace */}
      <mesh position={[2.3, 0.29, 2.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.2, 0.9]} />
        <meshStandardMaterial color="#5B5046" roughness={0.85} />
      </mesh>

      {/* Hotspot beacons */}
      {hotspots.map((hotspot) => (
        <Beacon key={hotspot.id} position={hotspot.anchor} active={activeStage === hotspot.id} reduced={reduced} />
      ))}
    </group>
  )
}

function Beacon({ position, active, reduced }: { position: Vec3; active: boolean; reduced: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const pulse = active && !reduced ? 1 + Math.sin(clock.elapsedTime * 3.2) * 0.28 : 1
    ref.current.scale.setScalar((active ? 1.5 : 0.9) * pulse)
  })
  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[0.055, 12, 12]} />
      <meshBasicMaterial color={active ? '#B9D4FF' : '#4D8BFF'} toneMapped={false} transparent opacity={active ? 1 : 0.55} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/* Rig: orbit, float, pointer parallax, hotspot projection             */
/* ------------------------------------------------------------------ */

function HouseRig({
  kit,
  hotspots,
  hotspotRefs,
  orbitRef,
  activeStage,
  reduced,
}: {
  kit: MeshKit
  hotspots: Hotspot[]
  hotspotRefs: RefObject<Record<string, HTMLButtonElement | null>>
  orbitRef: RefObject<OrbitState>
  activeStage: string
  reduced: boolean
}) {
  const modelRef = useRef<THREE.Group>(null)
  const rigRef = useRef<THREE.Group>(null)
  const projected = useRef(new THREE.Vector3())
  const basePitch = 0.02

  useFrame((state, delta) => {
    const orbit = orbitRef.current
    const rig = rigRef.current
    const model = modelRef.current
    if (!orbit || !rig || !model) return

    const now = performance.now() / 1000
    if (!orbit.dragging && !reduced && now - orbit.lastInteraction > 2.8) {
      orbit.yaw += delta * 0.075
    }

    const damp = THREE.MathUtils.damp
    rig.rotation.x = damp(rig.rotation.x, basePitch + orbit.pitch, 5, delta)
    rig.position.y = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.55) * 0.045
    model.rotation.y = orbit.yaw
    model.updateMatrixWorld(true)

    // Project each hotspot anchor into the overlay box.
    for (const hotspot of hotspots) {
      const el = hotspotRefs.current?.[hotspot.id]
      if (!el) continue
      projected.current.set(...hotspot.anchor).applyMatrix4(model.matrixWorld).project(state.camera)
      const x = (projected.current.x * 0.5 + 0.5) * state.size.width
      const y = (-projected.current.y * 0.5 + 0.5) * state.size.height
      const visible = projected.current.z > -1 && projected.current.z < 1
      const compact = state.size.width < 560
      const padX = compact ? 40 : 16
      const labelRoom = compact ? 86 : 110
      const clampX = Math.max(padX, Math.min(state.size.width - labelRoom, x))
      const clampY = Math.max(24, Math.min(state.size.height - 24, y))
      el.style.transform = `translate3d(${clampX.toFixed(1)}px, ${clampY.toFixed(1)}px, 0) translate(-16px, -50%)`
      el.style.opacity = visible ? '1' : '0'
      el.style.pointerEvents = visible ? 'auto' : 'none'
    }
  })

  return (
    <group ref={rigRef} position={[0, 0, 0]} scale={0.8}>
      <group ref={modelRef}>
        <HouseModel kit={kit} hotspots={hotspots} activeStage={activeStage} reduced={reduced} />
      </group>
    </group>
  )
}

function CameraRig({ reduced }: { reduced: boolean }) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const pointer = useThree((state) => state.pointer)
  const look = useRef(new THREE.Vector3(0, 1.45, 0))
  const isCompact = size.width < 620

  useFrame((_, delta) => {
    const parallax = reduced ? 0 : 1
    const base = isCompact ? [9.4, 7.0, 15.2] : [9.1, 5.6, 12.6]
    const targetX = base[0] + pointer.x * 0.75 * parallax
    const targetY = base[1] - pointer.y * 0.38 * parallax
    const targetZ = base[2]
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 2.1, delta)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 2.1, delta)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 2.1, delta)
    look.current.x = THREE.MathUtils.damp(look.current.x, (isCompact ? 0 : 0.2) + pointer.x * 0.26 * parallax, 2, delta)
    look.current.y = THREE.MathUtils.damp(look.current.y, isCompact ? 1.9 : 2.05 - pointer.y * 0.18 * parallax, 2, delta)
    camera.lookAt(look.current)
  })

  return null
}

function SurveyRing({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current && !reduced) ref.current.rotation.z += delta * 0.035
  })
  return (
    <group position={[0, -0.22, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={ref}>
        <torusGeometry args={[4.25, 0.008, 6, 120, Math.PI * 1.62]} />
        <meshBasicMaterial color="#4D8BFF" transparent opacity={0.34} toneMapped={false} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI * 0.82]}>
        <torusGeometry args={[4.42, 0.006, 6, 80, Math.PI * 0.5]} />
        <meshBasicMaterial color="#8F73FF" transparent opacity={0.28} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Dust particles                                                      */
/* ------------------------------------------------------------------ */

function Dust({ count, reduced }: { count: number; reduced: boolean }) {
  const ref = useRef<THREE.Points>(null)
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3)
    let seed = 4217
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (random() - 0.5) * 14
      positions[i * 3 + 1] = random() * 6.4 + 0.2
      positions[i * 3 + 2] = (random() - 0.5) * 9 - 1
    }
    const buffer = new THREE.BufferGeometry()
    buffer.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return buffer
  }, [count])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((_, delta) => {
    if (ref.current && !reduced) ref.current.rotation.y += delta * 0.012
  })

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color="#9DB9FF" size={0.032} transparent opacity={0.5} depthWrite={false} sizeAttenuation />
    </points>
  )
}

/* ------------------------------------------------------------------ */
/* Canvas root                                                         */
/* ------------------------------------------------------------------ */

function Scene({
  activeStage,
  hotspots,
  hotspotRefs,
  orbitRef,
  reduced,
}: HeroSceneProps) {
  const size = useThree((state) => state.size)
  const blueprint = useMemo(() => makeBlueprintTexture(), [])
  const sitePlan = useMemo(() => makeSitePlanTexture(), [])
  const quote = useMemo(() => makeQuoteTexture(), [])
  const kit = useMemo<MeshKit>(() => {
    const box = new THREE.BoxGeometry(1, 1, 1)
    const ico = new THREE.IcosahedronGeometry(1, 1)
    const trunk = new THREE.CylinderGeometry(0.07, 0.105, 1.5, 8)
    const disc = new THREE.CircleGeometry(1, 32)
    return { box, ico, trunk, disc, materials: createMaterials() }
  }, [])

  useEffect(() => {
    return () => {
      blueprint.dispose()
      sitePlan.dispose()
      quote.dispose()
      kit.box.dispose()
      kit.ico.dispose()
      kit.trunk.dispose()
      kit.disc.dispose()
      Object.values(kit.materials).forEach((material) => material.dispose())
    }
  }, [blueprint, sitePlan, quote, kit])

  const compact = size.width < 620

  return (
    <>
      <StudioEnvironment />
      <hemisphereLight args={['#BCCBFF', '#1A1510', 0.55]} />
      <directionalLight
        position={[8, 11, 7]}
        intensity={2.7}
        color="#FFE9D2"
        castShadow
        shadow-mapSize-width={compact ? 1024 : 1536}
        shadow-mapSize-height={compact ? 1024 : 1536}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={32}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-7, 5, -6]} intensity={1.9} color="#5D7DFF" />
      <pointLight position={[2, 2.4, 4]} intensity={22} distance={10} decay={2} color="#7D5CFF" />

      <CameraRig reduced={reduced} />

      <HouseRig
        kit={kit}
        hotspots={hotspots}
        hotspotRefs={hotspotRefs}
        orbitRef={orbitRef}
        activeStage={activeStage}
        reduced={reduced}
      />

      {/* Floating drafting sheets and a real 3D quotation document */}
      <FloatingSheet
        kind="blueprint"
        texture={blueprint}
        position={[-4.95, 3.45, -1.3]}
        rotation={[0.08, 0.62, -0.13]}
        size={[2.15, 1.58]}
        phase={0.4}
        reduced={reduced}
      />
      <FloatingSheet
        kind="blueprint"
        texture={sitePlan}
        position={[4.55, 4.25, -2.2]}
        rotation={[0.06, -0.52, 0.1]}
        size={[1.9, 1.43]}
        phase={2.1}
        reduced={reduced}
      />
      <FloatingSheet
        kind="quote"
        texture={quote}
        position={[-4.65, 1.55, 2.5]}
        rotation={[0.04, 0.42, 0.07]}
        size={[1.18, 1.52]}
        phase={3.4}
        reduced={reduced}
      />

      <SurveyRing reduced={reduced} />
      <Dust count={compact ? 44 : 96} reduced={reduced} />

      {/* Soft ground shadow catcher */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.26, 0.3]} receiveShadow>
        <planeGeometry args={[26, 22]} />
        <shadowMaterial transparent opacity={0.34} />
      </mesh>
    </>
  )
}

export default function HeroScene(props: HeroSceneProps) {
  const reduced = props.reduced
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [9.1, 5.6, 12.6], fov: 30, near: 0.1, far: 80 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.06
        gl.outputColorSpace = THREE.SRGBColorSpace
      }}
      style={{ background: 'transparent' }}
      aria-label="Interactive 3D architectural model of a renovated house. Drag to orbit and use the markers to follow a quotation."
      role="img"
    >
      <Scene {...props} reduced={reduced} />
    </Canvas>
  )
}
