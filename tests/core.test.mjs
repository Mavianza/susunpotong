import test from 'node:test';
import assert from 'node:assert/strict';
import {parse,solve,toCsv} from '../src/core.mjs';

const demo = 'Kaki depan;597;1\nPalang atas;497;1\nPalang bawah;297;1\nPenguat;197;3';
const model = parse(1000,3,demo);
test('contoh memperbaiki susun cepat dari tiga ke dua batang', () => {
  const result=solve(model);
  assert.deepEqual([result.initial,result.bins.length,result.lower,result.optimal],[3,2,2,true]);
  assert.deepEqual([result.totalPieces,result.totalKerf,result.totalLeft],[1982,18,0]);
  assert.equal(toCsv(result),toCsv(solve(model)));
});
test('batas pencarian menghasilkan rencana layak tanpa klaim minimum',()=>{
  const r=solve(model,0);
  assert.deepEqual([r.lower,r.bins.length,r.optimal],[2,3,false]);
  assert.match(toCsv(r),/belum_terbukti/);
});
test('satu kerf untuk setiap potong, termasuk saat pas di ujung',()=>{
  assert.throws(()=>parse(1000,3,'Pas;998;1'),/muat/);
  const r=solve(parse(1000,3,'Pas;997;1'));
  assert.equal(r.bins[0].left,0);
  assert.equal(solve(parse(1000,0,'Tanpa kerf;1000;1')).bins[0].left,0);
});
test('input cacat ditolak dengan nomor baris bila relevan',()=>{
  assert.throws(()=>parse(1000,3,'A;100;1\nB;50.5;1'),/Baris 2/);
  assert.throws(()=>parse(1000,3,'A;100;1\na;50;1'),/nama potongan/);
  assert.throws(()=>parse(1000,3,'A;100;24\nB;50;1'),/maksimal 24/);
  assert.throws(()=>parse(1000,3,'=A;100;1'),/Baris 1/);
  assert.throws(()=>parse(1000,3,''),/minimal satu/);
  assert.throws(()=>parse(NaN,3,demo),/Panjang batang/);
});
test('batas bawah dibuktikan lebih tinggi jika semua potong perlu batang sendiri',()=>{
  const r=solve(parse(1000,3,'Lebar;510;3'));
  assert.deepEqual([r.lower,r.bins.length,r.optimal],[3,3,true]);
});
test('CSV menjaga offset, panjang dan total batang',()=>{
  const string=toCsv(solve(model));
  assert.equal(string.split('\r\n').length,8);
  assert.match(string,/1,2,Penguat,600,197,3,0,1000,2,optimal/);
  assert.match(string,/2,3,Penguat,800,197,3,0,1000,2,optimal/);
});

function oracle(pieces,stock) {
  let best=pieces.length;
  function explore(i,lengths) {
    if(lengths.length>=best)return;
    if(i===pieces.length){best=lengths.length;return}
    const n=pieces[i];
    for(let j=0;j<lengths.length;j++){
      if(lengths[j]+n>stock)continue;
      const next=lengths.slice();
      next[j]+=n;
      explore(i+1,next);
    }
    explore(i+1,[...lengths,n]);
  }
  explore(0,[]);
  return best;
}
test('minimum cocok dengan oracle enumerasi 160 paket kecil tanpa kehilangan potongan',()=>{
  for(let seed=1;seed<=160;seed++){
    let v=seed;
    const pieces=Array.from({length:1+seed%8},(_,i)=>{
      v=(Math.imul(v,1664525)+1013904223)>>>0;
      const length=1+Math.floor(v/4294967296*93);
      return {length,used:length+3,label:'P'+i,id:i};
    });
    const r=solve({stock:100,kerf:3,pieces});
    assert.equal(r.bins.length,oracle(pieces.map(p=>p.used),100));
    assert.ok(r.optimal);
    assert.ok(r.bins.every(bin=>bin.left>=0&&bin.pieces.reduce((s,p)=>s+p.used,bin.left)===100));
    assert.deepEqual(r.bins.flatMap(bin=>bin.pieces.map(p=>p.id)).sort((a,b)=>a-b),pieces.map(p=>p.id));
  }
});
