// Bahasa Indonesia live broadcast commentary engine.

const TEMPLATES = {
  kickoff: [
    'Peluit berbunyi! Pertandingan {home} melawan {away} resmi dimulai!',
    'Kick-off! Atmosfer stadion luar biasa untuk laga {home} kontra {away}!',
  ],
  pass: [
    'Umpan pendek rapi dari {player} mengalirkan serangan {team}.',
    '{player} membangun serangan dari lini tengah dengan tenang.',
    'Kerja sama apik {team}, bola diarahkan oleh {player}.',
    'Aliran bola cepat dari {team} melalui kaki {player}.',
  ],
  throughPass: [
    'Umpan terobosan brilian dari {player} membelah pertahanan lawan!',
    'Terobosan tajam oleh {player}! Ruang terbuka di depan kotak penalti!',
  ],
  shot: [
    'Tembakan keras dilepaskan oleh {player}!',
    '{player} melepaskan sepakan melengkung ke arah gawang!',
    'Peluang emas! {player} langsung menghajar bola dari tepi kotak!',
  ],
  shotWide: [
    'Sayang sekali, sepakan {player} masih melebar tipis dari tiang gawang!',
    'Nyaris! Bola sepakan {player} belum menemui sasaran.',
  ],
  postHit: [
    'DUAR! Bola sepakan {player} membentur tiang gawang!',
    'Mistar bergetar keras! Hampir saja {team} mencetak gol!',
  ],
  save: [
    'PENYELAMATAN GEMILANG! {keeper} terbang menepis tembakan {player}!',
    'Refleks luar biasa dari {keeper} menjaga gawang tetap aman!',
    '{keeper} tampil heroik! Bola keras berhasil diamankan dengan sigap!',
  ],
  goal: [
    'GOOOOL!! {player} menggetarkan jala gawang di menit {minute}’! Stadion bergemuruh!',
    'GOL SPEKTAKULER! {player} membawa {team} bersorak di menit {minute}’!',
    'MASUK! Penyelesaian dingin dari {player} tak mampu dibendung kiper! ({minute}’)',
  ],
  tackle: [
    'Tekel bersih dari {player} memutus serangan balik lawan!',
    '{player} melakukan intersep penting di area pertahanan.',
  ],
  foul: [
    'Peluit wasit! Pelanggaran dilakukan oleh {player}, tendangan bebas diberikan.',
    'Tekel terlambat dari {player}! Wasit menghentikan permainan.',
  ],
  yellowCard: ['KARTU KUNING! {player} mendapat peringatan keras dari wasit!'],
  redCard: ['KARTU MERAH! {player} harus meninggalkan lapangan! {team} bermain dengan 10 pemain!'],
  penaltyAwarded: ['PENALTI!! Pelanggaran di dalam kotak terlarang! Kesempatan emas bagi {team}!'],
  corner: ['Sepak pojok untuk {team}. Para pemain jangkung merangsek masuk ke kotak penalti.'],
  throwIn: ['Bola keluar lapangan, lemparan ke dalam untuk {team}.'],
  goalKick: ['Tendangan gawang untuk {team}, kiper mengatur formasi dari belakang.'],
  offside: ['BENDERA DIANGKAT! {player} terjebak posisi offside!'],
  halftime: ['Peluit tanda turun minum! Skor sementara {score}.'],
  secondHalf: ['Babak kedua dimulai! 45 menit penentuan di Liga Nusantara!'],
  extraTime: ['Skor imbang di waktu normal! Pertandingan berlanjut ke babak perpanjangan waktu!'],
  shootout: ['ADU PENALTI! Ketegangan memuncak untuk menentukan pemenang laga ini!'],
  fulltime: ['PELUIT PANJANG BERBUNYI! Pertandingan berakhir dengan skor {score}!'],
  rainAtmosphere: ['Hujan deras mengguyur stadion, bola melaju lebih cepat di atas rumput basah!'],
};

export function createCommentarySystem(rng) {
  let text = 'Selamat datang di siaran langsung Liga Nusantara — Road to Glory!';
  let tag = 'SIARAN LANGSUNG', highlight = false, timer = 0;
  const lastIdx = {}, history = [];

  function say(key, vars = {}, opts = {}) {
    const list = TEMPLATES[key];
    if (!list?.length) return;
    const pri = opts.priority ?? 1;
    if (timer > 1.4 && pri < 2 && highlight) return;
    let idx = Math.floor((rng ? rng() : Math.random()) * list.length);
    if (list.length > 1 && lastIdx[key] === idx) idx = (idx + 1) % list.length;
    lastIdx[key] = idx;
    let line = list[idx];
    for (const [k, v] of Object.entries(vars)) line = line.replaceAll(`{${k}}`, String(v));
    text = line; tag = opts.tag || (pri >= 3 ? 'MOMEN PENTING' : 'KOMENTAR');
    highlight = pri >= 3; timer = opts.duration ?? (pri >= 3 ? 4.2 : 2.8);
    history.unshift({ text, tag }); if (history.length > 12) history.pop();
  }

  return {
    say,
    update: (dt) => { if (timer > 0 && (timer = Math.max(0, timer - dt)) === 0) highlight = false; },
    setExact: (t, tg = 'KOMENTAR', hl = false) => { text = t; tag = tg; highlight = hl; timer = 4; },
    getState: () => ({ text, tag, highlight, history }),
  };
}
