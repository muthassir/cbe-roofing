import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { DOCS, S, today } from './config.js';

export { today };
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const inr = n => '₹' + (+n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = r => ({ ...r, a: +r.a || 0, q: +r.q || 0, r: +r.r || 0 });
export const docNo = (k, n) => DOCS[k].pre + String(n).padStart(DOCS[k].pad, '0');

// Subtotal, discount, GST (on subtotal - discount) and grand total for a draft
export function totals(k, d) {
  const D0 = DOCS[k];
  const sub = d.items.reduce((s, r) => s + D0.calc(num(r)), 0);
  const disc = Math.min(+d.f.disc || 0, sub), g = +d.f.gst || 0, gst = ((sub - disc) * g) / 100;
  return { sub, disc, g, gst, tot: sub - disc + gst };
}

export function words(n){const a=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"],b=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"],h=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?" "+a[x%10]:""),t=x=>(x>99?a[Math.floor(x/100)]+" Hundred"+(x%100?" ":""):"")+(x%100?h(x%100):"");let r=Math.round(n*100),p=r%100,m=(r-p)/100,o=[];for(const[v,l]of[[1e7,"Crore"],[1e5,"Lakh"],[1e3,"Thousand"]]){if(m>=v){o.push(t(Math.floor(m/v))+" "+l);m%=v}}if(m>0||!o.length)o.push(t(m)||"Zero");return"Rupees "+o.join(" ")+(p?" and "+h(p)+" Paise":"")+" Only"}

// HTML of the A4 document (always light, independent of the app theme)
export function pdfHtml(k, d, t, COMPANY) {
 const D0 = DOCS[k], f = d.f, O = k == "mo";
 const th=D0.cols.map(c=>`<th style="text-align:${c.t=="number"?"right":"left"};padding:6px;border:1px solid #cbd5e1;background:#f1f5f9">${c.l}</th>`).join("")+`<th style="padding:6px;border:1px solid #cbd5e1;background:#f1f5f9;text-align:right">Amount</th>`;
 const tr=d.items.map(r=>`<tr>${D0.cols.map(c=>`<td style="padding:6px;border:1px solid #cbd5e1;text-align:${c.t=="number"?"right":"left"}">${esc(r[c.k]??(c.t=="select"?c.o[0]:""))}</td>`).join("")}<td style="padding:6px;border:1px solid #cbd5e1;text-align:right">${inr(D0.calc(num(r)))}</td></tr>`).join("");
 const L=(a,b)=>b?`<div><b>${a}:</b> ${esc(/^\d{4}-\d\d-\d\d$/.test(b)?b.split("-").reverse().join("/"):b)}</div>`:"";
 const party=k=="mo"?L("Vendor",f.cust)+L("Phone",f.phone)+L("Email",f.email)+L("GST",f.cgst)+L("Address",f.office)+L("Project",f.proj)+L("Deliver to",f.deliv)+L("Delivery contact",[f.dcon,f.dph].filter(Boolean).join(", ")):
  L("Customer",f.cust)+L("Contact",f.contact)+L("Phone",f.phone)+L("Email",f.email)+L("GST",f.cgst)+L(k=="inv"?"Billing address":"Office",k=="inv"?f.bill:f.office)+L("Site",f.site)+(k=="qt"?L("Project",f.proj)+L("Subject",f.subj):L("PO/WO",f.po)+L("Ref",f.ref));
 const meta=L("No",f.no)+L("Date",f.date)+(k=="qt"?L("Revision",f.rev)+L("Valid until",f.valid)+L("Service",f.svc)+L("Timeline",f.time)+L("Warranty",f.warr):k=="inv"?L("Due",f.due)+L("Place of supply",f.pos)+L("Payment mode",f.mode)+L("Txn ref",f.utr):L("Ref",f.ref)+L("Expected",f.exp)+L("Priority",f.pri)+L("Payment terms",f.pay)+L("Transport",f.trans));
 const blk=(h,v)=>v?`<div style="margin-top:10px"><b>${h}</b><div style="white-space:pre-wrap">${esc(v)}</div></div>`:"";
 const bn=f.bank||COMPANY.bank,ac=f.acc||COMPANY.acc,ic=f.ifsc||COMPANY.ifsc,bankHtml=bn||ac||ic?`<div style="margin-top:10px"><b>Bank details</b><div>${[bn&&"Bank: "+esc(bn),ac&&"A/C: "+esc(ac),ic&&"IFSC: "+esc(ic)].filter(Boolean).join(" | ")}</div></div>`:"";
 const extra=k=="inv"?`${bankHtml}`+blk("Payment terms",f.pay)+blk("Payment instructions",f.inst)+blk("Notes",f.notes):k=="qt"?bankHtml+blk("Notes",f.notes)+blk("Payment terms",f.pay)+blk("Terms & conditions",f.terms):blk("Notes",f.notes);
 const tl=(a,b,x)=>`<tr><td style="padding:4px 8px;${x?"font-weight:700;border-top:1px solid #0f172a":""}">${a}</td><td style="padding:4px 8px;text-align:right;${x?"font-weight:700;border-top:1px solid #0f172a":""}">${inr(b)}</td></tr>`;
 const half=t.gst/2,gstRows=(!f.cstate&&!f.pos)||(f.cstate||f.pos||"").toUpperCase().trim()==S?tl(`CGST (${t.g/2}%)`,half)+tl(`SGST (${t.g/2}%)`,half):tl(`IGST (${t.g}%)`,t.gst);
 return `<div style="padding:28px;font:12px/1.45 Arial,sans-serif;color:#0f172a;background:#fff"><div style="display:flex;justify-content:space-between;border-bottom:3px solid #0d9488;padding-bottom:10px"><div>${COMPANY.logo?`<img src="${COMPANY.logo}" style="height:52px;display:block;margin-bottom:6px">`:""}<div style="font-size:20px;font-weight:700">${esc(COMPANY.name)}</div><div style="white-space:pre-line">${esc(COMPANY.addr)}</div>${COMPANY.gst?`<div>GSTIN: ${esc(COMPANY.gst)}</div>`:""}<div>${esc(COMPANY.contact)}</div></div><div style="font-size:22px;font-weight:700;color:#0d9488;text-align:right">${D0.title}<div style="font-size:12px;color:#0f172a">${esc(f.no)}</div></div></div>
 <div style="display:flex;gap:20px;margin:14px 0"><div style="flex:1.3"><div style="color:#64748b;font-size:10px;letter-spacing:.08em">${O?"VENDOR & DELIVERY":"BILL TO"}</div>${party}</div><div style="flex:1"><div style="color:#64748b;font-size:10px;letter-spacing:.08em">DETAILS</div>${meta}</div></div>
 <table style="width:100%;border-collapse:collapse"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>
 <table style="margin:12px 0 0 auto;border-collapse:collapse;min-width:260px">${tl("Subtotal",t.sub)}${tl("Discount",-t.disc)}${gstRows}${tl("Grand Total",t.tot,1)}</table><div style="margin-top:10px"><b>Amount in words:</b> ${words(t.tot)}</div>${extra}
 <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:50px"><div style="border-top:1px solid #0f172a;padding-top:4px;min-width:180px">${esc(f.by||"")}<br><small>Prepared by</small></div><div style="text-align:right"><div>For <b>${esc(COMPANY.name)}</b></div>${COMPANY.sign?`<img src="${COMPANY.sign}" style="height:48px;margin-top:4px">`:""}<div style="border-top:1px solid #0f172a;padding-top:4px;min-width:180px;margin-top:${COMPANY.sign?4:44}px">${esc(f.auth||f.appr||"")}<br><small>Authorized signatory</small></div></div></div></div>`;
}

// Renders the HTML in a fixed 794px iframe so layout is identical on every device, then paginates onto A4
export async function makePdf(html){const fr=document.createElement("iframe");fr.style.cssText="position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0";document.body.appendChild(fr);const doc=fr.contentDocument;doc.open();doc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;background:#fff;width:794px}</style></head><body>'+html+'</body></html>');doc.close();
 await new Promise(r=>setTimeout(r,200));await Promise.all([...doc.images].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r})));
 const cv=await html2canvas(doc.body,{scale:2,backgroundColor:"#ffffff",width:794,windowWidth:794,x:0,y:0,scrollX:0,scrollY:0,useCORS:true});fr.remove();
 const pdf=new jsPDF({unit:"mm",format:"a4"}),pw=210,per=Math.floor(cv.width*297/pw);
 for(let y=0,p=0;y<cv.height;y+=per,p++){const h=Math.min(per,cv.height-y),c=document.createElement("canvas");c.width=cv.width;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,h);x.drawImage(cv,0,y,cv.width,h,0,0,cv.width,h);if(p)pdf.addPage();pdf.addImage(c.toDataURL("image/jpeg",.95),"JPEG",0,0,pw,h*pw/cv.width)}
 return pdf.output("blob")}
