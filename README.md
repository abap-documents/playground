# Document playground

The HTML editor runs [abap-html](https://github.com/abap-documents/abap-html/tree/08fec22b018d16969fa179dcb5e33d76b79c456b) compiled to JavaScript. Change the dispatch fields to see the ABAP call, preview the result and download an HTML file. The editor accepts data only.

The PDF, DOCX, ZPL, SVG and XML tabs show prebuilt outputs from [samples](https://github.com/abap-documents/samples/tree/6882626638b9c37581a92340ab48d7d4c6a38f11) under MIT. The Word and PDF previews show page one. The label uses the SVG preview. To regenerate downloads run the samples transpiler and its `.github/scripts/samples-write.mjs` as described in that repository.

## Local development

Use Node 22 and Python 3.

```sh
npm ci
git clone https://github.com/abap-documents/abap-html.git html
git -C html checkout 08fec22b018d16969fa179dcb5e33d76b79c456b
(cd html && npm ci && npm run auto_transpile)
npm run build
npm test
npx playwright install chromium --only-shell
npx playwright test
python3 -m http.server 4182 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:4182/. The workflow builds on pull requests and publishes public/ on pushes to main when the repository uses GitHub Actions for Pages. The MIT notice for the bundled ABAP runtime is in public/runtime-license.txt.
