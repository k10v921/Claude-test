# Transcript / Process Notes — listing-researcher skill test run

**Task:** Check "Elm Street House," 812 Elm St, Waco, TX 76706, across the 15 sites named in the skill.
**Date run:** 2026-07-30

## Workflow followed

1. Read `SKILL.md` fully.
2. Read `references/sites.md` fully before searching (as instructed).
3. Address was already fully specified (street, city, state, zip) and the property is a single, unambiguous single-family home, so Step 1's "ask before searching" branch didn't trigger — proceeded straight to Step 2.
4. For each of the 15 sites: ran a `site:`-scoped WebSearch first, then attempted a direct WebFetch (either of a real candidate URL from search, or a guessed canonical URL following a pattern observed in that site's own search results) when search alone was inconclusive or when sites.md flagged a known access constraint.
5. Compiled results into `results.json`, ran `compile_report.py` against it to produce the markdown table (in `report.md`) and `results.csv`.

## Result breakdown

- **Not found (12/15):** Realtor.com, Redfin, Rent College Pads, Rent.com, Rentable, Rental Source, Rentals.com, Rentler, Show Me The Rent, Uloop, UniversityParent, Zumper.
- **Unable to verify (3/15):** Rental Beast (B2B/agent platform, no public static address-lookup path found), Trulia (HTTP 403 on direct fetch), Zillow (HTTP 403 on direct fetch).
- **Listed (0/15):** none.

### Which "not found" results have strong vs. weak evidence

Strong (site's own search/listing page fetched directly and checked against a visible address list):
- Rental Source (fetched the live 76706 zip listings page, 69 total listings, checked first 20)
- Rentler (fetched the live Waco listings page, 371 total, checked first ~25)
- Show Me The Rent (search surfaced real client/listing pages for Waco, giving confidence the site actively serves this market and simply doesn't have this address)

Weaker (relied only on Google/Bing-style `site:` search snippets, no direct site-search fetch, because either a plausible direct URL guess wasn't available or a guessed URL 404'd without confirming it matched the site's real URL scheme):
- Realtor.com, Redfin, Rent College Pads, Rent.com, Rentable, Rentals.com, Uloop, UniversityParent, Zumper

For a small single-family rental, many of these "not found" calls hinge on the assumption that if a listing existed, either it or a nearby-area page would have surfaced in `site:`-scoped search. That's a reasonable but not airtight assumption — individual rental listing pages on some of these platforms (e.g. Rentals.com, Rentable) appear to be thinly indexed by search engines in general, which is itself a signal but not proof of absence.

## Rough level of searching done

- 15 initial `site:`-scoped WebSearch calls (one per site), run in a few parallel batches.
- 2 follow-up general (non-scoped) WebSearch calls to check whether the property showed up anywhere at all online.
- ~9 direct WebFetch attempts: Zillow address URL, Rentler search results page, Zumper address URL, Trulia listing URL, UniversityParent Baylor apartments page, Rental Beast homepage, Rental Source zip listings page, Realtor.com rental detail URL, Rentable guessed URL.
- Did not attempt CAPTCHA-solving, login, or any interactive/JS-driven search (e.g., typing into Rental Beast's renters search box) — out of scope for WebFetch, and the skill doesn't call for it.
- Did not paginate fully through large result sets (e.g., Rentler's 371 Waco listings, Rental Source's 69) — checked only the first page/batch shown, consistent with the skill's general tip not to over-retry a single site.

## Friction points with the skill's instructions

1. **"Fetch the candidate page" assumes a candidate exists.** The skill's Step 2 procedure (search → fetch candidate → record) implicitly assumes search turns up a candidate URL to fetch. For 9 of 15 sites here, search turned up *no* candidate at all — just unrelated addresses or category pages — so there was nothing to fetch. The general tip ("zero search results is a valid not found") covers this, but it means several "not found" rows in the report rest on search-snippet coverage rather than a direct look at the site's own search index, which feels like a lower bar than the skill's headline procedure implies. It would help if the skill more explicitly recommended a second step for zero-candidate cases — trying the site's own category/zip-code listing page directly — rather than leaving it to the researcher's judgment (as done here for Rental Source, Rentler, Zumper).

2. **The "not found vs. unable to verify" line gets blurry when a block happens on a self-initiated verification attempt, not the original candidate.** Zillow and Trulia are a good example: `site:` search found nothing, which per the general tips would already be a valid "not found." But because sites.md separately flags Zillow (and by extension Trulia, same network/infra) as CAPTCHA/rate-limit risks, I made an extra effort to fetch a guessed address URL directly to double check — and that got blocked with a 403. That block is what tipped my classification from "not found" to "unable to verify," even though the block occurred on a self-initiated extra-credit check rather than on a real candidate URL that came from search. A stricter reading of the skill would arguably call this "not found" (zero search results, procedure complete) and never attempt the blocked fetch at all. The skill doesn't clearly say whether proactively double-checking flagged sites is expected or optional, and that ambiguity changes the final outcome label. I erred toward "unable to verify" for Zillow/Trulia because sites.md's tone ("if blocked, mark unable to verify... rather than guessing") reads as a standing instruction to attempt verification on these specific sites, but this is a judgment call, not a clean rule.

3. **`WebFetch` outright refused realtor.com** ("Claude Code is unable to fetch from www.realtor.com") rather than returning an HTTP status — this is a different failure mode than a 403/404 and isn't explicitly anticipated by sites.md's "known constraints" column (which calls Realtor.com "generally public and search-friendly"). I treated it as a tooling limitation rather than a site-side signal and fell back to search-only evidence, but a less careful run might have mislabeled this "unable to verify: site blocked" when really the *tool*, not the site, was the obstacle. Worth calling out in the skill that fetch-tool-level failures and site-level blocks (403/CAPTCHA) are different things and should probably be noted differently in `notes`.

4. **URL-guessing is doing real work but is fragile.** For Rentable, Zumper, and Realtor.com, I constructed candidate URLs by pattern-matching real examples seen elsewhere in search results (e.g., Zumper's `/address/{slug}-usa` pattern from a genuine 1120-elm-ave listing). This worked well for Zumper (clean 404, fairly trustworthy) but is inherently a guess — a wrong slug format would produce a false 404 that looks identical to a genuine "no listing here" 404. The skill doesn't discuss this technique at all; it's something I improvised because several sites don't expose a simple `site:` + address search that reliably surfaces individual rental listing pages (especially for a low-traffic single-family home rather than a big apartment complex). This seems like a real gap for exactly the property type in this test case.

5. **No phone/status data was collected anywhere**, since nothing was found "listed." This makes it hard to evaluate the skill's phone/status-formatting guidance (e.g., "masked — reveal via site") in this run — a true test of that part of the skill would need a property with at least one confirmed live listing.

## Bottom line for whoever is evaluating this skill

The skill's core loop (read sites.md → search → fetch → classify → compile) is straightforward to follow and the compile script worked exactly as documented on the first try. The main soft spots are (a) how much direct site-verification effort is expected beyond a bare `site:` search when that search comes back empty, and (b) how to categorize failures that come from the *tooling* (WebFetch refusing a domain) versus the *site* (403/CAPTCHA) — both currently get folded into researcher judgment rather than being spelled out in the skill.
