# Roofing Workspace (MERN)

Quotations, invoices and material orders for a roofing and construction business, with live GST totals, A4 PDF export, saved documents and company settings.

**Stack:** MongoDB + Mongoose, Express (Node), React (Vite), html2canvas + jsPDF for PDFs.

## Structure

```
server/                  Express API
  src/index.js           app setup, MongoDB connection, serves client/dist in production
  src/models/            Document (quotation / invoice / order copies), Settings (company, defaults, theme)
  src/routes/            documents.js, settings.js, backup.js
client/                  React app (Vite)
  src/App.jsx            workspaces, steps, validation, saved documents
  src/Dialogs.jsx        Settings, Company Details, Appearance, Defaults, Data & Backup
  src/config.js          fields of the three workspaces
  src/utils.js           totals, amount in words, PDF layout and generation
```

## Run locally

Requirements: Node 18+ and a MongoDB server (local, or an Atlas connection string).

```bash
npm run install:all
cp server/.env.example server/.env     # set MONGODB_URI if needed
npm run dev                            # API :5000, app http://localhost:5173
```

## Production

```bash
npm run build      # builds client/dist
npm start          # API also serves the built app on PORT (default 5000)
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | /api/documents?kind=qt\|inv\|mo | list saved copies |
| GET | /api/documents/next/:kind | next free number, `{ n }` |
| POST / PUT / DELETE | /api/documents[/:id] | create, update, delete (DELETE without id removes all) |
| GET / PUT | /api/settings | company, defaults, theme |
| GET / POST | /api/backup | export or restore everything |

## Notes

- Drafts you are typing are autosaved in the browser (localStorage). A copy is stored in MongoDB when you download, share or clear a form.
- Document numbers come from the database, so QT-001, QT-002 and so on never repeat.
- There is no login. Before putting this on the public internet, add authentication (for example Firebase Auth or JWT) in front of `/api`.
