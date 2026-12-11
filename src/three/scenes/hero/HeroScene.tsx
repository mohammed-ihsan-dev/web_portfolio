'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { bus } from '@/lib/scene-bus';
import { range } from '@/lib/math';
import * as THREE from 'three';
import { solved } from '../../director/director';
import { heroLayout } from './heroLayout';
import { buildHandGeometry, POINTING, RELAXED_OPEN } from './handGeometry';
import { MacBook, MACBOOK } from '../../props/MacBook';

/** Plaster/stone look: subtle procedural grain + cavity darkening, no textures to download. */
function createStoneMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: '#d2cabe', roughness: 0.8, metalness: 0 });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStonePos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStonePos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vStonePos;
float stoneHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float stoneNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(stoneHash(i), stoneHash(i + vec3(1,0,0)), f.x), mix(stoneHash(i + vec3(0,1,0)), stoneHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(stoneHash(i + vec3(0,0,1)), stoneHash(i + vec3(1,0,1)), f.x), mix(stoneHash(i + vec3(0,1,1)), stoneHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float grain = stoneNoise(vStonePos * 9.0) * 0.6 + stoneNoise(vStonePos * 31.0) * 0.4;
float vein = smoothstep(0.62, 0.7, stoneNoise(vStonePos * 2.2 + 4.0));
diffuseColor.rgb *= 0.88 + grain * 0.18 - vein * 0.06;`,
      );
  };
  return mat;
}

/** Tip of the pointing (index) finger in hand-local space: the furthest point along +X. */
function fingertip(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute('position');
  let maxX = -Infinity;
  for (let i = 0; i < pos.count; i++) maxX = Math.max(maxX, pos.getX(i));
  const tip = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getX(i) < maxX - 0.04) continue;
    tip.x += pos.getX(i);
    tip.y += pos.getY(i);
    tip.z += pos.getZ(i);
    n++;
  }
  return tip.divideScalar(Math.max(1, n));
}

export function HeroScene() {
  const root = useRef<THREE.Group>(null);
  const lower = useRef<THREE.Mesh>(null);
  const upper = useRef<THREE.Mesh>(null);
  const laptop = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);

  const { lowerGeo, upperGeo, stone, tip } = useMemo(() => {
    const upperGeo = buildHandGeometry(POINTING);
    return {
      lowerGeo: buildHandGeometry(RELAXED_OPEN),
      upperGeo,
      stone: createStoneMaterial(),
      tip: fingertip(upperGeo),
    };
  }, []);
  const camera = useThree((s) => s.camera);
  const vTip = useMemo(() => new THREE.Vector3(), []);
  const last = useRef({ x: -1, y: -1, vis: '' });
  useEffect(
    () => () => {
      lowerGeo.dispose();
      upperGeo.dispose();
      stone.dispose();
    },
    [lowerGeo, upperGeo, stone],
  );

  const L = heroLayout.lowerHand;
  const U = heroLayout.upperHand;

  useFrame((state) => {
    const g = root.current;
    if (!g) return;
    const h = solved.hero;
    g.visible = h.show;
    if (!h.show) return;
    const t = state.clock.elapsedTime;

    lower.current!.position.set(...L.position).add(h.lowerOffset);
    upper.current!.position.set(...U.position).add(h.upperOffset);
    // The reaching hand breathes slowly; the lower one stays still so the character stays planted.
    upper.current!.position.y += Math.sin(t * 0.45) * 0.03;
    upper.current!.rotation.z = U.rotation[2] + Math.sin(t * 0.35) * 0.012;
    // First touch: while held the finger leans in toward him (eased), then settles back.
    const tr = bus.trust;
    const lean = tr.state === 'completed' ? 0 : Math.sin((Math.min(1, tr.hold) * Math.PI) / 2) * (1 - tr.done);
    upper.current!.position.x -= lean * 0.07;
    upper.current!.position.y -= lean * 0.05;
    upper.current!.rotation.z += lean * 0.025;

    // Pin the HTML indicator to the fingertip (world → screen), every rendered frame.
    const el = tr.el;
    if (el) {
      upper.current!.updateMatrixWorld();
      vTip.copy(tip).applyMatrix4(upper.current!.matrixWorld).project(camera);
      const x = Math.round(((vTip.x + 1) / 2) * state.size.width * 10) / 10;
      const y = Math.round(((1 - vTip.y) / 2) * state.size.height * 10) / 10;
      // only in the opening frame of the hero: scrolling on hands the stage to the scroll story
      const vis = h.p < 0.03 && vTip.z < 1 ? 'shown' : 'hidden';
      const L = last.current;
      if (x !== L.x || y !== L.y) {
        el.style.setProperty('--tip-x', `${x}px`);
        el.style.setProperty('--tip-y', `${y}px`);
        L.x = x;
        L.y = y;
      }
      el.style.setProperty('--trust-fade', String(1 - range(h.p, 0.004, 0.03)));
      if (vis !== L.vis) {
        el.dataset.tip = vis;
        L.vis = vis;
      }
    }

    // On his lap while he types; once closed it is set down on the palm beside him.
    const lap = laptop.current!;
    // The seated render carries its own MacBook; the 3D one takes over at the hand-over.
    lap.visible = h.laptopVisible;
    const a = h.laptopAside;
    lap.position.lerpVectors(heroLayout.laptop.lap, heroLayout.laptop.aside, a).add(h.lowerOffset);
    lap.position.y += Math.sin(Math.PI * a) * 0.08;
    lap.quaternion.slerpQuaternions(heroLayout.laptop.lapQuaternion, heroLayout.laptop.asideQuaternion, a);
    lid.current!.rotation.x = -MACBOOK.openAngle * h.lid;
  });

  return (
    <group ref={root}>
      <mesh
        ref={lower}
        geometry={lowerGeo}
        material={stone}
        position={L.position}
        rotation={L.rotation}
        scale={L.scale}
        castShadow
        receiveShadow
      />
      <mesh
        ref={upper}
        geometry={upperGeo}
        material={stone}
        position={U.position}
        rotation={U.rotation}
        scale={U.scale}
        castShadow
        receiveShadow
      />
      <MacBook ref={laptop} lidRef={lid} />
    </group>
  );
}
