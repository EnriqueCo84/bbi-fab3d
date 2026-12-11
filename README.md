# BBI Fabrication 3D

Shows a job's fabricated pieces in 3D, coloured by step (Material ordered → Cut → Fabricated → At galv/paint → Back),
and lets the people allowed to edit move them along. Everyone signs in with their Blackbird Microsoft account.

Page: https://enriqueco84.github.io/bbi-fab3d/

## Where things live

| What | Where |
|---|---|
| The page (this repo: code only, no client data) | GitHub Pages |
| Job models (`jobs.json`, `m1227.json`, …) | SharePoint site → Documents → folder **BBI Fabrication** |
| The steps people tick | SharePoint list **BBI Fabrication** (columns: Title, Data) |
| Settings (app id, site) | `config.js` |

Who can change steps = who can edit that SharePoint site. Who can only look = read access to it.

## Setup (once)

1. **Entra app** "BBI Fabrication 3D" (done): single tenant, SPA redirect `https://enriqueco84.github.io/bbi-fab3d/`,
   Microsoft Graph delegated permissions `User.Read` and `Sites.ReadWrite.All`.
2. **SharePoint list**: in the site, New → List → Blank list, name `BBI Fabrication`.
   Add a column **Data**, type *Multiple lines of text* (plain text). Leave Title as it is.
3. **SharePoint folder**: in the site's Documents, a folder `BBI Fabrication` with `jobs.json` and the job models.
4. **config.js**: set `site` to `<host>:/sites/<site name>`.
5. **GitHub Pages**: repo Settings → Pages → Source *Deploy from a branch* → `main` / root → Save.

## A new job

Make the model file with `fab3d.py` (IFC + optional section Assembly Lists) and upload it to the SharePoint folder,
then add a line to `jobs.json`: `{"job":"1227","title":"PEPSICO-TOLSMA","file":"m1227.json"}`.

## Drawings (tap a piece -> its drawing)

`python tools/drawings.py m1227.json <BIM 360 download> <out>` reads the Tekla drawing PDFs (002-Assemblies for the
assemblies, 003-Plates-&-components for the plates), finds each page's mark and writes a few PDF books
(`d1227-1.pdf` ...) plus the model with a `dwg` index (mark -> book + pages). Upload the books and the new model to the
same SharePoint folder. The page shows a drawing button on every piece that has one.
