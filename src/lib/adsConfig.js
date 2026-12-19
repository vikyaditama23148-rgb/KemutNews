// Definisi slot penempatan iklan non-intrusif KEMUTNEWS.
// Dirancang agar ramah pembaca: tanpa pop-up, tanpa overlay menghalangi teks,
// dan berlabel transparan sesuai Kebijakan Iklan & Konten Bersponsor.

export const AD_PLACEMENTS = [
  {
    value: "all_sidebars",
    label: "Sidebar Beranda & Artikel (Direkomendasikan)",
    hint: "Tampil di sidebar kanan halaman Beranda sekaligus halaman Artikel tanpa mengganggu bacaan.",
    variant: "sidebar",
  },
  {
    value: "all",
    label: "Semua Slot (Sidebar & Sisipan)",
    hint: "Tampil di sidebar maupun sisipan horizontal di Beranda dan Artikel.",
    variant: "sidebar",
  },
  {
    value: "homepage_sidebar",
    label: "Hanya Sidebar Beranda",
    hint: "Kartu elegan di sidebar kanan halaman Beranda saja.",
    variant: "sidebar",
  },
  {
    value: "homepage_inline",
    label: "Hanya Sisipan Beranda (Ramping)",
    hint: "Banner horizontal tipis di sela bagian Beranda tanpa memotong daftar berita.",
    variant: "inline",
  },
  {
    value: "article_sidebar",
    label: "Hanya Sidebar Artikel",
    hint: "Kartu mitra brand khusus di sidebar halaman baca artikel.",
    variant: "sidebar",
  },
  {
    value: "article_bottom",
    label: "Hanya Akhir Artikel (Sebelum Komentar)",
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

export function pickAdForSlot(ads, slot) {
  if (!Array.isArray(ads) || ads.length === 0) return null;

  const exact = ads.find((a) => a.placement === slot);
  if (exact) return exact;

  if (slot === "homepage_sidebar" || slot === "article_sidebar") {
    const sharedSidebar = ads.find((a) => a.placement === "all_sidebars");
    if (sharedSidebar) return sharedSidebar;
  }

  if (slot === "homepage_inline" || slot === "article_bottom") {
    const sharedInline = ads.find((a) => a.placement === "all_inline");
    if (sharedInline) return sharedInline;
  }

  return ads.find((a) => a.placement === "all") || null;
}

export function sanitizeAdUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) return "";
  if (value.startsWith("/")) return value;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(value)) return `https://${value}`;
  return "";
}
