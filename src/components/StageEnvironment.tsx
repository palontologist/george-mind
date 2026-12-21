"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Image-based lighting from a procedurally generated studio.
 *
 * Reverse-engineered from gd3.kr's chrome shader, whose `studio(dir)`
 * environment function is: bright at the horizon, a deep blue-grey band
 * above it ("the dark band is what reads as chrome"), white overhead, a
 * near-black floor lifting to warm grey, plus two soft strip lights so
 * curves pick up moving highlights. Split82's No Flat Ground ships a
 * `lightfield.bin` for the same reason — PBR surfaces need an environment
 * to reflect, and neither reference uses plain point lights alone.
 *
 * This rebuilds that studio as a tiny three.js scene (gradient sphere +
 * two emissive strip planes) and PMREMs it into `scene.environment`.
 * Background is never touched, so transparent canvases stay transparent.
 * No external HDRI fetch, no licence surface.
 */

const STUDIO_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STUDIO_FRAG = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vec3 dir = normalize(vDir);
    float y = dir.y * 0.95 + dir.x * 0.3 + 0.16;
    float x = dir.x;
    // Above the horizon: bright at the horizon, deep blue-grey band higher
    // up (the band that reads as chrome), bright again overhead.
    vec3 sky = mix(vec3(0.93, 0.94, 0.96), vec3(0.13, 0.15, 0.20), smoothstep(0.22, 0.62, y));
    sky = mix(sky, vec3(1.0), smoothstep(0.74, 0.98, y));
    sky = mix(vec3(1.0), sky, smoothstep(0.0, 0.1, y));
    // Below: near-black floor lifting to warm grey straight down.
    vec3 ground = mix(vec3(0.02, 0.02, 0.03), vec3(0.66, 0.63, 0.60), smoothstep(-0.3, -1.05, y));
    vec3 c = mix(ground, sky, smoothstep(-0.035, 0.035, y));
    // Two soft strip lights baked into the gradient (plus real planes below).
    c += 0.9 * smoothstep(0.14, 0.0, abs(x - 0.45)) * smoothstep(0.0, 0.3, y);
    c += 0.4 * smoothstep(0.1, 0.0, abs(x + 0.6));
    gl_FragColor = vec4(c, 1.0);
  }
`;

function buildStudioScene() {
  const scene = new THREE.Scene();

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 16),
    new THREE.ShaderMaterial({
      vertexShader: STUDIO_VERT,
      fragmentShader: STUDIO_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  scene.add(dome);

  // Emissive strip planes at HDR intensities — these are what put a long
  // travelling highlight down the forehead and a hard catchlight in the eye.
  const strip = (w: number, h: number, intensity: number, pos: [number, number, number]) => {
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    mat.color.setRGB(intensity, intensity, intensity);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  strip(7, 1.6, 6, [4.5, 3.5, 1.5]);
  strip(5, 1.1, 2.2, [-5.5, 1.2, 2.5]);

  return scene;
}

export default function StageEnvironment({ intensity = 0.5 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const studio = buildStudioScene();
    const rt = pmrem.fromScene(studio, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;

    studio.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    });

    return () => {
      scene.environment = null;
      scene.environmentIntensity = 1;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);

  return null;
}
