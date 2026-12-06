import { Wordmark } from "@/components/wordmark";

export default function Loading() {
  return (
    <div className="flex min-h-[60svh] items-center justify-center bg-blood-950 px-4 py-20">
      <Wordmark size="lg" dark />
    </div>
  );
}
