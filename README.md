# Document playground

The HTML editor runs [abap-html](https://github.com/abap-documents/abap-html/tree/b2e59114dd8f1b4bf48eaca1b9d23cfc38dd85fc) compiled to JavaScript. Change the dispatch fields to see the ABAP call, preview the result and download an HTML file. The editor accepts data only.

[Open the playground](https://abap-documents.github.io/playground/). The PDF, DOCX, ZPL, SVG and XML tabs run [samples](https://github.com/abap-documents/samples/tree/4c398f34a4df160fc24e7b9b6621e19fead02cf8) under MIT. Edit the two ABAP string literals and run the sample. The editor accepts these two declarations only. It binds them to the shared seller and buyer data when calling the transpiled sample. The Word tab renders paragraphs and table content. The PDF uses the browser viewer. XML findings come from abap-einvoice. Use an independent validator before sending real invoices.

## Local development

Use Node 22 and Python 3.

```sh
npm ci
git clone https://github.com/abap-documents/abap-html.git html
git -C html checkout b2e59114dd8f1b4bf48eaca1b9d23cfc38dd85fc
(cd html && npm ci && npm run auto_transpile)
git clone https://github.com/abap-documents/samples.git samples
git -C samples checkout 4c398f34a4df160fc24e7b9b6621e19fead02cf8
(cd samples && npm ci && npm run auto_transpile)
npm run build
npm test
npx playwright install chromium --only-shell
npx playwright test
python3 -m http.server 4182 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:4182/. The workflow builds on pull requests and publishes public/ on pushes to main when the repository uses GitHub Actions for Pages. The MIT notice for the bundled ABAP runtime is in public/runtime-license.txt.

## Versions

The commits of abap-html and samples are named in .github/upstream.json, the workflow, public/app.mjs and this file. Change them together: `npm test` compares them. [CHANGELOG.md](CHANGELOG.md) lists the library versions behind each update.

Use the source link in each tab to inspect the exact ABAP revision used for the live examples. The files in public/files are static examples.
