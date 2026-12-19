# Local preview (dev only)

Renders the `pb-*` sections of `templates/index.json` and `templates/product.json` with
[liquidjs](https://liquidjs.com) and mock store data (`mock/store.js`), so layout and styling can be
checked without a Shopify store. It is not Shopify: apps, the header/footer, cart and real data are
not included. Always do the final check with `shopify theme dev`.

```
cd dev/preview
npm install
npx playwright install chromium     # once, for screenshots
cd ../..
node dev/preview/render.js home                       # -> dev/preview/out/home.html
node dev/preview/render.js product ker-sangri-pickle  # product with every metafield filled
node dev/preview/render.js product mango-pickle-plain # product with no metafields (fallbacks)
node dev/preview/shoot.js out/home.html 1440          # screenshots -> dev/preview/out/shots/
node dev/preview/shoot.js out/home.html 390           # mobile
```

Open the HTML files in `out/` directly in a browser too.

Images: put the photos the mock data names (`h01.jpg`, `p05.jpg`, …) in `dev/preview/images/`.
Missing images show as labelled grey boxes. Fonts (Kalam, Lora, Playfair Display woff2) go in
`dev/preview/fonts/` named like `Lora-normal-400.woff2`. Both folders and `out/` are git-ignored.
