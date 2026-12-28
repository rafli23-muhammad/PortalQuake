export type SiteClass = 'SC' | 'SD' | 'SE';
export type StructuralSystemId = 'SRPMK' | 'SRPMM' | 'SRPMB';
export type RiskCategoryId = 'II' | 'III' | 'IV';

export interface IndonesianCitySeismic {
  id: string;
  name: string;
  province: string;
  ss: number;       // Spectral acceleration 0.2s (g) - SNI 1726
  s1: number;       // Spectral acceleration 1.0s (g) - SNI 1726
  faultNote: string;
  riskLabel: 'Rendah' | 'Sedang' | 'Tinggi' | 'Sangat Tinggi';
}

export const INDONESIAN_CITIES: IndonesianCitySeismic[] = [
  {
    id: 'jakarta',
    name: 'Jakarta',
    province: 'DKI Jakarta',
    ss: 0.78,
    s1: 0.37,
    faultNote: 'Subduksi Selat Sunda & Sesar Baribis',
    riskLabel: 'Sedang',
  },
  {
    id: 'bandung',
    name: 'Bandung',
    province: 'Jawa Barat',
    ss: 1.08,
    s1: 0.44,
    faultNote: 'Aktivitas Sesar Lembang',
    riskLabel: 'Tinggi',
  },
  {
    id: 'yogyakarta',
    name: 'Yogyakarta',
    province: 'DI Yogyakarta',
    ss: 1.18,
    s1: 0.48,
    faultNote: 'Sesar Opak & Megathrust Selatan Jawa',
    riskLabel: 'Tinggi',
  },
  {
    id: 'padang',
    name: 'Padang',
    province: 'Sumatera Barat',
    ss: 1.44,
    s1: 0.60,
    faultNote: 'Megathrust Mentawai – Siberut',
    riskLabel: 'Sangat Tinggi',
  },
  {
    id: 'palu',
    name: 'Palu',
    province: 'Sulawesi Tengah',
    ss: 1.50,
    s1: 0.62,
    faultNote: 'Sesar Aktif Palu–Koro',
    riskLabel: 'Sangat Tinggi',
  },
  {
    id: 'denpasar',
    name: 'Denpasar',
    province: 'Bali',
    ss: 0.96,
    s1: 0.41,
    faultNote: 'Back-Arc Thrust Flores & Subduksi Selatan',
    riskLabel: 'Tinggi',
  },
  {
    id: 'surabaya',
    name: 'Surabaya',
    province: 'Jawa Timur',
    ss: 0.69,
    s1: 0.29,
    faultNote: 'Sesar Kendeng',
    riskLabel: 'Sedang',
  },
  {
    id: 'balikpapan',
    name: 'Balikpapan',
    province: 'Kalimantan Timur',
    ss: 0.22,
    s1: 0.11,
    faultNote: 'Zona Seismik Rendah Kalimantan',
    riskLabel: 'Rendah',
  },
];

export interface SiteClassInfo {
  id: SiteClass;
  name: string;
  vs30: string;
  desc: string;
}

export const SITE_CLASSES: SiteClassInfo[] = [
  { id: 'SC', name: 'SC — Tanah Keras', vs30: '350 – 750 m/s', desc: 'Tanah sangat padat / batuan lunak' },
  { id: 'SD', name: 'SD — Tanah Sedang', vs30: '175 – 350 m/s', desc: 'Tanah kaku / pasir padat sedang' },
  { id: 'SE', name: 'SE — Tanah Lunak', vs30: '< 175 m/s', desc: 'Lempung lunak (amplifikasi gempa tinggi)' },
];

export interface StructuralSystemInfo {
  id: StructuralSystemId;
  name: string;
  R: number;
  omega0: number;
  Cd: number;
  desc: string;
}

export const STRUCTURAL_SYSTEMS: StructuralSystemInfo[] = [
  { id: 'SRPMK', name: 'SRPMK (Khusus)', R: 8.0, omega0: 3.0, Cd: 5.5, desc: 'Daktilitas penuh — wajib KDS D' },
  { id: 'SRPMM', name: 'SRPMM (Menengah)', R: 5.0, omega0: 3.0, Cd: 4.5, desc: 'Daktilitas menengah — maks KDS C' },
  { id: 'SRPMB', name: 'SRPMB (Biasa)', R: 3.5, omega0: 3.0, Cd: 3.0, desc: 'Elastik terbatas — KDS A/B' },
];

export interface RiskCategoryInfo {
  id: RiskCategoryId;
  name: string;
  Ie: number;
  driftLimitRatio: number; // delta_a / h_sx
}

export const RISK_CATEGORIES: RiskCategoryInfo[] = [
  { id: 'II', name: 'Kat. II — Umum / Ruko / Kantor', Ie: 1.0, driftLimitRatio: 0.02 },
  { id: 'III', name: 'Kat. III — Sekolah / Gedung Publik', Ie: 1.25, driftLimitRatio: 0.015 },
  { id: 'IV', name: 'Kat. IV — Rumah Sakit / Vital', Ie: 1.5, driftLimitRatio: 0.01 },
];

export interface SectionSpec {
  id: string;
  name: string;
  material: 'steel' | 'concrete';
  E: number;        // kN/m2
  A: number;        // m2
  I: number;        // m4
  ZxOrMn: number;   // Plastic moment capacity phi*Mn (kN.m)
  phiVn: number;    // Shear capacity phi*Vn (kN)
  phiPn: number;    // Axial capacity phi*Pn (kN)
  massPerM: number; // kg/m
}

export const PORTAL_SECTIONS: SectionSpec[] = [
  {
    id: 'WF-250',
    name: 'Baja WF 250×125×6×9',
    material: 'steel',
    E: 200e6,
    A: 37.66e-4,
    I: 4050e-8,
    ZxOrMn: 81.7,
    phiVn: 202.5,
    phiPn: 620,
    massPerM: 29.6,
  },
  {
    id: 'WF-300',
    name: 'Baja WF 300×150×6.5×9',
    material: 'steel',
    E: 200e6,
    A: 46.78e-4,
    I: 7210e-8,
    ZxOrMn: 121.3,
    phiVn: 263.3,
    phiPn: 820,
    massPerM: 36.7,
  },
  {
    id: 'WF-350',
    name: 'Baja WF 350×175×7×11',
    material: 'steel',
    E: 200e6,
    A: 63.14e-4,
    I: 13600e-8,
    ZxOrMn: 195.1,
    phiVn: 330.8,
    phiPn: 1180,
    massPerM: 49.6,
  },
  {
    id: 'WF-400',
    name: 'Baja WF 400×200×8×13',
    material: 'steel',
    E: 200e6,
    A: 84.12e-4,
    I: 23700e-8,
    ZxOrMn: 299.3,
    phiVn: 432.0,
    phiPn: 1620,
    massPerM: 66.0,
  },
  {
    id: 'HB-300',
    name: 'Baja H-Beam 300×300×10×15',
    material: 'steel',
    E: 200e6,
    A: 119.8e-4,
    I: 20400e-8,
    ZxOrMn: 338.9,
    phiVn: 405.0,
    phiPn: 2350,
    massPerM: 94.0,
  },
  {
    id: 'HB-350',
    name: 'Baja H-Beam 350×350×12×19',
    material: 'steel',
    E: 200e6,
    A: 173.9e-4,
    I: 40300e-8,
    ZxOrMn: 576.0,
    phiVn: 567.0,
    phiPn: 3550,
    massPerM: 137.0,
  },
  {
    id: 'RC-300x450',
    name: 'Beton Bertulang 300×450 mm',
    material: 'concrete',
    E: 23.5e6, // fc' 25 MPa
    A: 0.135,
    I: 0.002278 * 0.5, // cracked effective Ie
    ZxOrMn: 145.0,
    phiVn: 178.0,
    phiPn: 1450,
    massPerM: 324,
  },
  {
    id: 'RC-400x400',
    name: 'Beton Bertulang 400×400 mm',
    material: 'concrete',
    E: 23.5e6,
    A: 0.16,
    I: 0.002133 * 0.7, // column effective Ie
    ZxOrMn: 210.0,
    phiVn: 215.0,
    phiPn: 2180,
    massPerM: 384,
  },
];

// Linear interpolation helper for SNI 1726 Fa and Fv tables
function interp(x: number, xs: number[], ys: number[]): number {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  for (let i = 0; i < xs.length - 1; i++) {
    if (x >= xs[i] && x <= xs[i + 1]) {
      const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
      return ys[i] + t * (ys[i + 1] - ys[i]);
    }
  }
  return ys[ys.length - 1];
}

export function getSiteCoefficients(siteClass: SiteClass, ss: number, s1: number) {
  const ssBins = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5];
  const s1Bins = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];

  const faTable: Record<SiteClass, number[]> = {
    SC: [1.3, 1.3, 1.2, 1.2, 1.2, 1.2],
    SD: [1.6, 1.4, 1.2, 1.1, 1.0, 1.0],
    SE: [2.4, 1.7, 1.3, 1.1, 0.9, 0.8],
  };

  const fvTable: Record<SiteClass, number[]> = {
    SC: [1.5, 1.5, 1.5, 1.5, 1.5, 1.4],
    SD: [2.4, 2.2, 2.0, 1.9, 1.8, 1.7],
    SE: [4.2, 3.3, 2.8, 2.4, 2.2, 2.0],
  };

  const Fa = interp(ss, ssBins, faTable[siteClass]);
  const Fv = interp(s1, s1Bins, fvTable[siteClass]);

  const Sms = Fa * ss;
  const Sm1 = Fv * s1;
  const Sds = (2 / 3) * Sms;
  const Sd1 = (2 / 3) * Sm1;
  const Ts = Sds > 0 ? Sd1 / Sds : 0.5;
  const T0 = 0.2 * Ts;

  let kds: 'A' | 'B' | 'C' | 'D' = 'A';
  if (Sds >= 0.5 || Sd1 >= 0.2) kds = 'D';
  else if (Sds >= 0.33 || Sd1 >= 0.133) kds = 'C';
  else if (Sds >= 0.167 || Sd1 >= 0.067) kds = 'B';

  return { Fa, Fv, Sms, Sm1, Sds, Sd1, T0, Ts, kds };
}

export function evalResponseSpectrumSa(T: number, Sds: number, Sd1: number, T0: number, Ts: number): number {
  if (T <= 0) return 0.4 * Sds;
  if (T < T0) return Sds * (0.4 + (0.6 * T) / Math.max(T0, 0.01));
  if (T <= Ts) return Sds;
  return Math.min(Sds, Sd1 / T);
}
