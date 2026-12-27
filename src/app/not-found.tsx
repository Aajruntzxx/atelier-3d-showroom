import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#121417] px-6 text-center text-[#F2EFE9]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#9A9DA0]">
        404 — Bay Empty
      </p>
      <h1 className="font-display mt-2 text-3xl font-bold tracking-tight">
        Vehicle Not Found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-[#9A9DA0]">
        The showroom page you requested does not exist. Return to the main floor to continue
        configuring your build.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-[#C96846] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F2EFE9] transition-colors hover:bg-[#B85A3A]"
      >
        Kembali ke Showroom
      </Link>
    </main>
  );
}
