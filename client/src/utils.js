import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { DOCS, S, today } from "./config.js";

export { today };
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
export const inr = (n) =>
  "₹" +
  (+n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const num = (r) => ({ ...r, a: +r.a || 0, q: +r.q || 0, r: +r.r || 0 });
export const docNo = (k, n) =>
  DOCS[k].pre + String(n).padStart(DOCS[k].pad, "0");

// Subtotal (items + loading/freight on invoices), discount, GST, and the grand total rounded to the whole rupee (round = rounding difference).
// CGST and SGST are each rounded to the paisa, so the tax lines always add up.
export function totals(k, d) {
  const D0 = DOCS[k],
    f = d.f;
  const items = d.items.reduce((s, r) => s + D0.calc(num(r)), 0);
  const extra = k === "inv" ? (+f.load || 0) + (+f.freight || 0) : 0;
  const sub = items + extra;
  const disc = Math.min(+f.disc || 0, sub),
    g = +f.gst || 0,
    taxable = sub - disc;
  const intra =
    String(f.pos || f.cstate || S)
      .toUpperCase()
      .trim() === S;
  const cgst = Math.round((taxable * g) / 2) / 100;
  const gst = g
    ? intra
      ? Math.round(cgst * 200) / 100
      : Math.round(taxable * g) / 100
    : 0;
  const raw = taxable + gst,
    tot = Math.round(raw);
  return { items, extra, sub, disc, g, gst, cgst, tot, round: tot - raw };
}

export function words(n) {
  const a = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ],
    b = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ],
    h = (x) =>
      x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : ""),
    t = (x) =>
      (x > 99
        ? a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " : "")
        : "") + (x % 100 ? h(x % 100) : "");
  let r = Math.round(n * 100),
    p = r % 100,
    m = (r - p) / 100,
    o = [];
  for (const [v, l] of [
    [1e7, "Crore"],
    [1e5, "Lakh"],
    [1e3, "Thousand"],
  ]) {
    if (m >= v) {
      o.push(t(Math.floor(m / v)) + " " + l);
      m %= v;
    }
  }
  if (m > 0 || !o.length) o.push(t(m) || "Zero");
  return (
    "Rupees " + o.join(" ") + (p ? " and " + h(p) + " Paise" : "") + " Only"
  );
}

/* ---------- PDF layouts ----------
   Quotation: Coimbatore Roofing style (logo header, To/Sub box, description + amount, final amount, terms page)
   Invoice / Material order: boxed GST tax-invoice style (company + buyer boxes, HSN table, tax summary, bank details) */
const MON = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const fdS = (d) => {
  if (!d) return "";
  const [y, m, dd] = d.split("-");
  return `${dd}-${MON[+m - 1]}-${y.slice(2)}`;
};
const fdL = (d) => (d ? d.split("-").reverse().join("/") : "");
const nl = (s) => esc(s).replace(/\n/g, "<br>");
const lines = (s) =>
  String(s || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
const n2 = (x) =>
  (+x || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const rs = (x) => {
  const v = +x || 0;
  return (Number.isInteger(v) ? v.toLocaleString("en-IN") : n2(v)) + "/-";
};
const inrWords = (n) =>
  words(n)
    .replace(/^Rupees/, "INR")
    .replace("Paise", "paise");
const STATES = {
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  10: "Bihar",
  11: "Sikkim",
  12: "Arunachal Pradesh",
  13: "Nagaland",
  14: "Manipur",
  15: "Mizoram",
  16: "Tripura",
  17: "Meghalaya",
  18: "Assam",
  19: "West Bengal",
  20: "Jharkhand",
  21: "Odisha",
  22: "Chhattisgarh",
  23: "Madhya Pradesh",
  24: "Gujarat",
  26: "Dadra & Nagar Haveli and Daman & Diu",
  27: "Maharashtra",
  29: "Karnataka",
  30: "Goa",
  31: "Lakshadweep",
  32: "Kerala",
  33: "Tamil Nadu",
  34: "Puducherry",
  35: "Andaman & Nicobar Islands",
  36: "Telangana",
  37: "Andhra Pradesh",
  38: "Ladakh",
};
const stateLine = (g, fb) => {
  const c = String(g || "")
      .trim()
      .slice(0, 2),
    s = STATES[c];
  return s
    ? `State Name : ${s}, Code : ${c}`
    : fb
      ? `State Name : ${esc(fb)}`
      : "";
};
const ln = (label, v) =>
  String(v || "").trim() ? `<div>${label}${nl(v)}</div>` : "";

const CSS = `<style>
.pg{position:relative;box-sizing:border-box;width:794px;min-height:1123px;padding:34px 38px;background:#fff;color:#000;font:11px/1.4 Arial,Helvetica,sans-serif}
.pg *{box-sizing:border-box}
.pg table{border-collapse:collapse;width:100%}
.pg td,.pg th{padding:4px 6px;vertical-align:top;text-align:left;font-weight:normal}
.pg .b{font-weight:700}.pg .i{font-style:italic}.pg .r{text-align:right}.pg .c{text-align:center}
.pg .bx{border:1px solid #000}.pg .nt{margin-top:-1px}
.pg .lb{font-size:9px;color:#333}
.pg .gc{border-bottom:1px solid #000}.pg .gl{border-right:1px solid #000}
.pg .items th{border:1px solid #000;text-align:center;font-size:10px;padding:5px 4px}
.pg .items td{border-left:1px solid #000;border-right:1px solid #000;padding:3px 6px}
.pg .items tr.tot td{border:1px solid #000;font-weight:700;padding:6px}
.pg .tx th,.pg .tx td{border:1px solid #000;text-align:center;font-size:10px}
.pg .tx td.r{text-align:right}
.pg .qh .cn{font-size:36px;line-height:1.1;color:#2f97ad;margin:6px 0 14px}
.pg .qh .cc td{font-size:11.5px;padding:0 14px 0 0;vertical-align:top}
.pg .qh .lk{color:#1155cc;text-decoration:underline}
.pg .qt td{border:1px solid #000;padding:5px 8px}
.pg .qt .amt{text-align:right;font-size:18px;vertical-align:middle;white-space:nowrap}
.pg .qt .sub{margin-top:5px}
.pg .pink{color:#e0245e}
.pg .sec{text-align:center;font-size:13px;margin:22px 0 10px}
.pg .bl{margin:0 0 9px 12px;padding-left:18px;text-indent:-18px;font-size:12px}
.pg .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#2f97ad;margin-right:10px}
.pg .sig td{border:1px solid #000}
.pg .cp{position:absolute;top:13px;right:38px;font:italic 700 10px Arial,sans-serif;letter-spacing:.03em}
</style>`;

const sigBlock = (
  C,
  left = "Customer signature &amp; seal",
) => `<table class="bx sig nt"><tr><td class="c" style="width:50%">THANK YOU FOR YOUR BUSINESS!</td><td class="c">ABOVE RATE AND SPECIFICATIONS ACCEPTED</td></tr>
<tr><td class="c lb" style="height:120px;vertical-align:bottom">${left}</td><td class="c" style="height:120px">For <b>${esc(C.name).toUpperCase()}</b><div style="height:62px">${C.sign ? `<img src="${C.sign}" style="height:58px;max-width:200px;object-fit:contain">` : ""}</div><div class="lb">Authorised Signatory</div></td></tr></table>`;

function quotation(d, t, C) {
  const f = d.f,
    D0 = DOCS.qt,
    subj = (f.subj || f.proj || "").trim();
  const title = subj
    ? /^quotation/i.test(subj)
      ? subj
      : "QUOTATION FOR " + subj
    : "QUOTATION";
  const rows = d.items
    .filter((r) => (r.d || "").trim() || +r.q || +r.r)
    .map((r) => {
      const x = num(r),
        u = r.u || "SQ FT";
      return `<tr><td style="border-bottom:0;border-top:0"><div>${esc((r.d || "").toUpperCase())}${r.c ? ` <span class="lb">(${esc(r.c)})</span>` : ""}</div>${x.q && x.r ? `<div class="sub">${x.q} ${esc(u)} &nbsp; PER ${esc(u)} ${rs(x.r)}</div>` : ""}${r.h ? `<div class="lb" style="margin-top:3px">HSN/SAC: ${esc(r.h)}</div>` : ""}</td><td class="amt" style="border-bottom:0;border-top:0">${rs(D0.calc(x))}</td></tr>`;
    })
    .join("");
  const calc =
    (t.disc > 0 || t.gst > 0
      ? `<div class="pink">TOTAL AMOUNT ${rs(t.sub)}${t.disc > 0 ? ` &nbsp; DISCOUNT (-) ${rs(t.disc)}` : ""}</div>`
      : "") +
    (t.gst > 0
      ? `<div style="margin-top:4px">GST @ ${t.g}% (+) ${rs(t.gst)}</div>`
      : "");
  const note = String(f.notes || "").trim()
    ? `<div style="margin-top:12px">NOTE: ${nl(f.notes)}</div>`
    : "";
  const hasBank = C.bank || C.acc || C.ifsc || C.holder;
  const sched = [
    f.valid ? `Quotation validity until ${fdL(f.valid)}` : "",
    ...lines(f.pay),
    String(f.time || "").trim()
      ? `Work will be approx completed within ${f.time}.`
      : "",
    String(f.warr || "").trim() ? `Warranty: ${f.warr}` : "",
  ].filter(Boolean);
  const scope = lines(f.scope),
    mat = lines(f.mat),
    terms = lines(f.terms);
  const more =
    hasBank || scope.length || sched.length || mat.length || terms.length;
  const bl = (a) =>
    a
      .map((x) => `<div class="bl"><span class="dot"></span>${esc(x)}</div>`)
      .join("");
  const half = Math.ceil(mat.length / 2);
  const p1 = `<div class="pg"><table class="qh"><tr><td style="width:190px;padding:0">${C.logo ? `<img src="${C.logo}" style="height:128px;max-width:180px;object-fit:contain">` : ""}</td>
<td style="padding:0"><div class="cn">${esc(C.name)}</div><table class="cc"><tr><td>${nl(C.addr)}</td><td>${nl(C.contact)}</td><td class="lk">${esc(C.email)}<br>${esc(C.web)}</td></tr></table></td></tr></table>
<table style="margin:18px 0 6px"><tr><td style="padding:0;font-size:13px;vertical-align:bottom">${esc(title.toUpperCase())}</td><td class="r" style="padding:0;width:210px;white-space:nowrap">Que No: &nbsp; &nbsp; <b>${esc(f.no)}</b><br>Date : &nbsp; &nbsp; &nbsp; &nbsp; ${fdL(f.date)}</td></tr></table>
<table class="bx"><tr><td style="width:60px;padding:8px 6px 2px">To :</td><td style="padding:8px 6px 2px;font-size:13px">${esc(f.cust)}${String(f.contact || "").trim() ? `<div style="font-size:11px">Kind Attn: ${esc(f.contact)}</div>` : ""}<div>${nl(f.office || f.site)}</div>${f.cgst ? `<div style="font-size:11px">GSTIN: ${esc(f.cgst)}</div>` : ""}</td></tr>
<tr><td style="padding:2px 6px">Phone :</td><td style="padding:2px 6px">${esc(f.phone)}</td></tr><tr><td style="padding:2px 6px 8px">Sub :</td><td style="padding:2px 6px 8px">${esc(subj)}</td></tr></table>
<table class="qt nt"><tr><td style="width:74%;text-align:center;font-size:11.5px">SUPPLY AND ERECTION PRICE<br>Description</td><td style="text-align:center;vertical-align:bottom">Amount in Rs.</td></tr>
${rows}<tr><td style="border-top:0;padding-top:16px;height:120px">${calc}${note}</td><td style="border-top:0"></td></tr>
<tr><td class="c" style="border-top:2px solid #000;font-size:18px;padding:9px">FINAL AMOUNT</td><td class="amt" style="border-top:2px solid #000;font-size:21px">${rs(t.tot)}</td></tr></table>
<div class="lb" style="margin-top:6px;font-size:10.5px">Amount in words: <b>${esc(words(t.tot))}</b></div>${more ? "" : '<div style="margin-top:28px">' + sigBlock(C) + "</div>"}</div>`;
  const p2 = !more
    ? ""
    : `<div class="pg">${hasBank ? `<div style="margin:14px 0 0 40px;font-size:12px;line-height:1.55"><div style="text-decoration:underline">Bank Details</div><div>${esc(C.holder || C.name).toUpperCase()}</div><div>${esc(C.bank).toUpperCase()}</div><div>A/C NO - ${esc(C.acc)}</div><div>IFSC – ${esc(C.ifsc)}</div>${C.branch ? `<div>BRANCH - ${esc(C.branch).toUpperCase()}</div>` : ""}</div>` : ""}
${scope.length ? `<div class="sec">Buyer's Scope</div>${bl(scope)}` : ""}${sched.length ? `<div class="sec">Work Schedule</div>${bl(sched)}` : ""}
${
  mat.length
    ? `<div class="sec">Material List</div><table style="font-size:14px"><tr><td style="width:50%;padding:6px 40px">${mat
        .slice(0, half)
        .map((x) => `<div style="margin-bottom:12px">${esc(x)}</div>`)
        .join("")}</td><td style="padding:6px 40px">${mat
        .slice(half)
        .map((x) => `<div style="margin-bottom:12px">${esc(x)}</div>`)
        .join("")}</td></tr></table>`
    : ""
}
${terms.length ? `<div class="sec">Terms &amp; Conditions</div>${bl(terms)}` : ""}<div style="margin-top:34px">${sigBlock(C)}</div></div>`;
  return p1 + p2;
}

function invoiceLike(k, d, t, C) {
  const f = d.f,
    mo = k === "mo",
    D0 = DOCS[k],
    cols = mo ? 6 : 8;
  const place = String(f.pos || f.cstate || S)
      .toUpperCase()
      .trim(),
    intra = place === S;
  const rows = d.items
    .map((r) => ({ ...r, x: num(r) }))
    .filter((r) => (r.d || "").trim() || r.x.q || r.x.r);
  const qty = (r) => (mo ? r.x.q : (r.x.a || 1) * r.x.q);
  const qf = (v, u) =>
    /^(KGS?|MT|TONS?)$/i.test(String(u || "").trim())
      ? v.toFixed(3)
      : String(+v.toFixed(3));
  const body = rows
    .map((r, i) => {
      const u = esc(r.u || ""),
        q = qf(qty(r), r.u),
        nm = `<span class="b">${esc((r.d || "").toUpperCase())}</span>`;
      return mo
        ? `<tr><td class="c">${i + 1}</td><td>${nm}${r.b || r.c || r.h ? `<div class="lb">${esc([r.b, r.c, r.h ? "HSN/SAC " + r.h : ""].filter(Boolean).join(" · "))}</div>` : ""}</td><td class="r b">${q} ${u}</td><td class="r">${n2(r.x.r)}</td><td>${u}</td><td class="r b">${n2(D0.calc(r.x))}</td></tr>`
        : `<tr><td class="c">${i + 1}</td><td class="c">${esc(r.pk || "")}</td><td>${nm}</td><td>${esc(r.h || "")}</td><td class="r b">${q} ${u}</td><td class="r">${n2(r.x.r)}</td><td>${u}</td><td class="r b">${n2(D0.calc(r.x))}</td></tr>`;
    })
    .join("");
  // charge lines under the items (loading / freight are taxable), then tax and round off
  const pre = mo ? "" : "OUTPUT ",
    load = +f.load || 0,
    frt = +f.freight || 0,
    ch = [];
  if (t.disc > 0 || t.gst > 0 || load || frt)
    ch.push({ a: n2(mo ? t.sub : t.items), plain: 1 });
  if (!mo && load) ch.push({ l: "LOADING CHARGES", h: "998540", a: n2(load) });
  if (!mo && frt) ch.push({ l: "FREIGHT CHARGES", h: "996511", a: n2(frt) });
  if (t.disc > 0) ch.push({ l: "LESS: DISCOUNT", a: "(-) " + n2(t.disc) });
  if (t.gst > 0) {
    if (intra)
      ch.push(
        { l: `${pre}CGST ${t.g / 2}%`, a: n2(t.cgst) },
        { l: `${pre}SGST ${t.g / 2}%`, a: n2(t.cgst) },
      );
    else ch.push({ l: `${pre}IGST ${t.g}%`, a: n2(t.gst) });
  }
  if (Math.abs(t.round) >= 0.005)
    ch.push({
      l: "ROUND OFF",
      a: (t.round < 0 ? "(-) " : "") + n2(Math.abs(t.round)),
    });
  const E = (n) => "<td></td>".repeat(n);
  const amt = (c) =>
    `<td class="r ${c.plain ? "" : "b"}"${c.plain ? ' style="border-top:1px solid #000"' : ""}>${c.a}</td>`;
  const chRows = ch
    .map((c) =>
      mo
        ? `<tr>${E(1)}<td class="r b i">${c.l || ""}</td>${E(3)}${amt(c)}</tr>`
        : `<tr>${E(2)}<td class="r b i">${c.l || ""}</td><td>${c.h || ""}</td>${E(3)}${amt(c)}</tr>`,
    )
    .join("");
  const units = [...new Set(rows.map((r) => r.u))],
    totQty =
      units.length === 1
        ? qf(
            rows.reduce((s, r) => s + qty(r), 0),
            units[0],
          ) +
          " " +
          (units[0] || "")
        : "";
  const sp = `<tr class="sp" style="height:${Math.max(8, 270 - 22 * (rows.length + ch.length))}px">${E(cols)}</tr>`;
  const tot = `<td class="r" style="font-size:14px">₹ ${n2(t.tot)}</td>`;
  const totRow = mo
    ? `<tr class="tot"><td></td><td class="r">Total</td><td class="r">${totQty}</td>${E(2)}${tot}</tr>`
    : `<tr class="tot"><td></td><td></td><td class="r">Total</td><td></td><td class="r">${totQty}</td>${E(2)}${tot}</tr>`;
  const head = mo
    ? ["Sl No.", "Description of Goods", "Quantity", "Rate", "per", "Amount"]
    : [
        "Sl No.",
        "No. &amp; Kind of Pkgs.",
        "Description of Goods and Services",
        "HSN/SAC",
        "Quantity",
        "Rate",
        "per",
        "Amount",
      ];
  const w = mo ? [6, 44, 14, 12, 8, 16] : [4, 10, 32, 11, 14, 10, 6, 13];
  // seller / consignee / buyer blocks
  const kv = (a, v) =>
    String(v || "").trim()
      ? `<div><span style="display:inline-block;width:66px">${a}</span>: ${esc(v)}</div>`
      : "";
  const stateKV = (g) => {
    const c = String(g || "")
        .trim()
        .slice(0, 2),
      s = STATES[c];
    return s
      ? `<div><span style="display:inline-block;width:66px">State Name</span>: ${s}, Code : ${c}</div>`
      : "";
  };
  const gs =
    kv("GSTIN/UIN", f.cgst) +
    (stateKV(f.cgst) || kv("State Name", f.pos || f.cstate));
  const co = `<table><tr>${C.logo ? `<td style="width:76px;padding:6px"><img src="${C.logo}" style="height:62px;max-width:70px;object-fit:contain"></td>` : ""}<td style="padding:6px;font-size:9.5px;line-height:1.3"><div class="b" style="font-size:11.5px">${esc(C.name).toUpperCase()}</div><div>${nl(C.addr)}</div>${ln("GSTIN/UIN: ", C.gst)}${C.gst ? `<div>${stateLine(C.gst)}</div>` : ""}${ln("Contact : ", C.contact)}${ln("E-Mail : ", C.email)}</td></tr></table>`;
  const blk = (label, name, addr, extra, last) =>
    `<div ${last ? "" : 'class="gc"'} style="padding:5px 6px"><div>${label}</div><div class="b" style="font-size:11px">${esc(name)}</div><div>${nl(addr)}</div>${extra}</div>`;
  const ship = mo
    ? blk(
        "Deliver To (Site)",
        f.proj || f.cust,
        f.deliv,
        ln("Contact : ", [f.dcon, f.dph].filter(Boolean).join(", ")),
      )
    : blk("Consignee (Ship to)", f.cust, f.site || f.bill, gs);
  const buyer = mo
    ? blk(
        "Vendor (Supplier)",
        f.cust,
        f.office,
        kv("GSTIN/UIN", f.cgst) +
          (stateKV(f.cgst) || "") +
          ln("Phone : ", f.phone) +
          ln("E-Mail : ", f.email),
        1,
      )
    : blk(
        "Buyer (Bill to)",
        f.cust,
        f.bill,
        gs +
          ln("Contact : ", [f.contact, f.phone].filter(Boolean).join(", ")) +
          ln("E-Mail : ", f.email),
        1,
      );
  // invoice details grid
  const info = mo
    ? [
        ["Order No.", f.no, "Dated", fdS(f.date)],
        ["Reference No.", f.ref, "Expected Delivery", fdS(f.exp)],
        ["Priority", f.pri, "Payment Terms", f.pay],
        ["Ordered By", f.by, "Approved By", f.appr],
        ["Transport Notes", f.trans, "", ""],
      ]
    : [
        ["Invoice No.", f.no, "Dated", fdS(f.date)],
        [
          "Delivery Note",
          f.dn,
          "Mode/Terms of Payment",
          [f.mode, f.due ? "Due " + fdS(f.due) : ""]
            .filter(Boolean)
            .join(" · "),
        ],
        [
          "Reference No. &amp; Date.",
          f.ref,
          "Other References",
          [f.oref, f.utr ? "Ref " + f.utr : ""].filter(Boolean).join(" · "),
        ],
        ["Buyer's Order No.", f.po, "Dated", fdS(f.pod)],
        ["Dispatch Doc No.", f.ddoc, "Delivery Note Date", fdS(f.dnd)],
        ["Dispatched through", f.dthru, "Destination", f.dest],
        ["Bill of Lading/LR-RR No.", f.lr, "Motor Vehicle No.", f.veh],
      ];
  const cell = (l, v, first) =>
    `<td class="gc ${first ? "gl" : ""}" style="width:50%;height:38px"><div style="font-size:10px">${l}</div><div class="b">${esc(v)}</div></td>`;
  const grid = `<table>${info.map((r) => `<tr>${cell(r[0], r[1], 1)}${cell(r[2], r[3])}</tr>`).join("")}${mo ? "" : `<tr><td colspan="2" style="height:50px"><div style="font-size:10px">Terms of Delivery</div><div class="b">${nl(f.tod)}</div></td></tr>`}</table>`;
  // tax summary
  const taxable = t.sub - t.disc;
  const tax =
    t.gst > 0
      ? `<table class="tx nt"><tr><th rowspan="2">Taxable Value</th>${intra ? '<th colspan="2">CGST</th><th colspan="2">SGST/UTGST</th>' : '<th colspan="2">IGST</th>'}<th rowspan="2">Total Tax Amount</th></tr><tr>${intra ? "<th>Rate</th><th>Amount</th><th>Rate</th><th>Amount</th>" : "<th>Rate</th><th>Amount</th>"}</tr>
<tr><td class="r">${n2(taxable)}</td>${intra ? `<td>${t.g / 2}%</td><td class="r">${n2(t.cgst)}</td><td>${t.g / 2}%</td><td class="r">${n2(t.cgst)}</td>` : `<td>${t.g}%</td><td class="r">${n2(t.gst)}</td>`}<td class="r">${n2(t.gst)}</td></tr>
<tr><td class="r b">Total: ${n2(taxable)}</td>${intra ? `<td></td><td class="r b">${n2(t.cgst)}</td><td></td><td class="r b">${n2(t.cgst)}</td>` : `<td></td><td class="r b">${n2(t.gst)}</td>`}<td class="r b">${n2(t.gst)}</td></tr></table>
<div class="bx nt" style="padding:5px 6px;border-top:0">Tax Amount (in words) : <b>${esc(inrWords(t.gst))}</b></div>`
      : "";
  // bank details (invoice) and notes
  const bn = f.bank || C.bank,
    ac = f.acc || C.acc,
    ic = f.ifsc || C.ifsc;
  const bkv = (a, v) =>
    String(v || "").trim()
      ? `<div><span style="display:inline-block;width:104px">${a}</span>: <b>${esc(v)}</b></div>`
      : "";
  const bank = mo
    ? ""
    : `<div>Company's Bank Details</div>${bkv("A/c Holder's Name", C.holder || C.name)}${bkv("Bank Name", bn)}${bkv("A/c No.", ac)}${bkv("Branch &amp; IFS Code", [C.branch, ic].filter(Boolean).join(" & "))}`;
  const notes = (
    mo
      ? [["Notes", f.notes]]
      : [
          ["Payment Terms", f.pay],
          ["Payment Instructions", f.inst],
          ["Notes", f.notes],
        ]
  )
    .filter((x) => String(x[1] || "").trim())
    .map(
      ([a, b]) =>
        `<div style="margin-top:5px"><span class="b">${a}:</span> ${nl(b)}</div>`,
    )
    .join("");
  const decl = mo
    ? '<span style="text-decoration:underline">Instructions</span><div>Please supply the above materials as per the specifications, and deliver to the site address mentioned.</div>'
    : '<span style="text-decoration:underline">Declaration</span><div>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</div>';
  const title = mo
    ? "Purchase Order"
    : +f.gst > 0 && C.gst
      ? "Tax Invoice"
      : "Invoice";
  return `<div class="pg"><div class="c b" style="font-size:14px;margin-bottom:6px">${title}</div>
<table class="bx"><tr><td style="width:58%;padding:0;border-right:1px solid #000"><div class="gc">${co}</div>${ship}${buyer}</td><td style="padding:0">${grid}</td></tr></table>
<table class="items nt"><colgroup>${w.map((x) => `<col style="width:${x}%">`).join("")}</colgroup><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${body}${chRows}${sp}${totRow}</table>
<table class="bx nt"><tr><td><div style="font-size:10px">Amount Chargeable (in words)</div></td><td class="r i">E. &amp; O.E</td></tr><tr><td colspan="2" class="b" style="font-size:12px;padding-top:0">${esc(inrWords(t.tot))}</td></tr></table>${tax}
<table class="bx nt"><tr><td style="width:50%;border-right:1px solid #000;height:96px">${decl}${notes}</td><td>${bank}</td></tr>
<tr><td style="border-top:1px solid #000;border-right:1px solid #000;height:74px">${mo ? "Vendor's acknowledgement" : "Customer's Seal and Signature"}</td><td class="r" style="border-top:1px solid #000"><span class="b i">for ${esc(C.name)}</span><div style="height:46px">${C.sign ? `<img src="${C.sign}" style="height:44px;max-width:180px;object-fit:contain">` : ""}</div><div class="lb">${f.auth ? esc(f.auth) + " · " : ""}Authorised Signatory</div></td></tr></table>
<div class="c lb" style="margin-top:8px">This is a Computer Generated ${mo ? "Purchase Order" : "Invoice"}</div></div>`;
}

// HTML of the A4 pages (always light, independent of the app theme)
// Which labelled copies to print (1, 2 or 3): Invoice and Material Order default to Original + Duplicate + Triplicate, Quotation to a single copy
export const copiesFor = (k, defaults) => {
  const v = defaults?.["dup_" + k];
  const n =
    v === undefined || v === ""
      ? k === "qt"
        ? 1
        : 3
      : v === "no"
        ? 1
        : v === "yes"
          ? 2
          : Math.min(3, Math.max(1, +v || 1));
  return n > 1
    ? ["ORIGINAL FOR RECIPIENT", "DUPLICATE FOR TRANSPORTER", "TRIPLICATE FOR SUPPLIER"].slice(0, n)
    : [];
};

export function pdfHtml(k, d, t, COMPANY, copies = []) {
  const C = {
    name: "",
    addr: "",
    gst: "",
    contact: "",
    email: "",
    web: "",
    holder: "",
    bank: "",
    acc: "",
    ifsc: "",
    branch: "",
    logo: "",
    sign: "",
    ...COMPANY,
  };
  const one = k === "qt" ? quotation(d, t, C) : invoiceLike(k, d, t, C);
  if (!copies.length) return CSS + one;
  return (
    CSS +
    copies
      .map((l) =>
        one.replaceAll(
          '<div class="pg">',
          `<div class="pg"><div class="cp">(${l})</div>`,
        ),
      )
      .join("")
  );
}

// Renders the HTML in a fixed 794px iframe so layout is identical on every device, then paginates onto A4
export async function makePdf(html) {
  const fr = document.createElement("iframe");
  fr.style.cssText =
    "position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0";
  document.body.appendChild(fr);
  const doc = fr.contentDocument;
  doc.open();
  doc.write(
    '<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;background:#fff;width:794px}</style></head><body>' +
      html +
      "</body></html>",
  );
  doc.close();
  await new Promise((r) => setTimeout(r, 200));
  await Promise.all(
    [...doc.images].map((i) =>
      i.complete
        ? 1
        : new Promise((r) => {
            i.onload = i.onerror = r;
          }),
    ),
  );
  const PH = 1123; // one A4 page = 1123 css px at 794px width
  const pages = [...doc.querySelectorAll(".pg")];
  pages.forEach((p) => {
    // An invoice stretches its blank spacer row so the sheet is exactly one A4 page in any browser
    const sp = p.querySelector("tr.sp");
    if (sp) {
      p.style.minHeight = "0";
      p.style.height = "auto";
      const base = p.offsetHeight - sp.offsetHeight;
      sp.style.height = Math.max(8, PH - base) + "px";
    }
    p.style.minHeight = PH + "px";
    p.style.height = "auto";
    const n = Math.max(1, Math.ceil((p.offsetHeight - 30) / PH)); // up to 30px of overflow only trims the bottom margin
    p.style.height = n * PH + "px";
    p.style.overflow = "hidden";
  });
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  let first = true;
  try {
    // Each sheet is drawn on its own canvas (keeps memory low with several copies)
    for (const p of pages) {
      const cv = await html2canvas(p, {
        scale: 2,
        backgroundColor: "#ffffff",
        width: 794,
        windowWidth: 794,
        scrollX: 0,
        scrollY: 0,
        useCORS: true,
      });
      const per = Math.round((cv.width * 297) / 210);
      for (let y = 0; y < cv.height - 4; y += per) {
        const h = Math.min(per, cv.height - y),
          c = document.createElement("canvas");
        c.width = cv.width;
        c.height = h;
        const x = c.getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, c.width, h);
        x.drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
        if (!first) pdf.addPage();
        first = false;
        pdf.addImage(
          c.toDataURL("image/jpeg", 0.95),
          "JPEG",
          0,
          0,
          210,
          (h * 210) / cv.width,
        );
      }
    }
  } finally {
    fr.remove();
  }
  return pdf.output("blob");
}

// Builds an invoice draft from a quotation: customer, items, GST, discount and terms carry over; `base` is a fresh invoice draft (new number, today's date, defaults)
export function quotationToInvoice(q, base) {
  const f = q.f,
    g = { ...base.f };
  const put = (k, v) => {
    if (String(v ?? "").trim() !== "") g[k] = v;
  };
  put("cust", f.cust);
  put("contact", f.contact);
  put("phone", f.phone);
  put("email", f.email);
  put("bill", f.office || f.site);
  put("site", f.site);
  put("cgst", f.cgst);
  put("pos", f.cstate);
  put("ref", "Quotation " + f.no);
  put("by", f.by);
  put("gst", f.gst);
  put("disc", f.disc);
  put("pay", f.pay);
  put("notes", f.notes);
  const items = q.items
    .filter((r) => (r.d || "").trim() || +r.q || +r.r)
    .map((r) => ({
      d: r.c ? `${r.d} (${r.c})` : r.d,
      h: r.h || "",
      q: r.q,
      u: r.u || "SQ FT",
      r: r.r,
    }));
  return { f: g, items: items.length ? items : [{}] };
}
