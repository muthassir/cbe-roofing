import { useEffect, useState } from "react";
import { DOCS, today } from "./config.js";
import {
  docNo,
  totals,
  inr,
  num,
  pdfHtml,
  makePdf,
  copiesFor,
  quotationToInvoice,
} from "./utils.js";
import { HsnContext, HsnSelect, HsnDialog } from "./Hsn.jsx";
import { Icon, GEAR, WI, DLI, TRI } from "./icons.jsx";
import { api } from "./api.js";
import Loader, { Spinner } from "./Loader.jsx";
import {
  SettingsMenu,
  CompanyDialog,
  AppearanceDialog,
  DefaultsDialog,
  DataDialog,
} from "./Dialogs.jsx";

const LS = "rw-drafts-v1";
const clone = (o) => JSON.parse(JSON.stringify(o));
const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

// A blank form for a workspace, with the user's saved defaults applied
function freshDraft(k, defaults = {}, no) {
  const D0 = DOCS[k],
    f = {};
  [...D0.cards, ...D0.notes].forEach((c) =>
    c[2].forEach((x) => {
      f[x.k] = x.auto
        ? no || docNo(k, D0.num)
        : x.t === "date"
          ? x.k === "date"
            ? today()
            : ""
          : x.t === "select"
            ? x.o[0]
            : (x.d ?? "");
    }),
  );
  ["gst", "by", "pay", "terms", "warr", "scope", "mat"].forEach((q) => {
    if (defaults[q] && q in f) f[q] = defaults[q];
  });
  return { f, items: [{}] };
}

function Field({ x, value, onChange, err }) {
  const p = {
    value: value ?? "",
    onChange: (e) => onChange(e.target.value),
    className: err ? "err" : undefined,
  };
  const el =
    x.t === "hsn" ? (
      <HsnSelect value={value} onChange={onChange} err={err} />
    ) : x.t === "area" ? (
      <textarea {...p} placeholder={x.l} />
    ) : x.t === "select" ? (
      <select {...p}>
        {x.o.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    ) : (
      <input
        {...p}
        type={x.t}
        placeholder={x.ph || x.l}
        {...(x.t === "number"
          ? { step: "any", min: 0, inputMode: "decimal" }
          : {})}
      />
    );
  return (
    <label className={x.t === "area" || x.full ? "full" : undefined}>
      {x.l}
      {el}
      {err && <div className="msg">{err}</div>}
    </label>
  );
}

const Card = ({ e, t, children }) => (
  <section className="card">
    <p className="eyebrow">{e}</p>
    <h3>{t}</h3>
    {children}
  </section>
);

function deliver(blob, name, share) {
  const file = new File([blob], name, { type: "application/pdf" });
  if (share && navigator.canShare?.({ files: [file] }))
    return navigator.share({ files: [file], title: name }).catch(() => {});
  if (share)
    alert(
      "Sharing is not supported on this device, so the PDF is downloaded instead.",
    );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export default function App({ user, onLogout }) {
  const [kind, setKind] = useState("qt");
  const [step, setStep] = useState(0);
  const [drafts, setDrafts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(LS)) || {};
    } catch {
      return {};
    }
  });
  const [settings, setSettings] = useState({
    company: {},
    defaults: {},
    theme: localStorage.getItem("rw-theme") || "classic",
  });
  const [saved, setSaved] = useState([]);
  const [menu, setMenu] = useState(false);
  const [dlg, setDlg] = useState(null);
  const [errs, setErrs] = useState({});
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState("");
  const [codes, setCodes] = useState([]);

  // Initial load: settings + saved documents from the API, and a blank draft (with the next number) per workspace
  useEffect(() => {
    (async () => {
      try {
        const [s, docs, hs] = await Promise.all([
          api.get("/settings"),
          api.get("/documents"),
          api.get("/hsn"),
        ]);
        setSettings(s);
        setSaved(docs);
        setCodes(hs);
        const next = {};
        for (const k of Object.keys(DOCS))
          if (!drafts[k])
            next[k] = freshDraft(
              k,
              s.defaults,
              docNo(k, (await api.get(`/documents/next/${k}`)).n),
            );
        if (Object.keys(next).length) setDrafts((d) => ({ ...next, ...d }));
      } catch (e) {
        if (e.status === 401 || e.status === 403) {
          alert(e.message);
          onLogout();
          return;
        }
        setOnline(false);
        setDrafts((d) =>
          Object.fromEntries(
            Object.keys(DOCS).map((k) => [k, d[k] || freshDraft(k)]),
          ),
        );
      }
    })();
  }, []);
  useEffect(() => {
    localStorage.setItem(LS, JSON.stringify(drafts));
  }, [drafts]);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    localStorage.setItem("rw-theme", settings.theme);
  }, [settings.theme]);
  useEffect(() => {
    document.body.classList.toggle("open", menu);
  }, [menu]);

  const D0 = DOCS[kind],
    d = drafts[kind];
  if (!d)
    return (
      <Loader
        label="Loading your workspace…"
        slowHint="Waking up the server. On the free plan the first load can take up to a minute."
      />
    );
  const t = totals(kind, d);

  const patch = (fn) => setDrafts((p) => ({ ...p, [kind]: fn(p[kind]) }));
  const dropErr = (key) =>
    setErrs((e) => {
      if (!e[key]) return e;
      const n = { ...e };
      delete n[key];
      return n;
    });
  const setField = (key, v) => {
    patch((x) => ({ ...x, f: { ...x.f, [key]: v } }));
    dropErr(key);
  };
  const setRow = (i, key, v) => {
    patch((x) => ({
      ...x,
      items: x.items.map((r, j) => (j === i ? { ...r, [key]: v } : r)),
    }));
    dropErr(`r${i}.${key}`);
  };

  const saveSettings = async (body) => {
    try {
      setSettings(await api.put("/settings", body));
      return true;
    } catch (e) {
      alert("Could not save settings: " + e.message);
      return false;
    }
  };

  // Keep a copy of a draft in the database (updates the same copy if it was saved before)
  const saveCopy = async (k = kind, dd = drafts[k]) => {
    const f = dd.f;
    if (!((f.cust || "").trim() || dd.items.some((r) => (r.d || "").trim())))
      return;
    const body = {
      kind: k,
      no: f.no,
      name: (f.cust || "").trim() || "No name",
      date: f.date,
      total: totals(k, dd).tot,
      fields: f,
      items: dd.items,
    };
    try {
      let doc;
      try {
        doc = dd.sid
          ? await api.put(`/documents/${dd.sid}`, body)
          : await api.post("/documents", body);
      } catch (e) {
        if (e.status === 404 && dd.sid)
          doc = await api.post("/documents", body);
        else throw e;
      }
      setDrafts((p) => ({ ...p, [k]: { ...p[k], sid: doc._id } }));
      setSaved(await api.get("/documents"));
    } catch (e) {
      alert("Could not save a copy: " + e.message);
    }
  };

  const validate = () => {
    const e = {},
      f = d.f;
    if (!(f.cust || "").trim()) e.cust = "Required";
    if (!f.date) e.date = "Required";
    if (!d.items.some((r) => (r.d || "").trim() && +r.q > 0 && +r.r > 0)) {
      const r = d.items[0];
      if (!(r.d || "").trim()) e["r0.d"] = "Required";
      if (!(+r.q > 0)) e["r0.q"] = "Enter quantity";
      if (!(+r.r > 0)) e["r0.r"] = "Enter rate";
    }
    return e;
  };
  const stepOf = (key) => (key.startsWith("r") ? 2 : key === "date" ? 1 : 0);

  const makeFile = async (share) => {
    if (!(settings.company.name || "").trim()) {
      alert("Add your company name and details first.");
      setDlg("company");
      return;
    }
    const e = validate();
    if (Object.keys(e).length) {
      setErrs(e);
      setStep(stepOf(Object.keys(e)[0]));
      setTimeout(
        () =>
          document
            .querySelector(".err")
            ?.scrollIntoView({ block: "center", behavior: "smooth" }),
        60,
      );
      return;
    }
    setErrs({});
    setBusy(share ? "Preparing to share…" : "Creating PDF…");
    try {
      await saveCopy();
      await deliver(
        await makePdf(
          pdfHtml(
            kind,
            d,
            t,
            settings.company,
            copiesFor(kind, settings.defaults),
          ),
        ),
        `${d.f.no || D0.title}.pdf`,
        share,
      );
    } catch (e) {
      alert("Could not create the PDF: " + e.message);
    } finally {
      setBusy("");
    }
  };

  const nextNo = async () => {
    try {
      return docNo(kind, (await api.get(`/documents/next/${kind}`)).n);
    } catch {
      return docNo(
        kind,
        (parseInt(String(d.f.no).replace(/\D/g, ""), 10) || D0.num) + 1,
      );
    }
  };

  // New Document: keeps a copy of this one in Saved Documents, then opens a blank form with the next number
  const newDocument = async () => {
    setBusy("Saving and opening a new form…");
    try {
      await saveCopy();
      patch(() => freshDraft(kind, settings.defaults, null));
      const no = await nextNo();
      patch((x) => ({ ...x, f: { ...x.f, no } }));
      setErrs({});
      setStep(0);
    } finally {
      setBusy("");
    }
  };

  // Clear Form: empties the fields and saves nothing. The document number stays unless this form is an opened saved copy.
  const clearForm = async () => {
    if (!confirm("Clear all fields in this form? Nothing is saved.")) return;
    setBusy("Clearing…");
    try {
      const no = d.sid ? await nextNo() : d.f.no;
      patch(() => freshDraft(kind, settings.defaults, no));
      setErrs({});
      setStep(0);
    } finally {
      setBusy("");
    }
  };

  const openSaved = async (doc) => {
    await saveCopy(doc.kind, drafts[doc.kind]); // keep whatever draft is there
    setDrafts((p) => ({
      ...p,
      [doc.kind]: {
        f: clone(doc.fields),
        items: clone(doc.items),
        sid: doc._id,
      },
    }));
    setKind(doc.kind);
    setStep(0);
    setErrs({});
    setMenu(false);
  };
  const savedPdf = async (doc) => {
    if (!(settings.company.name || "").trim()) {
      setMenu(false);
      alert("Add your company name and details first.");
      setDlg("company");
      return;
    }
    const dd = { f: doc.fields, items: doc.items };
    deliver(
      await makePdf(
        pdfHtml(
          doc.kind,
          dd,
          totals(doc.kind, dd),
          settings.company,
          copiesFor(doc.kind, settings.defaults),
        ),
      ),
      `${doc.no}.pdf`,
      false,
    );
  };
  const deleteSaved = async (doc) => {
    if (!confirm("Delete this saved copy? This can't be undone.")) return;
    try {
      await api.del(`/documents/${doc._id}`);
    } catch (e) {
      alert(e.message);
      return;
    }
    setDrafts((p) =>
      Object.fromEntries(
        Object.entries(p).map(([k, v]) => [
          k,
          v.sid === doc._id ? { ...v, sid: undefined } : v,
        ]),
      ),
    );
    setSaved((s) => s.filter((x) => x._id !== doc._id));
  };

  // Turn a quotation (the one on screen, or a saved one) into a new invoice draft
  const convertToInvoice = async (src, saveQuote) => {
    if (
      !confirm(
        "Create an invoice from this quotation? Any invoice you are working on is kept in Saved Documents.",
      )
    )
      return;
    if (saveQuote) await saveCopy();
    if (drafts.inv) await saveCopy("inv", drafts.inv);
    let n;
    try {
      n = (await api.get("/documents/next/inv")).n;
    } catch {
      n = (parseInt(String(drafts.inv?.f.no).replace(/\D/g, ""), 10) || 0) + 1;
    }
    setDrafts((p) => ({
      ...p,
      inv: quotationToInvoice(
        src,
        freshDraft("inv", settings.defaults, docNo("inv", n)),
      ),
    }));
    setKind("inv");
    setStep(0);
    setErrs({});
    setMenu(false);
  };

  const exportAll = async () => {
    const blob = new Blob([JSON.stringify(await api.get("/backup"))], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `roofing-workspace-backup-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const importAll = async (file) => {
    if (!file) return;
    try {
      const j = JSON.parse(await file.text());
      if (!j.documents || !j.settings) throw new Error();
      if (!confirm("Replace all data with this backup?")) return;
      await api.post("/backup", j);
      localStorage.removeItem(LS);
      location.reload();
    } catch {
      alert("This file is not a valid backup.");
    }
  };
  const deleteAll = async () => {
    if (
      !saved.length ||
      !confirm(
        `Delete all ${saved.length} saved documents? This can't be undone.`,
      )
    )
      return;
    await api.del("/documents");
    setDrafts((p) =>
      Object.fromEntries(
        Object.entries(p).map(([k, v]) => [k, { ...v, sid: undefined }]),
      ),
    );
    setSaved([]);
    setDlg(null);
  };

  const fieldsCard = (c) => (
    <Card e={c[1]} t={c[0]}>
      <div className="f">
        {c[2].map((x) => (
          <Field
            key={x.k}
            x={x}
            value={d.f[x.k]}
            err={errs[x.k]}
            onChange={(v) => setField(x.k, v)}
          />
        ))}
      </div>
    </Card>
  );
  const titles = [
    D0.cards[0][0],
    D0.cards[1][0],
    D0.itemsTitle[0],
    D0.notes[0][0],
  ];
  const panels = [
    fieldsCard(D0.cards[0]),
    fieldsCard(D0.cards[1]),
    <Card e={D0.itemsTitle[1]} t={D0.itemsTitle[0]}>
      {d.items.map((r, i) => (
        <div className="row" key={i}>
          <button
            className="rm"
            aria-label="Remove item"
            disabled={d.items.length < 2}
            onClick={() =>
              patch((x) => ({ ...x, items: x.items.filter((_, j) => j !== i) }))
            }
          >
            ×
          </button>
          <div className="f">
            {D0.cols.map((x) => (
              <Field
                key={x.k}
                x={x}
                value={r[x.k] ?? (x.t === "select" ? x.o[0] : "")}
                err={errs[`r${i}.${x.k}`]}
                onChange={(v) => setRow(i, x.k, v)}
              />
            ))}
          </div>
          <div className="amt">
            Amount: <span>{inr(D0.calc(num(r)))}</span>
          </div>
        </div>
      ))}
      <button
        className="add"
        onClick={() => patch((x) => ({ ...x, items: [...x.items, {}] }))}
      >
        <Icon p='<path d="M12 5v14M5 12h14"/>' />
        Add Item
      </button>
    </Card>,
    fieldsCard(D0.notes[0]),
  ];
  const stepErr = (i) => Object.keys(errs).some((k) => stepOf(k) === i);
  const pick = (k) => {
    setKind(k);
    setStep(0);
    setErrs({});
    setMenu(false);
  };

  return (
    <HsnContext.Provider value={codes}>
      <header>
        <button
          id="burger"
          aria-label="Open menu"
          onClick={() => setMenu(true)}
        >
          ☰
        </button>
        <h1 id="ttl">
          {D0.name}
          <small>{D0.sub}</small>
        </h1>
        <div className="qs">
          {Object.keys(DOCS).map((k) => (
            <button
              key={k}
              className={"qb" + (k === kind ? " on" : "")}
              aria-label={DOCS[k].name}
              title={DOCS[k].name}
              onClick={() => pick(k)}
            >
              <Icon p={WI[k]} />
            </button>
          ))}
        </div>
      </header>
      <div id="scrim" onClick={() => setMenu(false)} />
      <nav id="drawer">
        <h2>Workspaces</h2>
        {Object.keys(DOCS).map((k) => (
          <button
            key={k}
            className={k === kind ? "on" : ""}
            onClick={() => pick(k)}
          >
            <Icon p={WI[k]} />
            {DOCS[k].name}
            <small>{drafts[k]?.f.no}</small>
          </button>
        ))}
        <button
          onClick={() => {
            setMenu(false);
            setDlg("settings");
          }}
        >
          <Icon p={GEAR} />
          Settings<small>Company, appearance, defaults, backup</small>
        </button>
        <h2 style={{ marginTop: 18 }}>Saved Documents</h2>
        {saved.length ? (
          saved.map((r) => (
            <div className="sv" key={r._id}>
              <button onClick={() => openSaved(r)}>
                <b>{r.no}</b> · {r.name}
                <small>
                  {r.date ? fmt(r.date) + " · " : ""}
                  {inr(r.total)}
                </small>
              </button>
              {r.kind === "qt" && (
                <button
                  className="x"
                  aria-label="Convert to invoice"
                  onClick={() =>
                    convertToInvoice({ f: r.fields, items: r.items })
                  }
                >
                  <Icon p={WI.inv} />
                </button>
              )}
              <button
                className="x"
                aria-label="Download PDF"
                onClick={() => savedPdf(r)}
              >
                <Icon p={DLI} />
              </button>
              <button
                className="x"
                aria-label="Delete"
                onClick={() => deleteSaved(r)}
              >
                <Icon p={TRI} />
              </button>
            </div>
          ))
        ) : (
          <p className="mut">
            Nothing saved yet. A copy is kept when you download, share or clear
            a form.
          </p>
        )}
        <h2 style={{ marginTop: 18 }}>Account</h2>
        <button
          onClick={() =>
            confirm(
              "Sign out? Drafts you have not downloaded or cleared will be removed from this device.",
            ) && onLogout()
          }
        >
          <Icon p='<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>' />
          Sign out<small>{user.email}</small>
        </button>
      </nav>

      <main>
        <div className="grid" id="app">
          {!online && (
            <div className="wide msg" style={{ color: "#fecaca" }}>
              Cannot reach the server. Saved copies and settings are unavailable
              until it is back.
            </div>
          )}
          <div className="wide tabs">
            {titles.map((tt, i) => (
              <button
                key={i}
                className={
                  (i === step ? "on " : "") + (stepErr(i) ? "terr" : "")
                }
                onClick={() => setStep(i)}
              >
                <b>{i + 1}</b>
                {tt}
              </button>
            ))}
          </div>
          <div className="wide step">{panels[step]}</div>
          <div className="wide nav">
            <button disabled={step === 0} onClick={() => setStep(step - 1)}>
              <Icon p='<path d="M15 18l-6-6 6-6"/>' />
              Back
            </button>
            <button disabled={step === 3} onClick={() => setStep(step + 1)}>
              Next
              <Icon p='<path d="M9 18l6-6-6-6"/>' />
            </button>
          </div>
          <section className="sum wide">
            <dl>
              <div>
                <dt>Document No</dt>
                <dd>{d.f.no || "—"}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{fmt(d.f.date) || "—"}</dd>
              </div>
              <div>
                <dt>Subtotal (₹)</dt>
                <dd>{inr(t.sub)}</dd>
              </div>
              <div>
                <dt>{`GST (${t.g}%) (₹)`}</dt>
                <dd>{inr(t.gst)}</dd>
              </div>
              <div>
                <dt>Discount (₹)</dt>
                <dd>{inr(t.disc)}</dd>
              </div>
              <div className="gt">
                <dt>Grand Total (₹)</dt>
                <dd>{inr(t.tot)}</dd>
              </div>
            </dl>
            {busy && (
              <div className="busy" role="status">
                <Spinner />
                {busy}
              </div>
            )}
            <div className="acts">
              <button
                id="pdf"
                disabled={!!busy}
                onClick={() => makeFile(false)}
              >
                <Icon p={DLI} />
                Download PDF
              </button>
              <button id="sh" disabled={!!busy} onClick={() => makeFile(true)}>
                <Icon p='<path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M12 3v13M12 3L8 7m4-4l4 4"/>' />
                Share
              </button>
              {kind === "qt" && (
                <button
                  id="cv"
                  disabled={!!busy}
                  onClick={() => convertToInvoice(d, true)}
                >
                  <Icon p={WI.inv} />
                  Convert to Invoice
                </button>
              )}
              <button id="nw" disabled={!!busy} onClick={newDocument}>
                <Icon p='<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M12 12v6M9 15h6"/>' />
                New Document
              </button>
              <button id="clr" disabled={!!busy} onClick={clearForm}>
                <Icon p='<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5"/>' />
                Clear Form
              </button>
            </div>
          </section>
        </div>
      </main>

      {dlg === "settings" && (
        <SettingsMenu onClose={() => setDlg(null)} onPick={setDlg} />
      )}
      {dlg === "company" && (
        <CompanyDialog
          company={settings.company}
          onClose={() => setDlg(null)}
          onSave={async (c) =>
            (await saveSettings({ company: c })) && setDlg(null)
          }
        />
      )}
      {dlg === "appearance" && (
        <AppearanceDialog
          theme={settings.theme}
          onClose={() => setDlg(null)}
          onPick={(th) => {
            setSettings((s) => ({ ...s, theme: th }));
            saveSettings({ theme: th });
          }}
        />
      )}
      {dlg === "defaults" && (
        <DefaultsDialog
          defaults={settings.defaults}
          onClose={() => setDlg(null)}
          onSave={async (x) =>
            (await saveSettings({ defaults: x })) && setDlg(null)
          }
        />
      )}
      {dlg === "data" && (
        <DataDialog
          savedCount={saved.length}
          onExport={exportAll}
          onImport={importAll}
          onDeleteAll={deleteAll}
          onClose={() => setDlg(null)}
        />
      )}
      {dlg === "hsn" && (
        <HsnDialog
          codes={codes}
          setCodes={setCodes}
          onClose={() => setDlg(null)}
        />
      )}
    </HsnContext.Provider>
  );
}
