# Butteria web

Separate Angular app; existing Silk Shop and booking web remain unchanged. No frontend secret. Nginx forwards /api to the existing HTTPS Render backend, avoiding browser CORS. For local development npm install and npm start use the Angular proxy.

## Deploy on Render
1. New > Web Service (not Static Site), select maiddipa/saas-platform, branch main.
2. Name butteria-web, Runtime Docker, Root Directory apps/butteria-web, Dockerfile Path ./Dockerfile. Health Check Path /health. Set PORT=8080 if needed. No Cloudinary/JWT/DB secrets belong here.
3. Deploy. Visit generated URL; #admin opens administration.
4. Existing backend must be deployed including the shop identity endpoint. Create the company in Superadmin: Name Butteria, Slug butteria, Type Shop, timezone Europe/Sarajevo. Create a CompanyAdmin for it. Log in using that account, set delivery fee and activate checkout, add products.
5. Cloudinary and email credentials remain on backend service. Verify guest checkout, admin order list, printing, shipping status, and email separately.

Hero is decorative CSS artwork, not a photograph of the actual product. No sample listings. Before going live, supply seller/contact, privacy, terms, cancellation/returns and product/allergen information as applicable. API supports one primary image per product; stock/category/gallery and durable email log APIs remain future work.

The nginx proxy uses the currently known backend hostname; if it changes, update nginx.conf and proxy.conf.json. Admin sessions are kept in sessionStorage. The frontend checks tenant identity before loading admin data.

## Dizajn (v2)
Izgled (HTML/CSS) je zamijenjen novim Butteria dizajnom; logika u `app.component.ts`, `api.ts` i admin dio ostaju isti.
- `public/img/` – logo, naslovna slika (`hero.jpg`) i slika za "O nama". `angular.json` kopira folder `public`.
- `src/app/reviews.ts` – recenzije kupaca na početnoj (boja kvadrata = boja putera). Primjere s `demo: true` zamijeniti pravim.
- "Najpoznatiji proizvodi" = prva 4 proizvoda iz liste; ostali se otvaraju na "Pogledaj sve putere". Redoslijed se određuje redoslijedom proizvoda.
- Jedina izmjena u `app.component.ts`: `import { REVIEWS }`, `reviews` i `year`.

## Dizajn (v3)
Svijetla bež paleta po uzoru na Pinterest primjer; logika za narudžbe i admin ostaje ista.
- Stranice preko `#`: početna, `#shop`, `#o-nama`, `#recepti`, `#korpa`. "Gdje kupiti?" otvara prozor s Google mapom.
- 200 g / 650 g: svaka veličina je zaseban proizvod na serveru, s istim nazivom. Stranica ih spaja u jednu karticu s prekidačem. U adminu se jedan puter unosi jednom, a cijena i slika posebno za 200 g i 650 g.
- `src/app/featured.ts`: nazivi 4 putera za "Najpopularniji ovog mjeseca" (prazno = prva 4).
- `src/app/recipes.ts`: recepti (tekst bs/en + slika iz `public/img/recepti/`).
- `src/app/locations.ts`: prodajna mjesta za mapu (opcionalno Google My Maps link za sve pinove na jednoj mapi).
- Korpa ima 2 koraka: 1. korpa (izmjena količina), 2. podaci za dostavu. Korpa se pamti u pregledniku.
- Besplatna dostava i minimalna narudžba su ukinute: admin uvijek šalje `freeShippingFrom: null` i `minimumOrderAmount: 0`.
