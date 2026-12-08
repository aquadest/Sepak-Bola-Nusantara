// Core constants, formations, 8 fictional Indonesian clubs, sponsors, and deterministic PRNG.

export const LOGICAL_W = 1280;
export const LOGICAL_H = 720;
export const PITCH_W = 1050;
export const PITCH_H = 680;
export const GOAL_W = 92;
export const GOAL_DEPTH = 30;
export const GOAL_HEIGHT = 28;
export const PENALTY_AREA_W = 165;
export const PENALTY_AREA_H = 403;
export const SIX_YARD_W = 55;
export const SIX_YARD_H = 183;
export const PENALTY_SPOT_DIST = 110;
export const CENTER_CIRCLE_R = 91.5;

export const DIFFICULTIES = {
  mudah: { id: 'mudah', label: 'Mudah', aiSpeed: 0.84, aiReaction: 0.68, passAccuracy: 0.72, shotAccuracy: 0.64, pressRate: 0.58, gkReflex: 0.72 },
  normal: { id: 'normal', label: 'Normal', aiSpeed: 0.94, aiReaction: 0.84, passAccuracy: 0.84, shotAccuracy: 0.78, pressRate: 0.78, gkReflex: 0.86 },
  sulit: { id: 'sulit', label: 'Sulit', aiSpeed: 1.01, aiReaction: 0.96, passAccuracy: 0.92, shotAccuracy: 0.88, pressRate: 0.92, gkReflex: 0.97 },
  legenda: { id: 'legenda', label: 'Legenda', aiSpeed: 1.07, aiReaction: 1.08, passAccuracy: 0.97, shotAccuracy: 0.95, pressRate: 1.05, gkReflex: 1.08 },
};
export const DIFFICULTY_LIST = ['mudah', 'normal', 'sulit', 'legenda'];
export const HALF_LENGTH_OPTIONS = [1, 2, 3, 5];

const slot = (role, label, nx, ny) => ({ role, label, nx, ny });
export const FORMATIONS = {
  '4-3-3': [
    slot('GK','GK',.045,.50), slot('DF','LB',.22,.16), slot('DF','CB',.19,.39), slot('DF','CB',.19,.61), slot('DF','RB',.22,.84),
    slot('MF','CM',.42,.26), slot('MF','CDM',.37,.50), slot('MF','CM',.42,.74),
    slot('FW','LW',.68,.18), slot('FW','ST',.74,.50), slot('FW','RW',.68,.82),
  ],
  '4-4-2': [
    slot('GK','GK',.045,.50), slot('DF','LB',.21,.16), slot('DF','CB',.18,.39), slot('DF','CB',.18,.61), slot('DF','RB',.21,.84),
    slot('MF','LM',.46,.16), slot('MF','CM',.42,.39), slot('MF','CM',.42,.61), slot('MF','RM',.46,.84),
    slot('FW','ST',.72,.37), slot('FW','ST',.72,.63),
  ],
  '3-5-2': [
    slot('GK','GK',.045,.50), slot('DF','CB',.20,.26), slot('DF','CB',.18,.50), slot('DF','CB',.20,.74),
    slot('MF','LWB',.44,.13), slot('MF','CDM',.37,.36), slot('MF','CAM',.52,.50), slot('MF','CDM',.37,.64), slot('MF','RWB',.44,.87),
    slot('FW','ST',.73,.37), slot('FW','ST',.73,.63),
  ],
  '4-2-3-1': [
    slot('GK','GK',.045,.50), slot('DF','LB',.21,.16), slot('DF','CB',.18,.39), slot('DF','CB',.18,.61), slot('DF','RB',.21,.84),
    slot('MF','CDM',.36,.38), slot('MF','CDM',.36,.62), slot('MF','LAM',.56,.20), slot('MF','CAM',.57,.50), slot('MF','RAM',.56,.80),
    slot('FW','ST',.75,.50),
  ],
};

const SKINS = ['#e2b38c', '#d49e73', '#c68a5c', '#b07549', '#8c5a37', '#ebbda0'];
const HAIRS = ['#18161a', '#241c18', '#101216', '#33251d', '#2b1e16'];
const P = (number, name, role, pace, shooting, passing, defending, skinIdx, hairStyle) => ({
  number, name, shortName: name.split(' ').slice(-1)[0], role, pace, shooting, passing, defending,
  skin: SKINS[skinIdx % SKINS.length],
  hairColor: HAIRS[(skinIdx + hairStyle) % HAIRS.length],
  hairStyle: hairStyle % 4,
});

export const SPONSORS = [
  { name: 'KOPI NUSANTARA', bg: '#2b1810', fg: '#f6c86b', accent: '#c97a34' },
  { name: 'BANK MERAH PUTIH', bg: '#8f121e', fg: '#ffffff', accent: '#f5b82e' },
  { name: 'GARUDA EXPRESS', bg: '#0c2340', fg: '#38bdf8', accent: '#facc15' },
  { name: 'SURYA ENERGI', bg: '#114232', fg: '#fde047', accent: '#34d399' },
  { name: 'NUSANTARA TELKOM', bg: '#1e1b4b', fg: '#e0e7ff', accent: '#f43f5e' },
  { name: 'BINTANG SPORT', bg: '#171717', fg: '#f8fafc', accent: '#22c55e' },
  { name: 'TEH PUCUK JAYA', bg: '#14532d', fg: '#fef08a', accent: '#86efac' },
  { name: 'AEROKARYA ID', bg: '#0f172a', fg: '#fb923c', accent: '#38bdf8' },
];

const RAW_TEAMS = [
  {
    id: 'garuda-jakarta', name: 'Garuda Jakarta FC', shortName: 'GJK', city: 'Jakarta', stadium: 'Stadion Gelora Nusantara', formation: '4-3-3',
    kit: { shirt: '#d62828', accent: '#f8fafc', shorts: '#ffffff', socks: '#b91c1c', pattern: 'sash', gkShirt: '#eab308', gkShorts: '#1e293b' },
    players: [
      P(1,'Taufik Darmawan','GK',62,42,74,85,1,0), P(3,'Bagas Wicaksono','DF',83,58,77,81,2,1), P(4,'Hendra Pramudya','DF',74,52,75,86,3,2),
      P(5,'Yuda Firmansyah','DF',75,55,76,84,0,0), P(2,'Rendi Kurniawan','DF',85,60,78,79,1,3), P(8,'Dimas Prakoso','MF',80,77,86,75,0,1),
      P(6,'Arif Kusuma','MF',76,68,84,83,2,2), P(10,'Raka Saputra','MF',84,82,87,68,1,3), P(11,'Fajar Mahendra','FW',90,81,79,52,2,1),
      P(9,'Bima Nugraha','FW',85,88,78,49,0,0), P(7,'Ilham Santoso','FW',88,83,81,55,3,2),
    ],
  },
  {
    id: 'maung-bandung', name: 'Maung Bandung Raya', shortName: 'MBR', city: 'Bandung', stadium: 'Stadion Parahyangan Utama', formation: '4-2-3-1',
    kit: { shirt: '#1d4ed8', accent: '#0f172a', shorts: '#1e3a8a', socks: '#1d4ed8', pattern: 'stripes', gkShirt: '#22c55e', gkShorts: '#0f172a' },
    players: [
      P(1,'Galih Suryana','GK',60,40,72,84,0,0), P(14,'Dede Permana','DF',82,56,76,80,1,2), P(4,'Asep Nugroho','DF',73,50,74,85,2,0),
      P(16,'Gilang Ramadhan','DF',74,54,75,84,3,1), P(2,'Reza Gunawan','DF',84,59,77,78,0,3), P(6,'Nanda Setiawan','MF',77,70,83,82,1,1),
      P(8,'Fikri Hidayat','MF',78,73,84,79,2,2), P(11,'Sandi Pratama','MF',87,79,81,56,0,3), P(10,'Rizki Maulana','MF',83,84,87,64,1,0),
      P(7,'Yoga Herdian','MF',86,80,82,58,2,1), P(9,'Rama Wirawan','FW',84,87,77,48,3,2),
    ],
  },
  {
    id: 'bajul-surabaya', name: 'Bajul Surabaya United', shortName: 'BSU', city: 'Surabaya', stadium: 'Stadion Bung Tomo Jaya', formation: '4-4-2',
    kit: { shirt: '#15803d', accent: '#facc15', shorts: '#14532d', socks: '#166534', pattern: 'hoops', gkShirt: '#f97316', gkShorts: '#1e293b' },
    players: [
      P(1,'Eko Prasetyo','GK',61,41,71,83,2,0), P(3,'Wahyu Utomo','DF',81,57,75,80,1,1), P(5,'Teguh Wibowo','DF',72,53,73,85,3,2),
      P(4,'Bayu Purnomo','DF',75,51,74,83,2,0), P(2,'Candra Irawan','DF',83,58,76,79,0,3), P(11,'Kurnia Adi','MF',88,77,80,60,1,1),
      P(8,'Agung Laksana','MF',79,75,84,78,2,2), P(6,'Hafiz Budiman','MF',76,71,82,81,3,0), P(7,'Feri Anggara','MF',86,78,81,61,0,3),
      P(9,'Dika Hartono','FW',86,86,76,47,1,2), P(10,'Surya Pangestu','FW',84,84,79,52,2,1),
    ],
  },
  {
    id: 'singa-malang', name: 'Singa Malang Putra', shortName: 'SMP', city: 'Malang', stadium: 'Stadion Kanjuruhan Baru', formation: '4-3-3',
    kit: { shirt: '#1e3a8a', accent: '#38bdf8', shorts: '#0f172a', socks: '#1e40af', pattern: 'stripes', gkShirt: '#ec4899', gkShorts: '#111827' },
    players: [
      P(1,'Joko Susilo','GK',59,40,70,82,1,0), P(3,'Trio Santika','DF',80,56,74,79,2,2), P(4,'Dwi Cahyono','DF',73,52,72,84,0,0),
      P(5,'Seno Baskoro','DF',74,54,73,82,3,1), P(2,'Alfin Zuhri','DF',82,57,76,78,1,3), P(8,'Danang Putra','MF',79,76,83,74,2,1),
      P(6,'Imam Subakti','MF',75,69,81,82,0,2), P(10,'Vino Mahardika','MF',82,80,84,67,1,3), P(11,'Rico Saputro','FW',88,79,77,51,3,0),
      P(9,'Farhan Wijaya','FW',83,85,76,46,2,1), P(7,'Naufal Hakim','FW',86,81,78,54,0,2),
    ],
  },
  {
    id: 'phinisi-makassar', name: 'Phinisi Makassar SC', shortName: 'PMS', city: 'Makassar', stadium: 'Stadion Mattoangin Samudra', formation: '3-5-2',
    kit: { shirt: '#7f1d1d', accent: '#f59e0b', shorts: '#450a0a', socks: '#7f1d1d', pattern: 'sash', gkShirt: '#06b6d4', gkShorts: '#0f172a' },
    players: [
      P(1,'Syamsul Bahri','GK',60,41,71,82,3,0), P(4,'Zulkarnaen Basri','DF',76,52,73,83,4,1), P(5,'Irwan Daeng','DF',72,50,74,85,3,2),
      P(3,'Miftah Rasyid','DF',77,53,74,82,2,0), P(11,'Asrul Karim','MF',86,72,79,71,4,3), P(6,'Akbar Mansur','MF',75,68,82,81,3,1),
      P(10,'Rafly Hasan','MF',81,80,84,65,2,2), P(8,'Tamsil Latif','MF',77,71,81,79,4,0), P(7,'Haris Natsir','MF',85,73,78,70,3,3),
      P(9,'Fadli Ramli','FW',85,84,75,48,4,1), P(17,'Ikhsan Yasin','FW',87,81,76,50,2,2),
    ],
  },
  {
    id: 'serdadu-bali', name: 'Serdadu Bali Dewata', shortName: 'SBD', city: 'Gianyar', stadium: 'Stadion Kapten Dewata', formation: '4-2-3-1',
    kit: { shirt: '#dc2626', accent: '#111827', shorts: '#111827', socks: '#f8fafc', pattern: 'hoops', gkShirt: '#84cc16', gkShorts: '#1e293b' },
    players: [
      P(1,'Made Wirata','GK',61,43,73,83,1,0), P(3,'Komang Arta','DF',82,58,76,80,2,1), P(4,'Ketut Sudarma','DF',74,52,75,84,1,2),
      P(5,'Putu Mahesa','DF',75,54,76,83,0,0), P(2,'Gede Astawa','DF',83,59,77,79,2,3), P(6,'Nyoman Darma','MF',76,70,83,81,1,1),
      P(8,'Kadek Prawira','MF',78,74,84,78,0,2), P(11,'Wayan Sujana','MF',86,78,80,56,2,3), P(10,'Agus Yadnya','MF',82,83,86,65,1,0),
      P(7,'Pande Surya','MF',85,80,81,57,3,1), P(9,'Luhur Satria','FW',84,86,78,49,0,2),
    ],
  },
  {
    id: 'laskar-medan', name: 'Laskar Medan Utara', shortName: 'LMU', city: 'Medan', stadium: 'Stadion Teladan Sumatra', formation: '4-4-2',
    kit: { shirt: '#047857', accent: '#f8fafc', shorts: '#ffffff', socks: '#047857', pattern: 'stripes', gkShirt: '#f59e0b', gkShorts: '#0f172a' },
    players: [
      P(1,'Syahrizal Lubis','GK',58,39,69,80,2,0), P(3,'Fauzi Siregar','DF',79,54,73,78,3,1), P(4,'Rizal Nasution','DF',72,51,71,82,2,2),
      P(5,'Tigor Harahap','DF',73,50,72,81,1,0), P(2,'Andri Batubara','DF',81,55,74,77,3,3), P(11,'Dodi Simbolon','MF',85,74,77,58,2,1),
      P(8,'Rian Pane','MF',77,72,80,76,1,2), P(6,'Hendra Ginting','MF',74,67,79,80,3,0), P(7,'Budi Tarigan','MF',84,75,78,59,0,3),
      P(9,'Pardede Putra','FW',83,82,74,46,2,1), P(10,'Zaki Sembiring','FW',82,81,76,48,1,2),
    ],
  },
  {
    id: 'mutiara-jayapura', name: 'Mutiara Jayapura FC', shortName: 'MJF', city: 'Jayapura', stadium: 'Stadion Mandala Cenderawasih', formation: '4-3-3',
    kit: { shirt: '#18181b', accent: '#ef4444', shorts: '#18181b', socks: '#dc2626', pattern: 'hoops', gkShirt: '#38bdf8', gkShorts: '#0f172a' },
    players: [
      P(1,'Yohanes Kambu','GK',62,42,72,82,4,0), P(3,'Lukas Wenda','DF',85,57,75,79,4,2), P(4,'Samuel Kogoya','DF',77,53,73,83,4,1),
      P(5,'Daniel Tabuni','DF',76,52,74,82,4,0), P(2,'Petrus Yoku','DF',86,58,76,78,4,3), P(8,'Mateus Rumakiek','MF',82,76,82,74,4,1),
      P(6,'Oktavianus Mofu','MF',78,69,81,80,4,2), P(10,'Elia Womsiwor','MF',86,81,84,65,4,3), P(11,'Kaleb Pigai','FW',92,80,77,50,4,0),
      P(9,'Yosua Wanggai','FW',88,86,77,48,4,1), P(7,'Gideon Imbiri','FW',91,82,78,52,4,2),
    ],
  },
];

export function computeTeamRatings(team) {
  let att = 0, attN = 0, mid = 0, midN = 0, def = 0, defN = 0;
  for (const p of team.players) {
    if (p.role === 'FW') { att += p.pace * 0.35 + p.shooting * 0.45 + p.passing * 0.2; attN++; }
    else if (p.role === 'MF') { mid += p.passing * 0.45 + p.pace * 0.2 + p.shooting * 0.15 + p.defending * 0.2; midN++; }
    else { def += p.defending * 0.65 + p.pace * 0.15 + p.passing * 0.2; defN++; }
  }
  const attack = Math.round(att / Math.max(1, attN));
  const midfield = Math.round(mid / Math.max(1, midN));
  const defense = Math.round(def / Math.max(1, defN));
  return { attack, midfield, defense, overall: Math.round((attack + midfield + defense) / 3) };
}

export const TEAMS = RAW_TEAMS.map((t) => ({ ...t, ratings: computeTeamRatings(t) }));
export function getTeamById(id) { return TEAMS.find((t) => t.id === id) || TEAMS[0]; }
export function getFormationSlots(key) { return FORMATIONS[key] || FORMATIONS['4-3-3']; }

export function createRng(seed = 1) {
  let s = (Number(seed) || 1) >>> 0 || 0x6d2b79f5;
  return function nextRandom() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
