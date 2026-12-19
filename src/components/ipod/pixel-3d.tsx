"use client";

import { useEnglish } from "@/components/pocketpod/language";
import { useCallback, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { createPixelScreenTextures, RadioDeckCanvasController } from "./pixel-screen-textures";

const TAU = Math.PI * 2;

export type PixelStageSkin = {
  railColor: string;
  backColor: string;
  visorColor: string;
  metalness: number;
  roughness: number;
};

export const PIXEL_STAGE_SKINS: PixelStageSkin[] = [
  { railColor: "#e4e4e7", backColor: "#d6d5d0", visorColor: "#c8c7c2", metalness: 0.92, roughness: 0.16 }, // 01 Split Menu · Classic Silver
  { railColor: "#e4e4e7", backColor: "#d6d5d0", visorColor: "#c8c7c2", metalness: 0.92, roughness: 0.16 }, // 02 Now Playing · Classic Silver
  { railColor: "#e4e4e7", backColor: "#d6d5d0", visorColor: "#c8c7c2", metalness: 0.92, roughness: 0.16 }, // 03 Cover Flow · Classic Silver
  { railColor: "#e4e4e7", backColor: "#d6d5d0", visorColor: "#c8c7c2", metalness: 0.92, roughness: 0.16 }, // 04 Staggered Photos · Classic Silver
];

type Pose = { yaw: number; pitch: number; roll: number; lift: number };

const STAGE_POSES: Pose[] = [
  { yaw: -0.26, pitch: 0.05, roll: -0.025, lift: 0 },
  { yaw: 0.28, pitch: -0.04, roll: 0.025, lift: 0.015 },
  { yaw: TAU - 0.24, pitch: 0.05, roll: -0.02, lift: -0.01 },
  { yaw: TAU + 0.14, pitch: 0.03, roll: 0.015, lift: 0 },
];

function clamp(v: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smoothstep(t: number) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

const _cornerWorld = new THREE.Vector3();

function getLocalBoxCorners(root: THREE.Object3D): THREE.Vector3[] {
  const prevRotZ = root.rotation.z;
  root.rotation.z = 0;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  root.rotation.z = prevRotZ;
  root.updateMatrixWorld(true);
  box.expandByScalar(0.018);
  const { min, max } = box;
  return [
    new THREE.Vector3(min.x, min.y, min.z),
    new THREE.Vector3(min.x, min.y, max.z),
    new THREE.Vector3(min.x, max.y, min.z),
    new THREE.Vector3(min.x, max.y, max.z),
    new THREE.Vector3(max.x, min.y, min.z),
    new THREE.Vector3(max.x, min.y, max.z),
    new THREE.Vector3(max.x, max.y, min.z),
    new THREE.Vector3(max.x, max.y, max.z),
  ];
}

function computeSafeCameraZ(
  camera: THREE.PerspectiveCamera,
  phoneRoot: THREE.Object3D,
  localCorners: readonly THREE.Vector3[],
  baseZ: number,
  fill = 0.88,
): number {
  phoneRoot.updateMatrixWorld(true);
  const halfFovTan = Math.tan((camera.fov * Math.PI) / 360) * fill;
  const halfHorizTan = halfFovTan * Math.max(0.1, camera.aspect);
  const camX = camera.position.x;
  const camY = camera.position.y;
  let reqZ = baseZ;
  for (let i = 0; i < localCorners.length; i += 1) {
    _cornerWorld.copy(localCorners[i]).applyMatrix4(phoneRoot.matrixWorld);
    const needY = _cornerWorld.z + Math.abs(_cornerWorld.y - camY) / halfFovTan;
    const needX = _cornerWorld.z + Math.abs(_cornerWorld.x - camX) / halfHorizTan;
    if (needY > reqZ) reqZ = needY;
    if (needX > reqZ) reqZ = needX;
  }
  return reqZ;
}

function createRoundedShape(w: number, h: number, r: number) {
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

function createUvNormalizedRoundedPlane(w: number, h: number, r: number, landscape = false) {
  const shape = createRoundedShape(w, h, r);
  const geo = new THREE.ShapeGeometry(shape, 24);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    if (landscape) {
      // Phone rotated +90 deg around Z: top (+y) becomes left (u=0), right (+x) becomes top (v=1)
      uvs[i * 2] = (h / 2 - y) / h;
      uvs[i * 2 + 1] = (x + w / 2) / w;
    } else {
      uvs[i * 2] = (x + w / 2) / w;
      uvs[i * 2 + 1] = (y + h / 2) / h;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geo;
}

export function buildPixel9ProModel(initialTex: THREE.Texture, opts: { landscape?: boolean } = {}) {
  const root = new THREE.Group();
  const W = 0.728;
  const H = 1.54;
  const D = 0.082;
  const R = 0.132;

  // 1. Polished aluminum outer frame rail
  const frameShape = createRoundedShape(W, H, R);
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: D - 0.014,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 5,
    curveSegments: 28,
  });
  frameGeo.center();
  const railMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(PIXEL_STAGE_SKINS[0].railColor),
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.4,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.25,
  });
  const frameMesh = new THREE.Mesh(frameGeo, railMat);
  root.add(frameMesh);

  // 2. Matte satin back glass
  const backGeo = createUvNormalizedRoundedPlane(W - 0.022, H - 0.022, R - 0.011);
  const backMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(PIXEL_STAGE_SKINS[0].backColor),
    metalness: 0.12,
    roughness: 0.44,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
    envMapIntensity: 0.9,
  });
  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -D / 2 - 0.0008;
  root.add(backMesh);

  // Subtle back Google "G" disc accent
  const gMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    metalness: 0.95,
    roughness: 0.18,
    transparent: true,
    opacity: 0.28,
  });
  const gRing = new THREE.Mesh(new THREE.RingGeometry(0.036, 0.048, 32, 1, 0.35, Math.PI * 1.65), gMat);
  gRing.rotation.y = Math.PI;
  gRing.position.set(0, 0.01, -D / 2 - 0.0018);
  root.add(gRing);
  const gBar = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 0.012), gMat);
  gBar.rotation.y = Math.PI;
  gBar.position.set(-0.022, 0.01, -D / 2 - 0.0018);
  root.add(gBar);

  // 3. Signature Pixel 9 Pro Pill Camera Bar Visor (protruding 3D module on back)
  const visorGroup = new THREE.Group();
  visorGroup.position.set(0, 0.45, -D / 2 - 0.002);

  const visorW = W * 0.87;
  const visorH = 0.22;
  const visorShape = createRoundedShape(visorW, visorH, visorH / 2);
  const visorGeo = new THREE.ExtrudeGeometry(visorShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 4,
    curveSegments: 24,
  });
  visorGeo.translate(0, 0, -0.028);
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(PIXEL_STAGE_SKINS[0].visorColor),
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.35,
    envMapIntensity: 1.2,
  });
  const visorBody = new THREE.Mesh(visorGeo, visorMat);
  visorGroup.add(visorBody);

  // Obsidian inner visor glass
  const glassPillGeo = createUvNormalizedRoundedPlane(visorW - 0.046, visorH - 0.044, (visorH - 0.044) / 2);
  const glassPillMat = new THREE.MeshPhysicalMaterial({
    color: "#090a0d",
    metalness: 0.25,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35,
  });
  const glassPill = new THREE.Mesh(glassPillGeo, glassPillMat);
  glassPill.rotation.y = Math.PI;
  glassPill.position.z = -0.0348;
  visorGroup.add(glassPill);

  // Three rear lenses + sapphire tint + periscope telephoto square
  const lensRimMat = new THREE.MeshStandardMaterial({ color: "#27272a", metalness: 0.88, roughness: 0.22 });
  const sapphireMat = new THREE.MeshPhysicalMaterial({
    color: "#111c36",
    metalness: 0.15,
    roughness: 0.05,
    clearcoat: 1,
    envMapIntensity: 1.6,
  });

  const lensPositions = [-0.155, -0.022, 0.115];
  lensPositions.forEach((lx, idx) => {
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.034, 0.046, 28), lensRimMat);
    rim.rotation.y = Math.PI;
    rim.position.set(lx, 0, -0.0355);
    visorGroup.add(rim);

    if (idx === 2) {
      // 5x Periscope rounded square prism window
      const prism = new THREE.Mesh(createUvNormalizedRoundedPlane(0.042, 0.034, 0.008), sapphireMat);
      prism.rotation.y = Math.PI;
      prism.position.set(lx, 0, -0.0358);
      visorGroup.add(prism);
    } else {
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.032, 28), sapphireMat);
      glass.rotation.y = Math.PI;
      glass.position.set(lx, 0, -0.0358);
      visorGroup.add(glass);
    }
  });

  // Flash + thermometer dot on the right of camera visor
  const flashMat = new THREE.MeshStandardMaterial({ color: "#f6ebd4", metalness: 0.2, roughness: 0.25 });
  const flashMesh = new THREE.Mesh(new THREE.CircleGeometry(0.017, 20), flashMat);
  flashMesh.rotation.y = Math.PI;
  flashMesh.position.set(0.215, 0.02, -0.0356);
  visorGroup.add(flashMesh);

  const sensorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.01, 16),
    new THREE.MeshStandardMaterial({ color: "#27272a", roughness: 0.2 }),
  );
  sensorMesh.rotation.y = Math.PI;
  sensorMesh.position.set(0.215, -0.024, -0.0356);
  visorGroup.add(sensorMesh);

  root.add(visorGroup);

  // 4. Front Actua OLED bezel + dual-texture transition screen shader
  const bezelGeo = createUvNormalizedRoundedPlane(W - 0.018, H - 0.018, R - 0.009);
  const bezelMat = new THREE.MeshPhysicalMaterial({
    color: "#040406",
    metalness: 0.1,
    roughness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.position.z = D / 2 + 0.0008;
  root.add(bezelMesh);

  const screenW = W - 0.056;
  const screenH = H - 0.056;
  const screenGeo = createUvNormalizedRoundedPlane(screenW, screenH, R - 0.024, opts.landscape);
  const screenMat = new THREE.ShaderMaterial({
    uniforms: {
      uTexA: { value: initialTex },
      uTexB: { value: initialTex },
      uMix: { value: 0 },
      uTexAPortrait: { value: opts.landscape ? 1 : 0 },
      uTexBPortrait: { value: 0 },
      uReveal: { value: 1 },
    },
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTexA;
      uniform sampler2D uTexB;
      uniform float uMix;
      uniform float uTexAPortrait;
      uniform float uTexBPortrait;
      uniform float uReveal;
      varying vec2 vUv;

      void main() {
        vec2 uvA = uTexAPortrait > 0.5 ? vec2(vUv.y, 1.0 - vUv.x) : vUv;
        vec2 uvB = uTexBPortrait > 0.5 ? vec2(vUv.y, 1.0 - vUv.x) : vUv;
        float wipe = uTexAPortrait > 0.5
          ? smoothstep(0.05, 0.95, uMix)
          : smoothstep(vUv.x * 0.45, vUv.x * 0.45 + 0.55, uMix);
        vec4 colA = texture2D(uTexA, uvA);
        vec4 colB = texture2D(uTexB, uvB);
        vec4 base = mix(colA, colB, wipe);
        float flash = uTexAPortrait > 0.5 ? sin(wipe * 3.14159265) * 0.045 : 0.0;
        // Subtle OLED Gorilla Glass specular diagonal sheen
        float sheen = smoothstep(0.28, 0.5, vUv.x * 0.65 + (1.0 - vUv.y) * 0.35)
                    * (1.0 - smoothstep(0.5, 0.72, vUv.x * 0.65 + (1.0 - vUv.y) * 0.35));
        vec3 lit = base.rgb * uReveal + vec3(0.032) * sheen + vec3(flash) * uReveal;
        gl_FragColor = vec4(lit, base.a);
        #include <colorspace_fragment>
      }
    `,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = D / 2 + 0.002;
  root.add(screenMesh);

  // Front punch-hole camera
  const punchRing = new THREE.Mesh(
    new THREE.CircleGeometry(0.0155, 24),
    new THREE.MeshBasicMaterial({ color: "#020203" }),
  );
  punchRing.position.set(0, screenH / 2 - 0.034, D / 2 + 0.003);
  root.add(punchRing);

  const punchLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.0072, 20),
    sapphireMat,
  );
  punchLens.position.set(0, screenH / 2 - 0.034, D / 2 + 0.0034);
  root.add(punchLens);

  // 5. Right-rail tactile Pixel Power (top) + Volume rocker (bottom)
  const pwrBtn = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.02), railMat);
  pwrBtn.position.set(W / 2 + 0.006, 0.31, 0);
  root.add(pwrBtn);

  const volBtn = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.165, 0.02), railMat);
  volBtn.position.set(W / 2 + 0.006, 0.12, 0);
  root.add(volBtn);

  // 6. Matte antenna bands on rails
  const antMat = new THREE.MeshStandardMaterial({ color: "#27272a", roughness: 0.7 });
  for (const [ax, ay] of [
    [-W / 2 - 0.0005, 0.6],
    [W / 2 + 0.0005, 0.6],
    [-W / 2 - 0.0005, -0.6],
    [W / 2 + 0.0005, -0.6],
  ]) {
    const ant = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, D * 0.74), antMat);
    ant.position.set(ax, ay, 0);
    root.add(ant);
  }

  // Bottom USB-C slot
  const usbSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.006, 0.026),
    new THREE.MeshStandardMaterial({ color: "#09090b", roughness: 0.8 }),
  );
  usbSlot.position.set(0, -H / 2 - 0.004, 0);
  root.add(usbSlot);

  return {
    root,
    railMat,
    backMat,
    visorMat,
    screenMat,
    screenMesh,
  };
}

export function initPixelRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  scene.environment = envMap;
  scene.environmentIntensity = 0.72;

  const keyLight = new THREE.DirectionalLight("#ffffff", 1.15);
  keyLight.position.set(2.4, 3.2, 4.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#93c5fd", 0.95);
  rimLight.position.set(-3.0, 1.4, -2.5);
  scene.add(rimLight);

  const placeholderTex = new THREE.DataTexture(new Uint8Array([14, 15, 18, 255]), 1, 1);
  placeholderTex.needsUpdate = true;

  return { renderer, scene, pmrem, envMap, placeholderTex, keyLight, rimLight };
}

// A stable pose can keep its last composited canvas. Include the resize,
// lighting, texture and blend inputs in addition to the camera pose. Compare
// at WebGL uniform precision, without quantising any values sent to Three.
function frameChanged() {
  let previous: number[] = [];
  return (...values: number[]) => {
    for (let i = 0; i < values.length; i++) {
      if (Math.fround(values[i]) !== Math.fround(previous[i])) {
        previous = values;
        return true;
      }
    }
    return false;
  };
}

function useNearViewport(
  ref: MutableRefObject<HTMLElement | null>,
  rootMargin = "550px 0px",
  initialNear = false,
) {
  const [near, setNear] = useState(initialNear);
  const [gen, setGen] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setNear(Boolean(entry?.isIntersecting));
      },
      { rootMargin },
    );
    // The opening transition hides the hero inside a sticky viewport.
    // Retain the model for reverse scroll until that viewport itself leaves.
    io.observe(el.closest(".pod-stage") ?? el);
    return () => io.disconnect();
  }, [ref, rootMargin]);

  const recover = useCallback(() => setGen((g) => g + 1), []);
  return { near, gen, recover };
}

function mountStageCanvas(wrap: HTMLElement, ariaLabel: string) {
  const canvas = document.createElement("canvas");
  canvas.className = "ipo-3d-canvas";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", ariaLabel);
  wrap.replaceChildren(canvas);
  return canvas;
}

function releaseRenderer(renderer: THREE.WebGLRenderer, canvas: HTMLCanvasElement) {
  try {
    renderer.forceContextLoss();
  } catch {
    // ignore if context was already lost
  }
  renderer.dispose();
  canvas.remove();
}

export function Pixel3DStage({
  progressRef,
  activeIndex,
  rearPeek,
}: {
  progressRef: MutableRefObject<number>;
  activeIndex: number;
  rearPeek: boolean;
  fallback?: ReactNode;
}) {
  const en = useEnglish();
  const wrapRef = useRef<HTMLDivElement>(null);
  const rearPeekRef = useRef(rearPeek);
  const [webglReady, setWebglReady] = useState(false);
  const { near, gen, recover } = useNearViewport(wrapRef);

  useEffect(() => {
    rearPeekRef.current = rearPeek;
  }, [rearPeek]);

  useEffect(() => {
    if (!near) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const canvas = mountStageCanvas(wrap, (en ? "Pixel 9 Pro in 3D. Drag to rotate." : "可拖拽旋转的 3D Google Pixel 9 Pro 手机模型"));

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      canvas.remove();
      return;
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) queueMicrotask(recover);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    let raf = 0;
    let visible = true;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
    camera.position.set(0, 0.02, 3.35);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envMap = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    scene.environment = envMap;
    scene.environmentIntensity = 0.72;

    const keyLight = new THREE.DirectionalLight("#ffffff", 1.15);
    keyLight.position.set(2.4, 3.2, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#93c5fd", 0.95);
    rimLight.position.set(-3.0, 1.4, -2.5);
    scene.add(rimLight);

    // Placeholder 1x1 texture until Retina canvases resolve
    const placeholderTex = new THREE.DataTexture(new Uint8Array([14, 15, 18, 255]), 1, 1);
    placeholderTex.needsUpdate = true;

    const phone = buildPixel9ProModel(placeholderTex);
    const localCorners = getLocalBoxCorners(phone.root);
    const pivot = new THREE.Group();
    pivot.add(phone.root);
    scene.add(pivot);

    let textures: THREE.CanvasTexture[] = [];
    const fontFamily = getComputedStyle(document.body).fontFamily || "sans-serif";
    void createPixelScreenTextures(renderer, fontFamily, undefined, en).then((built) => {
      if (disposed) {
        built.forEach((t) => t.dispose());
        return;
      }
      textures = built;
      phone.screenMat.uniforms.uTexA.value = built[0];
      phone.screenMat.uniforms.uTexB.value = built[0];
      setWebglReady(true);
    });

    let resizeVersion = 0;
    const changed = frameChanged();
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w < 4 || h < 4) return;
      resizeVersion++;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    io.observe(wrap);

    // Pointer hover + drag-to-spin 360° interaction
    const pointer = { hoverX: 0, hoverY: 0, dragYaw: 0, dragPitch: 0, dragging: false, lastX: 0, lastY: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointer.dragging = true;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (pointer.dragging) {
        const dx = e.clientX - pointer.lastX;
        const dy = e.clientY - pointer.lastY;
        pointer.lastX = e.clientX;
        pointer.lastY = e.clientY;
        pointer.dragYaw += dx * 0.009;
        pointer.dragPitch = clamp(pointer.dragPitch + dy * 0.005, -0.55, 0.55);
      } else if (e.pointerType === "mouse") {
        const rect = wrap.getBoundingClientRect();
        pointer.hoverX = clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
        pointer.hoverY = clamp(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      pointer.dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };
    const onPointerLeave = () => {
      pointer.hoverX = 0;
      pointer.hoverY = 0;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);

    const currentPose = { yaw: STAGE_POSES[0].yaw, pitch: STAGE_POSES[0].pitch, roll: STAGE_POSES[0].roll, lift: 0 };
    const tmpColorA = new THREE.Color();
    const tmpColorB = new THREE.Color();
    let rearBlend = 0;

    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      if (!visible || textures.length === 0) return;

      const p = clamp(progressRef.current, 0, 1);
      const u = p * (textures.length - 1);
      const idxA = Math.min(textures.length - 1, Math.floor(u));
      const idxB = Math.min(textures.length - 1, idxA + 1);
      const frac = u - idxA;

      phone.screenMat.uniforms.uTexA.value = textures[idxA];
      phone.screenMat.uniforms.uTexB.value = textures[idxB];
      phone.screenMat.uniforms.uMix.value = smoothstep(frac);

      const skinA = PIXEL_STAGE_SKINS[idxA];
      const skinB = PIXEL_STAGE_SKINS[idxB];
      const mixT = smoothstep(frac);

      tmpColorA.set(skinA.railColor);
      tmpColorB.set(skinB.railColor);
      phone.railMat.color.copy(tmpColorA).lerp(tmpColorB, mixT);
      phone.railMat.roughness = lerp(skinA.roughness, skinB.roughness, mixT);

      tmpColorA.set(skinA.backColor);
      tmpColorB.set(skinB.backColor);
      phone.backMat.color.copy(tmpColorA).lerp(tmpColorB, mixT);

      tmpColorA.set(skinA.visorColor);
      tmpColorB.set(skinB.visorColor);
      phone.visorMat.color.copy(tmpColorA).lerp(tmpColorB, mixT);

      const poseA = STAGE_POSES[idxA];
      const poseB = STAGE_POSES[idxB];
      const tYaw = lerp(poseA.yaw, poseB.yaw, mixT);
      const tPitch = lerp(poseA.pitch, poseB.pitch, mixT);
      const tRoll = lerp(poseA.roll, poseB.roll, mixT);
      const tLift = lerp(poseA.lift, poseB.lift, mixT);

      const damp = reduceMotion ? 1 : 0.1;
      rearBlend += ((rearPeekRef.current ? Math.PI : 0) - rearBlend) * damp;
      if (!pointer.dragging) {
        pointer.dragYaw *= 0.965;
        pointer.dragPitch *= 0.965;
      }

      const targetYaw = tYaw + rearBlend + pointer.dragYaw + pointer.hoverX * 0.16;
      const targetPitch = tPitch + pointer.dragPitch + pointer.hoverY * 0.08;

      currentPose.yaw += (targetYaw - currentPose.yaw) * damp;
      currentPose.pitch += (targetPitch - currentPose.pitch) * damp;
      currentPose.roll += (tRoll - currentPose.roll) * damp;
      currentPose.lift += (tLift - currentPose.lift) * damp;

      if (!changed(resizeVersion, p, currentPose.pitch, currentPose.yaw, currentPose.roll, currentPose.lift)) return;
      pivot.rotation.set(currentPose.pitch, currentPose.yaw, currentPose.roll);
      pivot.position.y = currentPose.lift;
      camera.position.z = computeSafeCameraZ(camera, phone.root, localCorners, 3.35, 0.9);

      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      textures.forEach((t) => t.dispose());
      placeholderTex.dispose();
      envMap.dispose();
      pmrem.dispose();
      pivot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m.dispose());
      });
      releaseRenderer(renderer, canvas);
    };
  }, [en, near, gen, progressRef, recover]);

  // Keep reduced-motion progress synced if activeIndex changes via click
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      progressRef.current = activeIndex / (PIXEL_STAGE_SKINS.length - 1);
    }
  }, [activeIndex, progressRef]);

  return <div ref={wrapRef} className="ipo-3d-stage" data-ready={webglReady || undefined} />;
}

/* --------------------------------------------------------------------------
 * Landscape 3D Google Pixel 9 Pro Radio Stage (Section 03)
 * -------------------------------------------------------------------------- */

export function Pixel3DRadioStage({
  progressRef,
}: {
  progressRef: MutableRefObject<number>;
  fallback?: ReactNode;
}) {
  const en = useEnglish();
  const wrapRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<RadioDeckCanvasController | null>(null);
  const rearPeekRef = useRef(false);

  const [rearPeek, setRearPeek] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [status, setStatus] = useState({ title: "Slow Burn", format: "FLAC", playing: true });
  const { near, gen, recover } = useNearViewport(wrapRef);

  useEffect(() => {
    rearPeekRef.current = rearPeek;
  }, [rearPeek]);

  useEffect(() => {
    if (!near) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const canvas = mountStageCanvas(
      wrap,
      (en ? "Pixel 9 Pro radio. Tap to play or drag to rotate." : "可拖拽旋转并直接点按操作的 3D 横屏 Google Pixel 9 Pro 收音机"),
    );

    let disposed = false;
    let setup: ReturnType<typeof initPixelRenderer>;
    try {
      setup = initPixelRenderer(canvas);
    } catch {
      canvas.remove();
      return;
    }

    const { renderer, scene, pmrem, envMap, placeholderTex } = setup;
    let raf = 0;
    let visible = true;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) queueMicrotask(recover);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
    const phone = buildPixel9ProModel(placeholderTex, { landscape: true });
    const localCorners = getLocalBoxCorners(phone.root);
    phone.root.rotation.z = 0;

    const pivot = new THREE.Group();
    pivot.add(phone.root);
    scene.add(pivot);
    let baseCameraZ = 2.58;

    const fontFamily = getComputedStyle(document.body).fontFamily || "sans-serif";
    let portraitTextures: THREE.CanvasTexture[] = [];
    const ctrl = new RadioDeckCanvasController(renderer, fontFamily);
    controllerRef.current = ctrl;
    phone.screenMat.uniforms.uTexA.value = placeholderTex;
    phone.screenMat.uniforms.uTexB.value = ctrl.texture;
    phone.screenMat.uniforms.uMix.value = 0;
    phone.screenMat.uniforms.uTexAPortrait.value = 1;

    void Promise.all([
      createPixelScreenTextures(renderer, fontFamily, [1]),
      ctrl.loadPhotos(),
    ]).then(([built]) => {
      if (disposed) {
        built.forEach((t) => t.dispose());
        return;
      }
      portraitTextures = built;
      phone.screenMat.uniforms.uTexA.value = built[0];
      phone.screenMat.uniforms.uTexB.value = ctrl.texture;
      setWebglReady(true);
    });

    const syncStatus = () => {
      setStatus({
        title: ctrl.track.title,
        format: ctrl.track.format,
        playing: ctrl.playing,
      });
    };

    let isCompactStage = false;
    let resizeVersion = 0;
    const changed = frameChanged();
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w < 4 || h < 4) return;
      isCompactStage = w < 640;
      resizeVersion++;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Fit the 1.54 wide horizontal phone cleanly at any viewport aspect with 3D tilt headroom
      const halfSpan = isCompactStage ? 0.85 : 1.02;
      baseCameraZ = Math.max(2.38, halfSpan / (Math.tan((26 * Math.PI) / 360) * camera.aspect));
      camera.position.set(0, 0.01, baseCameraZ);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    io.observe(wrap);

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hitScreenUv = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      ndc.set(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(phone.screenMesh, false);
      return hits[0]?.uv ?? null;
    };

    let currentMix = 0;

    const pointer = {
      mode: "none" as "none" | "drag" | "seek",
      hoverX: 0,
      hoverY: 0,
      dragYaw: 0,
      dragPitch: 0,
      lastX: 0,
      lastY: 0,
    };

    const onPointerDown = (e: PointerEvent) => {
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      const uv = currentMix > 0.65 ? hitScreenUv(e.clientX, e.clientY) : null;
      if (uv) {
        const action = ctrl.hitTest(uv.x, uv.y);
        if (action) {
          ctrl.applyAction(action);
          syncStatus();
          if (action.type === "seek") {
            pointer.mode = "seek";
            canvas.setAttribute("data-lenis-prevent-touch", "");
            canvas.setPointerCapture(e.pointerId);
          }
          return;
        }
      }
      pointer.mode = "drag";
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pointer.mode === "seek") {
        const uv = hitScreenUv(e.clientX, e.clientY);
        if (uv) {
          const action = ctrl.hitTest(uv.x, uv.y, true);
          if (action) ctrl.applyAction(action);
        }
        return;
      }
      if (pointer.mode === "drag") {
        const dx = e.clientX - pointer.lastX;
        const dy = e.clientY - pointer.lastY;
        pointer.lastX = e.clientX;
        pointer.lastY = e.clientY;
        pointer.dragYaw += dx * 0.009;
        pointer.dragPitch = clamp(pointer.dragPitch + dy * 0.005, -0.6, 0.6);
        return;
      }
      if (e.pointerType === "mouse") {
        const rect = wrap.getBoundingClientRect();
        pointer.hoverX = clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
        pointer.hoverY = clamp(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1);
        const uv = currentMix > 0.65 ? hitScreenUv(e.clientX, e.clientY) : null;
        const action = uv ? ctrl.hitTest(uv.x, uv.y) : null;
        canvas.style.cursor = action ? (action.type === "seek" ? "ew-resize" : "pointer") : "grab";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      pointer.mode = "none";
      canvas.removeAttribute("data-lenis-prevent-touch");
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };

    const onPointerLeave = () => {
      pointer.hoverX = 0;
      pointer.hoverY = 0;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);

    const pose = { yaw: -0.14, pitch: 0.05, roll: 0, rotZ: 0, scale: 0.66, y: 0.01 };
    let rearBlend = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(80, now - lastTime);
      lastTime = now;
      if (!visible) return;

      const p = reduceMotion ? 1 : clamp(progressRef.current, 0, 1);
      // Phase 1 (0..0.10): Upright portrait hold showing Classic NowPlaying UI
      // Phase 2 (0.10..0.52): 90° CCW rotation into landscape while morphing screen to Radio Deck
      // Phase 3 (0.52..1.0): Settled horizontal radio deck with multi-angle showcase while cards reveal
      let baseYaw: number;
      let basePitch: number;
      let baseRoll: number;
      let baseRotZ: number;
      let baseScale: number;
      let baseY: number;
      let targetMix: number;

      if (p < 0.10) {
        const t = smoothstep(p / 0.10);
        baseRotZ = lerp(0, 0.04, t);
        baseYaw = lerp(-0.14, -0.10, t);
        basePitch = lerp(0.05, 0.08, t);
        baseRoll = 0;
        baseScale = lerp(0.66, 0.68, t);
        baseY = 0.01;
        targetMix = 0;
      } else if (p < 0.52) {
        const t = smoothstep((p - 0.10) / 0.42);
        baseRotZ = lerp(0.04, Math.PI / 2, t);
        baseYaw = lerp(-0.10, -0.05, t) + Math.sin(t * Math.PI) * 0.16;
        basePitch = lerp(0.08, 0.04, t) + Math.sin(t * Math.PI) * 0.08;
        baseRoll = Math.sin(t * Math.PI) * -0.03;
        baseScale =
          t < 0.45
            ? lerp(0.68, 0.72, t / 0.45)
            : lerp(0.72, 0.94, smoothstep((t - 0.45) / 0.55));
        baseY = lerp(0.01, 0.02, t);
        targetMix = smoothstep((p - 0.20) / 0.24);
      } else {
        const t = smoothstep((p - 0.52) / 0.48);
        baseRotZ = Math.PI / 2;
        baseYaw = t < 0.5 ? lerp(-0.05, 0.1, t * 2) : lerp(0.1, -0.03, (t - 0.5) * 2);
        basePitch = t < 0.5 ? lerp(0.04, -0.03, t * 2) : lerp(-0.03, 0.03, (t - 0.5) * 2);
        baseRoll = 0;
        baseScale = lerp(0.94, 0.92, t);
        baseY = 0.02;
        targetMix = 1;
      }

      const damp = reduceMotion ? 1 : 0.11;
      rearBlend += ((rearPeekRef.current ? Math.PI : 0) - rearBlend) * damp;
      if (pointer.mode !== "drag") {
        pointer.dragYaw *= 0.965;
        pointer.dragPitch *= 0.965;
      }

      const targetYaw = baseYaw + rearBlend + pointer.dragYaw + pointer.hoverX * 0.12;
      const targetPitch = basePitch + pointer.dragPitch + pointer.hoverY * 0.06;

      pose.yaw += (targetYaw - pose.yaw) * damp;
      pose.pitch += (targetPitch - pose.pitch) * damp;
      pose.roll += (baseRoll - pose.roll) * damp;
      pose.rotZ += (baseRotZ - pose.rotZ) * damp;
      pose.scale += (baseScale - pose.scale) * damp;
      pose.y += (baseY - pose.y) * damp;
      currentMix += (targetMix - currentMix) * damp;

      // The portrait/radio shader starts blending at 0.05.
      ctrl.step(dt, now, currentMix > 0.05);
      if (!changed(resizeVersion, portraitTextures.length, ctrl.texture.version, currentMix,
        pose.yaw, pose.pitch, pose.roll, pose.rotZ, pose.scale, pose.y)) return;
      phone.root.rotation.z = pose.rotZ;
      phone.screenMat.uniforms.uMix.value = currentMix;
      pivot.position.y = pose.y;
      pivot.rotation.set(pose.pitch, pose.yaw, pose.roll);
      pivot.scale.setScalar(pose.scale);
      camera.position.z = computeSafeCameraZ(camera, phone.root, localCorners, baseCameraZ, isCompactStage ? 0.93 : 0.88);

      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      controllerRef.current = null;
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      ctrl.dispose();
      portraitTextures.forEach((t) => t.dispose());
      placeholderTex.dispose();
      envMap.dispose();
      pmrem.dispose();
      pivot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m.dispose());
      });
      releaseRenderer(renderer, canvas);
    };
  }, [en, near, gen, progressRef, recover]);

  const sendAction = (action: Parameters<RadioDeckCanvasController["applyAction"]>[0]) => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.applyAction(action);
    setStatus({
      title: ctrl.track.title,
      format: ctrl.track.format,
      playing: ctrl.playing,
    });
  };

  return (
    <div className="ipo-radio-3d-wrap">
      <div ref={wrapRef} className="ipo-radio-3d-stage" data-ready={webglReady || undefined} />
      <div className="ipo-radio-3d-controls">
        <span className="meta text-mute">
          {status.playing ? "PLAYING" : "PAUSED"} · {status.title} · {status.format}
        </span>
        <div className="ipo-radio-3d-btns">
          <button
            type="button"
            className="ipo-spin-flip meta corner-round"
            onClick={() => sendAction({ type: "prev" })}
          >
            {en ? "Previous" : "上一曲"}
          </button>
          <button
            type="button"
            className="ipo-spin-flip meta corner-round"
            onClick={() => sendAction({ type: "toggle" })}
          >
            {status.playing ? (en ? "Pause" : "暂停") : (en ? "Play" : "播放")}
          </button>
          <button
            type="button"
            className="ipo-spin-flip meta corner-round"
            onClick={() => sendAction({ type: "next" })}
          >
            {en ? "Next" : "下一曲"}
          </button>
          <button
            type="button"
            className="ipo-spin-flip meta corner-round"
            onClick={() => setRearPeek((v) => !v)}
          >
            {rearPeek ? (en ? "Show radio" : "回到正面收音机") : (en ? "Show cameras" : "查看背面镜头岛")}
          </button>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Static 3D Google Pixel 9 Pro still (hero, section 01, summary)
 * One WebGL context per slot, created the first time the slot nears the
 * viewport and kept mounted afterwards so scrolling back never re-boots it.
 * -------------------------------------------------------------------------- */

export type Pixel3DStillScreen = "menu" | "nowPlaying" | "albums" | "photos" | "radio";

const STILL_SCREEN_INDEX: Record<Exclude<Pixel3DStillScreen, "radio">, number> = {
  menu: 0,
  nowPlaying: 1,
  albums: 2,
  photos: 3,
};

type StillPose = { yaw: number; pitch: number; roll: number };

// Same tilt the pinned portrait stage opens with, so both read as one model.
const PORTRAIT_STILL_POSE: StillPose = {
  yaw: STAGE_POSES[0].yaw,
  pitch: STAGE_POSES[0].pitch,
  roll: STAGE_POSES[0].roll,
};

// Settled section 03 radio deck angle. The landscape slots come in many box
// aspects (hero frame, future wide slots), so the camera is fitted to the
// rotated model instead of using one fixed scale — nothing gets clipped.
const LANDSCAPE_STILL_POSE: StillPose = { yaw: -0.03, pitch: 0.03, roll: 0 };
// Fraction of the box the landscape model is allowed to fill, leaving room for 3D tilt/drag.
const LANDSCAPE_STILL_FILL = 0.82;

export function Pixel3DStill({
  screen,
  orientation = "portrait",
  pose,
  interactive = true,
  className,
}: {
  screen: Pixel3DStillScreen;
  orientation?: "portrait" | "landscape";
  pose?: StillPose;
  fallback?: ReactNode;
  interactive?: boolean;
  className?: string;
}) {
  const en = useEnglish();
  const wrapRef = useRef<HTMLDivElement>(null);
  const { near, gen, recover } = useNearViewport(wrapRef);

  const landscape = orientation === "landscape";
  const posed = pose ?? (landscape ? LANDSCAPE_STILL_POSE : PORTRAIT_STILL_POSE);
  const poseRef = useRef(posed);

  useEffect(() => {
    poseRef.current = pose ?? (landscape ? LANDSCAPE_STILL_POSE : PORTRAIT_STILL_POSE);
  }, [pose, landscape]);

  useEffect(() => {
    if (!near) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const canvas = mountStageCanvas(
      wrap,
      landscape
        ? (en ? "Pixel 9 Pro radio. Drag to rotate." : "可拖拽旋转的 3D 横屏 Google Pixel 9 Pro 收音机")
        : (en ? "Pixel 9 Pro in 3D. Drag to rotate." : "可拖拽旋转的 3D Google Pixel 9 Pro 手机模型"),
    );

    let disposed = false;

    let setup: ReturnType<typeof initPixelRenderer>;
    try {
      setup = initPixelRenderer(canvas);
    } catch {
      canvas.remove();
      return;
    }
    const { renderer, scene, pmrem, envMap, placeholderTex } = setup;

    let raf = 0;
    let visible = true;
    let lastTime = performance.now();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) queueMicrotask(recover);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

      // Identical camera / lighting to the pinned stages so the model matches.
      const camera = new THREE.PerspectiveCamera(landscape ? 26 : 28, 1, 0.1, 20);
      const phone = buildPixel9ProModel(placeholderTex, landscape ? { landscape: true } : {});
      const localCorners = getLocalBoxCorners(phone.root);
      const pivot = new THREE.Group();
      pivot.add(phone.root);
      scene.add(pivot);
      if (landscape) {
        phone.root.rotation.z = Math.PI / 2;
      }

      // Measure the rotated model once so the camera can frame it in any box.
      const stillSize = new THREE.Vector3();
      const stillCenter = new THREE.Vector3();
      let baseStillZ = 3.35;
      if (landscape) {
        phone.root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(phone.root);
        box.getSize(stillSize);
        box.getCenter(stillCenter);
      }

      let textures: THREE.CanvasTexture[] = [];
      let radio: RadioDeckCanvasController | null = null;

      let resizeVersion = 0;
      const changed = frameChanged();
      const resize = () => {
        const w = wrap.clientWidth;
        const h = wrap.clientHeight;
        if (w < 4 || h < 4) return;
        resizeVersion++;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        if (landscape) {
          // Fit both axes with 3D tilt/drag headroom: a 1.49m wide phone tilted
          // in pitch/yaw projects a much taller silhouette than its flat 0.69m height.
          const halfFov = Math.tan((26 * Math.PI) / 360);
          const pad = 1 / LANDSCAPE_STILL_FILL;
          const tiltedHeight = Math.max(stillSize.y * 1.48, 1.04);
          const tiltedWidth = stillSize.x * 1.08;
          const dist = Math.max(
            2.35,
            Math.max(
              (tiltedHeight * pad) / 2 / halfFov,
              (tiltedWidth * pad) / 2 / (halfFov * camera.aspect),
            ) +
              stillSize.z / 2,
          );
          baseStillZ = stillCenter.z + dist;
          camera.position.set(stillCenter.x, stillCenter.y, baseStillZ);
          camera.lookAt(stillCenter);
        } else {
          baseStillZ = 3.35;
          camera.position.set(0, 0.02, baseStillZ);
        }
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(wrap);

      const fontFamily = getComputedStyle(document.body).fontFamily || "sans-serif";
      if (landscape) {
        // Reuse the live radio deck so the waveform advances like section 03.
        radio = new RadioDeckCanvasController(renderer, fontFamily);
        phone.screenMat.uniforms.uTexA.value = placeholderTex;
        phone.screenMat.uniforms.uTexB.value = radio.texture;
        phone.screenMat.uniforms.uMix.value = 1;
        phone.screenMat.uniforms.uTexAPortrait.value = 1;
        void radio.loadPhotos();
      } else {
        const index = STILL_SCREEN_INDEX[screen as keyof typeof STILL_SCREEN_INDEX] ?? 0;
        void createPixelScreenTextures(renderer, fontFamily, [index], en).then((built) => {
          if (disposed) {
            built.forEach((t) => t.dispose());
            return;
          }
          textures = built;
          phone.screenMat.uniforms.uTexA.value = built[0] ?? placeholderTex;
          phone.screenMat.uniforms.uTexB.value = built[0] ?? placeholderTex;
          renderer.render(scene, camera);
        });
      }

      const poseNow = poseRef.current;
      const current = { yaw: poseNow.yaw, pitch: poseNow.pitch, roll: poseNow.roll };
      pivot.rotation.set(current.pitch, current.yaw, current.roll);
      camera.position.z = computeSafeCameraZ(camera, phone.root, localCorners, baseStillZ, 0.88);
      if (landscape) {
        renderer.render(scene, camera);
      }

      // Pointer tilt + drag-to-spin, same feel as the pinned stages.
      const pointer = { hoverX: 0, hoverY: 0, dragYaw: 0, dragPitch: 0, dragging: false, lastX: 0, lastY: 0 };
      const onPointerDown = (e: PointerEvent) => {
        pointer.dragging = true;
        pointer.lastX = e.clientX;
        pointer.lastY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (pointer.dragging) {
          const dx = e.clientX - pointer.lastX;
          const dy = e.clientY - pointer.lastY;
          pointer.lastX = e.clientX;
          pointer.lastY = e.clientY;
          pointer.dragYaw += dx * 0.009;
          pointer.dragPitch = clamp(pointer.dragPitch + dy * 0.005, -0.55, 0.55);
        } else if (e.pointerType === "mouse") {
          const rect = wrap.getBoundingClientRect();
          pointer.hoverX = clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
          pointer.hoverY = clamp(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1);
        }
      };
      const onPointerUp = (e: PointerEvent) => {
        pointer.dragging = false;
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      };
      const onPointerLeave = () => {
        pointer.hoverX = 0;
        pointer.hoverY = 0;
      };
      if (interactive) {
        canvas.addEventListener("pointerdown", onPointerDown);
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        window.addEventListener("pointerup", onPointerUp);
        window.addEventListener("pointercancel", onPointerUp);
        canvas.addEventListener("pointerleave", onPointerLeave);
      }

      // Publish the projected LCD quad (fractions of the box: TL,TR,BR,BL) so a
      // DOM overlay can be warped exactly onto the model's screen.
      const lcdGeo = phone.screenMesh.geometry;
      lcdGeo.computeBoundingBox();
      const lcdBox = lcdGeo.boundingBox ?? new THREE.Box3();
      const lcdPt = new THREE.Vector3();
      const LCD_U0 = 25.5 / 402;
      const LCD_U1 = (25.5 + 351) / 402;
      const LCD_T0 = (103.5 + 27) / 874; // content area, below the 27dp status bar
      const LCD_T1 = (103.5 + 327) / 874;
      const publishLcdQuad = () => {
        const out: number[] = [];
        for (const [u, t] of [
          [LCD_U0, LCD_T0],
          [LCD_U1, LCD_T0],
          [LCD_U1, LCD_T1],
          [LCD_U0, LCD_T1],
        ]) {
          lcdPt.set(
            lcdBox.min.x + u * (lcdBox.max.x - lcdBox.min.x),
            lcdBox.min.y + (1 - t) * (lcdBox.max.y - lcdBox.min.y),
            0,
          );
          phone.screenMesh.localToWorld(lcdPt);
          lcdPt.project(camera);
          out.push((lcdPt.x + 1) / 2, (1 - lcdPt.y) / 2);
        }
        wrap.dataset.lcd = out.map((n) => n.toFixed(5)).join(",");
      };

      const tick = (now: number) => {
        raf = 0;
        if (disposed || !visible) return;
        const dt = Math.min(80, now - lastTime);
        lastTime = now;
        if (radio) radio.step(dt, now);

        // Reduced motion: fixed pose, no hover tilt, no eased damping.
        const damp = reduceMotion ? 1 : 0.12;
        if (!pointer.dragging) {
          pointer.dragYaw *= 0.965;
          pointer.dragPitch *= 0.965;
        }
        const poseTarget = poseRef.current;
        const targetYaw = poseTarget.yaw + pointer.dragYaw + (reduceMotion ? 0 : pointer.hoverX * 0.12);
        const targetPitch = poseTarget.pitch + pointer.dragPitch + (reduceMotion ? 0 : pointer.hoverY * 0.06);

        current.yaw += (targetYaw - current.yaw) * damp;
        current.pitch += (targetPitch - current.pitch) * damp;
        current.roll += (poseTarget.roll - current.roll) * damp;

        raf = requestAnimationFrame(tick);
        if (!changed(resizeVersion, textures.length, radio?.texture.version ?? 0,
          current.pitch, current.yaw, current.roll)) return;
        pivot.rotation.set(current.pitch, current.yaw, current.roll);
        camera.position.z = computeSafeCameraZ(camera, phone.root, localCorners, baseStillZ, 0.88);
        renderer.render(scene, camera);
        if (!landscape) publishLcdQuad();
      };

      const startLoop = () => {
        if (disposed || raf !== 0) return;
        lastTime = performance.now();
        raf = requestAnimationFrame(tick);
      };

      const io = new IntersectionObserver(
        ([entry]) => {
          visible = entry?.isIntersecting ?? true;
          if (visible) startLoop();
        },
        { rootMargin: "120px 0px" },
      );
      io.observe(wrap);
      startLoop();

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        canvas.removeEventListener("webglcontextlost", onContextLost);
        if (interactive) {
          canvas.removeEventListener("pointerdown", onPointerDown);
          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("pointerup", onPointerUp);
          window.removeEventListener("pointercancel", onPointerUp);
          canvas.removeEventListener("pointerleave", onPointerLeave);
        }
        radio?.dispose();
        textures.forEach((t) => t.dispose());
        placeholderTex.dispose();
        envMap.dispose();
        pmrem.dispose();
        pivot.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        });
        releaseRenderer(renderer, canvas);
      };
  }, [en, near, gen, interactive, landscape, recover, screen]);

  return <div ref={wrapRef} className={["ipo-3d-still", className].filter(Boolean).join(" ")} />;
}

/* --------------------------------------------------------------------------
 * Unified Hero 3D Pixel 9 Pro Stage
 * Single centerpiece phone aligned inside the Hero CAD Blueprint reticle:
 * studio rim-light sweep + OLED phosphor reveal on load, smooth 0° ↔ 90°
 * transformation between Portrait Click Wheel and live Landscape Radio Deck,
 * global hero cursor lighting/tilt, and full 360° drag inspection.
 * -------------------------------------------------------------------------- */

export function Pixel3DHeroStage({
  mode,
  sweepSeq,
  className,
}: {
  mode: "portrait" | "landscape";
  sweepSeq: number;
  fallback?: ReactNode;
  className?: string;
}) {
  const en = useEnglish();
  const wrapRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  const sweepSeqRef = useRef(sweepSeq);
  const hasRevealedOnceRef = useRef(sweepSeq > 0);
  const triggerSweepRef = useRef<((targetMode: "portrait" | "landscape") => void) | null>(null);
  const [lost, setLost] = useState(false);
  const { near } = useNearViewport(wrapRef, "550px 0px", true);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    sweepSeqRef.current = sweepSeq;
    if (sweepSeq > 0) {
      hasRevealedOnceRef.current = true;
      triggerSweepRef.current?.(modeRef.current);
    }
  }, [sweepSeq]);

  useEffect(() => {
    if (!near || lost) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const canvas = mountStageCanvas(
      wrap,
      modeRef.current === "landscape"
        ? (en ? "Pixel 9 Pro radio. Tap to play or drag to rotate." : "可拖拽旋转并直接操作的 3D 横屏 Google Pixel 9 Pro 收音机")
        : (en ? "Pixel 9 Pro with a click wheel. Drag to rotate." : "可拖拽旋转的 3D 竖屏 Google Pixel 9 Pro iPod Classic"),
    );

    let disposed = false;
    let setup: ReturnType<typeof initPixelRenderer>;
    try {
      setup = initPixelRenderer(canvas);
    } catch {
      canvas.remove();
      return;
    }

    const { renderer, scene, pmrem, envMap, placeholderTex, keyLight, rimLight } = setup;
    let raf = 0;
    let visible = true;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadyRevealed = reduceMotion || hasRevealedOnceRef.current || sweepSeqRef.current > 0;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      // Keep the poster visible if the GPU cannot sustain this scene.
      if (!disposed) setLost(true);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
    const phone = buildPixel9ProModel(placeholderTex, { landscape: true });
    const pivot = new THREE.Group();
    pivot.add(phone.root);
    scene.add(pivot);

    const fontFamily = getComputedStyle(document.body).fontFamily || "sans-serif";
    let portraitTex: THREE.CanvasTexture | null = null;
    const ctrl = new RadioDeckCanvasController(renderer, fontFamily);
    phone.screenMat.uniforms.uTexA.value = placeholderTex;
    phone.screenMat.uniforms.uTexB.value = ctrl.texture;
    phone.screenMat.uniforms.uMix.value = modeRef.current === "landscape" ? 1 : 0;
    phone.screenMat.uniforms.uTexAPortrait.value = 1;
    phone.screenMat.uniforms.uReveal.value = alreadyRevealed ? 1 : 0.72;

    let bootStart = alreadyRevealed ? performance.now() - 3000 : 0;
    let texturesReady = false;

    const startLand = modeRef.current === "landscape";
    const pose = {
      yaw: 0,
      pitch: 0,
      roll: 0,
      rotZ: startLand ? Math.PI / 2 : 0,
      scale: 1,
    };

    let currentMix = modeRef.current === "landscape" ? 1 : 0;

    triggerSweepRef.current = (targetMode) => {
      const isLandTarget = targetMode === "landscape";
      pose.rotZ = isLandTarget ? Math.PI / 2 : 0;
      currentMix = isLandTarget ? 1 : 0;
      phone.root.rotation.z = pose.rotZ;
      phone.screenMat.uniforms.uMix.value = currentMix;
      // Keep 1:1 orthographic front alignment & full 1.0 scale during the blueprint scanline sweep
      pose.yaw = 0;
      pose.pitch = 0;
      pose.roll = 0;
      pose.scale = 1;
      if (reduceMotion) {
        bootStart = performance.now() - 3000;
        return;
      }
      phone.screenMat.uniforms.uReveal.value = 0.72;
      if (texturesReady) {
        bootStart = performance.now();
      }
    };

    let radioPhotosRequested = false;
    void createPixelScreenTextures(renderer, fontFamily, [0]).then((built) => {
      if (disposed) {
        built.forEach((t) => t.dispose());
        return;
      }
      portraitTex = built[0] ?? null;
      if (portraitTex) phone.screenMat.uniforms.uTexA.value = portraitTex;
      phone.screenMat.uniforms.uTexB.value = ctrl.texture;
      texturesReady = true;
      if (sweepSeqRef.current > 0 && bootStart === 0) {
        bootStart = reduceMotion ? performance.now() - 3000 : performance.now();
      }
      renderer.render(scene, camera);
      canvas.dataset.ready = "true";
    });

    // Exact 1:1 camera Z matching the enlarged 231.1 × 484 (Portrait) and
    // 600 × 286.5 (Desktop Landscape) / 484 × 231.1 (Mobile Landscape)
    // Blueprint front views inside the 540-unit tall SVG sheet:
    // Portrait: outerH = 1.554 at z = +0.038, 484/540 of height => camZ = 3.793
    // Desktop Landscape: outerH = 0.742 at z = +0.038, 286.5/540 of height => camZ = 3.067
    const PORT_MATCH_Z = 3.793;
    const LAND_MATCH_Z_WIDE = 3.067;
    let isCompactHero = false;

    let resizeVersion = 0;
    const changed = frameChanged();
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w < 4 || h < 4) return;
      isCompactHero = window.matchMedia("(max-width: 767px)").matches;
      resizeVersion++;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const landZ = isCompactHero ? PORT_MATCH_Z : LAND_MATCH_Z_WIDE;
      camera.position.set(0, 0, modeRef.current === "landscape" ? landZ : PORT_MATCH_Z);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hitScreenUv = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      ndc.set(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(phone.screenMesh, false);
      return hits[0]?.uv ?? null;
    };

    const pointer = {
      seeking: false,
      hoverX: 0,
      hoverY: 0,
    };

    const heroEl = wrap.closest<HTMLElement>(".ipo-hero") ?? wrap;

    const onPointerDown = (e: PointerEvent) => {
      const uv = currentMix > 0.65 ? hitScreenUv(e.clientX, e.clientY) : null;
      if (!uv) return;
      const action = ctrl.hitTest(uv.x, uv.y);
      if (action) {
        ctrl.applyAction(action);
        if (action.type === "seek") {
          pointer.seeking = true;
          canvas.setAttribute("data-lenis-prevent-touch", "");
          canvas.setPointerCapture(e.pointerId);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pointer.seeking) {
        const uv = hitScreenUv(e.clientX, e.clientY);
        if (uv) {
          const action = ctrl.hitTest(uv.x, uv.y, true);
          if (action) ctrl.applyAction(action);
        }
      }
      const rect = heroEl.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      if (nx >= -1.05 && nx <= 1.05 && ny >= -1.05 && ny <= 1.05) {
        pointer.hoverX = clamp(nx, -1, 1);
        pointer.hoverY = clamp(ny, -1, 1);
      } else {
        pointer.hoverX = 0;
        pointer.hoverY = 0;
      }

      if (e.pointerType === "mouse" && currentMix > 0.65) {
        const uv = hitScreenUv(e.clientX, e.clientY);
        const action = uv ? ctrl.hitTest(uv.x, uv.y) : null;
        canvas.style.cursor = action ? (action.type === "seek" ? "ew-resize" : "pointer") : "default";
      } else {
        canvas.style.cursor = "default";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      pointer.seeking = false;
      canvas.removeAttribute("data-lenis-prevent-touch");
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };

    const onPointerLeave = () => {
      pointer.hoverX = 0;
      pointer.hoverY = 0;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    heroEl.addEventListener("pointerleave", onPointerLeave);

    let lastTime = performance.now();
    const tick = (now: number) => {
      raf = 0;
      if (disposed || !visible) return;
      const dt = Math.min(80, now - lastTime);
      lastTime = now;
      const elapsedSec = bootStart !== 0 ? Math.max(0, (now - bootStart) / 1000) : 0;
      const bootSweep = reduceMotion ? 1 : smoothstep(clamp(elapsedSec / 1.35));

      // Studio light sweep across the 1:1 aligned model as the scanline passes
      phone.screenMat.uniforms.uReveal.value = lerp(0.74, 1, bootSweep);
      keyLight.position.set(
        lerp(-2.6, 2.2, bootSweep) + (reduceMotion ? 0 : pointer.hoverX * 1.8),
        lerp(3.2, 2.8, bootSweep) - (reduceMotion ? 0 : pointer.hoverY * 1.1),
        lerp(2.6, 4.1, bootSweep),
      );
      keyLight.intensity = lerp(0.85, 1.26, bootSweep);
      rimLight.position.set(lerp(3.0, -3.0, bootSweep), 1.4, -2.5);
      rimLight.intensity = lerp(1.5, 1.02, bootSweep);
      scene.environmentIntensity = lerp(0.52, 0.78, bootSweep);

      const isLand = modeRef.current === "landscape";
      if (isLand && !radioPhotosRequested) {
        radioPhotosRequested = true;
        void ctrl.loadPhotos();
      }
      const targetRotZ = isLand ? Math.PI / 2 : 0;
      const targetMix = isLand ? 1 : 0;
      const rotProgress = clamp(pose.rotZ / (Math.PI / 2), 0, 1);
      const turnArc = Math.sin(rotProgress * Math.PI);

      const damp = reduceMotion ? 1 : 0.095;

      // Stay dead-on orthographic (0, 0, 0) during the 1:1 scanline sweep, then
      // smoothly follow cursor position across the Hero section (no drag rotation).
      const hoverGate = smoothstep(clamp((elapsedSec - 1.2) / 0.55));
      const targetYaw =
        turnArc * 0.14 +
        (reduceMotion ? 0 : pointer.hoverX * 0.42 * hoverGate);
      const targetPitch =
        turnArc * 0.05 +
        (reduceMotion ? 0 : pointer.hoverY * 0.24 * hoverGate);
      const targetRoll =
        reduceMotion ? 0 : -pointer.hoverX * pointer.hoverY * 0.045 * hoverGate;

      pose.yaw += (targetYaw - pose.yaw) * damp;
      pose.pitch += (targetPitch - pose.pitch) * damp;
      pose.roll += (targetRoll - pose.roll) * damp;
      pose.rotZ += (targetRotZ - pose.rotZ) * damp;
      currentMix += (targetMix - currentMix) * damp;

      raf = requestAnimationFrame(tick);
      ctrl.step(dt, now, currentMix > 0.05);
      if (!changed(resizeVersion, portraitTex?.version ?? 0, ctrl.texture.version, bootSweep, currentMix,
        pose.rotZ, pose.pitch, pose.yaw, pose.roll)) return;
      phone.root.rotation.z = pose.rotZ;
      phone.screenMat.uniforms.uMix.value = currentMix;
      pivot.rotation.set(pose.pitch, pose.yaw, pose.roll);
      pivot.scale.setScalar(1);

      const landZ = isCompactHero ? PORT_MATCH_Z : LAND_MATCH_Z_WIDE;
      camera.position.z = lerp(PORT_MATCH_Z, landZ, rotProgress);
      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (disposed || raf !== 0) return;
      lastTime = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true;
        if (visible) startLoop();
      },
      { rootMargin: "160px 0px" },
    );
    io.observe(wrap);
    startLoop();

    return () => {
      disposed = true;
      triggerSweepRef.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      heroEl.removeEventListener("pointerleave", onPointerLeave);
      ctrl.dispose();
      portraitTex?.dispose();
      placeholderTex.dispose();
      envMap.dispose();
      pmrem.dispose();
      pivot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m.dispose());
      });
      releaseRenderer(renderer, canvas);
    };
  }, [en, near, lost]);

  return <div ref={wrapRef} className={["ipo-3d-hero", className].filter(Boolean).join(" ")} />;
}
