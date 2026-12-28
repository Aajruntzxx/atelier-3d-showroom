export default function RootLoading() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#121417] text-[#F2EFE9]">
      <div className="w-64 space-y-4 text-center">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#9A9DA0]">
            Atelier · Klaten Heritage
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold tracking-tight">
            Memuat Showroom
          </h2>
        </div>
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/5 animate-pulse bg-[#C96846]" />
        </div>
      </div>
    </main>
  );
}
