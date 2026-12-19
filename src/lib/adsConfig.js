// Definisi slot penempatan iklan non-intrusif KEMUTNEWS.
// Dirancang agar ramah pembaca: tanpa pop-up, tanpa overlay menghalangi teks,
// dan berlabel transparan sesuai Kebijakan Iklan & Konten Bersponsor.

export const AD_PLACEMENTS = [
  {
    value: "homepage_sidebar",
    label: "Sidebar Beranda",
    hint: "Kartu elegan di sidebar kanan beranda, menyatu dengan ritme berita.",
    variant: "sidebar",
  },
  {
    value: "homepage_inline",
    label: "Sisipan Beranda (Ramping)",
    hint: "Banner horizontal tipis di sela bagian beranda tanpa memotong daftar berita.",
    variant: "inline",
  },
  {
    value: "article_sidebar",
    label: "Sidebar Artikel",
    hint: "Kartu mitra brand di sidebar halaman baca artikel (tidak menutupi teks utama).",
    variant: "sidebar",
  },
  {
    value: "article_bottom",
    label: "Akhir Artikel (Sebelum Komentar)",
    hint: "Banner horizontal rapi setelah isi artikel selesai dibaca, tepat sebelum kolom komentar.",
    variant: "inline",
  },
];

export const AD_BADGE_LABELS = [
  "Mitra Brand",
  "Sponsor",
  "Promo Resmi",
  "Advertorial",
];

export function getPlacementMeta(placement) {
  return (
    AD_PLACEMENTS.find((p) => p.value === placement) || AD_PLACEMENTS[0]
  );
}

export function sanitizeAdUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) return "";
  if (value.startsWith("/")) return value;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(value)) return `https://${value}`;
  return "";
}
