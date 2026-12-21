"use client";

import { useEffect, useMemo } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";

import { AWARDS_SHELF, type AwardFrame } from "../../lib/profile";
import { loadCertificateTexture } from "./awards";
import { woodTexture } from "./DeskProps";

/**
 * Awards wall: a wooden shelf on the back wall, with the two CMX Connect
 * award certificates framed and standing on it. Clicking a frame opens the
 * full certificate image in a new tab.
 */

function FramedCertificate({
  frame,
  maxAnisotropy,
}: {
  frame: AwardFrame;
  maxAnisotropy: number;
}) {
  const cert = useMemo(
    () => loadCertificateTexture(frame.href, maxAnisotropy),
    [frame.href, maxAnisotropy]
  );
  useEffect(() => () => cert.dispose(), [cert]);

  const [w, h] = frame.size;
  const border = 0.06;
  const depth = 0.024;

  const openCertificate = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    window.open(frame.href, "_blank", "noopener,noreferrer");
  };

  return (
    <group name={frame.id} position={frame.position}>
      {/* Thin dark frame around the print */}
      <mesh position={[0, 0, -depth / 2]} castShadow receiveShadow onClick={openCertificate}>
        <boxGeometry args={[w + border, h + border, depth]} />
        <meshStandardMaterial color="#17130f" roughness={0.5} metalness={0.25} envMapIntensity={0.5} />
      </mesh>
      {/* Certificate face, flush to the front of the frame */}
      <mesh position={[0, 0, 0.004]} castShadow receiveShadow onClick={openCertificate}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={cert.texture} roughness={0.6} metalness={0} />
      </mesh>
    </group>
  );
}

export default function AwardsShelf() {
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const wood = useMemo(() => woodTexture(), []);
  useEffect(() => () => wood.dispose(), [wood]);

  const { board, frames } = AWARDS_SHELF;

  return (
    <group name="awards-shelf">
      <mesh position={board.position} castShadow receiveShadow>
        <boxGeometry args={board.size} />
        <meshStandardMaterial map={wood} roughness={0.72} metalness={0.05} envMapIntensity={0.35} />
      </mesh>
      {frames.map((frame) => (
        <FramedCertificate key={frame.id} frame={frame} maxAnisotropy={maxAnisotropy} />
      ))}
    </group>
  );
}
