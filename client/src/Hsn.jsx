import { createContext, useContext, useMemo, useState } from "react";
import { api } from "./api.js";
import { Icon } from "./icons.jsx";
import { Modal } from "./Dialogs.jsx";
import "./extras.css";

export const HsnContext = createContext([]);

// Searchable dropdown used for the HSN / SAC field in every item row. You can also type any code that is not in the list.
export function HsnSelect({ value, onChange, err }) {
  const codes = useContext(HsnContext);
  const [open, setOpen] = useState(false);
  const v = String(value ?? "")
    .trim()
    .toLowerCase();
  const list = codes
    .filter(
      (c) =>
        !v ||
        c.code.toLowerCase().includes(v) ||
        (c.description || "").toLowerCase().includes(v),
    )
    .slice(0, 50);
  return (
    <div className="hs">
      <input
        value={value ?? ""}
        className={err ? "err" : undefined}
        placeholder="Search or type HSN / SAC"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
      />
      {open && list.length > 0 && (
        <div className="hs-list" role="listbox">
          {list.map((c) => (
            <button
              type="button"
              key={c._id}
              className="hs-i"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange(c.code);
                setOpen(false);
              }}
            >
              <b>{c.code}</b>
              <span className="hs-t">{c.type}</span>
              <small>
                {c.description}
                {c.gstRate != null ? ` · GST ${c.gstRate}%` : ""}
              </small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Starter codes for a roofing and fabrication business. Please confirm codes and GST rates with your accountant.
const STARTERS = [
  {
    type: "HSN",
    code: "7210",
    description: "Flat-rolled steel, plated or coated (roofing sheets)",
  },
  {
    type: "HSN",
    code: "7306",
    description: "Tubes, pipes and hollow profiles of iron or steel",
  },
  {
    type: "HSN",
    code: "7308",
    description: "Structures and parts of structures (iron or steel)",
  },
  {
    type: "HSN",
    code: "3920",
    description: "Plastic plates and sheets (polycarbonate sheets)",
  },
  { type: "HSN", code: "3925", description: "Builders' ware of plastics" },
  { type: "HSN", code: "6905", description: "Roofing tiles (ceramic)" },
  { type: "SAC", code: "9954", description: "Construction services" },
  {
    type: "SAC",
    code: "9987",
    description: "Maintenance, repair and installation services",
  },
];
const byCode = (a, b) =>
  a.code.localeCompare(b.code, undefined, { numeric: true });
const blank = { type: "HSN", code: "", description: "", gstRate: "" };

// Settings > HSN / SAC Codes: search, add, edit and delete
export function HsnDialog({ codes, setCodes, onClose }) {
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null); // null, or the entry being added / edited
  const [err, setErr] = useState("");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return codes.filter(
      (c) =>
        !s ||
        c.code.toLowerCase().includes(s) ||
        (c.description || "").toLowerCase().includes(s) ||
        c.type.toLowerCase() === s,
    );
  }, [codes, q]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.code.trim()) return setErr("Enter the code.");
    const body = {
      type: form.type,
      code: form.code.trim(),
      description: form.description.trim(),
      gstRate:
        form.gstRate === "" || form.gstRate == null ? null : +form.gstRate,
    };
    try {
      const doc = form._id
        ? await api.put(`/hsn/${form._id}`, body)
        : await api.post("/hsn", body);
      setCodes((l) =>
        (form._id
          ? l.map((x) => (x._id === doc._id ? doc : x))
          : [...l, doc]
        ).sort(byCode),
      );
      setForm(null);
      setErr("");
    } catch (e) {
      setErr(e.status === 409 ? "This code already exists." : e.message);
    }
  };
  const del = async (c) => {
    if (
      !confirm(`Delete ${c.code}? Item rows that already use it keep the code.`)
    )
      return;
    try {
      await api.del(`/hsn/${c._id}`);
      setCodes((l) => l.filter((x) => x._id !== c._id));
    } catch (e) {
      setErr(e.message);
    }
  };
  const seed = async () => {
    try {
      setCodes((await api.post("/hsn/bulk", { items: STARTERS })).sort(byCode));
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <Modal onClose={onClose}>
      <div className="dh">
        <div>
          <p className="eyebrow">Settings</p>
          <h3>HSN / SAC Codes</h3>
        </div>
        <button className="xb" aria-label="Close" onClick={onClose}>
          <Icon p='<path d="M6 6l12 12M18 6L6 18"/>' />
        </button>
      </div>
      {form ? (
        <>
          <div className="f">
            <label>
              Type
              <select
                value={form.type}
                onChange={(e) => set("type", e.target.value)}
              >
                <option value="HSN">HSN (goods)</option>
                <option value="SAC">SAC (services)</option>
              </select>
            </label>
            <label>
              Code
              <input
                value={form.code}
                onChange={(e) => set("code", e.target.value)}
                autoFocus
              />
            </label>
            <label className="full">
              Description
              <input
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </label>
            <label>
              GST % (optional)
              <input
                type="number"
                min="0"
                max="100"
                step="any"
                value={form.gstRate ?? ""}
                onChange={(e) => set("gstRate", e.target.value)}
              />
            </label>
          </div>
          {err && <div className="msg">{err}</div>}
          <div className="acts" style={{ marginTop: 14 }}>
            <button id="cs" onClick={save}>
              Save
            </button>
            <button
              id="cc"
              onClick={() => {
                setForm(null);
                setErr("");
              }}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="hint">
            These codes appear as a searchable list in the HSN / SAC field of
            every item row.
          </p>
          <div className="f" style={{ gridTemplateColumns: "1fr auto" }}>
            <input
              placeholder="Search code or description"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={{ marginTop: 0 }}
            />
            <button
              className="add"
              style={{ width: "auto" }}
              onClick={() => setForm({ ...blank })}
            >
              <Icon p='<path d="M12 5v14M5 12h14"/>' />
              Add
            </button>
          </div>
          {err && <div className="msg">{err}</div>}
          <div className="hlist">
            {shown.map((c) => (
              <div className="hr" key={c._id}>
                <span className="hs-t">{c.type}</span>
                <span className="tx">
                  <b>{c.code}</b>
                  <small>
                    {c.description || "No description"}
                    {c.gstRate != null ? ` · GST ${c.gstRate}%` : ""}
                  </small>
                </span>
                <button
                  className="ib"
                  aria-label={`Edit ${c.code}`}
                  onClick={() => setForm({ ...c, gstRate: c.gstRate ?? "" })}
                >
                  <Icon p='<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>' />
                </button>
                <button
                  className="ib"
                  aria-label={`Delete ${c.code}`}
                  onClick={() => del(c)}
                >
                  <Icon p='<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>' />
                </button>
              </div>
            ))}
            {!shown.length && (
              <p className="hint">
                {codes.length
                  ? "No matching codes."
                  : "No codes yet. Add your own, or start with a few common ones."}
              </p>
            )}
          </div>
          {!codes.length && (
            <button className="add" onClick={seed}>
              Add common roofing codes
            </button>
          )}
          <div className="acts" style={{ marginTop: 14 }}>
            <button id="cc" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
