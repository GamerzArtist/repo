# Contributing

1. Check existing issues and propose a focused change.
2. Use Node.js 24. Run `npm ci`, `npm test`, and `npm start`. For web QA, install the pinned Python dependencies in `.github/workflows/requirements-browser.txt`, install Playwright Chromium, and run `python website/qa.py`.
3. For UI changes, attach before and after captures, verify mouse and keyboard navigation, and note platform/version. For native changes, say where the packaged app actually ran.
4. Do not include private data, third-party assets you cannot redistribute, or secrets. Original contributions are distributed under the repository’s MIT license.

Be constructive and respectful. Discuss the work without harassment or posting others’ private information. Use GitHub’s abuse-reporting flow for abuse and the private security route for vulnerabilities if it is enabled.
