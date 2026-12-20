import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Html, Lightformer, OrbitControls, RoundedBox } from '@react-three/drei'
import { Component, type ComponentRef, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  AIRPORT_STAGES,
  type AirportStageId,
  type CameraPreset,
  type ExperienceMode,
} from '../data/airportStages'

export interface AirportCanvasProps {
  mode: ExperienceMode
  cameraPreset: CameraPreset
  activeStageId: AirportStageId
  paused: boolean
  resetKey: number
  onSelectStage: (stageId: AirportStageId) => void
  onJourneyStageChange?: (stageId: AirportStageId) => void
}

const CAMERA_PRESETS: Record<
  Exclude<CameraPreset, 'zone'>,
  { position: [number, number, number]; target: [number, number, number] }
> = {
  overview: { position: [12.5, 22.0, 34.5], target: [0.2, 0.8, 0.2] },
  side: { position: [0.2, 5.2, 34.0], target: [0.4, 1.5, 0] },
  top: { position: [0.4, 38.0, 8.2], target: [0.4, 0.3, 0] },
  apron: { position: [22.5, 10.0, 15.5], target: [6.4, 1.6, -0.6] },
}

// Reusable color palette — rich sunlit architectural Indian terminal
const PALETTE = {
  studioBg: '#ecf1f0',
  plinthOuter: '#cfc9be',
  plinthInner: '#eae4d8',
  plinthTrim: '#b05633',
  road: '#3c4952',
  curb: '#c7c0b4',
  tarmac: '#bfc9cc',
  tarmacLine: '#d6a456',
  terrazzo: '#f2ede3',
  wallCream: '#f1ece2',
  wallShadow: '#dcd3c4',
  slate: '#21343e',
  slateMid: '#465e69',
  slateLight: '#7b939d',
  timber: '#b08253',
  timberDark: '#7a5837',
  terracotta: '#b85c39',
  terracottaSoft: '#d68867',
  sage: '#4b7563',
  sageLight: '#6e9987',
  sageDark: '#335345',
  skyGlass: '#9ec2ce',
  skyGlassHi: '#c8e0e8',
  planeWhite: '#fbf9f5',
  planeBelly: '#cfd8db',
  brass: '#c29258',
}

// Smooth passenger path from Arrival Curb -> Entrance -> Check-in -> Baggage -> Security -> Lounge -> Gate -> Jetbridge -> Plane door
const JOURNEY_POINTS = [
  new THREE.Vector3(-11.4, 0.34, 4.2),
  new THREE.Vector3(-9.4, 0.34, 2.2),
  new THREE.Vector3(-7.4, 0.34, 0.8),
  new THREE.Vector3(-5.1, 0.34, -0.5),
  new THREE.Vector3(-3.1, 0.34, -0.9),
  new THREE.Vector3(-1.3, 0.34, -0.7),
  new THREE.Vector3(0.1, 0.34, 0.2),
  new THREE.Vector3(2.8, 0.34, 0.3),
  new THREE.Vector3(3.8, 0.34, 2.2),
  new THREE.Vector3(5.6, 0.34, 1.4),
  new THREE.Vector3(6.8, 0.34, 0.4),
  new THREE.Vector3(8.5, 0.86, -0.3),
  new THREE.Vector3(9.8, 1.15, -0.85),
]

const JOURNEY_STAGE_BREAKS: { threshold: number; id: AirportStageId }[] = [
  { threshold: 0.2, id: 'entrance' },
  { threshold: 0.36, id: 'check-in' },
  { threshold: 0.5, id: 'baggage' },
  { threshold: 0.67, id: 'security' },
  { threshold: 0.82, id: 'lounge' },
  { threshold: 1.01, id: 'gate' },
]

// ---------- Procedural CanvasTextures (zero external network fetches) ----------

function useCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (ctx) draw(ctx, width, height)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    tex.needsUpdate = true
    return tex
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  return texture
}

function useTerminalTextures() {
  const terrazzo = useCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f3efe6'
    ctx.fillRect(0, 0, w, h)
    // Subtle architectural tile grid
    ctx.strokeStyle = 'rgba(44, 65, 75, 0.08)'
    ctx.lineWidth = 2
    const step = 64
    for (let i = 0; i <= w; i += step) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, h)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(w, i)
      ctx.stroke()
    }
    // Delicate terrazzo speckles
    const colors = ['#d6c7b0', '#c46b47', '#8ea89d', '#b8c3c7']
    let seed = 42
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let i = 0; i < 480; i += 1) {
      ctx.fillStyle = colors[i % colors.length]
      ctx.globalAlpha = 0.22
      ctx.beginPath()
      ctx.arc(rand() * w, rand() * h, 1 + rand() * 2.1, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  })

  const legendStrip = useCanvasTexture(1024, 96, (ctx, w, h) => {
    ctx.fillStyle = '#ddd7cb'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#b05633'
    ctx.fillRect(0, 0, w, 5)
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillStyle = '#253a44'
    ctx.textBaseline = 'middle'
    const labels = [
      '01 ARRIVAL',
      '02 CHECK-IN',
      '03 BAGGAGE',
      '04 SECURITY',
      '05 LOUNGE',
      '06 GATE A4',
    ]
    const padX = 56
    const usableW = w - padX * 2
    const span = usableW / labels.length
    labels.forEach((label, i) => {
      const cx = padX + span * i + span / 2
      ctx.textAlign = 'center'
      ctx.fillText(label, cx, h / 2 + 2)
      if (i < labels.length - 1) {
        ctx.fillStyle = '#b05633'
        ctx.beginPath()
        ctx.arc(padX + span * (i + 1), h / 2 + 2, 4, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#253a44'
      }
    })
  })

  const departureBoard = useCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1b2d36'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#c46b47'
    ctx.fillRect(0, 0, w, 40)
    ctx.fillStyle = '#fff9f2'
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('DEPARTURES  ·  TERMINAL 2', 22, 27)
    const rows = [
      ['SL-214', 'BOM  MUMBAI', '07:15', 'A4', 'BOARDING', '#f2b886'],
      ['VA-422', 'BLR  BENGALURU', '08:05', 'A2', 'ON TIME', '#8fd1b5'],
      ['DX-818', 'HYD  HYDERABAD', '09:20', 'B1', 'ON TIME', '#8fd1b5'],
      ['SL-309', 'MAA  CHENNAI', '10:10', 'A6', 'CHECK-IN', '#dce8ed'],
    ]
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif'
    rows.forEach(([num, dest, time, gate, status, col], idx) => {
      const y = 78 + idx * 44
      if (idx % 2 === 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.04)'
        ctx.fillRect(10, y - 24, w - 20, 38)
      }
      ctx.fillStyle = '#f2ede2'
      ctx.fillText(num, 22, y)
      ctx.fillStyle = '#cfdbe0'
      ctx.fillText(dest, 108, y)
      ctx.fillStyle = '#f2ede2'
      ctx.fillText(time, 290, y)
      ctx.fillStyle = '#f2b886'
      ctx.fillText(gate, 360, y)
      ctx.fillStyle = col
      ctx.fillText(status, 404, y)
    })
  })

  const entranceSign = useCanvasTexture(512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#243a44'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#c46b47'
    ctx.fillRect(0, 0, 14, h)
    ctx.fillStyle = '#f7f4ec'
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.fillText('DEPARTURES  ·  T2', 42, h / 2)
    ctx.fillStyle = '#a8cbd6'
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText('ENTRANCE →', w - 28, h / 2)
  })

  const checkInSign = useCanvasTexture(512, 88, (ctx, w, h) => {
    ctx.fillStyle = '#263c46'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#588270'
    ctx.fillRect(0, 0, w, 6)
    ctx.fillStyle = '#f7f4ec'
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText('CHECK-IN  ·  ROW B  ·  01–04', w / 2, h / 2 + 2)
  })

  const gateSign = useCanvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#c46b47'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff9f2'
    ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('GATE A4', w / 2, h / 2)
  })

  const tarmacStencil = useCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#cbd4d6'
    ctx.fillRect(0, 0, w, h)
    // Subtle concrete expansion seams
    ctx.strokeStyle = 'rgba(44, 65, 75, 0.08)'
    ctx.lineWidth = 2
    for (let i = 0; i <= w; i += 128) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, h)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(w, i)
      ctx.stroke()
    }
    // Lead-in yellow taxi line
    ctx.strokeStyle = '#d4a351'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(w * 0.85, h * 0.85)
    ctx.quadraticCurveTo(w * 0.56, h * 0.62, w * 0.45, h * 0.36)
    ctx.stroke()
    // Stop bar
    ctx.beginPath()
    ctx.moveTo(w * 0.33, h * 0.39)
    ctx.lineTo(w * 0.57, h * 0.33)
    ctx.stroke()
    // Subtle apron stand marking
    ctx.fillStyle = 'rgba(44, 65, 75, 0.28)'
    ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText('A4', w * 0.14, h * 0.84)
    // Hatched safety box near jetbridge
    ctx.strokeStyle = 'rgba(196, 107, 71, 0.38)'
    ctx.lineWidth = 4
    ctx.setLineDash([12, 10])
    ctx.strokeRect(24, 150, 96, 160)
    ctx.setLineDash([])
  })

  return { terrazzo, legendStrip, departureBoard, entranceSign, checkInSign, gateSign, tarmacStencil }
}

// ---------- Stylized Foliage Tree ----------

function StudioTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 0.9, 10]} />
        <meshStandardMaterial color={PALETTE.timberDark} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <icosahedronGeometry args={[0.48, 1]} />
        <meshStandardMaterial color={PALETTE.sage} roughness={0.82} flatShading />
      </mesh>
      <mesh position={[0.24, 0.88, 0.16]} castShadow>
        <icosahedronGeometry args={[0.31, 1]} />
        <meshStandardMaterial color={PALETTE.sageLight} roughness={0.82} flatShading />
      </mesh>
      <mesh position={[-0.22, 0.95, -0.14]} castShadow>
        <icosahedronGeometry args={[0.28, 1]} />
        <meshStandardMaterial color={PALETTE.sageDark} roughness={0.82} flatShading />
      </mesh>
    </group>
  )
}

// ---------- Zone Highlight Ring ----------

function ZoneHighlight({
  position,
  radius = 2.0,
  active,
}: {
  position: [number, number, number]
  radius?: number
  active: boolean
}) {
  const ringRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!ringRef.current) return
    const t = clock.getElapsedTime()
    const targetScale = active ? 1 + Math.sin(t * 2.6) * 0.04 : 0.82
    ringRef.current.scale.set(targetScale, targetScale, 1)
    const mat = ringRef.current.material as THREE.MeshBasicMaterial
    mat.opacity = THREE.MathUtils.lerp(mat.opacity, active ? 0.85 : 0, 0.12)
  })

  return (
    <mesh
      ref={ringRef}
      position={[position[0], 0.25, position[2]]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <ringGeometry args={[radius - 0.12, radius, 48]} />
      <meshBasicMaterial color={PALETTE.terracotta} transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

// ---------- Arrival Curb & Taxis ----------

function ArrivalCurb({
  paused,
}: {
  paused: boolean
}) {
  const carRef = useRef<THREE.Group>(null)
  const travelRef = useRef(0)

  useFrame((_, delta) => {
    if (paused || !carRef.current) return
    travelRef.current += delta * 0.18
    const z = ((travelRef.current % 1) * 14) - 7
    carRef.current.position.z = z
  })

  return (
    <group>
      {/* Drop-off road slab */}
      <mesh position={[-11.35, 0.13, 0]} receiveShadow>
        <boxGeometry args={[3.1, 0.08, 15.8]} />
        <meshStandardMaterial color={PALETTE.road} roughness={0.88} />
      </mesh>
      {/* Dashed lane markings */}
      {[-6.2, -4.2, -2.2, -0.2, 1.8, 3.8, 5.8].map((z) => (
        <mesh key={z} position={[-11.35, 0.18, z]}>
          <boxGeometry args={[0.1, 0.01, 1.0]} />
          <meshStandardMaterial color="#e8e3d7" roughness={0.8} />
        </mesh>
      ))}
      {/* Crosswalk stripes directly in front of entrance doors */}
      {[-0.8, -0.4, 0, 0.4, 0.8].map((offset) => (
        <mesh key={offset} position={[-11.35, 0.185, 2.2 + offset]} rotation={[0, 0, 0]}>
          <boxGeometry args={[2.5, 0.01, 0.18]} />
          <meshStandardMaterial color="#f5f1e6" roughness={0.78} />
        </mesh>
      ))}
      {/* Raised curb walkway */}
      <mesh position={[-9.55, 0.21, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.9, 0.16, 15.8]} />
        <meshStandardMaterial color={PALETTE.curb} roughness={0.78} />
      </mesh>
      {/* Parked arrival cab */}
      <group position={[-10.65, 0.22, 4.7]}>
        <RoundedBox args={[1.05, 0.42, 2.15]} radius={0.1} smoothness={3} position={[0, 0.28, 0]} castShadow>
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.42} />
        </RoundedBox>
        <RoundedBox args={[0.92, 0.34, 1.15]} radius={0.1} smoothness={3} position={[0, 0.62, -0.1]} castShadow>
          <meshStandardMaterial color="#2b3d47" roughness={0.22} metalness={0.2} />
        </RoundedBox>
        {[-0.48, 0.48].map((wx) =>
          [-0.68, 0.68].map((wz) => (
            <mesh key={`${wx}-${wz}`} position={[wx, 0.14, wz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.16, 0.16, 0.12, 16]} />
              <meshStandardMaterial color="#1f282e" roughness={0.85} />
            </mesh>
          )),
        )}
      </group>
      {/* Gently moving shuttle in outer drop-off lane */}
      <group ref={carRef} position={[-12.05, 0.22, -2]}>
        <RoundedBox args={[1.08, 0.52, 2.3]} radius={0.12} smoothness={3} position={[0, 0.32, 0]} castShadow>
          <meshStandardMaterial color={PALETTE.planeWhite} roughness={0.35} />
        </RoundedBox>
        <RoundedBox args={[0.96, 0.32, 1.5]} radius={0.08} smoothness={3} position={[0, 0.66, 0]} castShadow>
          <meshStandardMaterial color={PALETTE.sage} roughness={0.45} />
        </RoundedBox>
        {[-0.5, 0.5].map((wx) =>
          [-0.72, 0.72].map((wz) => (
            <mesh key={`${wx}-${wz}`} position={[wx, 0.14, wz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.16, 0.16, 0.12, 16]} />
              <meshStandardMaterial color="#1f282e" roughness={0.85} />
            </mesh>
          )),
        )}
      </group>
      {/* Curbside greenery */}
      <StudioTree position={[-9.5, 0.25, -5.8]} scale={0.92} />
      <StudioTree position={[-9.5, 0.25, -3.6]} scale={0.72} />
      <StudioTree position={[-9.5, 0.25, 6.2]} scale={0.85} />
    </group>
  )
}

// ---------- Terminal Shell + Animated Cutaway Roof ----------

function TerminalStructure({
  cutaway,
  textures,
}: {
  cutaway: boolean
  textures: ReturnType<typeof useTerminalTextures>
}) {
  const roofRef = useRef<THREE.Group>(null)
  const frontGlassRef = useRef<THREE.Group>(null)
  const roofMatRefs = useRef<(THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial)[]>([])
  const initOpacityRef = useRef(cutaway ? 0 : 0.94)

  // Snap roof state immediately on mount so cutaway never starts washed out
  useEffect(() => {
    if (roofRef.current) {
      roofRef.current.position.y = cutaway ? 3.2 : 0
      roofRef.current.visible = !cutaway
    }
    if (frontGlassRef.current) {
      frontGlassRef.current.scale.y = cutaway ? 0.14 : 1.0
    }
    initOpacityRef.current = cutaway ? 0 : 0.94
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame(() => {
    const targetY = cutaway ? 3.4 : 0
    const targetOpacity = cutaway ? 0.0 : 0.94
    initOpacityRef.current = THREE.MathUtils.lerp(initOpacityRef.current, targetOpacity, 0.16)
    const op = initOpacityRef.current

    if (roofRef.current) {
      roofRef.current.position.y = THREE.MathUtils.lerp(roofRef.current.position.y, targetY, 0.14)
      roofRef.current.visible = op > 0.03
    }
    roofMatRefs.current.forEach((mat) => {
      if (!mat) return
      mat.opacity = op
      mat.transparent = true
    })
    if (frontGlassRef.current) {
      const targetScaleY = cutaway ? 0.14 : 1.0
      frontGlassRef.current.scale.y = THREE.MathUtils.lerp(frontGlassRef.current.scale.y, targetScaleY, 0.16)
    }
  })

  return (
    <group>
      {/* Main interior terrazzo floor */}
      <mesh position={[-1.7, 0.16, 0]} receiveShadow>
        <boxGeometry args={[14.8, 0.14, 13.0]} />
        <meshStandardMaterial map={textures.terrazzo} roughness={0.62} />
      </mesh>

      {/* Back solid architectural wall (always visible for framing) */}
      <mesh position={[-1.7, 2.05, -6.4]} receiveShadow castShadow>
        <boxGeometry args={[14.8, 3.8, 0.28]} />
        <meshStandardMaterial color={PALETTE.wallCream} roughness={0.68} />
      </mesh>
      {/* Warm timber vertical acoustic slats along back wall */}
      {Array.from({ length: 24 }, (_, idx) => (
        <mesh key={idx} position={[-8.6 + idx * 0.6, 2.05, -6.22]}>
          <boxGeometry args={[0.14, 3.3, 0.06]} />
          <meshStandardMaterial color={PALETTE.timber} roughness={0.6} />
        </mesh>
      ))}

      {/* Subtle partition wall separating landside (check-in/baggage) & airside (lounge/gate) */}
      <mesh position={[0.15, 1.35, -3.5]} castShadow>
        <boxGeometry args={[0.18, 2.4, 5.6]} />
        <meshStandardMaterial color={PALETTE.wallShadow} roughness={0.65} />
      </mesh>
      <mesh position={[0.15, 1.35, 4.35]} castShadow>
        <boxGeometry args={[0.18, 2.4, 4.0]} />
        <meshStandardMaterial color={PALETTE.wallShadow} roughness={0.65} />
      </mesh>

      {/* Left entrance wall with glass doors & cantilevered canopy */}
      <group position={[-9.05, 0.22, 0]}>
        <mesh position={[0, 1.85, -3.2]} castShadow>
          <boxGeometry args={[0.26, 3.7, 6.2]} />
          <meshStandardMaterial color={PALETTE.wallCream} roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.85, 5.0]} castShadow>
          <boxGeometry args={[0.26, 3.7, 2.6]} />
          <meshStandardMaterial color={PALETTE.wallCream} roughness={0.68} />
        </mesh>
        {/* Entrance glass sliding doors */}
        <mesh position={[0, 1.4, 2.2]}>
          <boxGeometry args={[0.1, 2.8, 4.4]} />
          <meshPhysicalMaterial
            color={PALETTE.skyGlass}
            roughness={0.12}
            metalness={0.1}
            transparent
            opacity={0.55}
          />
        </mesh>
        {/* Entrance door frame header */}
        <mesh position={[0, 2.95, 2.2]} castShadow>
          <boxGeometry args={[0.32, 0.34, 4.7]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.42} />
        </mesh>
        {/* Cantilevered arrival canopy */}
        <mesh position={[-1.4, 3.25, 2.2]} castShadow>
          <boxGeometry args={[2.8, 0.2, 6.2]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.4} />
        </mesh>
        {/* Warm timber soffit under canopy */}
        <mesh position={[-1.35, 3.12, 2.2]}>
          <boxGeometry args={[2.5, 0.06, 5.8]} />
          <meshStandardMaterial color={PALETTE.timber} roughness={0.65} />
        </mesh>
        {/* Overhead entrance signage */}
        <mesh position={[-2.82, 3.36, 2.2]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[5.2, 0.85]} />
          <meshBasicMaterial map={textures.entranceSign} />
        </mesh>
      </group>

      {/* Right airside curtain wall facing the apron & aircraft */}
      <group position={[5.68, 0.22, 0]}>
        <mesh position={[0, 1.8, -3.5]}>
          <boxGeometry args={[0.1, 3.5, 5.8]} />
          <meshPhysicalMaterial
            color={PALETTE.skyGlassHi}
            roughness={0.12}
            metalness={0.08}
            transparent
            opacity={0.42}
          />
        </mesh>
        <mesh position={[0, 1.8, 3.6]}>
          <boxGeometry args={[0.1, 3.5, 5.4]} />
          <meshPhysicalMaterial
            color={PALETTE.skyGlassHi}
            roughness={0.12}
            metalness={0.08}
            transparent
            opacity={0.42}
          />
        </mesh>
        {/* Slender mullions */}
        {[-6.2, -3.6, -1.2, 1.2, 3.8, 6.2].map((z) => (
          <mesh key={z} position={[0, 1.85, z]}>
            <boxGeometry args={[0.16, 3.7, 0.14]} />
            <meshStandardMaterial color={PALETTE.slate} roughness={0.45} />
          </mesh>
        ))}
      </group>

      {/* Front glass curtain wall — smoothly drops down in Cutaway mode */}
      <group ref={frontGlassRef} position={[-1.7, 0.22, 6.45]}>
        <mesh position={[0, 1.7, 0]}>
          <boxGeometry args={[14.7, 3.4, 0.08]} />
          <meshPhysicalMaterial
            color={PALETTE.skyGlass}
            roughness={0.12}
            metalness={0.1}
            transparent
            opacity={0.28}
          />
        </mesh>
        {[-6.8, -3.8, -0.8, 2.2, 5.2].map((x) => (
          <mesh key={x} position={[x, 1.72, 0]}>
            <boxGeometry args={[0.14, 3.45, 0.16]} />
            <meshStandardMaterial color={PALETTE.slate} roughness={0.48} />
          </mesh>
        ))}
      </group>

      {/* Curved Architectural Vaulted Roof (lifts & fades cleanly in Cutaway / Zones / Journey modes) */}
      <group ref={roofRef} visible={!cutaway}>
        <mesh position={[-1.7, 4.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[15.5, 0.28, 13.7]} />
          <meshStandardMaterial
            ref={(el) => {
              if (el) roofMatRefs.current[0] = el
            }}
            color={PALETTE.wallCream}
            roughness={0.55}
            transparent
            opacity={cutaway ? 0 : 0.94}
          />
        </mesh>
        {/* Warm recessed fascia band along roof perimeter */}
        <mesh position={[-1.7, 4.02, 6.86]}>
          <boxGeometry args={[15.55, 0.12, 0.06]} />
          <meshStandardMaterial
            ref={(el) => {
              if (el) roofMatRefs.current[1] = el
            }}
            color={PALETTE.terracotta}
            roughness={0.5}
            transparent
            opacity={cutaway ? 0 : 0.94}
          />
        </mesh>
        {/* Two architectural skylight strips letting daylight into check-in & lounge */}
        {[-4.2, 2.2].map((x, idx) => (
          <mesh key={x} position={[x, 4.35, 0.2]} castShadow>
            <boxGeometry args={[3.4, 0.2, 8.8]} />
            <meshPhysicalMaterial
              ref={(el) => {
                if (el) roofMatRefs.current[2 + idx] = el
              }}
              color="#d7eaf0"
              roughness={0.14}
              metalness={0.05}
              transparent
              opacity={cutaway ? 0 : 0.65}
            />
          </mesh>
        ))}
        {/* Exposed glulam roof rib accents */}
        {[-7.4, -4.4, -1.4, 1.6, 4.6].map((x, idx) => (
          <mesh key={x} position={[x, 4.0, 0]}>
            <boxGeometry args={[0.22, 0.24, 13.4]} />
            <meshStandardMaterial
              ref={(el) => {
                if (el) roofMatRefs.current[4 + idx] = el
              }}
              color={PALETTE.timber}
              roughness={0.58}
              transparent
              opacity={cutaway ? 0 : 0.94}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// ---------- Zone 2: Check-in Counters & Kiosks ----------

function CheckInZone({ textures }: { textures: ReturnType<typeof useTerminalTextures> }) {
  return (
    <group position={[-5.1, 0.23, -2.9]}>
      {/* Suspended overhead row signage */}
      <mesh position={[0, 2.75, 0]} castShadow>
        <boxGeometry args={[5.4, 0.85, 0.14]} />
        <meshStandardMaterial color={PALETTE.slate} roughness={0.45} />
      </mesh>
      <mesh position={[0, 2.75, 0.08]}>
        <planeGeometry args={[5.2, 0.78]} />
        <meshBasicMaterial map={textures.checkInSign} />
      </mesh>
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 3.45, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.9, 8]} />
          <meshStandardMaterial color={PALETTE.slateLight} metalness={0.4} roughness={0.4} />
        </mesh>
      ))}

      {/* Four check-in desks */}
      {[-2.1, -0.7, 0.7, 2.1].map((x, idx) => (
        <group key={x} position={[x, 0, 0]}>
          <RoundedBox args={[1.18, 0.92, 0.72]} radius={0.06} smoothness={2} position={[0, 0.46, 0]} castShadow>
            <meshStandardMaterial color={idx === 1 ? PALETTE.terracotta : PALETTE.wallCream} roughness={0.48} />
          </RoundedBox>
          <mesh position={[0, 0.94, 0]} castShadow>
            <boxGeometry args={[1.22, 0.06, 0.78]} />
            <meshStandardMaterial color={PALETTE.timber} roughness={0.55} />
          </mesh>
          {/* Desk monitor */}
          <mesh position={[0.25, 1.18, -0.05]} castShadow>
            <boxGeometry args={[0.38, 0.28, 0.05]} />
            <meshStandardMaterial color={PALETTE.slate} roughness={0.35} />
          </mesh>
          {/* Glowing screen */}
          <mesh position={[0.25, 1.18, -0.02]}>
            <planeGeometry args={[0.32, 0.22]} />
            <meshBasicMaterial color="#cde4ec" />
          </mesh>
          {/* Tiny staff seat behind counter */}
          <mesh position={[0, 0.36, -0.68]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.7, 12]} />
            <meshStandardMaterial color={PALETTE.slateMid} roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Queue stanchion posts & calm sage tape */}
      {[-2.5, -0.8, 0.9, 2.5].map((x) => (
        <mesh key={x} position={[x, 0.38, 1.65]} castShadow>
          <cylinderGeometry args={[0.04, 0.08, 0.76, 10]} />
          <meshStandardMaterial color={PALETTE.slate} metalness={0.3} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.66, 1.65]}>
        <boxGeometry args={[5.0, 0.05, 0.03]} />
        <meshStandardMaterial color={PALETTE.sage} roughness={0.55} />
      </mesh>

      {/* Two self-service web check-in kiosks */}
      {[-1.5, -0.55].map((z) => (
        <group key={z} position={[-3.35, 0, z + 3.0]}>
          <RoundedBox args={[0.42, 1.25, 0.34]} radius={0.05} smoothness={2} position={[0, 0.62, 0]} castShadow>
            <meshStandardMaterial color={PALETTE.wallCream} roughness={0.45} />
          </RoundedBox>
          <mesh position={[0.22, 0.92, 0]} rotation={[0, Math.PI / 2, -0.18]}>
            <planeGeometry args={[0.26, 0.38]} />
            <meshBasicMaterial color="#9ec8d8" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// ---------- Zone 3: Baggage Drop + Animated Conveyor Suitcases ----------

function BaggageZone({ paused }: { paused: boolean }) {
  const bagRefs = useRef<(THREE.Group | null)[]>([])
  const progressRef = useRef(0)

  useFrame((_, delta) => {
    if (!paused) progressRef.current += delta * 0.22
    bagRefs.current.forEach((bag, idx) => {
      if (!bag) return
      const u = (progressRef.current + idx / 3) % 1
      bag.position.z = THREE.MathUtils.lerp(1.4, -2.8, u)
      bag.position.y = 0.52 + (u > 0.85 ? 0 : 0)
      bag.visible = u < 0.92
    })
  })

  const bagColors = [PALETTE.terracotta, PALETTE.sage, PALETTE.slateMid]

  return (
    <group position={[-1.4, 0.23, -2.7]}>
      {/* Conveyor bed frame */}
      <mesh position={[0, 0.26, -0.7]} castShadow receiveShadow>
        <boxGeometry args={[1.25, 0.36, 4.8]} />
        <meshStandardMaterial color={PALETTE.slateMid} roughness={0.55} />
      </mesh>
      {/* Moving dark belt top */}
      <mesh position={[0, 0.45, -0.7]}>
        <boxGeometry args={[0.96, 0.04, 4.6]} />
        <meshStandardMaterial color="#27363d" roughness={0.78} />
      </mesh>
      {/* Luggage tunnel arch into aircraft hold */}
      <RoundedBox args={[1.55, 1.38, 1.0]} radius={0.14} smoothness={2} position={[0, 0.72, -2.75]} castShadow>
        <meshStandardMaterial color={PALETTE.slate} roughness={0.42} />
      </RoundedBox>
      <mesh position={[0, 0.65, -2.23]}>
        <planeGeometry args={[1.05, 0.85]} />
        <meshBasicMaterial color="#182328" />
      </mesh>

      {/* Weighing desk beside conveyor */}
      <RoundedBox args={[0.9, 0.88, 0.85]} radius={0.05} smoothness={2} position={[1.15, 0.44, 1.0]} castShadow>
        <meshStandardMaterial color={PALETTE.wallCream} roughness={0.5} />
      </RoundedBox>
      <mesh position={[1.15, 0.92, 1.0]}>
        <boxGeometry args={[0.94, 0.05, 0.88]} />
        <meshStandardMaterial color={PALETTE.timber} roughness={0.58} />
      </mesh>

      {/* Cabin bag 7 kg sizer rack */}
      <group position={[-1.12, 0, 1.35]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[0.48, 0.72, 0.34]} />
          <meshStandardMaterial color={PALETTE.brass} roughness={0.42} metalness={0.35} wireframe />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.54, 0.08, 0.4]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.5} />
        </mesh>
      </group>

      {/* Animated hard-shell suitcases travelling down the belt */}
      {bagColors.map((col, idx) => (
        <group
          key={col}
          ref={(el) => {
            bagRefs.current[idx] = el
          }}
          position={[0, 0.52, 0]}
        >
          <RoundedBox args={[0.58, 0.38, 0.46]} radius={0.06} smoothness={2} castShadow>
            <meshStandardMaterial color={col} roughness={0.42} />
          </RoundedBox>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[0.24, 0.06, 0.05]} />
            <meshStandardMaterial color="#1f2c33" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// ---------- Zone 4: Security Screening Lanes ----------

function SecurityZone({ paused }: { paused: boolean }) {
  const trayRef = useRef<THREE.Group>(null)
  const tRef = useRef(0)

  useFrame((_, delta) => {
    if (!paused) tRef.current += delta * 0.28
    if (trayRef.current) {
      const u = tRef.current % 1
      trayRef.current.position.x = THREE.MathUtils.lerp(-1.55, 1.55, u)
    }
  })

  return (
    <group position={[1.55, 0.23, 0.25]}>
      {/* Primary X-ray screening lane */}
      <group position={[0, 0, -0.55]}>
        {/* Long roller belt */}
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.22, 0.85]} />
          <meshStandardMaterial color={PALETTE.slateLight} roughness={0.48} />
        </mesh>
        {/* Scanner tunnel body */}
        <RoundedBox args={[1.38, 1.26, 1.18]} radius={0.1} smoothness={2} position={[0, 0.72, 0]} castShadow>
          <meshStandardMaterial color={PALETTE.wallCream} roughness={0.42} />
        </RoundedBox>
        <mesh position={[0, 1.37, 0]}>
          <boxGeometry args={[1.28, 0.08, 1.08]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.5} />
        </mesh>
        {/* Dark X-ray aperture */}
        <mesh position={[0, 0.68, 0]}>
          <boxGeometry args={[1.41, 0.54, 0.68]} />
          <meshStandardMaterial color="#1f2d34" roughness={0.8} />
        </mesh>
        {/* Animated security tray gliding through scanner */}
        <group ref={trayRef} position={[0, 0.55, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.5, 0.08, 0.38]} />
            <meshStandardMaterial color="#4f788a" roughness={0.42} />
          </mesh>
          <mesh position={[-0.08, 0.08, 0]}>
            <boxGeometry args={[0.24, 0.06, 0.18]} />
            <meshStandardMaterial color="#d9dfe1" roughness={0.35} metalness={0.3} />
          </mesh>
        </group>
      </group>

      {/* Walk-through metal detector archway */}
      <group position={[0.1, 0, 1.15]}>
        <mesh position={[0, 1.0, -0.48]} castShadow>
          <boxGeometry args={[0.24, 2.0, 0.42]} />
          <meshStandardMaterial color={PALETTE.wallShadow} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.0, 0.48]} castShadow>
          <boxGeometry args={[0.24, 2.0, 0.42]} />
          <meshStandardMaterial color={PALETTE.wallShadow} roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.02, 0]} castShadow>
          <boxGeometry args={[0.3, 0.24, 1.38]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.42} />
        </mesh>
        {/* Calm green ready indicator strip */}
        <mesh position={[-0.16, 2.02, 0]}>
          <boxGeometry args={[0.02, 0.08, 0.72]} />
          <meshBasicMaterial color="#6fcf97" />
        </mesh>
      </group>

      {/* Officer boarding-pass check podium */}
      <RoundedBox args={[0.56, 1.02, 0.6]} radius={0.05} smoothness={2} position={[-1.4, 0.51, 1.15]} castShadow>
        <meshStandardMaterial color={PALETTE.timber} roughness={0.58} />
      </RoundedBox>
    </group>
  )
}

// ---------- Zone 5: Departure Lounge + Flight Board ----------

function LoungeZone({ textures }: { textures: ReturnType<typeof useTerminalTextures> }) {
  return (
    <group position={[3.6, 0.23, 3.2]}>
      {/* Warm circular area rug grounding lounge seats */}
      <mesh position={[-0.4, 0.02, 0.2]} receiveShadow>
        <cylinderGeometry args={[2.1, 2.1, 0.03, 40]} />
        <meshStandardMaterial color="#e5ded0" roughness={0.92} />
      </mesh>

      {/* Departure Information Board */}
      <group position={[1.15, 0, -1.7]} rotation={[0, -0.45, 0]}>
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[2.25, 1.25, 0.14]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.25, 0.08]}>
          <planeGeometry args={[2.1, 1.08]} />
          <meshBasicMaterial map={textures.departureBoard} />
        </mesh>
        <mesh position={[-0.78, 0.4, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 0.8, 12]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.45} />
        </mesh>
        <mesh position={[0.78, 0.4, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 0.8, 12]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.45} />
        </mesh>
      </group>

      {/* Lounge seating clusters in warm terracotta & sage */}
      {[
        { pos: [-1.1, 0, 0.7] as [number, number, number], col: PALETTE.terracotta, rot: 0.25 },
        { pos: [-0.9, 0, -0.45] as [number, number, number], col: PALETTE.sage, rot: 0.25 },
        { pos: [0.35, 0, 1.1] as [number, number, number], col: PALETTE.sageLight, rot: -0.65 },
      ].map(({ pos, col, rot }, idx) => (
        <group key={idx} position={pos} rotation={[0, rot, 0]}>
          <RoundedBox args={[1.38, 0.36, 0.62]} radius={0.08} smoothness={2} position={[0, 0.26, 0]} castShadow>
            <meshStandardMaterial color={col} roughness={0.76} />
          </RoundedBox>
          <RoundedBox args={[1.38, 0.42, 0.16]} radius={0.06} smoothness={2} position={[0, 0.56, -0.24]} castShadow>
            <meshStandardMaterial color={col} roughness={0.78} />
          </RoundedBox>
        </group>
      ))}

      {/* Small coffee kiosk counter with globe pendant light */}
      <group position={[-2.6, 0, 1.85]}>
        <RoundedBox args={[1.3, 0.82, 0.65]} radius={0.06} smoothness={2} position={[0, 0.41, 0]} castShadow>
          <meshStandardMaterial color={PALETTE.timber} roughness={0.58} />
        </RoundedBox>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[1.36, 0.06, 0.72]} />
          <meshStandardMaterial color={PALETTE.wallCream} roughness={0.4} />
        </mesh>
      </group>

      {/* Indoor decorative potted trees */}
      <StudioTree position={[1.35, 0.02, 1.75]} scale={0.75} />
      <StudioTree position={[-2.1, 0.02, -0.7]} scale={0.62} />
    </group>
  )
}

// ---------- Zone 6: Boarding Gate, Glass Jetbridge & Parked Hero Aircraft ----------

function GateAndAircraft({
  textures,
  paused,
}: {
  textures: ReturnType<typeof useTerminalTextures>
  paused: boolean
}) {
  const beaconRef = useRef<THREE.MeshStandardMaterial>(null)

  useFrame(({ clock }) => {
    if (!beaconRef.current || paused) return
    const pulse = 0.5 + 0.5 * Math.sin(clock.getElapsedTime() * 4.2)
    beaconRef.current.emissiveIntensity = 0.35 + pulse * 1.4
  })

  return (
    <group>
      {/* Airside tarmac concrete apron */}
      <mesh position={[9.65, 0.13, 0]} receiveShadow>
        <boxGeometry args={[8.1, 0.08, 15.8]} />
        <meshStandardMaterial map={textures.tarmacStencil} roughness={0.78} />
      </mesh>

      {/* Gate A4 podium inside terminal */}
      <group position={[4.7, 0.23, 0.25]}>
        <RoundedBox args={[0.78, 0.96, 1.05]} radius={0.06} smoothness={2} position={[0, 0.48, 0]} castShadow>
          <meshStandardMaterial color={PALETTE.slate} roughness={0.42} />
        </RoundedBox>
        <mesh position={[0, 0.99, 0]}>
          <boxGeometry args={[0.84, 0.06, 1.1]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.45} />
        </mesh>
        {/* Gate A4 illuminated sign blade */}
        <mesh position={[0.45, 2.38, 0]} castShadow>
          <boxGeometry args={[1.15, 0.44, 0.1]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.4} />
        </mesh>
        <mesh position={[0.45, 2.38, 0.06]}>
          <planeGeometry args={[1.08, 0.38]} />
          <meshBasicMaterial map={textures.gateSign} />
        </mesh>
      </group>

      {/* Glass-walled boarding bridge (Jetbridge) connecting terminal to aircraft */}
      <group position={[7.65, 1.18, -0.35]} rotation={[0, 0.28, -0.06]}>
        {/* Bridge floor */}
        <mesh position={[0, -0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.16, 1.12]} />
          <meshStandardMaterial color={PALETTE.slateMid} roughness={0.5} />
        </mesh>
        {/* Bridge glass walls */}
        <mesh position={[0, 0.08, 0.54]}>
          <boxGeometry args={[4.2, 0.72, 0.06]} />
          <meshPhysicalMaterial
            color={PALETTE.skyGlassHi}
            roughness={0.14}
            transparent
            opacity={0.58}
          />
        </mesh>
        <mesh position={[0, 0.08, -0.54]}>
          <boxGeometry args={[4.2, 0.72, 0.06]} />
          <meshPhysicalMaterial
            color={PALETTE.skyGlassHi}
            roughness={0.14}
            transparent
            opacity={0.58}
          />
        </mesh>
        {/* Roof + warm terracotta stripe */}
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[4.4, 0.14, 1.18]} />
          <meshStandardMaterial color={PALETTE.wallCream} roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.48, 0.6]}>
          <boxGeometry args={[4.3, 0.06, 0.03]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.5} />
        </mesh>
        {/* Support pillar & wheels reaching tarmac */}
        <mesh position={[0.75, -0.78, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.15, 0.85, 12]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.48} />
        </mesh>
        <mesh position={[0.75, -1.16, 0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 0.12, 14]} />
          <meshStandardMaterial color="#1f282e" roughness={0.85} />
        </mesh>
        <mesh position={[0.75, -1.16, -0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 0.12, 14]} />
          <meshStandardMaterial color="#1f282e" roughness={0.85} />
        </mesh>
      </group>

      {/* Hero Parked Commercial Passenger Aircraft */}
      <group position={[10.55, 1.25, -1.55]} rotation={[0, -0.32, 0]} scale={0.94}>
        {/* Main smooth fuselage */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.68, 5.2, 16, 28]} />
          <meshStandardMaterial color={PALETTE.planeWhite} roughness={0.28} metalness={0.08} />
        </mesh>
        {/* Terracotta & sage signature cheatline stripe */}
        <mesh position={[0, -0.08, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.692, 0.692, 4.9, 28, 1, true, 0.9, 1.35]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.08, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.692, 0.692, 4.9, 28, 1, true, Math.PI + 0.9, 1.35]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
        {/* Cockpit wrap windshield */}
        <mesh position={[0, 0.25, 2.75]} rotation={[0.42, 0, 0]}>
          <boxGeometry args={[0.78, 0.24, 0.56]} />
          <meshStandardMaterial color="#1e323c" roughness={0.14} metalness={0.35} />
        </mesh>
        {/* Subtle passenger window dots */}
        {Array.from({ length: 10 }, (_, idx) => (
          <group key={idx}>
            <mesh position={[0.675, 0.14, 1.75 - idx * 0.42]}>
              <boxGeometry args={[0.02, 0.1, 0.08]} />
              <meshBasicMaterial color="#2c414b" />
            </mesh>
            <mesh position={[-0.675, 0.14, 1.75 - idx * 0.42]}>
              <boxGeometry args={[0.02, 0.1, 0.08]} />
              <meshBasicMaterial color="#2c414b" />
            </mesh>
          </group>
        ))}

        {/* Swept main wings */}
        <mesh position={[-2.15, -0.26, 0.12]} rotation={[0, 0.34, 0.06]} castShadow receiveShadow>
          <boxGeometry args={[3.9, 0.12, 1.1]} />
          <meshStandardMaterial color={PALETTE.planeBelly} roughness={0.36} metalness={0.12} />
        </mesh>
        <mesh position={[2.15, -0.26, 0.12]} rotation={[0, -0.34, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[3.9, 0.12, 1.1]} />
          <meshStandardMaterial color={PALETTE.planeBelly} roughness={0.36} metalness={0.12} />
        </mesh>
        {/* Wingtip terracotta winglets */}
        <mesh position={[-3.95, 0.12, -0.52]} rotation={[0, 0.34, -0.22]} castShadow>
          <boxGeometry args={[0.08, 0.65, 0.42]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.38} />
        </mesh>
        <mesh position={[3.95, 0.12, -0.52]} rotation={[0, -0.34, 0.22]} castShadow>
          <boxGeometry args={[0.08, 0.65, 0.42]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.38} />
        </mesh>

        {/* Twin under-wing turbofan engines */}
        {[-1.55, 1.55].map((x) => (
          <group key={x} position={[x, -0.56, 0.52]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.3, 0.27, 1.15, 20]} />
              <meshStandardMaterial color={PALETTE.planeWhite} roughness={0.3} metalness={0.15} />
            </mesh>
            <mesh position={[0, 0, 0.58]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.25, 0.25, 0.04, 20]} />
              <meshStandardMaterial color="#25343c" roughness={0.5} metalness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Vertical tail stabilizer (Musafir terracotta + sage fin) */}
        <mesh position={[0, 1.05, -2.55]} rotation={[-0.36, 0, 0]} castShadow>
          <boxGeometry args={[0.14, 1.75, 1.15]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.52, -2.42]} rotation={[-0.36, 0, 0]}>
          <boxGeometry args={[0.16, 0.45, 1.08]} />
          <meshStandardMaterial color={PALETTE.sage} roughness={0.42} />
        </mesh>
        {/* Horizontal tailplanes */}
        <mesh position={[0, 0.06, -2.75]} castShadow>
          <boxGeometry args={[2.5, 0.08, 0.62]} />
          <meshStandardMaterial color={PALETTE.planeBelly} roughness={0.35} />
        </mesh>

        {/* Nose & main landing gear */}
        <mesh position={[0, -0.82, 2.0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.72, 10]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.5} />
        </mesh>
        <mesh position={[0, -1.06, 2.0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.14, 14]} />
          <meshStandardMaterial color="#1d252a" roughness={0.85} />
        </mesh>
        {[-0.85, 0.85].map((x) => (
          <group key={x} position={[x, -0.82, -0.15]}>
            <mesh>
              <cylinderGeometry args={[0.07, 0.07, 0.72, 10]} />
              <meshStandardMaterial color={PALETTE.slate} roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.24, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.18, 0.18, 0.2, 14]} />
              <meshStandardMaterial color="#1d252a" roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Top pulsing anti-collision beacon */}
        <mesh position={[0, 0.74, 0.2]}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshStandardMaterial
            ref={beaconRef}
            color="#e57a50"
            emissive="#e57a50"
            emissiveIntensity={0.9}
          />
        </mesh>
        {/* Wingtip nav lights */}
        <mesh position={[-3.95, 0.45, -0.52]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshBasicMaterial color="#df5e5e" />
        </mesh>
        <mesh position={[3.95, 0.45, -0.52]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshBasicMaterial color="#4fb286" />
        </mesh>
      </group>

      {/* Miniature ground baggage tug + cart */}
      <group position={[8.6, 0.2, 4.35]} rotation={[0, 0.35, 0]}>
        <RoundedBox args={[0.82, 0.46, 1.3]} radius={0.08} smoothness={2} position={[0, 0.28, 0]} castShadow>
          <meshStandardMaterial color={PALETTE.sage} roughness={0.48} />
        </RoundedBox>
        <RoundedBox args={[0.78, 0.34, 0.96]} radius={0.05} smoothness={2} position={[0, 0.24, -1.45]} castShadow>
          <meshStandardMaterial color={PALETTE.wallCream} roughness={0.55} />
        </RoundedBox>
      </group>
    </group>
  )
}

// ---------- Animated Passenger Path & Stylized Moving Flyer ("One journey" mode) ----------

function PassengerFlowRibbon({
  active,
  paused,
  onJourneyStageChange,
}: {
  active: boolean
  paused: boolean
  onJourneyStageChange?: (stageId: AirportStageId) => void
}) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(JOURNEY_POINTS), [])
  const tubeGeom = useMemo(() => new THREE.TubeGeometry(curve, 96, 0.065, 10, false), [curve])
  const flyerRef = useRef<THREE.Group>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const uRef = useRef(0)
  const lastStageRef = useRef<AirportStageId>('entrance')
  const tmpPos = useMemo(() => new THREE.Vector3(), [])
  const tmpLook = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    return () => {
      tubeGeom.dispose()
    }
  }, [tubeGeom])

  useFrame(({ clock }, delta) => {
    if (!flyerRef.current) return
    if (active && !paused) {
      uRef.current = (uRef.current + delta * 0.085) % 1
    } else if (!active) {
      uRef.current = 0
    }
    const u = uRef.current
    curve.getPointAt(u, tmpPos)
    curve.getPointAt(Math.min(u + 0.02, 1), tmpLook)
    flyerRef.current.position.copy(tmpPos)
    flyerRef.current.position.y += Math.sin(clock.getElapsedTime() * 6) * (active && !paused ? 0.035 : 0)
    flyerRef.current.lookAt(tmpLook)

    if (haloRef.current) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 4.5) * 0.14
      haloRef.current.scale.set(s, s, 1)
    }

    if (active && onJourneyStageChange) {
      const match = JOURNEY_STAGE_BREAKS.find((b) => u < b.threshold)?.id ?? 'gate'
      if (match !== lastStageRef.current) {
        lastStageRef.current = match
        onJourneyStageChange(match)
      }
    }
  })

  return (
    <group>
      {/* Subtle inlaid floor wayfinding ribbon */}
      <mesh geometry={tubeGeom}>
        <meshStandardMaterial
          color={active ? PALETTE.terracotta : '#d49d80'}
          emissive={active ? PALETTE.terracotta : '#000000'}
          emissiveIntensity={active ? 0.42 : 0}
          roughness={0.45}
          transparent
          opacity={active ? 0.94 : 0.45}
        />
      </mesh>

      {/* Stylized flyer avatar following the route in "One journey" mode */}
      <group ref={flyerRef} visible={active}>
        {/* Body */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.34, 8, 14]} />
          <meshStandardMaterial color={PALETTE.slate} roughness={0.4} />
        </mesh>
        {/* Head */}
        <mesh position={[0, 0.88, 0]} castShadow>
          <sphereGeometry args={[0.16, 14, 14]} />
          <meshStandardMaterial color="#e8c3a5" roughness={0.55} />
        </mesh>
        {/* Rolling cabin bag trailing right beside flyer */}
        <mesh position={[0.28, 0.24, -0.18]} castShadow>
          <boxGeometry args={[0.2, 0.32, 0.16]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.42} />
        </mesh>
        {/* Pulsing soft ring under flyer feet */}
        <mesh ref={haloRef} position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.46, 28]} />
          <meshBasicMaterial color={PALETTE.terracotta} transparent opacity={0.8} depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}

// ---------- Interactive Floating Zone Markers ----------

function ZoneMarkers({
  visible,
  activeStageId,
  onSelectStage,
}: {
  visible: boolean
  activeStageId: AirportStageId
  onSelectStage: (stageId: AirportStageId) => void
}) {
  if (!visible) return null
  return (
    <>
      {AIRPORT_STAGES.map((stage) => {
        const isActive = stage.id === activeStageId
        return (
          <Html
            key={stage.id}
            position={[stage.markerPosition[0], stage.markerPosition[1] + 0.55, stage.markerPosition[2]]}
            center
            zIndexRange={[15, 0]}
            style={{ pointerEvents: 'auto' }}
          >
            <button
              type="button"
              className={`zone-pin-3d ${isActive ? 'is-active' : 'is-compact'}`}
              onClick={(e) => {
                e.stopPropagation()
                onSelectStage(stage.id)
              }}
              aria-pressed={isActive}
              aria-label={`Inspect ${stage.label}`}
              title={stage.label}
            >
              <span className="zone-pin-num">{stage.index + 1}</span>
              <span className="zone-pin-label">{stage.shortLabel}</span>
            </button>
          </Html>
        )
      })}
    </>
  )
}

// ---------- Base Architectural Plinth ----------

function ArchitecturalPlinth({ textures }: { textures: ReturnType<typeof useTerminalTextures> }) {
  return (
    <group>
      {/* Heavy honed limestone base slab */}
      <RoundedBox args={[27.8, 0.86, 17.6]} radius={0.38} smoothness={4} position={[0.45, -0.36, 0]} receiveShadow castShadow>
        <meshStandardMaterial color={PALETTE.plinthOuter} roughness={0.76} />
      </RoundedBox>
      {/* Slightly recessed warm inner deck */}
      <RoundedBox args={[26.8, 0.16, 16.6]} radius={0.22} smoothness={3} position={[0.45, 0.04, 0]} receiveShadow>
        <meshStandardMaterial color={PALETTE.plinthInner} roughness={0.7} />
      </RoundedBox>
      {/* Hairline terracotta architectural accent band along front edge */}
      <mesh position={[0.45, -0.05, 8.81]}>
        <boxGeometry args={[26.6, 0.075, 0.04]} />
        <meshStandardMaterial color={PALETTE.plinthTrim} roughness={0.5} />
      </mesh>
      {/* Subtle architectural stage legend printed along front bevel */}
      <mesh position={[0.45, -0.44, 8.82]}>
        <planeGeometry args={[22.0, 0.62]} />
        <meshBasicMaterial map={textures.legendStrip} transparent opacity={0.95} />
      </mesh>
    </group>
  )
}

// ---------- Full Diorama Assembly ----------

function AirportDiorama({
  mode,
  activeStageId,
  paused,
  onSelectStage,
  onJourneyStageChange,
}: Pick<
  AirportCanvasProps,
  'mode' | 'activeStageId' | 'paused' | 'onSelectStage' | 'onJourneyStageChange'
>) {
  const textures = useTerminalTextures()
  const isCutaway = mode !== 'terminal'
  const showMarkers = mode === 'zones' || mode === 'cutaway'
  const isJourney = mode === 'journey'

  const activeStage = AIRPORT_STAGES.find((s) => s.id === activeStageId) ?? AIRPORT_STAGES[0]

  return (
    <group>
      <ArchitecturalPlinth textures={textures} />
      <ArrivalCurb paused={paused} />
      <TerminalStructure cutaway={isCutaway} textures={textures} />
      <CheckInZone textures={textures} />
      <BaggageZone paused={paused} />
      <SecurityZone paused={paused} />
      <LoungeZone textures={textures} />
      <GateAndAircraft textures={textures} paused={paused} />
      <PassengerFlowRibbon
        active={isJourney}
        paused={paused}
        onJourneyStageChange={onJourneyStageChange}
      />

      {/* Highlight ring beneath currently selected zone */}
      <ZoneHighlight
        position={[activeStage.cameraTarget[0], 0, activeStage.cameraTarget[2]]}
        radius={activeStage.id === 'gate' ? 2.6 : 1.9}
        active={mode === 'zones' || mode === 'journey'}
      />

      <ZoneMarkers
        visible={showMarkers}
        activeStageId={activeStageId}
        onSelectStage={onSelectStage}
      />
    </group>
  )
}

// ---------- Smart Damped Camera Controller (never fights user drag!) ----------

function CameraRig({
  cameraPreset,
  activeStageId,
  resetKey,
}: {
  cameraPreset: CameraPreset
  activeStageId: AirportStageId
  resetKey: number
}) {
  const { camera, size } = useThree()
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const transitioningRef = useRef(false)
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position))
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target))
  const initializedRef = useRef(false)

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1)
    const portraitScale = aspect < 0.8 ? 1.55 : aspect < 1.1 ? 1.25 : 1.0

    if (cameraPreset === 'zone') {
      const stage = AIRPORT_STAGES.find((s) => s.id === activeStageId) ?? AIRPORT_STAGES[0]
      desiredPos.current.set(
        stage.cameraPosition[0],
        stage.cameraPosition[1],
        stage.cameraPosition[2] * Math.min(portraitScale, 1.3),
      )
      desiredTarget.current.set(...stage.cameraTarget)
    } else {
      const preset = CAMERA_PRESETS[cameraPreset]
      desiredPos.current.set(
        preset.position[0],
        preset.position[1] * (cameraPreset === 'overview' ? portraitScale : 1),
        preset.position[2] * portraitScale,
      )
      desiredTarget.current.set(
        preset.target[0],
        aspect < 0.8 ? preset.target[1] - 2.2 : preset.target[1],
        preset.target[2],
      )
    }
    if (!initializedRef.current) {
      initializedRef.current = true
      camera.position.copy(desiredPos.current)
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current)
        controlsRef.current.update()
      }
      transitioningRef.current = false
      return
    }
    transitioningRef.current = true
  }, [cameraPreset, activeStageId, resetKey, size.width, size.height, camera])

  useFrame(() => {
    if (!transitioningRef.current || !controlsRef.current) return
    camera.position.lerp(desiredPos.current, 0.1)
    controlsRef.current.target.lerp(desiredTarget.current, 0.1)
    controlsRef.current.update()

    if (
      camera.position.distanceTo(desiredPos.current) < 0.08 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08
    ) {
      transitioningRef.current = false
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      minDistance={9}
      maxDistance={64}
      minPolarAngle={Math.PI * 0.14}
      maxPolarAngle={Math.PI * 0.47}
      onStart={() => {
        transitioningRef.current = false
      }}
    />
  )
}

// ---------- Safe WebGL Error Boundary ----------

class CanvasErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="canvas-fallback" role="status">
          <strong>3D view unavailable on this browser</strong>
          <p>Use the stage selector below to read each step of the airport journey.</p>
        </div>
      )
    }
    return this.props.children
  }
}

export function AirportCanvas(props: AirportCanvasProps) {
  const [contextLost, setContextLost] = useState(false)

  return (
    <CanvasErrorBoundary>
      <div className="airport-canvas">
        {contextLost ? (
          <div className="canvas-fallback" role="status">
            <strong>Graphics context paused</strong>
            <p>Reload the page to resume the interactive airport view.</p>
          </div>
        ) : (
          <Canvas
            shadows="percentage"
            dpr={[1, 2]}
            camera={{ position: CAMERA_PRESETS.overview.position, fov: 33, near: 0.2, far: 160 }}
            gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement
              canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault()
                setContextLost(true)
              })
            }}
          >
            <fog attach="fog" args={[PALETTE.studioBg, 58, 120]} />

            {/* Crisp architectural daylight rig */}
            <hemisphereLight args={['#f4f8fa', '#cfc3b3', 1.15]} />
            <directionalLight
              position={[16, 26, 18]}
              intensity={2.25}
              color="#fff6e7"
              castShadow
              shadow-mapSize={[2048, 2048]}
              shadow-camera-left={-22}
              shadow-camera-right={22}
              shadow-camera-top={18}
              shadow-camera-bottom={-18}
              shadow-camera-near={4}
              shadow-camera-far={76}
              shadow-bias={-0.0004}
              shadow-normalBias={0.04}
            />
            <directionalLight position={[-18, 12, -16]} intensity={0.72} color="#cfe4ef" />

            {/* Local procedural studio reflections (zero network HDR fetches) */}
            <Environment resolution={256} frames={1}>
              <Lightformer intensity={1.8} position={[0, 12, 4]} rotation={[Math.PI / 2, 0, 0]} scale={[24, 16, 1]} color="#fffaf0" />
              <Lightformer intensity={1.2} position={[-14, 6, 8]} rotation={[0, Math.PI / 2, 0]} scale={[14, 8, 1]} color="#dcecf4" />
              <Lightformer intensity={0.9} position={[14, 6, -6]} rotation={[0, -Math.PI / 2, 0]} scale={[14, 8, 1]} color="#f5e6d3" />
            </Environment>

            <Suspense fallback={null}>
              <AirportDiorama
                mode={props.mode}
                activeStageId={props.activeStageId}
                paused={props.paused}
                onSelectStage={props.onSelectStage}
                onJourneyStageChange={props.onJourneyStageChange}
              />
              <ContactShadows
                position={[0.45, -0.84, 0]}
                opacity={0.32}
                scale={42}
                blur={2.4}
                far={14}
                color="#334b54"
              />
            </Suspense>

            <CameraRig
              cameraPreset={props.cameraPreset}
              activeStageId={props.activeStageId}
              resetKey={props.resetKey}
            />
          </Canvas>
        )}
      </div>
    </CanvasErrorBoundary>
  )
}
