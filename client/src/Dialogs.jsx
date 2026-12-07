import { useRef, useState } from "react";
import { Icon, SIC, DLI, UPI, TRI } from "./icons.jsx";

export const Modal = ({ onClose, children }) => (
  <div id="dlg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className="box">{children}</div>
  </div>
);

const Actions = ({
  onSave,
  onClose,
  saveLabel = "Save",
  closeLabel = "Cancel",
}) => (
  <div className="acts" style={{ marginTop: 14 }}>
    {onSave && (
      <button id="cs" onClick={onSave}>
        {saveLabel}
      </button>
    )}
    <button id="cc" onClick={onClose}>
      {closeLabel}
    </button>
  </div>
);

const MENU = [
  ["company", "Company Details", "Name, GSTIN, bank, logo, signature"],
  ["appearance", "Appearance", "Classic, dark or light theme"],
  [
    "defaults",
    "Document Defaults",
    "GST %, prepared by and terms for new documents",
  ],
  ["hsn", "HSN / SAC Codes", "Manage the codes offered in item rows"],
  ["data", "Data & Backup", "Export, import or delete saved data"],
];

export function SettingsMenu({ onPick, onClose }) {
  return (
    <Modal onClose={onClose}>
      <div className="dh">
        <div>
          <p className="eyebrow">Workspace</p>
          <h3>Settings</h3>
        </div>
        <button className="xb" aria-label="Close" onClick={onClose}>
          <Icon p='<path d="M6 6l12 12M18 6L6 18"/>' />
        </button>
      </div>
      <div className="sl">
        {MENU.map(([k, t, s]) => (
          <button key={k} onClick={() => onPick(k)}>
            <span className="ic">
              <Icon p={SIC[k]} />
            </span>
            <span className="tx">
              <b>{t}</b>
              <small>{s}</small>
            </span>
            <Icon p='<path d="M9 18l6-6-6-6"/>' />
          </button>
        ))}
      </div>
    </Modal>
  );
}

export function CompanyDialog({ company, onSave, onClose }) {
  const [T, setT] = useState({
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
    ...company,
  });
  const set = (k, v) => setT((o) => ({ ...o, [k]: v }));
  const img = (k, file) => {
    if (!file) return;
    const im = new Image(),
      u = URL.createObjectURL(file);
    im.onload = () => {
      const s = Math.min(1, 360 / Math.max(im.width, im.height)),
        c = document.createElement("canvas");
      c.width = Math.round(im.width * s);
      c.height = Math.round(im.height * s);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      set(k, c.toDataURL("image/png"));
      URL.revokeObjectURL(u);
    };
    im.src = u;
  };
  const inp = (k, l) => (
    <label>
      {l}
      <input value={T[k]} onChange={(e) => set(k, e.target.value)} />
    </label>
  );
  return (
    <Modal onClose={onClose}>
      <p className="eyebrow">Printed on every PDF</p>
      <h3>Company Details</h3>
      <div className="f">
        {inp("name", "Company name")}
        {inp("gst", "GSTIN")}
        <label className="full">
          Address
          <textarea
            value={T.addr}
            onChange={(e) => set("addr", e.target.value)}
          />
        </label>
        {inp("contact", "Phone numbers")}
        {inp("email", "Email")}
        {inp("web", "Website")}
        {inp("holder", "Account holder name")}
        {inp("bank", "Bank name")}
        {inp("acc", "Account number")}
        {inp("ifsc", "IFSC code")}
        {inp("branch", "Bank branch")}
        <label>
          Logo{T.logo && " ✓"}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => img("logo", e.target.files[0])}
          />
        </label>
        <label>
          Signature or stamp{T.sign && " ✓"}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => img("sign", e.target.files[0])}
          />
        </label>
      </div>
      <Actions onSave={() => onSave(T)} onClose={onClose} />
    </Modal>
  );
}

const THEMES = [
  ["classic", "Classic", "Navy background, white cards"],
  ["dark", "Dark", "Dark background and cards"],
  ["light", "Light", "Light background, white cards"],
];

export function AppearanceDialog({ theme, onPick, onClose }) {
  return (
    <Modal onClose={onClose}>
      <p className="eyebrow">Settings</p>
      <h3>Appearance</h3>
      <div className="themes">
        {THEMES.map(([k, n, s]) => (
          <button
            key={k}
            className={"th" + (theme === k ? " on" : "")}
            onClick={() => onPick(k)}
          >
            <span className={"sw sw-" + k} />
            <b>{n}</b>
            <small>{s}</small>
          </button>
        ))}
      </div>
      <Actions onClose={onClose} closeLabel="Done" />
    </Modal>
  );
}

export function DefaultsDialog({ defaults, onSave, onClose }) {
  const [D, setD] = useState({
    gst: "",
    by: "",
    warr: "",
    pay: "",
    terms: "",
    scope: "",
    mat: "",
    ...defaults,
  });
  const set = (k, v) => setD((o) => ({ ...o, [k]: v }));
  const inp = (k, l, type = "text") => (
    <label>
      {l}
      <input
        type={type}
        value={D[k]}
        onChange={(e) => set(k, e.target.value)}
      />
    </label>
  );
  const area = (k, l) => (
    <label className="full">
      {l}
      <textarea value={D[k]} onChange={(e) => set(k, e.target.value)} />
    </label>
  );
  return (
    <Modal onClose={onClose}>
      <p className="eyebrow">Settings</p>
      <h3>Document Defaults</h3>
      <p className="hint">
        Used when you start a new or cleared document. Existing drafts are not
        changed.
      </p>
      <div className="f">
        {inp("gst", "Default GST %", "number")}
        {inp("by", "Prepared by")}
        {inp("warr", "Warranty (quotation)")}
        {["qt", "inv", "mo"].map((k) => (
          <label key={k}>
            PDF copies:{" "}
            {{ qt: "Quotation", inv: "Invoice", mo: "Material order" }[k]}
            <select
              value={
                { yes: "2", no: "1" }[D["dup_" + k]] ||
                D["dup_" + k] ||
                (k === "qt" ? "1" : "3")
              }
              onChange={(e) => set("dup_" + k, e.target.value)}
            >
              <option value="1">Single copy</option>
              <option value="2">Original + Duplicate</option>
              <option value="3">Original + Duplicate + Triplicate</option>
            </select>
          </label>
        ))}
        {area("pay", "Payment terms")}
        {area("scope", "Buyer's scope (quotation, one point per line)")}
        {area("mat", "Material list (quotation, one item per line)")}
        {area("terms", "Other terms & conditions (quotation)")}
      </div>
      <Actions
        onSave={() =>
          onSave(
            Object.fromEntries(
              Object.entries(D).map(([k, v]) => [k, String(v).trim()]),
            ),
          )
        }
        onClose={onClose}
      />
    </Modal>
  );
}

export function DataDialog({
  savedCount,
  onExport,
  onImport,
  onDeleteAll,
  onClose,
}) {
  const file = useRef();
  const row = (icon, t, s, onClick, cls) => (
    <button className={cls} onClick={onClick}>
      <span className="ic">
        <Icon p={icon} />
      </span>
      <span className="tx">
        <b>{t}</b>
        <small>{s}</small>
      </span>
    </button>
  );
  return (
    <Modal onClose={onClose}>
      <p className="eyebrow">Settings</p>
      <h3>Data &amp; Backup</h3>
      <p className="hint">
        Saved documents and settings live in your MongoDB database. Export a
        backup before moving servers.
      </p>
      <div className="sl">
        {row(DLI, "Export backup", "Download all data as a file", onExport)}
        {row(UPI, "Import backup", "Replace all data from a backup file", () =>
          file.current.click(),
        )}
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          style={{ display: "none" }}
          onChange={(e) => {
            onImport(e.target.files[0]);
            e.target.value = "";
          }}
        />
        {row(
          TRI,
          "Delete all saved documents",
          `${savedCount} saved`,
          onDeleteAll,
          "dng",
        )}
      </div>
      <Actions onClose={onClose} closeLabel="Close" />
    </Modal>
  );
}
