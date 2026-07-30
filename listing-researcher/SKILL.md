---
name: listing-researcher
description: Researches where a rental property is listed online across the 15 major rental platforms and networks — Realtor.com, Redfin, Rent College Pads, Rent.com, Rentable, Rental Beast, Rental Source, Rentals.com, Rentler, Show Me The Rent, Trulia, Uloop, UniversityParent, Zillow, and Zumper — given only a property name and address, and reports the listing URL, phone number, and active/inactive status for each site. Use this whenever the user gives a property name and address and asks to find, verify, or audit where it's listed, check syndication across rental sites, spot-check a listing's phone number or status, or figure out why a property isn't generating leads. Trigger even if the user names only a few of the sites, or just hands over a name + address and asks to "check where this is posted" or "look this up online."
---

# Listing Researcher

## Purpose

Given a property name and address, determine — for each of 15 rental listing sites — whether the property is listed, and if so, its listing URL, phone number, and active/inactive status. This is a lead-generation and syndication audit tool: property managers use it to confirm their listings are live and correctly represented everywhere prospective tenants might search.

## Step 1: Confirm the input

You need a property **name** and a **full address** (street, city, state; zip if available). If the address is ambiguous (missing city/state, or could match multiple properties), ask before searching — a wrong address wastes 15 site searches and produces a misleading report. Ask about a unit number too if the property is a single unit within a larger building, since some sites list by building and others by unit.

## Step 2: Search each site individually

Read `references/sites.md` before starting — it has the domain, network grouping, typical URL/search pattern, and known access constraints for each of the 15 sites. Even though several sites belong to the same underlying network (e.g., Trulia and Zillow both draw from the Zillow Rental Network; Redfin, Rent.com, and Rentals.com share the Rent. Network; Uloop and UniversityParent share the Uloop Network), **check every site independently**. Syndication between network members lags or fails often enough that one member being live doesn't guarantee another is — that's usually the exact discrepancy the user is trying to catch.

For each site:

1. Use web search scoped to the site's domain plus the property name/address (e.g. `site:zillow.com "123 Main St" Springfield`) to find a candidate listing page.
2. Fetch the candidate page to confirm it's actually the property in question (matching address, not just a similar street name) and to read the phone number and status directly off the page rather than off a search snippet.
3. Record one of these outcomes:
   - **Listed** — found the exact property. Capture the listing URL, the contact phone number shown, and whatever the page states about status (e.g., "For Rent," "Available Now," a move-in date, or "Off Market"/"No longer available").
   - **Not found** — you searched the site properly and found no matching listing. This is a real, useful result — the site is reachable and searchable, the property just isn't there.
   - **Unable to verify** — the site blocked the search, required a login, returned a CAPTCHA, or otherwise couldn't be checked. Record the specific reason (don't just write "blocked"). `references/sites.md` flags which sites are likely to need this outcome (e.g., Rental Beast is an agent-facing B2B platform without a public consumer search).

Don't guess or infer a phone number or status from a different site's data — each row should reflect only what that site itself shows. If a site shows a masked/click-to-reveal number (common on Zumper and some Zillow Rental Network listings), report it as shown (e.g., "masked — reveal via site") rather than leaving it blank.

## Step 3: Compile and deliver the report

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
