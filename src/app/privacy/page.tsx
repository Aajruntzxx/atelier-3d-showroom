import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi — Atelier 3D Showroom',
  description:
    'Kebijakan privasi untuk aplikasi portfolio Atelier 3D Car Configurator & Interactive Automotive Showroom.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#121417] px-4 py-12 text-[#F2EFE9] sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="inline-flex rounded-full border border-white/15 bg-[#1B1E23] px-4 py-2 text-xs font-semibold text-[#F2EFE9] transition-colors hover:bg-white/10"
        >
          Kembali ke Showroom
        </Link>

        <article className="lurik-surface mt-6 space-y-6 rounded-3xl border border-white/10 bg-[#1B1E23]/95 p-6 shadow-2xl sm:p-10">
          <header className="border-b border-white/10 pb-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9A9DA0]">
              Atelier · Kebijakan Privasi
            </p>
            <h1 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Privacy Policy
            </h1>
            <p className="mt-1 text-xs text-[#9A9DA0]">
              Terakhir diperbarui: 28 Desember 2026
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#F2EFE9]/90">
            <h2 className="font-display text-base font-semibold text-[#F2EFE9]">
              1. Tentang Aplikasi
            </h2>
            <p className="text-[#B5B8BC]">
              <strong>Atelier — 3D Car Configurator &amp; Interactive Automotive Showroom</strong>{' '}
              adalah proyek demonstrasi portfolio non-komersial. Seluruh fitur eksplorasi 3D,
              kustomisasi, audio knalpot, dan perbandingan model dapat digunakan tanpa login.
              Harga kendaraan dan opsi dalam Rupiah (IDR) bersifat simulasi.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#F2EFE9]/90">
            <h2 className="font-display text-base font-semibold text-[#F2EFE9]">
              2. Data yang Kami Kumpulkan
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-[#B5B8BC]">
              <li>
                <strong>Informasi Akun (Opsional):</strong> Jika Anda memilih masuk menggunakan
                Google OAuth atau email, kami menyimpan alamat email dan ID pengguna yang dikelola
                oleh Supabase Auth.
              </li>
              <li>
                <strong>Konfigurasi Tersimpan:</strong> Judul konfigurasi, pilihan modifikasi
                kendaraan, dan harga hasil kalkulasi server saat Anda menyimpan build ke Garage.
              </li>
              <li>
                <strong>Thumbnail Opsional:</strong> Cuplikan PNG dari canvas 3D saat Anda
                menyimpan konfigurasi, disimpan di folder khusus akun Anda pada Supabase Storage.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#F2EFE9]/90">
            <h2 className="font-display text-base font-semibold text-[#F2EFE9]">
              3. Penggunaan &amp; Keamanan Data
            </h2>
            <p className="text-[#B5B8BC]">
              Data hanya digunakan untuk mengautentikasi akun Anda serta menyimpan, memuat ulang,
              dan membandingkan konfigurasi kendaraan pribadi Anda. Kami tidak menjual, menyewakan,
              atau membagikan data pribadi Anda kepada pihak ketiga untuk keperluan iklan. Akses
              database dilindungi oleh <strong>Supabase Row Level Security (RLS)</strong> sehingga
              setiap pengguna hanya dapat melihat dan mengubah datanya sendiri.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#F2EFE9]/90">
            <h2 className="font-display text-base font-semibold text-[#F2EFE9]">
              4. Penghapusan Data
            </h2>
            <p className="text-[#B5B8BC]">
              Anda dapat menghapus setiap konfigurasi tersimpan kapan saja langsung dari menu{' '}
              <strong>Garage</strong>. Untuk permintaan penghapusan akun secara menyeluruh, Anda
              dapat menghubungi pengembang melalui repository GitHub proyek ini.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#F2EFE9]/90">
            <h2 className="font-display text-base font-semibold text-[#F2EFE9]">
              5. Kontak
            </h2>
            <p className="text-[#B5B8BC]">
              Repository &amp; informasi pengembang:{' '}
              <a
                href="https://github.com/Aajruntzxx/atelier-3d-showroom"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#F2EFE9] underline underline-offset-4 hover:text-white"
              >
                github.com/Aajruntzxx/atelier-3d-showroom
              </a>
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
