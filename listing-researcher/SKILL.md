---
name: listing-researcher
description: Researches where a rental property is listed online across the 15 major rental platforms and networks — Realtor.com, Redfin, Rent College Pads, Rent.com, Rentable, Rental Beast, Rental Source, Rentals.com, Rentler, Show Me The Rent, Trulia, Uloop, UniversityParent, Zillow, and Zumper — given only a property name and address, and reports the listing URL, phone number, and active/inactive status for each site. Use this whenever the user gives a property name and address and asks to find, verify, or audit where it's listed, check syndication across rental sites, spot-check a listing's phone number or status, or figure out why a property isn't generating leads. Trigger even if the user names only a few of the sites, or just hands over a name + address and asks to "check where this is posted" or "look this up online."
---

# Listing Researcher

## Purpose

Given a property name and address, determine — for each of 15 rental listing sites — whether the property is listed, and if so, its listing URL, phone number, and active/inactive status. This is a lead-generation and syndication audit tool: property managers use it to confirm their listings are live and correctly represented everywhere prospective tenants might search.

## Step 1: Confirm the input

You need a property **name** and a **full address** (street, city, state; zip if available). If the address is ambiguous (missing city/state, or could match multiple properties), ask before searching — a wrong address wastes 15 site searches and produces a misleading report. Ask about a unit number too if the property is a single unit within a larger building, since some sites list by building and others by unit.

If the user wants each site's listing checked for accuracy (not just existence) — e.g. "does the description match what's in our system" — you also need a **source of truth** to compare against: the property management company's own public website, or a pasted description from their internal system (Appfolio, Buildium, etc.). If they name a property manager but don't specify, check whether that company has a public site first (most do) and use its listing for the property as the source of truth by default — internal systems are usually login-gated and you should only try to reach one if the user gives you a way in (credentials, or they paste the text themselves). Say plainly which source you ended up using, since "matches the website" and "matches Appfolio" are different claims.

## Step 2: Search each site individually

Read `references/sites.md` before starting — it has the domain, network grouping, typical URL/search pattern, and known access constraints for each of the 15 sites. Even though several sites belong to the same underlying network (e.g., Trulia and Zillow both draw from the Zillow Rental Network; Redfin, Rent.com, and Rentals.com share the Rent. Network; Uloop and UniversityParent share the Uloop Network), **check every site independently**. Syndication between network members lags or fails often enough that one member being live doesn't guarantee another is — that's usually the exact discrepancy the user is trying to catch.

For each site:

1. Use web search scoped to the site's domain plus the property name/address (e.g. `site:zillow.com "123 Main St" Springfield`) to find a candidate listing page.
2. If a candidate page turns up, fetch it to confirm it's actually the property in question (matching address, not just a similar street name) and to read the phone number and status directly off the page rather than off a search snippet.
3. If no candidate page turns up, check whether the same search still returned *other* genuine pages from that domain for the same street or area. If it did, that's solid proof the site indexes that area and the absence of a match is a real "not found" — you don't need a page to fetch when there's nothing there to fetch. If it didn't, you don't yet know whether the domain covers that area at all; try the site's own address/city search before concluding anything.
4. Watch for a site that's stopped operating independently — some of these sites/networks have consolidated over time, and a domain can silently 301-redirect its own listing pages to a sister site. If a fetch on that domain redirects you somewhere else entirely (a different host, not just a URL restructure), that's worth reporting as its own finding — "this site no longer hosts its own listings, it redirects to X" — rather than quietly recording every address on it as not-found, which would hide the real story.
5. Record one of these outcomes:
   - **Listed** — found the exact property. Capture the listing URL, the contact phone number shown, and whatever the page states about status (e.g., "For Rent," "Available Now," a move-in date, or "Off Market"/"No longer available").
   - **Not found** — you searched the site properly (per point 3 above) and found no matching listing. This is a real, useful result — the site is reachable and searchable, the property just isn't there.
   - **Unable to verify** — you couldn't reach a confident answer either way. Record the *specific* reason, and keep two causes distinct because they mean different things to the user:
     - the **site itself** blocked you — a login wall, CAPTCHA, or 403 from the site's own server. `references/sites.md` flags which sites are prone to this (e.g., Zillow/Zumper rate-limiting, Rental Beast being agent-only).
     - your **fetch tool** refused the domain outright before ever reaching the site (a client-side tool restriction, not something the site did). This still counts as unable-to-verify, but say so precisely (e.g., "fetch tool cannot access this domain") rather than implying the site blocked you — and if the search results already showed enough on their own (a genuine snippet with matching address, phone, status), it's fine to use that instead of leaving the row blank, since you don't need a successful fetch when the search already answered the question.

Network members sometimes share the exact same listing ID in their URLs (e.g. a Trulia and Zillow URL for the same unit differing only in domain, with an identical numeric ID at the end) — that's a strong hint they're pulling from the same underlying record, and if one of them is blocked, the sibling's data is useful context to mention. But it's still context, not a substitute: report each site's own outcome based on what you could actually confirm on that site, and say explicitly when you're leaning on a sibling site's data because the direct check failed, rather than presenting it as independently confirmed.

Never guess a listing URL by copying another site's URL pattern and fetching it speculatively — a guessed URL that 404s doesn't confirm the listing doesn't exist (you don't know if the pattern was even right), and one that happens to load something could get misattributed as real data. If you don't have a real link from search or the site's own search UI, you don't have a candidate — fall back to point 3's reasoning instead.

Don't guess or infer a phone number or status from a different site's data — each row should reflect only what that site itself shows. If a site shows a masked/click-to-reveal number (common on Zumper and some Zillow Rental Network listings), report it as shown (e.g., "masked — reveal via site") rather than leaving it blank.

## Step 3: Cross-check against a source of truth (if requested)

If Step 1 gave you a source of truth, compare it against what you found — this is usually the more valuable half of the audit, since a listing existing somewhere doesn't mean it's *right*. Two checks matter most:

- **Phone number.** Property managers often have more contact numbers floating around than they realize (a main office line, a per-property line, an old number a syndication partner never updated). Don't assume a mismatch is an error to quietly resolve — collect every distinct number you encounter, including on the source-of-truth page itself, and report them as-is. If a site shows a contact form instead of a number, say so explicitly rather than leaving it blank; "contact form only" and "no phone found" mean different things.
- **Description.** You're not looking for word-for-word matches — paraphrased marketing copy is normal. Look for factual contradictions instead: a different unit count or configuration, conflicting amenities (e.g. one source says tile floors, another says carpet), a different bed/bath count, or the listing describing a fundamentally different rental arrangement (e.g. one source treats the building as several separate units, another markets the whole building as a single rental). Those are the kind of mismatches that mean something is actually wrong, not just written differently.

Report a discrepancy even if you're not sure which source is correct — flagging "these two sources disagree" is the useful output; you don't need to resolve which one is right.

## Step 4: Compile and deliver the report

Collect results into a JSON list, one object per site:

```json
{"site": "Zillow", "network": "Zillow Rental Network", "outcome": "listed", "url": "https://...", "phone": "555-123-4567", "status": "For Rent", "notes": ""}
```

`outcome` is one of `listed`, `not_found`, `unable_to_verify`. For `not_found` and `unable_to_verify`, leave `url`/`phone`/`status` empty and put the reason in `notes`.

Write this JSON to a temp file and run:

```
python3 listing-researcher/scripts/compile_report.py <input.json> <output_csv_path>
```

This prints a markdown table (post it directly in your reply) and writes a CSV to the given path. Send the user the CSV as a file. Close with a one-line summary — e.g., "Listed on 9/15 sites, not found on 4, unable to verify 2 (Rental Beast, Rentler — both required login)."

If Step 3 applied, add a short "Discrepancies" section after the table calling out every phone number and description conflict you found, in plain language — this is usually what the user is actually asking about, so don't bury it in the notes column.
