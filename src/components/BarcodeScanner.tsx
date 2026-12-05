"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, NotFoundException } from "@zxing/library";

export default function BarcodeScanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    let stopped = false;

    reader
      .decodeFromConstraints(
        { video: { facingMode: "environment" } },
        videoRef.current!,
        (result, err) => {
          if (stopped) return;
          if (result) {
            stopped = true;
            reader.stopContinuousDecode();
            onDetected(result.getText());
            return;
          }
          if (err && !(err instanceof NotFoundException)) {
            setError("No pudimos acceder a la cámara. Revisá los permisos del navegador.");
          }
        }
      )
      .catch(() => {
        setError("No pudimos acceder a la cámara. Revisá los permisos del navegador.");
      });

    return () => {
      stopped = true;
      reader.stopContinuousDecode();
    };
  }, [onDetected]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95">
      <div className="flex items-center justify-between p-4">
        <span className="font-display text-lg font-semibold text-white">📷 Escanear código de barras</span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-pill bg-white/10 text-white hover:bg-white/20"
          aria-label="Cerrar escáner"
        >
          <i className="ph ph-x text-xl" aria-hidden="true" />
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center">
        {error ? (
          <p className="max-w-sm p-6 text-center text-sm font-bold text-white">{error}</p>
        ) : (
          <>
            <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
            <div className="pointer-events-none absolute inset-x-10 top-1/2 h-28 -translate-y-1/2 rounded-lg border-2 border-tomate-400 shadow-[0_0_0_2000px_rgba(0,0,0,0.4)]" />
            <p className="absolute bottom-8 left-0 right-0 text-center text-sm font-bold text-white">
              Apuntá al código de barras del producto
            </p>
          </>
        )}
      </div>
    </div>
  );
}
