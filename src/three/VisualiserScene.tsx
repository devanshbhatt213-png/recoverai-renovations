import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

type Vec3 = [number, number, number]

interface VisualiserProps {
  progress: number
  active: boolean
  reduced: boolean
}

interface Palette {
  box: THREE.BoxGeometry
  ico: THREE.IcosahedronGeometry
  mat: {
    plaster: THREE.MeshStandardMaterial
    plasterLight: THREE.MeshStandardMaterial
    concrete: THREE.MeshStandardMaterial
    concreteLight: THREE.MeshStandardMaterial
    dark: THREE.MeshStandardMaterial
    roof: THREE.MeshStandardMaterial
    frame: THREE.MeshStandardMaterial
    oak: THREE.MeshStandardMaterial
    glow: THREE.MeshStandardMaterial
    water: THREE.MeshStandardMaterial
    foliage: THREE.MeshStandardMaterial
    slab: THREE.MeshStandardMaterial
  }
}

function createPalette(): Palette {
  const box = new THREE.BoxGeometry(1, 1, 1)
  const ico = new THREE.IcosahedronGeometry(1, 1)
  const mat = {
    plaster: new THREE.MeshStandardMaterial({ color: '#C7BFB2', roughness: 0.86 }),
    plasterLight: new THREE.MeshStandardMaterial({ color: '#E1D9CC', roughness: 0.88 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#7B7872', roughness: 0.9 }),
    concreteLight: new THREE.MeshStandardMaterial({ color: '#B0AAA0', roughness: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ color: '#25282F', roughness: 0.8 }),
    roof: new THREE.MeshStandardMaterial({ color: '#1C2027', roughness: 0.44, metalness: 0.5 }),
    frame: new THREE.MeshStandardMaterial({ color: '#111317', roughness: 0.5, metalness: 0.2 }),
    oak: new THREE.MeshStandardMaterial({ color: '#9B6D47', roughness: 0.68 }),
    glow: new THREE.MeshStandardMaterial({ color: '#FFC978', emissive: '#FF9C40', emissiveIntensity: 1.45, roughness: 0.6 }),
    water: new THREE.MeshStandardMaterial({ color: '#1E7DA8', emissive: '#0E4F80', emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.3 }),
    foliage: new THREE.MeshStandardMaterial({ color: '#32483A', roughness: 0.92, flatShading: true }),
    slab: new THREE.MeshStandardMaterial({ color: '#14171C', roughness: 0.82, metalness: 0.1 }),
  }
  return { box, ico, mat }
}

function B({
  p,
  s,
  m,
  pal,
  r,
  cast = true,
  receive = true,
}: {
  p: Vec3
  s: Vec3
  m: THREE.Material
  pal: Palette
  r?: Vec3
  cast?: boolean
  receive?: boolean
}) {
  return <mesh geometry={pal.box} material={m} position={p} rotation={r} scale={s} castShadow={cast} receiveShadow={receive} />
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function Massing({ progressRef, reduced }: { progressRef: { current: number }; reduced: boolean }) {
  const extRef = useRef<THREE.Group>(null)
  const upperRef = useRef<THREE.Group>(null)
  const gardenRef = useRef<THREE.Group>(null)
  const modelRef = useRef<THREE.Group>(null)

  const pal = useMemo(() => createPalette(), [])
  useEffect(() => {
    return () => {
      pal.box.dispose()
      pal.ico.dispose()
      Object.values(pal.mat).forEach((material) => material.dispose())
    }
  }, [pal])

  const m = pal.mat

  useFrame((state, delta) => {
    const p = progressRef.current
    const extTarget = 0.02 + smoothstep(0.06, 0.56, p) * 0.98
    const upperTarget = 0.02 + smoothstep(0.3, 0.8, p) * 0.98
    const gardenTarget = 0.02 + smoothstep(0.62, 0.96, p) * 0.98
    if (extRef.current) extRef.current.scale.x = THREE.MathUtils.damp(extRef.current.scale.x, extTarget, 5, delta)
    if (upperRef.current) upperRef.current.scale.y = THREE.MathUtils.damp(upperRef.current.scale.y, upperTarget, 5, delta)
    if (gardenRef.current) gardenRef.current.scale.setScalar(THREE.MathUtils.damp(gardenRef.current.scale.x, gardenTarget, 5, delta))
    if (modelRef.current) {
      const sway = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.3) * 0.045
      modelRef.current.rotation.y = -0.26 + state.pointer.x * 0.14 + sway
    }
  })

  return (
    <group ref={modelRef} position={[0.15, 0, 0]} rotation={[0, -0.26, 0]}>
      {/* Model base */}
      <B pal={pal} p={[0, 0.15, 0.25]} s={[7.3, 0.3, 4.7]} m={m.slab} />
      <B pal={pal} p={[0, 0.31, 0.25]} s={[7.1, 0.04, 4.5]} m={m.concrete} />

      {/* Existing house */}
      <B pal={pal} p={[-0.6, 1.35, 0.0]} s={[3.8, 2.1, 2.9]} m={m.plaster} />
      <B pal={pal} p={[-0.6, 2.46, 0.0]} s={[4.06, 0.14, 3.18]} m={m.roof} />
      <B pal={pal} p={[-0.6, 0.72, 1.48]} s={[3.8, 0.22, 0.06]} m={m.dark} />
      {/* Existing windows and door */}
      <B pal={pal} p={[-1.45, 1.5, 1.48]} s={[1.05, 1.15, 0.07]} m={m.frame} />
      <B pal={pal} p={[-1.45, 1.5, 1.52]} s={[0.92, 1.02, 0.03]} m={m.glow} cast={false} />
      <B pal={pal} p={[-1.45, 1.5, 1.55]} s={[0.04, 1.06, 0.05]} m={m.frame} cast={false} />
      <B pal={pal} p={[0.35, 1.42, 1.47]} s={[0.82, 1.92, 0.07]} m={m.frame} />
      <B pal={pal} p={[0.35, 1.42, 1.5]} s={[0.72, 1.8, 0.05]} m={m.oak} />
      <B pal={pal} p={[0.58, 1.45, 1.535]} s={[0.035, 0.38, 0.04]} m={m.glow} cast={false} />
      {/* Small chimney */}
      <B pal={pal} p={[-1.95, 2.85, -0.75]} s={[0.36, 0.95, 0.38]} m={m.plaster} />
      <B pal={pal} p={[-1.95, 3.34, -0.75]} s={[0.46, 0.07, 0.48]} m={m.roof} />

      {/* Proposed rear / side extension. Scaled from the wall hinge. */}
      <group ref={extRef} position={[1.3, 0, 0.2]}>
        <B pal={pal} p={[1.15, 1.23, 0.0]} s={[2.3, 1.84, 2.6]} m={m.dark} />
        {[0.24, 0.38, 0.52, 0.66, 0.8, 0.94, 1.08, 1.22, 1.36].map((x) => (
          <B key={x} pal={pal} p={[x, 1.23, 1.315]} s={[0.04, 1.76, 0.035]} m={m.frame} cast={false} />
        ))}
        <B pal={pal} p={[1.75, 1.24, 1.32]} s={[0.78, 1.46, 0.07]} m={m.frame} />
        <B pal={pal} p={[1.75, 1.24, 1.36]} s={[0.68, 1.34, 0.03]} m={m.glow} cast={false} />
        <B pal={pal} p={[1.75, 1.24, 1.39]} s={[0.045, 1.4, 0.05]} m={m.frame} cast={false} />
        <B pal={pal} p={[1.15, 2.2, 0.0]} s={[2.62, 0.12, 2.92]} m={m.roof} />

        {/* Pergola */}
        <B pal={pal} p={[2.9, 1.32, 1.95]} s={[0.09, 2.0, 0.09]} m={m.oak} />
        <B pal={pal} p={[0.65, 1.78, 1.95]} s={[0.09, 1.1, 0.09]} m={m.oak} />
        <B pal={pal} p={[1.77, 2.34, 1.95]} s={[2.42, 0.11, 0.08]} m={m.oak} />
        {[0.78, 1.04, 1.3, 1.56, 1.82, 2.08, 2.34, 2.6, 2.86].map((x) => (
          <B key={x} pal={pal} p={[x, 2.42, 1.95]} s={[0.05, 0.07, 1.2]} m={m.oak} cast={false} />
        ))}

        {/* Plunge pool in front of the glazing */}
        <B pal={pal} p={[1.72, 0.36, 2.02]} s={[1.7, 0.07, 0.92]} m={m.concreteLight} />
        <B pal={pal} p={[1.72, 0.4, 2.02]} s={[1.5, 0.03, 0.72]} m={m.water} cast={false} />
      </group>

      {/* Upper storey. Scaled upward from the flat roof. */}
      <group ref={upperRef} position={[0.24, 2.5, -0.05]}>
        <B pal={pal} p={[0.85, 1.0, 0.0]} s={[1.7, 2.0, 2.3]} m={m.plasterLight} />
        <B pal={pal} p={[0.85, 2.055, 0.0]} s={[1.96, 0.12, 2.56]} m={m.roof} />
        <B pal={pal} p={[0.9, 1.06, 1.16]} s={[1.36, 1.24, 0.07]} m={m.frame} />
        <B pal={pal} p={[0.9, 1.06, 1.2]} s={[1.24, 1.12, 0.03]} m={m.glow} cast={false} />
        <B pal={pal} p={[0.9, 1.06, 1.23]} s={[0.045, 1.18, 0.05]} m={m.frame} cast={false} />
        {[0.3, 0.42].map((x) => (
          <B key={x} pal={pal} p={[x, 1.0, 1.17]} s={[0.055, 1.94, 0.07]} m={m.dark} cast={false} />
        ))}
      </group>

      {/* Garden room, planting and trees arrive last. */}
      <group ref={gardenRef} position={[0, 0.33, 0]}>
        <B pal={pal} p={[-3.1, 0.35, -1.55]} s={[0.42, 0.68, 1.8]} m={m.foliage} />
        <mesh geometry={pal.ico} material={m.foliage} position={[-3.1, 1.65, -1.15]} scale={[0.55, 0.62, 0.55]} castShadow receiveShadow />
        <mesh geometry={pal.box} material={m.oak} position={[-3.1, 0.7, -1.15]} scale={[0.1, 1.4, 0.1]} castShadow />
        <mesh geometry={pal.ico} material={m.foliage} position={[3.0, 1.55, -1.5]} scale={[0.62, 0.7, 0.6]} castShadow receiveShadow />
        <mesh geometry={pal.box} material={m.oak} position={[3.0, 0.7, -1.5]} scale={[0.1, 1.4, 0.1]} castShadow />
        <B pal={pal} p={[-2.95, 0.12, 1.0]} s={[0.85, 0.22, 0.5]} m={m.concreteLight} />
        <B pal={pal} p={[-3.35, 0.12, 1.55]} s={[0.5, 0.22, 0.62]} m={m.concreteLight} />
      </group>
    </group>
  )
}

function ShadowRig() {
  const pointer = useThree((state) => state.pointer)
  const light = useRef<THREE.DirectionalLight>(null)
  useFrame((_, delta) => {
    if (!light.current) return
    light.current.position.x = THREE.MathUtils.damp(light.current.position.x, 7 + pointer.x * 0.6, 2, delta)
  })
  return (
    <>
      <hemisphereLight args={['#BCCBFF', '#1A1510', 0.62]} />
      <directionalLight
        ref={light}
        position={[7, 10, 6]}
        intensity={2.5}
        color="#FFE8D0"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-5}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-6, 5, -5]} intensity={1.7} color="#5D7DFF" />
      <pointLight position={[1.2, 2, 4.2]} intensity={18} distance={9} decay={2} color="#7D5CFF" />
    </>
  )
}

export default function VisualiserScene({ progress, active, reduced }: VisualiserProps) {
  const progressRef = useRef(progress)
  progressRef.current = progress

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.6]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [6.7, 5.2, 9.8], fov: 31, near: 0.1, far: 60 }}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
        gl.outputColorSpace = THREE.SRGBColorSpace
        camera.lookAt(0.2, 1.75, 0)
      }}
      style={{ background: 'transparent' }}
    >
      <ShadowRig />
      <Massing progressRef={progressRef} reduced={reduced} />
      <gridHelper args={[20, 40, '#2E446C', '#1A2434']} position={[0, -0.02, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
        <planeGeometry args={[18, 16]} />
        <shadowMaterial transparent opacity={0.36} />
      </mesh>
    </Canvas>
  )
}
