import type { Metadata } from "next";

export const metadata: Metadata = { title: "Halaman tidak ditemukan | TaroCat" };

// Hosting menampilkan halaman ini untuk alamat apa pun, jadi gambarnya dipanggil dari akar situs.
const ROOT = process.env.TAROCAT_PREFIX ?? "/";

export default function NotFound() {
  return (
    <main className="opening lost">
      <div className="intro">
        <h1 aria-label="404">4<img src={`${ROOT}kartu/punggung.webp`} width="420" height="680" alt="" />4</h1>
        <h2>Halaman ini tidak ada di tumpukan kartuku</h2>
        <p>Mungkin alamatnya salah ketik, atau halamannya sudah dipindah.</p>
        <a className="btn start" href={ROOT}>Kembali ke TaroCat</a>
      </div>
      <div className="peek"><img src={`${ROOT}adegan/tersesat.webp`} alt="Taro mengintip sambil melirik bingung" /></div>
      <div className="bubble">Di dalam topi juga tidak ada. Cuma camilan.</div>
    </main>
  );
}
