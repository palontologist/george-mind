"use client";

import { useEffect, useMemo, useState } from "react";
import { type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

import type { MindItem } from "../../lib/items";
import type { DeskPhase } from "./CameraRig";
import {
  LAPTOP_POSITION,
  LAPTOP_ROTATION,
  LAPTOP_SCALE,
  SCREEN_LID_POSITION,
  SCREEN_LID_ROTATION,
  SCREEN_PLANE_POSITION,
  SCREEN_PLANE_SIZE,
} from "./DeskProps";

/* ------------------------------------------------------------------ */
/*  Laptop screen: canvas-drawn UI + raycast rows                      */
/* ------------------------------------------------------------------ */

const SW = 1024;
const SH = 640;
const HEADER_H = 54;
const FOOTER_H = 48;
const ROW_H = 62;
const ROWS_VISIBLE = Math.floor((SH - HEADER_H - FOOTER_H) / ROW_H);

function drawScreen(
  g: CanvasRenderingContext2D,
  items: MindItem[],
  opts: { selectedId: string | null; activeId: string | null; hoverId: string | null; winStart: number }
) {
  const { selectedId, activeId, hoverId, winStart } = opts;
  const active = items.find((i) => i.id === activeId) ?? items.find((i) => i.id === selectedId) ?? items[0];

  g.fillStyle = "#0c0e11";
  g.fillRect(0, 0, SW, SH);

  // Header
  g.fillStyle = "#14171b";
  g.fillRect(0, 0, SW, HEADER_H);
  const dot = (x: number, col: string) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, HEADER_H / 2, 7, 0, Math.PI * 2);
    g.fill();
  };
  dot(24, "#ff5f57");
  dot(50, "#febc2e");
  dot(76, "#28c840");
  g.fillStyle = "#9aa3ad";
  g.font = "600 20px system-ui, sans-serif";
  g.textBaseline = "middle";
  g.fillText("george.karani — mind", 104, HEADER_H / 2 + 1);
  g.fillStyle = "#5b6470";
  g.font = "600 15px system-ui, sans-serif";
  const kind = active?.kindLabel ?? "";
  g.fillText(kind.toUpperCase(), SW - 24 - g.measureText(kind.toUpperCase()).width, HEADER_H / 2 + 1);
  g.fillStyle = "rgba(255,255,255,0.08)";
  g.fillRect(0, HEADER_H, SW, 1);

  // Rows
  const visible = items.slice(winStart, winStart + ROWS_VISIBLE);
  visible.forEach((item, vi) => {
    const y = HEADER_H + vi * ROW_H;
    const isActive = item.id === (active?.id ?? hoverId);
    const isHover = item.id === hoverId;
    const isSelected = item.id === selectedId;
    if (isActive || isHover) {
      g.fillStyle = isHover && !isActive ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.08)";
      g.fillRect(0, y, SW, ROW_H);
    }
    if (isSelected) {
      g.fillStyle = item.color;
      g.fillRect(0, y, 5, ROW_H);
    }
    g.fillStyle = "#5f6873";
    g.font = "600 17px system-ui, sans-serif";
    g.fillText(String(winStart + vi + 1).padStart(2, "0"), 26, y + ROW_H / 2);

    g.fillStyle = "#eef1f4";
    g.font = "600 25px system-ui, sans-serif";
    g.fillText(truncate(item.title, 34), 78, y + ROW_H / 2 - 11);
    if (item.metrics) {
      g.fillStyle = "#7d8590";
      g.font = "19px system-ui, sans-serif";
      g.fillText(truncate(item.metrics, 52), 78, y + ROW_H / 2 + 16);
    }

    // Strain bar + bpm
    const bx = SW - 170;
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.beginPath();
    g.roundRect(bx, y + ROW_H / 2 - 22, 96, 7, 4);
    g.fill();
    g.fillStyle = item.color;
    g.beginPath();
    g.roundRect(bx, y + ROW_H / 2 - 22, Math.max(8, 96 * item.strain), 7, 4);
    g.fill();
    g.fillStyle = "#6b7480";
    g.font = "500 16px system-ui, sans-serif";
    g.fillText(`${item.bpm} BPM`, bx, y + ROW_H / 2 + 2);

    g.fillStyle = isSelected ? item.color : "#8a94a0";
    g.font = "500 22px system-ui, sans-serif";
    const arrow = isSelected ? "open ↗" : "→";
    const arrowW = g.measureText(arrow).width;
    // Selected arrow sits left of the strain bar so it never collides with BPM.
    const arrowX = isSelected ? bx - 16 - arrowW : SW - 30 - arrowW;
    g.fillText(arrow, arrowX, y + ROW_H / 2);

    g.fillStyle = "rgba(255,255,255,0.06)";
    g.fillRect(0, y + ROW_H - 1, SW, 1);
  });

  // Footer
  const fy = SH - FOOTER_H;
  g.fillStyle = "#14171b";
  g.fillRect(0, fy, SW, FOOTER_H);
  g.fillStyle = "rgba(255,255,255,0.08)";
  g.fillRect(0, fy, SW, 1);
  g.font = "500 18px system-ui, sans-serif";
  g.fillStyle = "#5b6470";
  g.fillText("FEELING", 24, fy + FOOTER_H / 2);
  g.fillStyle = "#c8cfd6";
  const feeling = active ? `${active.mood.expressionLabel} · ${active.mood.aura}` : "—";
  g.fillText(feeling, 118, fy + FOOTER_H / 2);
  const hint = selectedId ? "click again to open" : "hover to feel · click to commit";
  g.fillStyle = "#5b6470";
  g.fillText(hint, SW - 24 - g.measureText(hint).width, fy + FOOTER_H / 2);
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

export interface ScreenBrowserProps {
  items: MindItem[];
  selectedId: string | null;
  activeId: string | null;
  phase: DeskPhase;
  onSelect: (item: MindItem) => void;
  onHover: (id: string | null) => void;
  onEnterReading: (item: MindItem) => void;
}

export default function ScreenBrowser({
  items,
  selectedId,
  activeId,
  phase,
  onSelect,
  onHover,
  onEnterReading,
}: ScreenBrowserProps) {
  /* --- laptop screen texture --- */
  const screenCanvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = SW;
    c.height = SH;
    return c;
  }, []);
  const screenTex = useMemo(() => {
    const t = new THREE.CanvasTexture(screenCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [screenCanvas]);
  useEffect(() => () => screenTex.dispose(), [screenTex]);

  const [hoverId, setHoverId] = useState<string | null>(null);
  const [winStart, setWinStart] = useState(0);

  // Keep the active row inside the visible window.
  useEffect(() => {
    const idx = items.findIndex((i) => i.id === (activeId ?? selectedId));
    if (idx < 0) return;
    setWinStart((ws) => {
      if (idx < ws) return idx;
      if (idx >= ws + ROWS_VISIBLE) return Math.min(idx - ROWS_VISIBLE + 1, Math.max(0, items.length - ROWS_VISIBLE));
      return ws;
    });
  }, [activeId, selectedId, items]);

  useEffect(() => {
    const g = screenCanvas.getContext("2d")!;
    drawScreen(g, items, { selectedId, activeId, hoverId, winStart });
    screenTex.needsUpdate = true;
  }, [screenCanvas, screenTex, items, selectedId, activeId, hoverId, winStart]);

  const rowAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    if (!e.uv) return null;
    const y = (1 - e.uv.y) * SH;
    if (y < HEADER_H || y > SH - FOOTER_H) return null;
    const idx = winStart + Math.floor((y - HEADER_H) / ROW_H);
    return items[idx] ?? null;
  };

  return (
    <group position={LAPTOP_POSITION} rotation={LAPTOP_ROTATION} scale={LAPTOP_SCALE}>
      <group position={SCREEN_LID_POSITION} rotation={SCREEN_LID_ROTATION}>
        <mesh
          position={SCREEN_PLANE_POSITION}
          onPointerMove={(e) => {
            if (phase !== "desk") return;
            const item = rowAt(e);
            const id = item?.id ?? null;
            if (id !== hoverId) {
              setHoverId(id);
              onHover(id);
            }
          }}
          onPointerOut={() => {
            setHoverId(null);
            onHover(null);
          }}
          onClick={(e) => {
            if (phase !== "desk") return;
            const item = rowAt(e);
            if (!item) return;
            if (item.id === selectedId) onEnterReading(item);
            else {
              onSelect(item);
              onHover(item.id);
            }
          }}
          onWheel={(e) => {
            e.stopPropagation();
            setWinStart((ws) =>
              THREE.MathUtils.clamp(ws + Math.sign(e.deltaY), 0, Math.max(0, items.length - ROWS_VISIBLE))
            );
          }}
        >
          <planeGeometry args={SCREEN_PLANE_SIZE} />
          <meshBasicMaterial map={screenTex} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
