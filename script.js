const $ = id => document.getElementById(id);
const angka = n => n.toLocaleString('id-ID');
const bersih = s => Number(s.replace(/\D/g, ''));
let data = [], aktif = 1, pilih = new Set();
try { data = JSON.parse(localStorage.getItem('sedekah')) || []; } catch (e) {}

function el(tag, teks, kelas) {
  const x = document.createElement(tag);
  x.textContent = teks || '';
  if (kelas) x.className = kelas;
  return x;
}
function simpan() {
  try { localStorage.setItem('sedekah', JSON.stringify(data)); } catch (e) {}
}
let ubah = null, waktuHapus, waktuPesan;
const tgl = t => new Date(t + 'T00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const jumlahkan = a => a.reduce((t, x) => t + x.jumlah, 0);
function hariIni() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function terlihat() {
  return data.filter(x => (!$('fJenis').value || x.jenis === $('fJenis').value) && x.tanggal.startsWith($('fBulan').value));
}
function tombol() {
  clearTimeout(waktuHapus);
  const v = terlihat();
  $('hapusPilih').disabled = !pilih.size;
  $('hapusPilih').textContent = 'Hapus terpilih (' + pilih.size + ')';
  $('hapusSemua').disabled = !data.length;
  $('hapusSemua').textContent = 'Hapus semua';
  $('semua').checked = v.length > 0 && v.every(x => pilih.has(x));
}
function barisTotal() {
  const bulan = hariIni().slice(0, 7);
  const total = jumlahkan(data.filter(x => x.tanggal.startsWith(bulan)));
  const target = bersih($('target').value);
  const persen = target ? Math.floor(total / target * 100) : 0;
  $('bar').value = Math.min(persen, 100);
  $('bulanIni').textContent = 'Rp' + angka(total) + (target ? ' dari Rp' + angka(target) + ' (' + persen + '%)' : '. Isi target di bawah.');
}
function tampil() {
  data.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const v = terlihat();
  $('list').textContent = '';
  v.forEach(item => {
    const baris = el('label', '', 'baris'), cek = el('input'), info = el('span', item.tujuan);
    const edit = el('button', 'Ubah');
    cek.type = 'checkbox';
    cek.checked = pilih.has(item);
    cek.onchange = () => { cek.checked ? pilih.add(item) : pilih.delete(item); tombol(); };
    edit.type = 'button';
    edit.onclick = () => mulaiUbah(item);
    info.append(el('small', item.jenis + ', ' + tgl(item.tanggal)));
    baris.append(cek, info, el('b', 'Rp' + angka(item.jumlah)), edit);
    $('list').append(baris);
  });
  $('kosong').hidden = v.length > 0;
  $('kosong').textContent = data.length ? 'Tidak ada catatan yang cocok dengan filter.' : 'Belum ada catatan. Tambahkan lewat menu Hitung.';
  $('total').textContent = 'Rp' + angka(jumlahkan(data));
  $('count').textContent = data.length + ' catatan';
  const per = {};
  data.forEach(x => per[x.jenis] = (per[x.jenis] || 0) + x.jumlah);
  $('rinci').textContent = '';
  for (const j in per) {
    const b = el('div', '', 'baris');
    b.append(el('span', j), el('b', 'Rp' + angka(per[j])));
    $('rinci').append(b);
  }
  barisTotal();
  tombol();
}

// Pesan sementara
function pesan(teks) {
  clearTimeout(waktuPesan);
  $('pesan').textContent = teks;
  waktuPesan = setTimeout(() => $('pesan').textContent = '', 3000);
}

// Filter
function saring() { pilih.clear(); tampil(); }
$('fJenis').onchange = $('fBulan').onchange = saring;
$('fReset').onclick = () => { $('fJenis').value = ''; $('fBulan').value = ''; saring(); };

// Hapus
$('semua').onchange = e => { pilih = new Set(e.target.checked ? terlihat() : []); tampil(); };
function konfirmasi(btn, aksi) {
  if (!btn.textContent.startsWith('Yakin')) {
    tombol();
    btn.textContent = 'Yakin? Klik lagi';
    waktuHapus = setTimeout(tombol, 3000);
    return;
  }
  aksi(); pilih.clear();
  if (ubah && !data.includes(ubah)) selesaiUbah();
  simpan(); tampil();
}
$('hapusPilih').onclick = e => konfirmasi(e.target, () => data = data.filter(x => !pilih.has(x)));
$('hapusSemua').onclick = e => konfirmasi(e.target, () => data = []);

// Form, ubah, dan titik ribuan
const titik = e => { const n = bersih(e.target.value); e.target.value = n ? angka(n) : ''; };
$('jumlah').oninput = titik;
document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
  $('jumlah').value = angka(Math.min(bersih($('jumlah').value) + Number(b.dataset.n), 999999999999));
});
function mulaiUbah(item) {
  ubah = item;
  ['tanggal', 'jenis', 'tujuan'].forEach(k => $(k).value = item[k]);
  $('jumlah').value = angka(item.jumlah);
  $('simpanBtn').textContent = 'Simpan perubahan';
  $('batal').hidden = false;
  buka(1);
}
function selesaiUbah() {
  ubah = null;
  $('tujuan').value = ''; $('jumlah').value = '';
  $('tanggal').value = hariIni();
  $('simpanBtn').textContent = 'Simpan sedekah';
  $('batal').hidden = true;
}
$('batal').onclick = selesaiUbah;
$('form').onsubmit = e => {
  e.preventDefault();
  const jumlah = bersih($('jumlah').value), tujuan = $('tujuan').value.trim();
  if (!jumlah || !tujuan) { pesan('Isi tujuan dan jumlah lebih dari nol.'); return; }
  const isi = { tanggal: $('tanggal').value, jenis: $('jenis').value, tujuan, jumlah };
  const diubah = ubah;
  if (diubah) Object.assign(diubah, isi); else data.unshift(isi);
  simpan(); selesaiUbah(); tampil();
  pesan((diubah ? 'Diperbarui: Rp' : 'Tersimpan: Rp') + angka(jumlah) + '. Semoga berkah.');
};

// Cadangkan dan pulihkan
$('cadang').onclick = () => {
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = 'cadangan-sedekah-' + hariIni() + '.json';
  a.click();
};
$('pulih').onchange = async e => {
  try {
    const masuk = JSON.parse(await e.target.files[0].text());
    const sah = x => x && /^\d{4}-\d\d-\d\d$/.test(x.tanggal) && typeof x.jenis === 'string' && typeof x.tujuan === 'string' && Number.isFinite(x.jumlah) && x.jumlah > 0;
    if (!Array.isArray(masuk) || !masuk.every(sah)) throw new Error();
    const kunci = x => JSON.stringify([x.tanggal, x.jenis, x.tujuan, x.jumlah]);
    const ada = new Set(data.map(kunci));
    const tambah = masuk.filter(x => !ada.has(kunci(x)));
    data.push(...tambah); simpan(); tampil();
    $('infoData').textContent = tambah.length + ' catatan dipulihkan.';
  } catch (err) {
    $('infoData').textContent = 'File cadangan tidak valid.';
  }
  e.target.value = '';
};

// Navigasi dengan lensa kaca pembesar
const nav = document.querySelector('nav');
const menuNav = [...nav.querySelectorAll('button')];
const geser = p => $('pil').style.transform = 'translateX(' + p * 100 + '%)';
function posisi(e) {
  const r = nav.getBoundingClientRect(), w = (r.width - 14) / 3;
  return Math.max(0, Math.min(2, (e.clientX - r.left - 7 - w / 2) / w));
}
// Lensa kaca: mengikuti jari, ikon di bawahnya membesar
function perbesar(p) {
  menuNav.forEach((b, n) => {
    const dekat = Math.max(0, 1 - Math.abs(n - p));
    b.style.transform = 'scale(' + (1 + .24 * dekat) + ')';
    b.classList.toggle('dekat', dekat > .5);
  });
}
function sorot(e) {
  const p = posisi(e);
  nav.classList.add('lihat');
  $('pil').style.transform = 'translateX(' + p * 100 + '%) scale(1.12, 1.38)';
  perbesar(p);
}
function lepas() {
  nav.classList.remove('lihat');
  geser(aktif);
  menuNav.forEach(b => { b.style.transform = ''; b.classList.remove('dekat'); });
}
function buka(t) {
  aktif = t; geser(t);
  document.querySelectorAll('.panel').forEach(p => p.hidden = p.dataset.p != t);
  menuNav.forEach(b => b.classList.toggle('aktif', b.dataset.t == t));
}
let tekan = false;
nav.onpointerdown = e => { tekan = true; nav.setPointerCapture(e.pointerId); sorot(e); };
nav.onpointermove = sorot;
nav.onpointerup = e => { if (tekan) buka(Math.round(posisi(e))); tekan = false; lepas(); };
nav.onpointercancel = nav.onpointerleave = () => { tekan = false; lepas(); };
menuNav.forEach(b => b.onclick = e => { if (e.detail === 0) buka(Number(b.dataset.t)); });

$('tanggal').value = hariIni();

// Tema gelap (bulan) dan terang (matahari)
function baca(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function tulis(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function tema(t) {
  document.documentElement.dataset.theme = t;
  $('temaBtn').textContent = t === 'dark' ? '\u{1F319}' : '\u2600\uFE0F';
  $('temaBtn').setAttribute('aria-label', t === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap');
}
tema(baca('tema') || 'dark');
$('temaBtn').onclick = () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  tema(t); tulis('tema', t);
};

// Menu samping
$('menuBtn').onclick = () => $('menu').showModal();
$('tutup').onclick = () => $('menu').close();
$('menu').onclick = e => {
  if (e.target === $('menu') && e.clientX > $('menu').getBoundingClientRect().right) $('menu').close();
};

// Pengaturan animasi pembuka
$('intro_on').checked = baca('intro') !== 'mati';
$('intro').hidden = !$('intro_on').checked;
$('intro_on').onchange = e => tulis('intro', e.target.checked ? 'nyala' : 'mati');

$('target').value = Number(baca('target')) ? angka(Number(baca('target'))) : '';
$('target').oninput = e => { titik(e); tulis('target', bersih(e.target.value)); barisTotal(); };
tampil(); buka(1);

// Pilihan tema tampilan
function gaya(n) {
  if (n) document.documentElement.dataset.gaya = n;
  else delete document.documentElement.dataset.gaya;
  $('gaya').value = n;
}
gaya(baca('gaya') || '');
$('gaya').onchange = e => { gaya(e.target.value); tulis('gaya', e.target.value); };
