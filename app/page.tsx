// app/page.tsx
import Link from "next/link";
import ScheduleView from "@/components/ScheduleView";

export default function Home() {
  return (
    <main className="min-h-screen p-6">
      <h1 className="mb-6 text-2xl font-bold">受験勉強エージェント</h1>
      <div className="mb-6 flex flex-wrap gap-3">
        <Link href="/chat" className="rounded bg-black px-4 py-2 text-white">
          AIコーチと話す
        </Link>
        <Link href="/camera" className="rounded border px-4 py-2">
          カメラで撮影
        </Link>
        <Link href="/progress" className="rounded border px-4 py-2">
          達成率
        </Link>
        <Link href="/mock-exam" className="rounded border px-4 py-2">
          模試
        </Link>
      </div>
      <ScheduleView />
    </main>
  );
}
