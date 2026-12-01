// components/CameraCapture.tsx
"use client";
import { useRef, useState } from "react";

export default function CameraCapture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<string>("");

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStreaming(true);
    } catch (e) {
      alert(
        `カメラを起動できません: ${(e as Error).message}\nHTTPSで開いているか確認してください`
      );
    }
  }

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    setPreview(canvas.toDataURL("image/jpeg", 0.85));
    stopCamera();
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStreaming(false);
  }

  async function upload() {
    if (!preview) return;
    const blob = await (await fetch(preview)).blob();
    const form = new FormData();
    form.append("image", blob, "capture.jpg");
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const json = await res.json();
    setResult(json.message ?? "");
  }

  return (
    <div className="mx-auto max-w-md space-y-3 p-4">
      <video
        ref={videoRef}
        playsInline
        muted
        className={`w-full rounded ${streaming ? "" : "hidden"}`}
      />
      <canvas ref={canvasRef} className="hidden" />
      {preview && <img src={preview} alt="プレビュー" className="rounded" />}
      {result && (
        <pre className="whitespace-pre-wrap rounded bg-gray-100 p-3 text-xs">
          {result}
        </pre>
      )}
      <div className="flex gap-2">
        {!streaming ? (
          <button
            onClick={startCamera}
            className="rounded bg-black px-4 py-2 text-white"
          >
            カメラ起動
          </button>
        ) : (
          <button
            onClick={capture}
            className="rounded bg-red-600 px-4 py-2 text-white"
          >
            撮影
          </button>
        )}
        {preview && (
          <button
            onClick={upload}
            className="rounded bg-blue-600 px-4 py-2 text-white"
          >
            OCR送信
          </button>
        )}
      </div>
    </div>
  );
}
