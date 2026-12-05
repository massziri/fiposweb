'use client';
import {useState} from 'react';

const RATES=[0,7,10,14,20];
const mad=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:'MAD'}).format((n||0)/100);
const KINDS=[['invoice','Facture de vente'],['purchase','Achat (fournisseur)'],['journal','Écriture (relevé, avoir)']];

async function scale(src){
 return new Promise((res,rej)=>{const i=new Image();i.onerror=()=>rej(Error('Image illisible.'));i.onload=()=>{const k=Math.min(1,1600/Math.max(i.width,i.height));const c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.9));};i.src=src;});
}

export default function ImportPhoto({clients,year,onSaved}){
 const [img,Img]=useState(null),[original,Original]=useState(null),[busy,SB]=useState(false),[prog,SP]=useState(''),[raw,RAW]=useState(''),[f,F]=useState(null),[msg,ME]=useState(''),[err,EE]=useState('');
 async function pick(e){const file=e.target.files?.[0];if(!file)return;ME('');EE('');F(null);RAW('');SP('');
  Img(null);Original(null);e.target.value='';SB(true);
  try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15000000)throw Error('Choisissez une image JPEG, PNG ou WebP de 15 Mo maximum.');
   const url=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(Error('Image illisible.'));r.readAsDataURL(file);});
   const preview=await scale(url); Img(preview);Original(file.size<=2097152?url:preview);
  }catch(e){EE(e.message);}finally{SB(false);}}
 async function analyse(){
  if(!img)return;SB(true);EE('');ME('');F(null);RAW('');SP('Chargement du moteur de lecture (OCR)…');
  try{
   const {createWorker}=await import('tesseract.js');
   const w=await createWorker('fra+eng',1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',langPath:'https://tessdata.projectnaptha.com/4.0.0',logger:m=>{if(m.status==='recognizing text')SP(`Lecture du document : ${Math.round(m.progress*100)} %`);}});
   const {data}=await w.recognize(img);await w.terminate();
   const {parseReceipt}=await import('../lib/ocrParse');
   const p=parseReceipt(data.text);RAW(data.text);
   const kind=p.kind==='bank'||p.kind==='avoir'?'journal':p.kind;
   F({kind,journalCode:p.kind==='bank'?'BQ':'OD',label:(p.supplier||'Document importé').slice(0,120),clientName:p.clientName||p.supplier||'',reference:p.invoiceNumber||'',date:(p.date&&p.date.startsWith(String(year))?p.date:`${year}-01-01`).slice(0,10),net:p.netCents||0,rate:p.rate??20,total:p.totalCents||0,debit:p.kind==='avoir'?'7111':'5141',credit:'4111'});
   SP('Analyse terminée — vérifiez les champs avant d’enregistrer.');
  }catch(e){EE('L’analyse a échoué : '+(e?.message||'erreur inconnue'));}finally{SB(false);}}
 async function post(body){const r=await fetch('/api/accounting',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.error);return j;}
 async function save(){
  if(!f)return;SB(true);EE('');ME('');
  try{
   let clientId=null;
   if(f.kind==='invoice'){
    const name=(f.clientName||f.label||'Client importé').slice(0,120);
    let c=clients.find(c=>c.label.toLowerCase()===name.toLowerCase());
    if(!c){const created=await post({kind:'client',label:name});c={_id:created.id};}
    if(!c)throw Error('Client introuvable après création.');
    clientId=c._id;
   }
   await post({... (f.kind==='journal'
    ?{kind:'journal',label:`${f.reference?f.reference+' — ':''}${f.label||'Écriture importée'}`.slice(0,120),date:f.date,net:Number(f.total),debit:f.debit,credit:f.credit,journalCode:f.journalCode}
    :{kind:f.kind,label:f.label,reference:f.reference,date:f.date,net:Math.round(f.net),rate:Number(f.rate),clientId}),photo:original});
   ME('Document enregistré avec son justificatif.');F(null);Img(null);Original(null);RAW('');SP('');
   try{await onSaved();}catch{ME('Document enregistré. Actualisez pour voir le justificatif.');}
  }catch(e){EE(e.message);}finally{SB(false);}}
 const set=k=>e=>F(p=>({...p,[k]:e.target.value}));
 const tax=f&&f.kind!=='journal'?Math.round(Number(f.net||0)*Number(f.rate)/100):0;
 return <section className="demo-panel acc-no-print">
  <h2>Import photo</h2>
  <p className="muted">Photographiez ou importez une facture, un reçu, un relevé ou un avoir : le texte est lu automatiquement, les montants sont préremplis et vous validez avant enregistrement.</p>
  <label className="btn ocr-pick">{img?'Changer de document':'Choisir ou photographier un document'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} hidden onChange={pick}/></label>
  {img&&<div className="ocr-preview"><img src={img} alt="Document importé"/></div>}
  <button type="button" className="btn" disabled={!img||busy} onClick={analyse}>{busy?'Analyse en cours…':'Analyser le document'}</button>
  {prog&&<p role="status" className="ocr-progress">{prog}{busy&&<span className="ocr-bar"><i/></span>}</p>}
  {err&&<p role="alert" className="ocr-error">{err}</p>}
  {f&&<>
   <div className="ocr-fields">
    <label>Type<select value={f.kind} onChange={set('kind')}>{KINDS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label>{f.kind==='invoice'?'Émetteur / votre libellé':'Fournisseur / libellé'}<input value={f.label} onChange={set('label')} maxLength={120}/></label>
    {f.kind!=='journal'&&<label>Numéro de pièce<input value={f.reference} onChange={set('reference')} maxLength={60}/></label>}
    <label>Date<input type="date" value={f.date} min={`${year}-01-01`} max={`${year}-12-31`} onChange={set('date')}/></label>
    {f.kind!=='journal'&&<label>Montant HT (MAD)<input type="number" min="0.01" step="0.01" value={(f.net/100).toFixed(2)} onChange={e=>F(p=>({...p,net:Math.round(Number(e.target.value)*100)||0}))}/></label>}
    {f.kind!=='journal'&&<label>Taux de TVA<select value={f.rate} onChange={set('rate')}>{RATES.map(n=><option key={n} value={n}>{n} %</option>)}</select></label>}
    {f.kind!=='journal'&&<label>TVA<span className="ocr-computed">{mad(tax)}</span></label>}
    {f.kind!=='journal'&&<label>TTC<span className="ocr-computed">{mad(Number(f.net||0)+tax)}</span></label>}
    {f.kind==='journal'&&<><label>Compte débité<input value={f.debit} onChange={set('debit')} inputMode="numeric" pattern="[0-9]{2,12}"/></label><label>Compte crédité<input value={f.credit} onChange={set('credit')} inputMode="numeric" pattern="[0-9]{2,12}"/></label><label>Montant (MAD)<input type="number" min="0.01" step="0.01" value={(f.total/100).toFixed(2)} onChange={e=>F(p=>({...p,total:Math.round(Number(e.target.value)*100)||0}))}/></label></>}
   </div>
   <button type="button" className="btn" disabled={busy} onClick={save}>Enregistrer dans la comptabilité</button>
  </>}
  {raw&&<details className="ocr-raw"><summary>Texte brut reconnu</summary><pre>{raw}</pre></details>}
  {msg&&<p role="status">{msg}</p>}
 </section>;
}
