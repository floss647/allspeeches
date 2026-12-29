# Charity shop checker

Type what a charity-shop item is (or photograph it, once a Claude key is set); the app looks up live Vinted UK listings and says buy, maybe or leave.

It is a separate Netlify project (`charity-shop-checker`) and is not part of the All Speeches website build.

| Netlify variable | What it is |
|---|---|
| `APP_CODE` | Access code typed once per phone. Lower case. |
| `CLAUDE_API_KEY` | Optional. Turns on photo recognition and smarter matching. Key from platform.claude.com. Deliberately not `ANTHROPIC_API_KEY`: Netlify's AI Gateway would otherwise spend the team's hosting credits. |
| `SEARCHAPI_KEY` | Optional paid price source, used instead of Vinted's page when set. One check uses one search, or two when the first finds little. |

Without `SEARCHAPI_KEY`, or once its searches run out, each check makes one or two requests to Vinted's public search page under the app's own name. Vinted's robots.txt allows that page, but its terms forbid scraping, so keep it to personal, one-at-a-time use. If Vinted refuses, the app says so and does not try to get round it.

Another page can hand an item over in the address: `/#q=levis+501&p=6&n=name&t=title&d=description` fills the form and runs the check. A private Claude page uses this to read photos on the owner's Claude plan.

The live project has the keys saved as `Calude_apikey` and `search_apikey`; `shared.mts` accepts those names too.

The Look for tab (`/api/ideas`) makes a list at most once a week, and only when opened: Claude suggests 20 things for the season, then one Vinted page each shows what share of the newest adverts already have likes. Total likes were tried first and did not separate wanted items from unwanted ones. The list is in the Blobs store `ideas`; Vinted publishes no sales figures.

Changed variables take effect on the next deploy. Saved finds are in the Netlify Blobs store `finds`.

    npm install
    npm test
