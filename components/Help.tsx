import type { Spread } from "../lib/types";
import { DISCLAIMER } from "../lib/interpret";
import Credit from "./Credit";

export default function Help({ spreads }: { spreads: Spread[] }) {
  return (
    <div className="help">
      <h1>Cara main</h1>
      <p>Pilih permainan, ambil kartu yang terbang, lalu dengarkan Taro. Tidak perlu daftar dan tidak perlu hafal arti kartu.</p>
      {spreads.map((s) => (
        <section key={s.spread_id}>
          <h2>{s.spread_name}</h2>
          <p>{s.description}</p>
          {s.category === "ya-tidak" && <p>Tiap kartu punya jawaban tetap untuk arah tegak dan terbalik. Kartu yang maknanya maju atau terbuka condong ke ya, yang tertahan atau menutup condong ke tidak, dan yang mengajak menimbang berarti mungkin.</p>}
          {s.card_count > 1 && <ul>{s.positions.map((p) => <li key={p.id}><b>{p.label}.</b> {p.lead}</li>)}</ul>}
        </section>
      ))}
      <section>
        <h2>Menyapa Taro</h2>
        <p>Taro bisa disentuh. Coba tekan topi, hidung, kumis, atau bola kristalnya. Reaksinya berbeda-beda.</p>
      </section>
      <section>
        <h2>Tegak dan terbalik</h2>
        <p>Setiap kali main, ke-78 kartu dikocok ulang dan masing-masing mendapat arah tegak atau terbalik dengan peluang yang sama. Sepuluh kartu teratas terbang di sekitar Taro. Kartu terbalik bukan pertanda buruk, artinya hanya dilihat dari sisi lain.</p>
      </section>
      <section>
        <h2>Perlu diingat</h2>
        <p>{DISCLAIMER} Untuk urusan kesehatan, keuangan, atau keselamatan, tanyakan ke orang yang ahli. Pertanyaan yang kamu tulis tidak disimpan. Hanya kartu harianmu yang diingat di perangkat ini sampai tengah malam.</p>
      </section>
      <Credit />
    </div>
  );
}
