/**
 * Sumber kebenaran resmi Tim Redaksi KEMUTNEWS dan helper pemisahan peran
 * antara Penulis Tim Redaksi vs Kolaborator / Penulis Eksternal (di luar tim).
 */

export const EDITORIAL_TEAM = [
  {
    name: "Viky Aditama",
    role: "Ketua & Pimpinan Redaksi",
    shortBadge: "Ketua Redaksi",
    desc: "Bertanggung jawab penuh atas arah editorial dan standar jurnalistik KEMUTNEWS.",
    href: "/redaksi/pimpinan-redaksi",
    verified: true,
  },
  {
    name: "Nadila Maulidina",
    role: "Redaktur KEMUTNEWS",
    shortBadge: "Redaktur",
    desc: "Bertanggung jawab atas arah editorial dan kualitas setiap kabar yang dipublikasikan.",
    href: "/redaksi",
    verified: false,
  },
  {
    name: "Nefita Putri Mulyadi",
    role: "Jurnalis Komunitas",
    shortBadge: "Jurnalis Komunitas",
    desc: "Fokus meliput cerita, human interest, dan kisah personal anggota KEMUT.",
    href: "/redaksi",
    verified: false,
  },
  {
    name: "Yolan Neva Saputra",
    role: "Kontributor Redaksi",
    shortBadge: "Kontributor Redaksi",
    desc: "Meliput kegiatan, agenda, dan dokumentasi acara keluarga besar KEMUT.",
    href: "/redaksi",
    verified: false,
  },
];

/** Cari anggota resmi Tim Redaksi KEMUTNEWS berdasarkan nama (case-insensitive). */
export function findEditorialMember(name) {
  const normalized = String(name || "").trim().toLowerCase();
  if (!normalized) return null;
  return (
    EDITORIAL_TEAM.find((member) => member.name.toLowerCase() === normalized) ||
    null
  );
}

/** Normalisasi daftar kolaborator penulis agar konsisten di admin & tampilan publik. */
export function normalizeCollaborators(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      const rawName = String(item?.name || "").trim();
      if (!rawName) return null;

      const member = findEditorialMember(rawName);
      const explicitType = item?.type === "editorial" ? "editorial" : "external";
      const isEditorial = Boolean(member) || explicitType === "editorial";
      const customRole = String(item?.role || "").trim();
      const affiliation = String(item?.affiliation || "").trim();

      return {
        name: member ? member.name : rawName,
        type: isEditorial ? "editorial" : "external",
        isEditorialTeam: isEditorial,
        teamLabel: isEditorial
          ? "Tim Redaksi KEMUTNEWS"
          : "Kolaborator Eksternal (Luar Tim)",
        role:
          customRole ||
          (member ? member.role : isEditorial ? "Rekan Redaksi" : "Penulis Kolaborator"),
        affiliation: isEditorial ? affiliation || "KEMUTNEWS" : affiliation,
        href: member?.href || (isEditorial ? "/redaksi" : null),
      };
    })
    .filter(Boolean);
}

/**
 * Resolusi profil tampilan penulis utama: memastikan nama anggota Tim Redaksi
 * selalu memakai jabatan resminya (mis. Ketua & Pimpinan Redaksi untuk Viky Aditama)
 * serta membedakannya dari penulis eksternal di luar tim KEMUTNEWS.
 */
export function resolveAuthorPresentation({
  name,
  role,
  avatar_url = null,
  authorType = "",
  affiliation = "",
} = {}) {
  const cleanName = String(name || "").trim() || "Redaksi KEMUTNEWS";
  const member = findEditorialMember(cleanName);
  const cleanRole = String(role || "").trim();
  const cleanAffiliation = String(affiliation || "").trim();

  if (member) {
    return {
      name: member.name,
      role: member.role,
      avatar_url: avatar_url || null,
      authorType: "editorial",
      isEditorialTeam: true,
      teamLabel: "Tim Redaksi KEMUTNEWS",
      shortBadge: member.shortBadge,
      affiliation: "KEMUTNEWS",
      profileHref: member.href || "/redaksi",
    };
  }

  const isEditorialCustom =
    authorType === "editorial" || cleanName.toLowerCase() === "redaksi kemutnews";

  if (isEditorialCustom) {
    return {
      name: cleanName,
      role: cleanRole && cleanRole !== "Kontributor" ? cleanRole : "Staf Redaksi KEMUTNEWS",
      avatar_url: avatar_url || null,
      authorType: "editorial",
      isEditorialTeam: true,
      teamLabel: "Tim Redaksi KEMUTNEWS",
      shortBadge: "Tim Redaksi",
      affiliation: cleanAffiliation || "KEMUTNEWS",
      profileHref: "/redaksi",
    };
  }

  return {
    name: cleanName,
    role: cleanRole || "Penulis Eksternal",
    avatar_url: avatar_url || null,
    authorType: "external",
    isEditorialTeam: false,
    teamLabel: "Penulis Eksternal (Luar Tim)",
    shortBadge: "Pihak Luar",
    affiliation: cleanAffiliation,
    profileHref: null,
  };
}
