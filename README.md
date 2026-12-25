# HanSearch · 漢搜

**One query, multiple Chinese writing systems.** HanSearch is an open-source Chrome extension that expands Chinese searches with [OpenCC](https://github.com/BYVoid/OpenCC), using [opencc-js](https://github.com/nk2028/opencc-js) entirely on-device.

Search for `软件开发` and discover `軟件開發` and `軟體開發`. Search for `人工智慧` and include `人工智能` too. Select the variants you want to search; duplicates and unnecessary tabs are avoided.

## Install

1. On GitHub, choose **Code → Download ZIP** (or clone this repository).
2. Extract the ZIP. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**, click **Load unpacked**, and select the **extension** folder.
4. Pin HanSearch to the toolbar and click it to start searching.

No build step, account, API key or server required. The extension is currently not in the Chrome Web Store.

## Usage

- Type a query, select the website and preview or deselect variants before pressing **Search**.
- Google and Bing offer either a combined OR query of exact phrases or separate searches. Other sites use separate tabs, one per selected variant.
- Supported presets: Google, Bing, DuckDuckGo, Baidu, YouTube, Bilibili, Zhihu, GitHub and Google Scholar.
- For another site, choose **Custom website** and replace a search term in its search URL with `{query}`. Use a URL-based search endpoint.
- Select text on a page and right-click **HanSearch selected text**, or type `han` followed by space and your query in Chrome's address bar. These shortcuts use saved settings and all generated variants.
- Disable **Include regional vocabulary** to keep character conversion only. Opening the popup on a recognized search page can reuse its query.

## Privacy

Conversion runs in the extension using its bundled dictionaries; no external conversion request, telemetry, or query history. Only preferences are stored locally. Queries are sent to the chosen website when you search; that site's privacy policy applies. No persistent website-access permissions are requested. Active-tab access is used to detect the current search query when the popup is opened.

## Development

```sh
node --test tests/core.test.cjs
```

The extension uses plain JavaScript, HTML and CSS (Chrome Manifest V3). Search adapters and conversion logic are in `extension/core.js`. Contributions for new websites, accessibility, dictionary ambiguities, and additional tests are welcome.

To update the dependency, obtain a verified release of `opencc-js`, copy its `dist/umd/full.js` to `extension/vendor/opencc.js`, retain the upstream license and third-party notices, and rerun tests. Version bundled: **1.4.2**.

## Limitations

OpenCC is a dictionary-based converter, not a semantic search engine. One-to-many or ambiguous mappings, names, mixed-language queries and regional wording can introduce unwanted or missed variants. Always review the preview when precision matters. Combined OR search is not guaranteed to return the union of separate searches, since ranking and syntax vary across sites. The extension opens search pages rather than scraping or merging result lists. Custom websites must support URL-based queries.

## License

HanSearch source code is MIT-licensed. Bundled opencc-js and associated dictionary data retain their original licenses; see `extension/vendor` for notices and license texts.
