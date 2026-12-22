const $ = id => document.getElementById(id);
const pretty = new Intl.NumberFormat('id-ID');
const mm = value => pretty.format(value)+' mm';
let plan = null;
let busy = false;

function reply(text, kind='info') {
  $('notice').textContent=text;
  $('notice').dataset.kind=kind;
}
function element(tag,text,cls) {
  const node=document.createElement(tag);
  if (text !== undefined) node.textContent=text;
  if (cls) node.className=cls;
  return node;
}

function viewPlan(result) {
  $('empty').hidden=true;
  $('results').hidden=false;
  $('context').textContent=`${result.count} potongan · batang ${mm(result.stock)} · mata gergaji ${mm(result.kerf)} per potong`;
  $('headline').textContent=`${result.bins.length} batang · ${result.optimal?'minimum terbukti':'rencana layak'}`;
  const reduction = result.initial-result.bins.length;
  $('proof').textContent=result.optimal
    ? reduction ? `Metode susun cepat memakai ${result.initial} batang. Pencarian menemukan susunan dengan ${reduction} batang lebih sedikit.`
      : 'Jumlah batang mencapai batas minimum model.'
    : `Minimum ada di rentang ${result.lower}–${result.bins.length} batang. Batas pencarian tercapai.`;
  $('total-pieces').textContent=mm(result.totalPieces);
  $('total-kerf').textContent=mm(result.totalKerf);
  $('total-left').textContent=mm(result.totalLeft);
  $('plans').replaceChildren(...result.bins.map((bin,i)=>{
    const row=element('li');
    const details=element('details');
    const summary=element('summary',`Batang ${i+1} · sisa ${mm(bin.left)}`);
    details.open=true;
    const bar=element('div',undefined,'diagram');
    bar.setAttribute('role','img');
    bar.setAttribute('aria-label',bin.pieces.map(p=>`${p.label} ${mm(p.length)}`).join(', ')+`; sisa ${mm(bin.left)}`);
    const breakdown=element('p',undefined,'breakdown');
    for (const [index,p] of bin.pieces.entries()) {
      const segment=element('span',p.length/result.stock>0.09 ? pretty.format(p.length):'',
        'segment '+(index%2?'odd':'even'));
      segment.style.flex=`0 0 ${100*p.length/result.stock}%`;
      segment.title=`${p.label} · ${mm(p.length)}`;
      bar.append(segment);
      if (result.kerf) {
        const kerf=element('span',undefined,'slice');
        kerf.style.flex=`0 0 ${100*result.kerf/result.stock}%`;
        bar.append(kerf);
      }
      breakdown.append(element('span',`${p.label} ${mm(p.length)}`));
    }
    details.append(summary,bar,breakdown);
    row.append(details);
    return row;
  }));
}
function locking(value) {
  busy=value;
  $('form').setAttribute('aria-busy',String(value));
  for (const id of ['stock','kerf','pieces']) $(id).readOnly=value;
  for (const id of ['run','sample']) $(id).disabled=value;
  $('export').disabled=value || !plan;
}

async function calculate() {
  if (busy) return;
  const focus=document.activeElement;
  const args=[$('stock').valueAsNumber,$('kerf').valueAsNumber,$('pieces').value];
  locking(true);
  reply('Menyusun potongan dan memeriksa jumlah batang…');
  await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  try {
    const next=solve(parse(...args));
    viewPlan(next);
    plan=next;
    reply('Rencana siap dilihat dan diunduh.');
  } catch (error) {
    reply(error.message + (plan?' Rencana sebelumnya tetap tersedia.':''),'error');
  } finally {
    locking(false);
    if (focus instanceof HTMLElement && document.activeElement === document.body) focus.focus();
  }
}

$('sample').addEventListener('click',()=>{
  $('stock').value=SAMPLE.stock;
  $('kerf').value=SAMPLE.kerf;
  $('pieces').value=SAMPLE.text;
  void calculate();
});
$('form').addEventListener('submit',event=>{
  event.preventDefault();
  void calculate();
});
$('form').addEventListener('input',()=>{
  if (plan) reply('Input berubah. CSV masih mengikuti rencana terakhir.');
});
$('export').addEventListener('click',()=>{
  if (busy || !plan) return;
  const url=URL.createObjectURL(new Blob([toCsv(plan)],{type:'text/csv;charset=utf-8'}));
  const link=element('a');
  link.href=url;
  link.download='susunpotong-rencana.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  reply('CSV rencana terakhir diunduh.');
});
