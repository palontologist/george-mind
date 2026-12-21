"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Camera rig: the flight into the laptop screen and back, plus the slow
 * pointer parallax on the room while sitting at the desk.
 */

export type DeskPhase = "desk" | "entering" | "reading" | "exiting";

export const DESK_POS = new THREE.Vector3(0, 1.7, 5.6);
export const DESK_TGT = new THREE.Vector3(0, 0.45, 0);
export const SCREEN_CENTER = new THREE.Vector3(-1.1, 0.96, -0.64);
export const SCREEN_POS = new THREE.Vector3(-0.82, 1.3, 1.25);
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lookScratch = new THREE.Vector3();

export interface CameraRigProps {
  phase: DeskPhase;
  world: RefObject<THREE.Group | null>;
  onArrived: () => void;
  onExited: () => void;
}

export default function CameraRig({ phase, world, onArrived, onExited }: CameraRigProps) {
  const flight = useRef(0);
  useFrame((state, delta) => {
    const w = world.current;
    if (!w) return;
    const k = 1 - Math.exp(-4 * delta);

    // Room parallax only while at the desk; it settles to neutral while flying.
    const px = phase === "desk" ? state.pointer.x * 0.045 : 0;
    const py = phase === "desk" ? -state.pointer.y * 0.025 : 0;
    w.rotation.y += (px - w.rotation.y) * k;
    w.rotation.x += (py - w.rotation.x) * k;

    // Camera flight into the laptop screen (and back).
    const target = phase === "entering" || phase === "reading" ? 1 : 0;
    if (flight.current !== target) {
      const step = (delta / 1.5) * Math.sign(target - flight.current);
      flight.current = THREE.MathUtils.clamp(flight.current + step, 0, 1);
      if (flight.current === 1 && phase === "entering") onArrived();
      if (flight.current === 0 && phase === "exiting") onExited();
    }
    if (flight.current > 0 || phase === "entering" || phase === "exiting") {
      const e = easeInOutCubic(flight.current);
      const cam = state.camera as THREE.PerspectiveCamera;
      cam.position.lerpVectors(DESK_POS, SCREEN_POS, e);
      lookScratch.lerpVectors(DESK_TGT, SCREEN_CENTER, e);
      cam.lookAt(lookScratch);
      const fov = THREE.MathUtils.lerp(40, 52, e);
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
    }
  });

  return null;
}
