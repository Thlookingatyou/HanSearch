# HanSearch · 同文搜尋

**Type Chinese in either writing system. Search across both.**

HanSearch is an open-source Chrome extension that expands Chinese search queries with [OpenCC](https://github.com/BYVoid/OpenCC), using [opencc-js](https://github.com/nk2028/opencc-js) entirely on-device.

## Quick start

1. On GitHub, choose **Code → Download ZIP** (or clone this repository).
2. Extract the ZIP. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**, click **Load unpacked**, and select the **extension** folder.
4. Pin HanSearch to the toolbar if desired.

No build step, account, API key or server required. The extension is not yet in the Chrome Web Store. If you already installed v0.1, replace the extracted files with the latest version and click **Reload** in Chrome's extension manager. When Chrome requests site access, review the permissions.

## Automatic search — no copying or extension popup required

Automatic search is **enabled by default** on supported Google and Bing search pages. Enter a normal Chinese query into their usual search bar (or your browser address bar if Google or Bing is its search provider). HanSearch normalizes the query and automatically reissues the search with an expanded Boolean query.

| You type (either form) | The combined query is the same |
| --- | --- |
| 机器学习 / 機器學習 | `("机器学习" OR "機器學習")` |
| 软件开发 / 軟件開發 / 軟體開發 | `("软件开发" OR "軟件開發" OR "軟體開發")` |
| 人工智能 / 人工智慧 | `("人工智能" OR "人工智慧")` |

The examples illustrate the same deterministic query expansion for equivalent OpenCC-supported variants. Both writing systems can be retrieved from one search results page, subject to the search engine's ranking and query interpretation.

Automatic search currently works on the following HTTPS search pages:

- Google: `www.google.com`, `www.google.com.hk`, `www.google.com.tw`, `www.google.co.uk`, `www.google.ca`, `www.google.com.au`, `www.google.co.jp`, `www.google.com.sg`, `www.google.de`, `www.google.fr`
- Bing: `www.bing.com`, `cn.bing.com`

The script modifies the `q` parameter on supported `/search` URLs, preserves filters and resets pagination for the newly expanded search. The original request may reach the search engine first; the extension replaces the results-page URL automatically, not by modifying the engine itself.

Disable **Automatically expand Google & Bing searches** in the popup at any time. To search only a specific form, enclose it in double quotes. Advanced queries (such as `site:`, quoted phrases, exclusions, and Boolean syntax) are intentionally left unchanged to avoid breaking their meaning.

## Manual search and other websites

The popup remains available to preview individual variants, deselect unwanted terms and search manually.

- Google and Bing offer a combined OR query or separate searches.
- DuckDuckGo, Baidu, YouTube, Bilibili, Zhihu, GitHub and Google Scholar use separate tabs, one per selected variant. Their native search bars are not yet automatically expanded.
- For another site, choose **Custom website** and replace a search term in its search URL with `{query}`. Use a URL-based search endpoint.
- Select text on a page and right-click **HanSearch selected text**, or type `han` followed by space and your query in Chrome's address bar. These shortcuts use saved preferences.
- Disable **Include regional vocabulary** to use character conversion rather than regional phrase conversion.

## Privacy and permissions

All conversion runs in the extension using its bundled dictionaries; no external conversion service, telemetry, or query history. Only preferences are stored locally. The search provider receives the original and/or expanded search query, depending on the navigation flow, and that provider's privacy policy applies.

The extension requests access to the listed Google and Bing hosts for automatic search. Its native script runs only on their matching search paths and rewrites eligible URLs; it does not scrape web pages or collect their contents. Active-tab access is used for the manual popup's current-query detection. No access to all websites is requested.

## Development

```sh
node --test tests/core.test.cjs
```

The extension uses plain JavaScript, HTML and CSS (Chrome Manifest V3). Search adapters and conversion logic live in `extension/core.js`; the native search integration is `extension/native-search.js`.

To update the dependency, obtain a verified release of `opencc-js`, copy its `dist/umd/full.js` to `extension/vendor/opencc.js`, retain the upstream license and third-party notices, and rerun tests. Version bundled: **1.4.2**.

Contributions for new websites, accessibility, dictionary ambiguities, and additional tests are welcome.

## Limitations

OpenCC is a dictionary-based converter, not a semantic search engine. One-to-many or ambiguous mappings, names, mixed-language queries and regional wording can introduce unwanted or missed variants. Canonicalization is designed to unify supported mappings, not guaranteed to resolve every possible spelling. Exact phrase alternatives may narrow loose natural-language searches, and combined OR queries cannot guarantee identical result sets or ranking under changing search conditions. Automatic URL rewriting is limited to supported Google and Bing domains; the extension does not scrape or merge individual result lists. Custom websites must support URL-based queries.

## License

HanSearch source code is MIT-licensed. Bundled opencc-js and associated dictionary data retain their original licenses; see `extension/vendor` for notices and license texts.
