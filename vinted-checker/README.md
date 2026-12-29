# Charity shop checker

Photograph an item in a charity shop; the app identifies it (Claude), looks up live Vinted UK listings (SearchApi) and says buy, maybe or leave.

It is a separate Netlify project (`charity-shop-checker`) and is not part of the All Speeches website build.

| Netlify variable | What it is |
|---|---|
| `APP_CODE` | Access code typed once per phone. Lower case. |
| `CLAUDE_API_KEY` | Key from platform.claude.com. Deliberately not `ANTHROPIC_API_KEY`: Netlify's AI Gateway would otherwise spend the team's hosting credits. |
| `SEARCHAPI_KEY` | Key from searchapi.io. One check uses one search, or two when the first finds little. |

Changed variables take effect on the next deploy. Saved finds are in the Netlify Blobs store `finds`.

    npm install
    npm test
