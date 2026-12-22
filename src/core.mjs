const MAX_PIECES = 24;
const SEARCH_LIMIT = 80000;
const SAMPLE = {stock:1000, kerf:3, text:'Kaki depan;597;1\nPalang atas;497;1\nPalang bawah;297;1\nPenguat;197;3'};

function integer(value, min, max) {
  return Number.isInteger(value) && min <= value && value <= max;
}
export function parse(stock, kerf, input) {
  if (!integer(stock, 10, 20000)) throw new Error('Panjang batang harus 10–20.000 mm.');
  if (!integer(kerf, 0, 30) || kerf >= stock) throw new Error('Lebar mata gergaji harus 0–30 mm dan lebih kecil dari batang.');
  if (input.length > 3000) throw new Error('Daftar potong maksimal 3.000 karakter.');
  const rows = input.split(/\r?\n/);
  const pieces = [];
  const labels = new Set();
  for (const [index, line] of rows.entries()) {
    if (!line.trim()) continue;
    const row = index + 1;
    const [label, lengthText, qtyText, extra] = line.split(';').map(value=>value.trim());
    if (extra !== undefined || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _().-]{0,34}$/u.test(label)
      || !/^\d+$/.test(lengthText ?? '') || !/^\d+$/.test(qtyText ?? '')) {
      throw new Error(`Baris ${row}: gunakan Nama;Panjang;Jumlah dengan panjang dan jumlah bilangan bulat.`);
    }
    const key = label.normalize('NFKC').toLowerCase();
    if (labels.has(key)) throw new Error(`Baris ${row}: nama potongan sudah dipakai.`);
    labels.add(key);
    const length = Number(lengthText);
    const qty = Number(qtyText);
    if (!integer(length, 1, stock - kerf)) throw new Error(`Baris ${row}: panjang + mata gergaji harus muat di satu batang.`);
    if (!integer(qty, 1, MAX_PIECES) || pieces.length + qty > MAX_PIECES) {
      throw new Error(`Baris ${row}: total potongan maksimal ${MAX_PIECES} dan jumlah minimal 1.`);
    }
    for (let i=0;i<qty;i++) pieces.push({label,length,used:length+kerf,id:pieces.length+1});
  }
  if (!pieces.length) throw new Error('Tambahkan minimal satu baris kebutuhan potong.');
  return {stock,kerf,pieces};
}

function greedy(pieces, stock) {
  const bins = [];
  for (const p of pieces) {
    let bin = bins.find(item => item.left >= p.used);
    if (!bin) {
      bin = {left:stock,pieces:[]};
      bins.push(bin);
    }
    bin.left -= p.used;
    bin.pieces.push(p);
  }
  return bins;
}

function fit(pieces, stock, count, budget) {
  const bins = Array.from({length:count},()=>({left:stock,pieces:[]}));
  const impossible = new Set();
  function place(depth) {
    if (depth === pieces.length) return true;
    if (budget.remaining <= 0) return null;
    budget.remaining--;
    const key = depth + ':' + bins.map(bin=>bin.left).sort((a,b)=>a-b).join(',');
    if (impossible.has(key)) return false;
    const piece = pieces[depth];
    const tried = new Set();
    for (const bin of bins) {
      const capacity = bin.left;
      if (capacity < piece.used || tried.has(capacity)) continue;
      tried.add(capacity);
      bin.left -= piece.used;
      bin.pieces.push(piece);
      const ok = place(depth+1);
      if (ok) return true;
      bin.pieces.pop();
      bin.left = capacity;
      if (ok === null) return null;
    }
    impossible.add(key);
    return false;
  }
  const found = place(0);
  return {found,bins:found ? bins : null};
}

export function solve(model, limit=SEARCH_LIMIT) {
  const {stock,kerf,pieces} = model;
  const sorted = [...pieces].sort((a,b)=>b.used-a.used || a.id-b.id);
  let bins = greedy(sorted,stock);
  const initial = bins.length;
  const consumed = sorted.reduce((sum,p)=>sum+p.used,0);
  const lengthBound = Math.ceil(consumed/stock);
  const bigBound = sorted.filter(p=>p.used*2>stock).length;
  let lower = Math.max(lengthBound,bigBound);
  const budget={remaining:limit};
  while (lower < bins.length) {
    const trial=fit(sorted,stock,lower,budget);
    if (trial.found === null) break;
    if (trial.found) bins=trial.bins;
    else lower++;
  }
  return {stock,kerf,bins,initial,lower,optimal:lower===bins.length,nodes:limit-budget.remaining,
    count:pieces.length,totalPieces:consumed-kerf*pieces.length,totalKerf:kerf*pieces.length,
    totalLeft:bins.length*stock-consumed};
}

export function toCsv(plan) {
  const header='batang,urutan,nama,awal_mm,panjang_mm,kerf_mm,sisa_batang_mm,stok_mm,batas_bawah,status';
  const lines = [];
  for (const [i,bin] of plan.bins.entries()) {
    let start=0;
    for (const [j,p] of bin.pieces.entries()) {
      lines.push([i+1,j+1,p.label,start,p.length,plan.kerf,bin.left,plan.stock,plan.lower,plan.optimal?'optimal':'belum_terbukti'].join(','));
      start+=p.used;
    }
  }
  return [header,...lines].join('\r\n')+'\r\n';
}
