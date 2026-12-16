import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

import {
  findDoorColor,
  findRoofColor,
  findSiding,
  type DesignPart,
  type DesignState,
  type WindowStyle,
} from '../app/designer/design'

type Vec3 = [number, number, number]

export type DesignerView = 'hero' | 'front' | 'rear' | 'top' | 'custom'

interface SceneProps {
  design: DesignState
  view: DesignerView
  viewNonce: number
  reduced: boolean
  onPartClick: (part: DesignPart) => void
  onOrbitStart: () => void
}

const HOUSE_W = 6.4
const HOUSE_D = 4.4
const FLOOR_H = 2.8
const WALL_BOTTOM = 0.22
const LOT_W = 14
const LOT_D = 12.4
const LOT_Z = -0.5

const ROOF_W = HOUSE_W + 0.7
const ROOF_D = HOUSE_D + 0.7
const ROOF_H = 1.6
const ROOF_SLOPE = Math.hypot(ROOF_D / 2, ROOF_H)
const ROOF_ANGLE = Math.atan2(ROOF_H, ROOF_D / 2)

const EXT_X = 2.1
const EXT_W = 4.9
const EXT_D = 2.8
const EXT_Z = -(HOUSE_D / 2 + EXT_D / 2)

const GAR_W = 3.1
const GAR_D = 4.2
const GAR_H = 2.55
const GAR_X = -(HOUSE_W / 2 + GAR_W / 2 + 0.02)
const GAR_Z = 0.25

const DECK_W = 4.2
const DECK_D = 1.6
const DECK_X = 2.1

const POOL_X = -4.3
const POOL_Z = -5.55

const VIEW_POSITIONS: Record<Exclude<DesignerView, 'custom'>, Vec3> = {
  hero: [13.4, 9.4, 18.0],
  front: [0.2, 5.0, 23.0],
  rear: [-11.8, 8.6, -19.5],
  top: [0.01, 27, 1.8],
}

const VIEW_TARGETS: Record<Exclude<DesignerView, 'custom'>, Vec3> = {
  hero: [0, 2.5, -0.6],
  front: [0.2, 2.9, -0.2],
  rear: [0, 2.3, -1.8],
  top: [0, 0, -0.5],
}

/* ------------------------------------------------------------------ */
/* Shared geometries and materials                                     */
/* ------------------------------------------------------------------ */

function buildHipGeometry(width: number, depth: number, height: number): THREE.BufferGeometry {
  const hw = width / 2
  const hd = depth / 2
  const ridge = Math.max(0.5, hw - hd)
  const frontLeft: Vec3 = [-hw, 0, hd]
  const frontRight: Vec3 = [hw, 0, hd]
  const backRight: Vec3 = [hw, 0, -hd]
  const backLeft: Vec3 = [-hw, 0, -hd]
  const ridgeLeft: Vec3 = [-ridge, height, 0]
  const ridgeRight: Vec3 = [ridge, height, 0]

  const triangles: Vec3[] = [
    frontLeft, frontRight, ridgeRight,
    frontLeft, ridgeRight, ridgeLeft,
    backLeft, ridgeLeft, ridgeRight,
    backLeft, ridgeRight, backRight,
    frontRight, backRight, ridgeRight,
    frontLeft, ridgeLeft, backLeft,
  ]

  const positions = new Float32Array(triangles.length * 3)
  triangles.forEach((point, index) => {
    positions[index * 3] = point[0]
    positions[index * 3 + 1] = point[1]
    positions[index * 3 + 2] = point[2]
  })

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}

interface Geo {
  box: THREE.BoxGeometry
  ico: THREE.IcosahedronGeometry
  cyl: THREE.CylinderGeometry
  cone: THREE.ConeGeometry
  plane: THREE.PlaneGeometry
  hip: THREE.BufferGeometry
  gableEnd: THREE.ShapeGeometry
}

function useGeometries(): Geo {
  const geo = useMemo<Geo>(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-ROOF_D / 2, 0)
    shape.lineTo(ROOF_D / 2, 0)
    shape.lineTo(0, ROOF_H)
    shape.closePath()

    return {
      box: new THREE.BoxGeometry(1, 1, 1),
      ico: new THREE.IcosahedronGeometry(1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
      cone: new THREE.ConeGeometry(1, 1, 8),
      plane: new THREE.PlaneGeometry(1, 1),
      hip: buildHipGeometry(ROOF_W, ROOF_D, ROOF_H),
      gableEnd: new THREE.ShapeGeometry(shape),
    }
  }, [])

  useEffect(() => {
    return () => {
      geo.box.dispose()
      geo.ico.dispose()
      geo.cyl.dispose()
      geo.cone.dispose()
      geo.plane.dispose()
      geo.hip.dispose()
      geo.gableEnd.dispose()
    }
  }, [geo])

  return geo
}

function createMaterials(design: DesignState) {
  const siding = findSiding(design.siding)
  const roof = findRoofColor(design.roofColor)
  const door = findDoorColor(design.doorColor)
  const modern = design.windows === 'modern'
  const cedarRoof = design.roofColor === 'cedar'

  return {
    siding: new THREE.MeshStandardMaterial({ color: siding.hex, roughness: 0.84 }),
    trim: new THREE.MeshStandardMaterial({ color: siding.trim, roughness: 0.72 }),
    roof: new THREE.MeshStandardMaterial({
      color: roof.hex,
      roughness: cedarRoof ? 0.86 : 0.62,
      metalness: cedarRoof ? 0.04 : 0.14,
    }),
    foundation: new THREE.MeshStandardMaterial({ color: '#66645F', roughness: 0.92 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#A9A49B', roughness: 0.9 }),
    concreteDark: new THREE.MeshStandardMaterial({ color: '#595A5C', roughness: 0.92 }),
    glassWarm: new THREE.MeshStandardMaterial({
      color: '#FFD8A6',
      emissive: '#FF9C40',
      emissiveIntensity: 0.62,
      roughness: 0.16,
      metalness: 0.35,
    }),
    glassCool: new THREE.MeshStandardMaterial({
      color: '#9DC8E8',
      emissive: '#4C7FA6',
      emissiveIntensity: 0.16,
      roughness: 0.07,
      metalness: 0.68,
    }),
    frame: new THREE.MeshStandardMaterial({
      color: modern ? '#111418' : '#2C3036',
      roughness: 0.48,
      metalness: 0.35,
    }),
    door: new THREE.MeshStandardMaterial({ color: door.hex, roughness: 0.52, metalness: 0.08 }),
    brass: new THREE.MeshStandardMaterial({ color: '#D0A75D', roughness: 0.28, metalness: 0.88 }),
    oak: new THREE.MeshStandardMaterial({ color: '#9A6A43', roughness: 0.72 }),
    oakDark: new THREE.MeshStandardMaterial({ color: '#6A4529', roughness: 0.76 }),
    water: new THREE.MeshStandardMaterial({
      color: '#2C93C4',
      emissive: '#0C4D72',
      emissiveIntensity: 0.32,
      roughness: 0.08,
      metalness: 0.3,
    }),
    solar: new THREE.MeshStandardMaterial({ color: '#17345E', roughness: 0.18, metalness: 0.58 }),
    solarLine: new THREE.MeshStandardMaterial({ color: '#9FB4C8', roughness: 0.35, metalness: 0.65 }),
    lawn: new THREE.MeshStandardMaterial({ color: '#3E583A', roughness: 0.96 }),
    lawnStripe: new THREE.MeshStandardMaterial({ color: '#47623F', roughness: 0.96 }),
    native: new THREE.MeshStandardMaterial({ color: '#7C6B50', roughness: 0.98 }),
    gravel: new THREE.MeshStandardMaterial({ color: '#5E5F60', roughness: 0.98 }),
    foliage: new THREE.MeshStandardMaterial({ color: '#38563D', roughness: 0.92, flatShading: true }),
    foliageLight: new THREE.MeshStandardMaterial({ color: '#547452', roughness: 0.92, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: '#5B4230', roughness: 0.9 }),
    garageDoor: new THREE.MeshStandardMaterial({ color: '#CAC4B8', roughness: 0.58, metalness: 0.1 }),
    garageGroove: new THREE.MeshStandardMaterial({ color: '#8F8A80', roughness: 0.7 }),
    path: new THREE.MeshStandardMaterial({ color: '#B3ADA2', roughness: 0.93 }),
    road: new THREE.MeshStandardMaterial({ color: '#1A1D23', roughness: 0.94 }),
    darkBase: new THREE.MeshStandardMaterial({ color: '#11151B', roughness: 0.95 }),
  }
}

type Materials = ReturnType<typeof createMaterials>

function useMaterials(design: DesignState): Materials {
  const mats = useMemo(() => createMaterials(design), [design])
  useEffect(() => {
    return () => {
      Object.values(mats).forEach((material) => material.dispose())
    }
  }, [mats])
  return mats
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function B({
  p,
  s,
  m,
  g,
  r,
  cast = true,
  receive = true,
}: {
  p: Vec3
  s: Vec3
  m: THREE.Material
  g: THREE.BufferGeometry
  r?: Vec3
  cast?: boolean
  receive?: boolean
}) {
  return (
    <mesh
      geometry={g}
      material={m}
      position={p}
      rotation={r}
      scale={s}
      castShadow={cast}
      receiveShadow={receive}
    />
  )
}

function WindowUnit({
  geo,
  mats,
  position,
  rotation,
  width,
  height,
  style,
}: {
  geo: Geo
  mats: Materials
  position: Vec3
  rotation?: Vec3
  width: number
  height: number
  style: WindowStyle
}) {
  const glass = style === 'modern' ? mats.glassCool : mats.glassWarm
  return (
    <group position={position} rotation={rotation}>
      <B p={[0, 0, 0.02]} s={[width, height, 0.08]} m={mats.frame} g={geo.box} />
      <B p={[0, 0, 0.07]} s={[width - 0.2, height - 0.2, 0.04]} m={glass} g={geo.box} cast={false} />
      {style === 'classic' ? (
        <>
          <B p={[0, 0, 0.1]} s={[0.055, height - 0.18, 0.03]} m={mats.frame} g={geo.box} cast={false} />
          <B p={[0, 0, 0.1]} s={[width - 0.18, 0.055, 0.03]} m={mats.frame} g={geo.box} cast={false} />
        </>
      ) : (
        <B
          p={[-width * 0.18, 0, 0.1]}
          s={[0.04, height - 0.18, 0.03]}
          m={mats.frame}
          g={geo.box}
          cast={false}
        />
      )}
      <B p={[0, -height / 2 - 0.045, 0.05]} s={[width + 0.14, 0.07, 0.16]} m={mats.trim} g={geo.box} />
      <B p={[0, height / 2 + 0.04, 0.02]} s={[width + 0.1, 0.06, 0.11]} m={mats.trim} g={geo.box} />
    </group>
  )
}

function Tree({
  geo,
  mats,
  position,
  scale = 1,
  leaf,
}: {
  geo: Geo
  mats: Materials
  position: Vec3
  scale?: number
  leaf: THREE.Material
}) {
  return (
    <group position={position}>
      <mesh
        geometry={geo.cyl}
        material={mats.trunk}
        position={[0, 0.72 * scale, 0]}
        scale={[0.11 * scale, 1.44 * scale, 0.11 * scale]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={geo.ico}
        material={leaf}
        position={[0, 1.9 * scale, 0]}
        scale={[0.72 * scale, 0.8 * scale, 0.72 * scale]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={geo.ico}
        material={leaf}
        position={[0.3 * scale, 1.56 * scale, 0.12 * scale]}
        scale={[0.48 * scale, 0.5 * scale, 0.48 * scale]}
        castShadow
      />
      <mesh
        geometry={geo.ico}
        material={leaf}
        position={[-0.26 * scale, 1.68 * scale, -0.16 * scale]}
        scale={[0.46 * scale, 0.48 * scale, 0.46 * scale]}
        castShadow
      />
    </group>
  )
}

type PartHandlers = {
  onClick: (event: ThreeEvent<MouseEvent>) => void
  onPointerOver: (event: ThreeEvent<PointerEvent>) => void
  onPointerOut: () => void
}

/* ------------------------------------------------------------------ */
/* Site and garden                                                     */
/* ------------------------------------------------------------------ */

function Site({
  design,
  geo,
  mats,
  handlers,
}: {
  design: DesignState
  geo: Geo
  mats: Materials
  handlers: PartHandlers
}) {
  const { landscape } = design
  const lotMaterial = landscape === 'native' ? mats.native : landscape === 'none' ? mats.gravel : mats.lawn
  const pathStart = design.porch ? HOUSE_D / 2 + 1.72 : HOUSE_D / 2 + 0.35
  const pathEnd = 5.95
  const pathLength = pathEnd - pathStart
  const pathCenter = pathStart + pathLength / 2

  return (
    <group {...handlers}>
      {/* Dark ground under the lot */}
      <mesh
        geometry={geo.plane}
        material={mats.darkBase}
        position={[0, -0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[46, 46, 1]}
        receiveShadow
      />

      {/* Lot base */}
      <B p={[0, 0, LOT_Z]} s={[LOT_W, 0.12, LOT_D]} m={lotMaterial} g={geo.box} cast={false} />

      {/* Mown stripes only on the lawn option */}
      {landscape === 'lawn' &&
        [-5.5, -3.7, -1.9, -0.1, 1.7, 3.5, 5.3].map((z) => (
          <B
            key={z}
            p={[0, 0.064, z]}
            s={[LOT_W - 0.3, 0.012, 0.72]}
            m={mats.lawnStripe}
            g={geo.box}
            cast={false}
          />
        ))}

      {/* Sidewalk and street */}
      <B p={[0, 0.065, 6.3]} s={[LOT_W + 4, 0.07, 1.1]} m={mats.concrete} g={geo.box} cast={false} />
      <B p={[0, 0.02, 7.95]} s={[36, 0.04, 3.2]} m={mats.road} g={geo.box} cast={false} />
      <B p={[0, 0.044, 7.95]} s={[3.6, 0.012, 0.12]} m={mats.path} g={geo.box} cast={false} />

      {/* Front walk */}
      {design.garage ? null : landscape === 'native' ? (
        [3.3, 4.1, 4.9, 5.7].map((z) => (
          <B key={z} p={[1.72, 0.075, z]} s={[1.05, 0.055, 0.52]} m={mats.path} g={geo.box} cast={false} />
        ))
      ) : (
        <B
          p={[1.72, 0.068, pathCenter]}
          s={[1.24, 0.05, pathLength]}
          m={mats.path}
          g={geo.box}
          cast={false}
        />
      )}

      {/* Front planting bed and shrubs on lawn */}
      {landscape === 'lawn' && (
        <>
          <B p={[-1.35, 0.078, 2.68]} s={[2.9, 0.05, 0.68]} m={mats.oakDark} g={geo.box} cast={false} />
          {[-2.45, -1.3, -0.15].map((x, index) => (
            <mesh
              key={x}
              geometry={geo.ico}
              material={index === 1 ? mats.foliageLight : mats.foliage}
              position={[x, 0.32, 2.68]}
              scale={[0.32, 0.31, 0.32]}
              castShadow
              receiveShadow
            />
          ))}
          <Tree geo={geo} mats={mats} position={[-2.75, 0.06, 4.55]} leaf={mats.foliage} />
          <Tree geo={geo} mats={mats} position={[5.65, 0.06, -3.55]} scale={0.9} leaf={mats.foliageLight} />
          <Tree geo={geo} mats={mats} position={[-5.95, 0.06, -3.25]} scale={0.8} leaf={mats.foliage} />
        </>
      )}

      {/* Native grasses and lighter trees */}
      {landscape === 'native' && (
        <>
          {[
            [-2.55, 0.72],
            [-1.9, 0.55],
            [-1.25, 0.66],
            [-0.6, 0.5],
            [-0.05, 0.6],
            [3.0, 0.62],
          ].map(([x, height]) => (
            <mesh
              key={x}
              geometry={geo.cone}
              material={mats.foliageLight}
              position={[x, 0.06 + height / 2, 2.72]}
              scale={[0.3, height, 0.3]}
              castShadow
            />
          ))}
          <mesh geometry={geo.ico} material={mats.native} position={[-1.8, 0.16, 3.1]} scale={[0.7, 0.22, 0.45]} receiveShadow />
          <mesh geometry={geo.ico} material={mats.native} position={[-0.6, 0.15, 3.15]} scale={[0.55, 0.2, 0.4]} receiveShadow />
          <Tree geo={geo} mats={mats} position={[-2.75, 0.06, 4.55]} scale={0.85} leaf={mats.foliageLight} />
          <Tree geo={geo} mats={mats} position={[5.65, 0.06, -3.55]} scale={0.78} leaf={mats.foliageLight} />
          <Tree geo={geo} mats={mats} position={[-5.95, 0.06, -3.25]} scale={0.7} leaf={mats.foliage} />
        </>
      )}
      {landscape === 'none' && (
        <Tree geo={geo} mats={mats} position={[5.65, 0.06, -3.55]} scale={0.78} leaf={mats.foliage} />
      )}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* The house                                                           */
/* ------------------------------------------------------------------ */

function HomeModel({
  design,
  onPartClick,
}: {
  design: DesignState
  onPartClick: (part: DesignPart) => void
}) {
  const geo = useGeometries()
  const mats = useMaterials(design)
  const gl = useThree((state) => state.gl)

  useEffect(() => {
    const canvas = gl.domElement
    canvas.style.cursor = 'grab'
    return () => {
      canvas.style.cursor = ''
    }
  }, [gl])

  const part = (id: DesignPart): PartHandlers => ({
    onClick: (event) => {
      if (event.delta > 5) return
      event.stopPropagation()
      onPartClick(id)
    },
    onPointerOver: (event) => {
      event.stopPropagation()
      gl.domElement.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      gl.domElement.style.cursor = 'grab'
    },
  })

  const { storeys, windows } = design
  const wallH = FLOOR_H * storeys
  const wallTop = WALL_BOTTOM + wallH
  const upperY = WALL_BOTTOM + FLOOR_H + 1.55
  const groundY = WALL_BOTTOM + 1.6
  const frontZ = HOUSE_D / 2 + 0.01
  const rearZ = -HOUSE_D / 2 - 0.01
  const extH = storeys === 2 ? 2.62 : 2.38
  const deckZ = design.extension ? EXT_Z - EXT_D / 2 - DECK_D / 2 + 0.04 : -HOUSE_D / 2 - DECK_D / 2 + 0.04

  return (
    <>
      <Site design={design} geo={geo} mats={mats} handlers={part('landscape')} />

      {/* Foundation, walls and trim */}
      <group {...part('siding')}>
        <B
          p={[0, 0.14, 0]}
          s={[HOUSE_W + 0.18, 0.16, HOUSE_D + 0.18]}
          m={mats.foundation}
          g={geo.box}
        />
        <B
          p={[0, WALL_BOTTOM + wallH / 2, 0]}
          s={[HOUSE_W, wallH, HOUSE_D]}
          m={mats.siding}
          g={geo.box}
        />
        {storeys === 2 && (
          <B
            p={[0, WALL_BOTTOM + FLOOR_H, 0]}
            s={[HOUSE_W + 0.1, 0.14, HOUSE_D + 0.1]}
            m={mats.trim}
            g={geo.box}
          />
        )}
        <B
          p={[-HOUSE_W / 2 + 0.07, WALL_BOTTOM + wallH / 2, HOUSE_D / 2 + 0.02]}
          s={[0.14, wallH, 0.06]}
          m={mats.trim}
          g={geo.box}
        />
        <B
          p={[HOUSE_W / 2 - 0.07, WALL_BOTTOM + wallH / 2, HOUSE_D / 2 + 0.02]}
          s={[0.14, wallH, 0.06]}
          m={mats.trim}
          g={geo.box}
        />
      </group>

      {/* Windows */}
      <group {...part('windows')}>
        <WindowUnit geo={geo} mats={mats} position={[-1.62, groundY, frontZ]} width={2.08} height={1.44} style={windows} />
        <WindowUnit geo={geo} mats={mats} position={[0.22, groundY, frontZ]} width={0.82} height={1.44} style={windows} />
        {storeys === 2 && (
          <>
            <WindowUnit geo={geo} mats={mats} position={[-2.05, upperY, frontZ]} width={1.24} height={1.44} style={windows} />
            <WindowUnit geo={geo} mats={mats} position={[0, upperY, frontZ]} width={1.5} height={1.44} style={windows} />
            <WindowUnit geo={geo} mats={mats} position={[2.05, upperY, frontZ]} width={1.24} height={1.44} style={windows} />
          </>
        )}

        {/* Right side */}
        <WindowUnit
          geo={geo}
          mats={mats}
          position={[HOUSE_W / 2 + 0.01, groundY, 0.88]}
          rotation={[0, Math.PI / 2, 0]}
          width={1.24}
          height={1.38}
          style={windows}
        />
        {storeys === 2 && (
          <WindowUnit
            geo={geo}
            mats={mats}
            position={[HOUSE_W / 2 + 0.01, upperY, 0.35]}
            rotation={[0, Math.PI / 2, 0]}
            width={1.4}
            height={1.44}
            style={windows}
          />
        )}

        {/* Left side: ground floor is hidden when the garage is attached */}
        {!design.garage && (
          <WindowUnit
            geo={geo}
            mats={mats}
            position={[-HOUSE_W / 2 - 0.01, groundY, 0.55]}
            rotation={[0, -Math.PI / 2, 0]}
            width={1.24}
            height={1.38}
            style={windows}
          />
        )}
        {storeys === 2 && (
          <WindowUnit
            geo={geo}
            mats={mats}
            position={[-HOUSE_W / 2 - 0.01, upperY, 0.25]}
            rotation={[0, -Math.PI / 2, 0]}
            width={1.35}
            height={1.44}
            style={windows}
          />
        )}

        {/* Rear */}
        <WindowUnit
          geo={geo}
          mats={mats}
          position={[-2.12, groundY, rearZ]}
          rotation={[0, Math.PI, 0]}
          width={1.3}
          height={1.38}
          style={windows}
        />
        {!design.extension && (
          <>
            <WindowUnit
              geo={geo}
              mats={mats}
              position={[0.55, groundY, rearZ]}
              rotation={[0, Math.PI, 0]}
              width={1.25}
              height={1.38}
              style={windows}
            />
            <WindowUnit
              geo={geo}
              mats={mats}
              position={[2.3, groundY, rearZ]}
              rotation={[0, Math.PI, 0]}
              width={1.25}
              height={1.38}
              style={windows}
            />
          </>
        )}
        {storeys === 2 && (
          <>
            <WindowUnit
              geo={geo}
              mats={mats}
              position={[-2.0, upperY, rearZ]}
              rotation={[0, Math.PI, 0]}
              width={1.3}
              height={1.44}
              style={windows}
            />
            <WindowUnit
              geo={geo}
              mats={mats}
              position={[0, upperY, rearZ]}
              rotation={[0, Math.PI, 0]}
              width={1.45}
              height={1.44}
              style={windows}
            />
            <WindowUnit
              geo={geo}
              mats={mats}
              position={[2.0, upperY, rearZ]}
              rotation={[0, Math.PI, 0]}
              width={1.3}
              height={1.44}
              style={windows}
            />
          </>
        )}
      </group>

      {/* Front door */}
      <group {...part('door')}>
        <group position={[1.72, WALL_BOTTOM, HOUSE_D / 2 + 0.02]}>
          <B p={[0, 1.08, 0.01]} s={[1.16, 2.16, 0.1]} m={mats.frame} g={geo.box} />
          <B p={[0, 1.05, 0.07]} s={[0.98, 2.06, 0.07]} m={mats.door} g={geo.box} />
          <B p={[0.23, 1.28, 0.115]} s={[0.16, 0.9, 0.025]} m={mats.glassWarm} g={geo.box} cast={false} />
          <B p={[-0.33, 1.02, 0.135]} s={[0.055, 0.34, 0.06]} m={mats.brass} g={geo.box} />
          {!design.porch && (
            <B p={[0, -0.02, 0.48]} s={[1.5, 0.14, 0.9]} m={mats.concrete} g={geo.box} />
          )}
        </group>
      </group>

      {/* Porch */}
      {design.porch && (
        <group {...part('porch')}>
          <B p={[1.7, 0.13, HOUSE_D / 2 + 0.78]} s={[3.0, 0.18, 1.56]} m={mats.concrete} g={geo.box} />
          <B p={[1.7, 2.72, HOUSE_D / 2 + 0.86]} s={[3.35, 0.16, 1.86]} m={mats.roof} g={geo.box} />
          <B p={[1.7, 2.55, HOUSE_D / 2 + 1.48]} s={[3.0, 0.14, 0.16]} m={mats.trim} g={geo.box} />
          <B p={[0.32, 1.45, HOUSE_D / 2 + 1.48]} s={[0.16, 2.5, 0.16]} m={mats.trim} g={geo.box} />
          <B p={[3.08, 1.45, HOUSE_D / 2 + 1.48]} s={[0.16, 2.5, 0.16]} m={mats.trim} g={geo.box} />
          <B p={[1.7, 0.07, HOUSE_D / 2 + 1.72]} s={[1.8, 0.1, 0.42]} m={mats.concrete} g={geo.box} />
        </group>
      )}

      {/* Roof */}
      <group {...part('roof')}>
        {design.roof === 'gable' && (
          <>
            <mesh
              geometry={geo.box}
              material={mats.roof}
              position={[0, wallTop + ROOF_H / 2, ROOF_D / 4]}
              rotation={[ROOF_ANGLE, 0, 0]}
              scale={[ROOF_W, 0.14, ROOF_SLOPE]}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={geo.box}
              material={mats.roof}
              position={[0, wallTop + ROOF_H / 2, -ROOF_D / 4]}
              rotation={[-ROOF_ANGLE, 0, 0]}
              scale={[ROOF_W, 0.14, ROOF_SLOPE]}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={geo.gableEnd}
              material={mats.siding}
              position={[HOUSE_W / 2 + 0.016, wallTop, 0]}
              rotation={[0, Math.PI / 2, 0]}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={geo.gableEnd}
              material={mats.siding}
              position={[-HOUSE_W / 2 - 0.016, wallTop, 0]}
              rotation={[0, -Math.PI / 2, 0]}
              castShadow
              receiveShadow
            />
            <B
              p={[0, wallTop + ROOF_H + 0.035, 0]}
              s={[ROOF_W + 0.06, 0.1, 0.22]}
              m={mats.roof}
              g={geo.box}
            />
          </>
        )}

        {design.roof === 'hip' && (
          <>
            <mesh
              geometry={geo.hip}
              material={mats.roof}
              position={[0, wallTop, 0]}
              castShadow
              receiveShadow
            />
            <B
              p={[0, wallTop + ROOF_H + 0.035, 0]}
              s={[Math.max(1.1, ROOF_W - ROOF_D) + 0.3, 0.1, 0.22]}
              m={mats.roof}
              g={geo.box}
            />
          </>
        )}

        {design.roof === 'flat' && (
          <>
            <B p={[0, wallTop + 0.14, 0]} s={[ROOF_W, 0.28, ROOF_D]} m={mats.roof} g={geo.box} />
            <B p={[0, wallTop + 0.34, ROOF_D / 2 - 0.08]} s={[ROOF_W, 0.24, 0.16]} m={mats.trim} g={geo.box} />
            <B p={[0, wallTop + 0.34, -ROOF_D / 2 + 0.08]} s={[ROOF_W, 0.24, 0.16]} m={mats.trim} g={geo.box} />
            <B p={[ROOF_W / 2 - 0.08, wallTop + 0.34, 0]} s={[0.16, 0.24, ROOF_D]} m={mats.trim} g={geo.box} />
            <B p={[-ROOF_W / 2 + 0.08, wallTop + 0.34, 0]} s={[0.16, 0.24, ROOF_D]} m={mats.trim} g={geo.box} />
            <B
              p={[0, wallTop + 0.282, 0]}
              s={[ROOF_W - 0.34, 0.02, ROOF_D - 0.34]}
              m={mats.darkBase}
              g={geo.box}
              cast={false}
            />
          </>
        )}
      </group>

      {/* Solar panels */}
      {design.solar && (
        <group {...part('solar')}>
          {design.roof === 'flat'
            ? [-1.55, 0, 1.55].map((x) => (
                <group key={x} position={[x, wallTop + 0.34, 0.35]}>
                  <B p={[0, 0, 0]} s={[1.32, 0.05, 1.02]} m={mats.solar} g={geo.box} />
                  {[-0.32, 0, 0.32].map((z) => (
                    <B key={z} p={[0, 0.03, z]} s={[1.3, 0.012, 0.025]} m={mats.solarLine} g={geo.box} cast={false} />
                  ))}
                </group>
              ))
            : [-1.55, 0, 1.55].map((x) => {
                const y = wallTop + ROOF_H / 2 + Math.cos(ROOF_ANGLE) * 0.09
                const z = ROOF_D / 4 + Math.sin(ROOF_ANGLE) * 0.09
                return (
                  <group key={x} position={[x, y, z]} rotation={[ROOF_ANGLE, 0, 0]}>
                    <B p={[0, 0, 0]} s={[1.32, 0.055, 1.02]} m={mats.solar} g={geo.box} />
                    {[-0.32, 0, 0.32].map((dz) => (
                      <B key={dz} p={[0, 0.033, dz]} s={[1.3, 0.014, 0.025]} m={mats.solarLine} g={geo.box} cast={false} />
                    ))}
                  </group>
                )
              })}
        </group>
      )}

      {/* Rear extension */}
      {design.extension && (
        <group {...part('extension')}>
          <B
            p={[EXT_X, WALL_BOTTOM + extH / 2, EXT_Z]}
            s={[EXT_W, extH, EXT_D]}
            m={mats.siding}
            g={geo.box}
          />
          <B
            p={[EXT_X, WALL_BOTTOM + extH + 0.06, EXT_Z - 0.06]}
            s={[EXT_W + 0.3, 0.16, EXT_D + 0.16]}
            m={mats.roof}
            g={geo.box}
          />
          <B
            p={[EXT_X, WALL_BOTTOM + extH - 0.06, EXT_Z - EXT_D / 2 - 0.01]}
            s={[EXT_W + 0.05, 0.12, 0.08]}
            m={mats.trim}
            g={geo.box}
          />

          {/* Sliding glass wall on the garden side */}
          <group position={[EXT_X, WALL_BOTTOM, EXT_Z - EXT_D / 2 - 0.015]} rotation={[0, Math.PI, 0]}>
            <B p={[0, 1.12, 0.02]} s={[3.65, 2.12, 0.08]} m={mats.frame} g={geo.box} />
            <B p={[0, 1.12, 0.07]} s={[3.45, 1.92, 0.04]} m={mats.glassWarm} g={geo.box} cast={false} />
            {[-0.58, 0, 0.58].map((x) => (
              <B key={x} p={[x, 1.12, 0.1]} s={[0.06, 1.94, 0.035]} m={mats.frame} g={geo.box} cast={false} />
            ))}
            <B p={[0, 0.06, 0.02]} s={[3.8, 0.12, 0.12]} m={mats.trim} g={geo.box} />
            <B p={[0, 2.2, 0.02]} s={[3.8, 0.12, 0.12]} m={mats.trim} g={geo.box} />
          </group>

          {/* Side window on the extension's right wall */}
          <group
            position={[EXT_X + EXT_W / 2 + 0.012, WALL_BOTTOM + extH / 2, EXT_Z + 0.35]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <B p={[0, 0, 0.02]} s={[1.45, 1.32, 0.08]} m={mats.frame} g={geo.box} />
            <B p={[0, 0, 0.07]} s={[1.27, 1.14, 0.04]} m={mats.glassWarm} g={geo.box} cast={false} />
            <B p={[0, 0, 0.1]} s={[0.05, 1.15, 0.03]} m={mats.frame} g={geo.box} cast={false} />
            <B p={[0, -0.7, 0.05]} s={[1.58, 0.07, 0.15]} m={mats.trim} g={geo.box} />
          </group>
        </group>
      )}

      {/* Garage */}
      {design.garage && (
        <group {...part('garage')}>
          <B
            p={[GAR_X, WALL_BOTTOM + GAR_H / 2, GAR_Z]}
            s={[GAR_W, GAR_H, GAR_D]}
            m={mats.siding}
            g={geo.box}
          />
          <B
            p={[GAR_X, WALL_BOTTOM + GAR_H + 0.07, GAR_Z]}
            s={[GAR_W + 0.3, 0.18, GAR_D + 0.3]}
            m={mats.roof}
            g={geo.box}
          />
          <B
            p={[GAR_X, WALL_BOTTOM + GAR_H - 0.03, GAR_Z + GAR_D / 2 + 0.01]}
            s={[GAR_W + 0.08, 0.12, 0.08]}
            m={mats.trim}
            g={geo.box}
          />
          <group position={[GAR_X, WALL_BOTTOM, GAR_Z + GAR_D / 2 + 0.015]}>
            <B p={[0, 1.18, 0.02]} s={[2.75, 2.2, 0.09]} m={mats.frame} g={geo.box} />
            <B p={[0, 1.15, 0.075]} s={[2.55, 2.04, 0.06]} m={mats.garageDoor} g={geo.box} />
            {[-0.52, -0.17, 0.18, 0.53].map((y) => (
              <B key={y} p={[0, 1.15 + y, 0.112]} s={[2.55, 0.035, 0.02]} m={mats.garageGroove} g={geo.box} cast={false} />
            ))}
          </group>
          <B p={[GAR_X, 0.072, 4.15]} s={[2.75, 0.04, 3.6]} m={mats.path} g={geo.box} cast={false} />
        </group>
      )}

      {/* Rear deck */}
      {design.deck && (
        <group {...part('deck')}>
          <B p={[DECK_X, 0.13, deckZ]} s={[DECK_W, 0.12, DECK_D]} m={mats.oak} g={geo.box} />
          {[-0.56, -0.36, -0.16, 0.04, 0.24, 0.44, 0.64].map((dz) => (
            <B
              key={dz}
              p={[DECK_X, 0.196, deckZ + dz]}
              s={[DECK_W - 0.06, 0.01, 0.025]}
              m={mats.oakDark}
              g={geo.box}
              cast={false}
            />
          ))}

          {/* Back rail */}
          <B p={[DECK_X, 1.14, deckZ - DECK_D / 2 + 0.06]} s={[DECK_W - 0.08, 0.08, 0.09]} m={mats.oakDark} g={geo.box} />
          {[0.1, 1.05, 2.1, 3.15, 4.1].map((x) => (
            <B key={x} p={[x, 0.66, deckZ - DECK_D / 2 + 0.06]} s={[0.1, 0.96, 0.1]} m={mats.oakDark} g={geo.box} />
          ))}
          {[0.36, 0.63, 0.9, 1.36, 1.63, 1.9, 2.36, 2.63, 2.9, 3.36, 3.63, 3.9].map((x) => (
            <B
              key={x}
              p={[x, 0.66, deckZ - DECK_D / 2 + 0.06]}
              s={[0.05, 0.88, 0.05]}
              m={mats.oakDark}
              g={geo.box}
              cast={false}
            />
          ))}

          {/* Side rails */}
          {[0.08, DECK_W - 0.08].map((x) => (
            <group key={x}>
              <B p={[DECK_X - DECK_W / 2 + x, 1.14, deckZ]} s={[0.09, 0.08, DECK_D - 0.06]} m={mats.oakDark} g={geo.box} />
              <B p={[DECK_X - DECK_W / 2 + x, 0.66, deckZ + DECK_D / 2 - 0.08]} s={[0.1, 0.96, 0.1]} m={mats.oakDark} g={geo.box} />
              <B p={[DECK_X - DECK_W / 2 + x, 0.66, deckZ]} s={[0.1, 0.96, 0.1]} m={mats.oakDark} g={geo.box} />
            </group>
          ))}
        </group>
      )}

      {/* Plunge pool */}
      {design.pool && (
        <group {...part('pool')}>
          <B p={[POOL_X, 0.11, POOL_Z]} s={[3.2, 0.14, 2.0]} m={mats.concrete} g={geo.box} />
          <B p={[POOL_X, 0.185, POOL_Z]} s={[2.74, 0.03, 1.54]} m={mats.water} g={geo.box} cast={false} />
          <B p={[POOL_X - 0.7, 0.198, POOL_Z + 0.25]} s={[0.7, 0.008, 0.05]} m={mats.glassCool} g={geo.box} cast={false} />
          <B p={[POOL_X + 0.55, 0.198, POOL_Z - 0.3]} s={[0.9, 0.008, 0.045]} m={mats.glassCool} g={geo.box} cast={false} />
          <B p={[POOL_X + 1.72, 0.14, POOL_Z - 0.25]} s={[0.38, 0.09, 0.9]} m={mats.concreteDark} g={geo.box} />
        </group>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Camera, light and environment                                       */
/* ------------------------------------------------------------------ */

function CameraRig({
  view,
  viewNonce,
  reduced,
  onOrbitStart,
}: {
  view: DesignerView
  viewNonce: number
  reduced: boolean
  onOrbitStart: () => void
}) {
  const camera = useThree((state) => state.camera)
  const gl = useThree((state) => state.gl)
  const controlsRef = useRef<OrbitControls | null>(null)
  const goalRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3; active: boolean } | null>(null)
  const gestureStartRef = useRef({ position: new THREE.Vector3(), target: new THREE.Vector3() })
  const orbitStartRef = useRef(onOrbitStart)
  orbitStartRef.current = onOrbitStart

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.rotateSpeed = 0.7
    controls.zoomSpeed = 0.8
    controls.minDistance = 8
    controls.maxDistance = 36
    controls.minPolarAngle = 0.05
    controls.maxPolarAngle = Math.PI / 2 - 0.04
    controls.target.set(...VIEW_TARGETS.hero)
    camera.position.set(...VIEW_POSITIONS.hero)
    controls.update()

    const handleStart = () => {
      // A new pointer or wheel gesture interrupts an automatic camera move.
      goalRef.current = null
      gestureStartRef.current.position.copy(camera.position)
      gestureStartRef.current.target.copy(controls.target)
    }
    const handleEnd = () => {
      const moved =
        camera.position.distanceTo(gestureStartRef.current.position) > 0.015 ||
        controls.target.distanceTo(gestureStartRef.current.target) > 0.015
      if (moved) orbitStartRef.current()
    }
    controls.addEventListener('start', handleStart)
    controls.addEventListener('end', handleEnd)
    controlsRef.current = controls

    return () => {
      controls.removeEventListener('start', handleStart)
      controls.removeEventListener('end', handleEnd)
      controls.dispose()
      controlsRef.current = null
    }
  }, [camera, gl])

  useEffect(() => {
    if (view === 'custom') return
    goalRef.current = {
      position: new THREE.Vector3(...VIEW_POSITIONS[view]),
      target: new THREE.Vector3(...VIEW_TARGETS[view]),
      active: true,
    }
    if (reduced) {
      camera.position.copy(goalRef.current.position)
      controlsRef.current?.target.copy(goalRef.current.target)
      controlsRef.current?.update()
      goalRef.current.active = false
    }
  }, [view, viewNonce, reduced, camera])

  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!controls) return
    const goal = goalRef.current
    if (goal?.active) {
      const alpha = 1 - Math.exp(-4.5 * Math.min(delta, 0.05))
      camera.position.lerp(goal.position, alpha)
      controls.target.lerp(goal.target, alpha)
      if (camera.position.distanceTo(goal.position) < 0.02 && controls.target.distanceTo(goal.target) < 0.02) {
        goal.active = false
      }
    }
    controls.update()
  })

  return null
}

function StudioEnvironment() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const target = pmrem.fromScene(room, 0.04)
    scene.environment = target.texture
    scene.environmentIntensity = 0.3
    return () => {
      scene.environment = null
      target.dispose()
      pmrem.dispose()
      ;(room as unknown as { dispose?: () => void }).dispose?.()
    }
  }, [gl, scene])

  return null
}

function Lighting() {
  return (
    <>
      <hemisphereLight args={['#B7C9FF', '#2A2118', 0.78]} />
      <directionalLight
        position={[11, 16, 12]}
        intensity={2.7}
        color="#FFE3C4"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      <directionalLight position={[-10, 8, -9]} intensity={1.25} color="#7EA2FF" />
      <pointLight position={[2, 4, 6]} intensity={16} distance={16} decay={2} color="#FFB36B" />
    </>
  )
}

export default function HomeDesignerScene({
  design,
  view,
  viewNonce,
  reduced,
  onPartClick,
  onOrbitStart,
}: SceneProps) {
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.75]}
      camera={{ position: VIEW_POSITIONS.hero, fov: 35, near: 0.1, far: 90 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.08
        gl.outputColorSpace = THREE.SRGBColorSpace
      }}
      style={{ background: 'transparent' }}
    >
      <StudioEnvironment />
      <CameraRig view={view} viewNonce={viewNonce} reduced={reduced} onOrbitStart={onOrbitStart} />
      <Lighting />
      <HomeModel design={design} onPartClick={onPartClick} />
    </Canvas>
  )
}
