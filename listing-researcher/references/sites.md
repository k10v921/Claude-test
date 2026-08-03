# Site Reference

Notes on each of the 15 sites: network grouping, how to search, where to find phone/status, and known access constraints. Treat the "constraints" column as a heads-up, not a reason to skip a site — always attempt the search first; fall back to "unable to verify" only if the attempt actually fails.

| Site | Network | Search approach | Status / phone location | Known constraints |
|---|---|---|---|---|
| Realtor.com | Realtor.com (Move, Inc.) | `site:realtor.com` + address, or use the site's own address search | Status badge near the top of the listing ("For Rent" vs. removed/archived); phone usually tied to the listing agent or property manager contact card | Generally public and search-friendly, but some fetch tools flatly refuse to load realtor.com URLs at all (a client-side tool restriction, not the site blocking you). If a fetch of a realtor.com URL errors out immediately, treat it as "fetch tool cannot access this domain" and lean on well-corroborated search results instead — don't record it as the site blocking access, and don't let it stop you from still checking whether search itself surfaced or ruled out a match |
| Redfin | Rent. Network | `site:redfin.com/rent` or Redfin's rental search by address | Listing page shows availability; phone in the "Contact" panel | Public but rental inventory on Redfin is thinner than for-sale; may not have every rental |
| Rent College Pads | Independent (student housing) | Search by school name + property name/address on rentcollegepads.com | Status shown per unit/bed; phone on the property profile | Coverage is limited to campuses the site serves — a non-student property may legitimately not be there |
| Rent.com | Rent. Network | `site:rent.com` + address | "Available"/"Not Available" on listing; phone in contact box | Public |
| Rentable | Independent | `site:rentable.co` + address | Availability status on listing card; phone in contact section | Public |
| Rental Beast | Independent (agent/MLS-facing) | Rental Beast is primarily a B2B platform for agents and doesn't have a general public search — try `site:rentalbeast.com` first, but expect this one to often land in "unable to verify" | If a public listing page exists, status/phone are on it | Likely to require login for full access; note this explicitly rather than assuming "not found" |
| Rental Source | Independent (regional) | `site:rentalsource.com` + address | Varies by market | Smaller/regional site — lower expectation of coverage, but still search it |
| Rentals.com | Rent. Network | `site:rentals.com` + address | Same pattern as Rent.com/Redfin (shared network backend) | Confirmed (multiple checks) that rentals.com city/zip pages now 301-redirect wholesale to redfin.com — it no longer hosts independent listing pages. If you hit this redirect, report it as its own finding ("Rentals.com has been folded into Redfin, no independent presence") rather than a per-address not-found |
| Rentler | Independent | `site:rentler.com` + address | Status and phone on listing page | May require an account to view full contact details — note if contact info is gated |
| Show Me The Rent | Independent (regional, Missouri-focused) | `site:showmetherent.com` + address | Status/phone on listing | Regional coverage — legitimate "not found" outside its service area |
| Trulia | Zillow Rental Network | `site:trulia.com` + address | "For Rent" badge; phone in contact panel (may be masked) | Shares backend data with Zillow — still verify independently since sync can lag |
| Uloop | Uloop Network | `site:uloop.com` + address, or search Uloop's housing section | Status/phone on listing | Student/campus-classifieds focus |
| UniversityParent | Uloop Network | `site:universityparent.com` + address | Status/phone on listing | Same network as Uloop but a distinct front-end — check separately |
| Zillow | Zillow Rental Network | `site:zillow.com` + address, or Zillow's own address search | Status badge ("For Rent", "Off Market"); phone often masked behind "Contact" / "Request a tour" | Can rate-limit or serve CAPTCHAs to automated requests — if blocked, mark "unable to verify: site blocked automated access" rather than guessing |
| Zumper | Independent | `site:zumper.com` + address, or Zumper's search | Status badge; phone frequently masked until you click through | Same CAPTCHA/rate-limit risk as Zillow |

## General tips

- Always confirm the address on the fetched page matches the target property exactly — house-number transpositions and nearby-street false positives are the most common source of a wrong "listed" result.
- A site returning zero search results is a valid "not found," not a failure — don't retry more than once or two with rephrased queries before recording it.
- If a fetch is blocked (CAPTCHA, login wall, 403), record the precise cause in `notes` (e.g., "login required," "CAPTCHA on search," "blocked automated request") so the user knows whether manual follow-up is worthwhile.
- Keep "the site blocked me" and "my fetch tool refuses this domain" separate in your notes — they lead to different follow-up (a person could still check the site manually in the first case; the second is a tooling limitation that has nothing to do with whether the property is actually listed there).
- No candidate to fetch isn't automatically a dead end — if search still surfaced other real pages from that domain for the same street/area, that's your evidence the site is reachable and simply doesn't have this listing. Don't compensate by guessing at a listing URL pattern and fetching it on spec; an unconfirmed guessed URL proves nothing either way.
- If a fetch redirects to a completely different host (not just a different path on the same site), that's evidence the domain has been absorbed by or consolidated into another platform — report it as a standalone finding about the domain itself, since it changes what every other address on that domain means too, not just this one.
