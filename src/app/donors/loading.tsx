export default function Loading() {
  return (
    <div className="animate-pulse">
      <section className="bg-[#14090b]">
        <div className="mx-auto max-w-6xl px-4 pb-32 pt-12 sm:px-6 sm:pt-16">
          <div className="h-3 w-32 rounded-full bg-white/10" />
          <div className="mt-5 h-10 w-72 max-w-full rounded-lg bg-white/10 sm:h-12" />
          <div className="mt-4 h-4 w-full max-w-xl rounded bg-white/10" />
          <div className="mt-8 flex gap-8">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-2.5 w-20 rounded bg-white/10" />
                <div className="h-6 w-10 rounded bg-white/10" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="relative mx-auto -mt-24 max-w-6xl px-4 sm:px-6">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_30px_60px_-30px_rgba(20,9,11,0.35)] sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-2.5 w-16 rounded bg-zinc-200" />
                <div className="h-12 rounded-xl bg-zinc-100" />
              </div>
            ))}
            <div className="flex items-end">
              <div className="h-12 w-full rounded-xl bg-blood-100" />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-6 w-40 rounded bg-zinc-200" />
        <div className="mt-2 h-4 w-56 rounded bg-zinc-100" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-zinc-200/80 bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-zinc-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-32 rounded bg-zinc-200" />
                  <div className="h-3 w-24 rounded bg-zinc-100" />
                </div>
                <div className="h-6 w-10 rounded-full bg-zinc-100" />
              </div>
              <div className="mt-4 h-5 w-24 rounded-full bg-zinc-100" />
              <div className="mt-4 h-1.5 w-full rounded-full bg-zinc-100" />
              <div className="mt-5 h-3 w-28 rounded bg-zinc-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
