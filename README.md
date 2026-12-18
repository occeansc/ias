# IAS: Insolvency Auction Search

Live: https://ias-orpin.vercel.app (leave the ias-orpin name as it is)
Repo: github.com/occeansc/ias (public). Vercel Hobby, static, no build step, no database.
UK and US insolvency/liquidation auction lots, light commonly sought items only: phones, laptops, gadgets, small cars. No machinery or heavy plant.

## How it works
- index.html is the whole app (about 110KB, 31KB gzipped): markup, CSS and JS in one file. Source Serif 4 headings, Inter body, self-hosted woff2 in fonts/. Light and dark follow the device.
- lots.json is the dataset, refreshed four times daily (UK time) by an external agent that pushes ONLY lots.json. The page fetches /lots.json fresh (cache no-store) on load, on refocus and every five minutes while open. Lots are never embedded in index.html, so refreshes need no page edits.
- sw.js is network-first for the page and for lots.json (4s timeout for the page, then cache). Cached copies are only used offline, and the page then shows an "offline" notice. Fonts, icons and splash files are served from cache and refreshed in the background. A new deploy reaches installed users on their next open; an open app reloads itself the next time it comes to the foreground. Bump VERSION in sw.js only if the worker itself changes.
- Installable PWA: manifest.webmanifest, gavel icon, splash screens in splash/. The install banner shows on phones only, waits a few seconds, remembers a dismissal for 14 days, and on iPhone tells the user to tap Share, then Add to Home Screen.
- Vercel Web Analytics script is in the page.

## Data handling (lots.json, same schema as before)
{updated, lots:[...], john_pye_auctions:[...], site_notes:{site: sentence} or [{site, note}]}
- A lot needs little more than a title. Missing photo, price, premium, closing time, location or URL each have a designed state.
- Buyer's premium is shown as stated. If premium_pct is null it says "Premium not stated", and the total-cost calculator leaves the premium blank and labels the total "before premium". It never shows 0% for an unknown.
- VAT: premium_vat true defaults the calculator to VAT on bid and premium (the safer estimate), switchable to premium only or none. null defaults to no VAT with a "not stated" note. US lots show no VAT control and note that sales tax is excluded.
- Closing times show in the lot's own timezone: UK lots in UK time, US lots in the state's zone with its abbreviation (for example "3:29 pm PST") plus UK time in the detail sheet. Countdowns use the server clock from the lots.json response header, so a wrong device clock does not skew them.
- Closed lots are hidden by default ("Include closed lots" in Filters).
- topPick lots (field topPick, with pickReason) appear in the Top picks band when no filter is active, carry a badge and reason in the list, and have a Top picks chip.
- Sources: one row per site in site_notes plus any site that has lots. The first sentence of each note is shown; the count is of open lots. Tapping a row filters to that source.
- Price filters compare in pounds. US lots are converted at the rough FX constant at the top of the script (USD 0.75). It is used only for filtering and sorting, never displayed.

## Features
Search (tap focuses at once; "/" on desktop), quick chips with live counts (UK, US, MacBooks, Laptops, Vehicles, Phones, Gadgets, Under £100, Mixed job lots, Closing today, Top picks), full filters (closes, category, source, price, photos, closed lots), sort by closing soonest or price, saved lots (heart), share (native sheet, copy-link fallback), add to calendar, deep links (#lot-xxxx) with working Back and Esc, John Pye whole-sale list under Sources.

## Feel and gestures (phone)
- The search and chip bar tucks away while scrolling down and returns on the slightest scroll up. It stays put while the search is focused.
- Detail and filter sheets close with a swipe down (from the top of the sheet), as well as the close button, Back and Esc.
- In the detail sheet, the pill at top left steps to the previous or next lot in the current results (arrow keys on desktop). Back still closes the sheet.
- "Highest bid for an all-in budget of" works backwards from a total to the bid, using the same premium, VAT and delivery as the cost calculator.
- The refresh icon beside "Updated" fetches lots.json on demand, for the installed app which has no pull-to-refresh.
- Sources with no open lots are tucked under "Also watched" instead of listed with zeros.
- Lot images may be hosted in /images (paths starting /images/ are accepted) or hotlinked.

## Things to know
- Filters persist for the browser session. Saved lots persist on the device (localStorage key ias.saved, keyed by lot URL).
- Lot photos are hotlinked from the source sites. The card asks for a smaller size where the host supports it and falls back to the original, then to a placeholder.
- Tested at 320, 390, 768 and 1280 wide in light and dark, with the live file and mocked edge cases (zero lots, missing fields, string prices, US lots, 1,500 lots, failed fetch, offline).
