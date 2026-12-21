"use client";

import { useEffect, useRef } from "react";

export type Segment = {
  strokeId: string;
  x0: number; y0: number; x1: number; y1: number;
  color: string;
  width: number;
  erase: boolean;
};

export type CanvasApi = {
  applySegment: (seg: Segment) => void;
  clear: () => void;
  undoStroke: (strokeId: string) => void;
  getSegments: () => Segment[];
};

const BOARD = "#fdf8ec";
const W = 1200;
const H = 900;

export default function DrawingCanvas({
  editable,
  color,
  brushWidth,
  erasing,
  onSegment,
  registerApi,
}: {
  editable: boolean;
  color: string;
  brushWidth: number;
  erasing: boolean;
  onSegment?: (seg: Segment) => void;
  registerApi: (api: CanvasApi) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const segmentsRef = useRef<Segment[]>([]);
  const drawingRef = useRef<{ strokeId: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawSegment = (seg: Segment) => {
      ctx.strokeStyle = seg.erase ? BOARD : seg.color;
      ctx.lineWidth = seg.erase ? Math.max(seg.width * 3, 24) : seg.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(seg.x0 * W, seg.y0 * H);
      ctx.lineTo(seg.x1 * W, seg.y1 * H);
      ctx.stroke();
    };
    const redraw = () => {
      ctx.fillStyle = BOARD;
      ctx.fillRect(0, 0, W, H);
      segmentsRef.current.forEach(drawSegment);
    };
    redraw();
    registerApi({
      applySegment: (seg) => {
        segmentsRef.current.push(seg);
        drawSegment(seg);
      },
      clear: () => {
        segmentsRef.current = [];
        redraw();
      },
      undoStroke: (strokeId) => {
        segmentsRef.current = segmentsRef.current.filter((s) => s.strokeId !== strokeId);
        redraw();
      },
      getSegments: () => segmentsRef.current,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const emit = (x0: number, y0: number, x1: number, y1: number, strokeId: string) => {
    const seg: Segment = { strokeId, x0, y0, x1, y1, color, width: brushWidth, erase: erasing };
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx) {
      ctx.strokeStyle = seg.erase ? BOARD : seg.color;
      ctx.lineWidth = seg.erase ? Math.max(seg.width * 3, 24) : seg.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x0 * W, y0 * H);
      ctx.lineTo(x1 * W, y1 * H);
      ctx.stroke();
    }
    segmentsRef.current.push(seg);
    onSegment?.(seg);
  };

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className={`drawing-canvas ${editable ? "editable" : ""}`}
      aria-label={editable ? "Drawing canvas. Draw the movie here." : "Live drawing"}
      onPointerDown={(e) => {
        if (!editable) return;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        const p = pos(e);
        const strokeId = Math.random().toString(36).slice(2, 10);
        drawingRef.current = { strokeId, x: p.x, y: p.y };
        emit(p.x, p.y, p.x + 0.0001, p.y + 0.0001, strokeId);
      }}
      onPointerMove={(e) => {
        if (!editable || !drawingRef.current) return;
        const p = pos(e);
        const last = drawingRef.current;
        if (Math.hypot(p.x - last.x, p.y - last.y) < 0.0025) return;
        emit(last.x, last.y, p.x, p.y, last.strokeId);
        drawingRef.current = { ...last, x: p.x, y: p.y };
      }}
      onPointerUp={() => { drawingRef.current = null; }}
      onPointerCancel={() => { drawingRef.current = null; }}
    />
  );
}
