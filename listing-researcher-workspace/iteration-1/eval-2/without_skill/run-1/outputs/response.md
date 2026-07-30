# Listing Visibility Check — Elm Street House, 812 Elm St, Waco, TX 76706

## Bottom line up front

I could not find this property listed on Zillow, Trulia, Zumper, Realtor.com, Redfin, Apartments.com, Rent.com, HotPads, or any other rental site — and more importantly, I could not find *any* trace of the address "812 Elm St, Waco, TX 76706" existing at all, on a listing site or otherwise. Before assuming this is a syndication problem, I'd flag a likely **address/ZIP mismatch** that's worth double-checking against your lease or property record (details below).

## What I checked

I ran direct searches and site-restricted queries (`site:zillow.com`, `site:trulia.com`, `site:zumper.com`, `site:realtor.com`, `site:redfin.com`, `site:apartments.com`) for "812 Elm St, Waco, TX 76706," plus general web and Bing searches for the bare address. I also attempted direct page loads of likely Zillow/Trulia URL patterns for the address (both blocked the fetch with HTTP 403, which is normal bot protection on those sites and not itself evidence of listing status) and tried the McLennan County Appraisal District property search (timed out / 503).

| Site | Result |
|---|---|
| Zillow | No listing found for this address |
| Trulia | No listing found (a "812 Elm St" exists in **Pueblo, CO** — not Waco — which surfaced instead) |
| Zumper | No listing found |
| Realtor.com | No listing found |
| Redfin | No listing found |
| Apartments.com | No listing found |
| Rent.com | No listing found |
| HotPads | No listing found |
| Rentable.co | No listing found |
| HAR.com (local Waco MLS aggregator) | No listing found |

No phone numbers or "active/inactive" statuses could be pulled for any site, because no listing pages exist to pull them from.

## The address discrepancy I noticed

Every real "Elm St / Elm Ave" address I could find in Waco — 502, 609, 704, 720, 801, 901, 1015, 1112, 1120, 1200, 1212 Elm — sits in **ZIP 76704** (East Waco / Elm Avenue corridor). ZIP **76706** is the Baylor University / South Waco area, a different part of town entirely, and I found no Elm Street segment mapped inside it. A bare-address web search for "812 Elm St" + Waco returned nothing at all (not even a non-rental mention), which is unusual for a real single-family address — even unlisted rentals typically show up in county tax/appraisal records, Google Maps, or old sale listings.

This pattern (real street name, but ZIP that belongs to a different neighborhood, and zero footprint anywhere) is what I'd expect from a typo or a placeholder/test address rather than a live property that's simply failing to syndicate.

## Recommended next step

Before troubleshooting "why isn't it showing up," I'd suggest confirming the exact address and ZIP against your lease, deed, or property management system — possibly it's actually in 76704 (East Waco), or the street number/name differs slightly (e.g., Elm **Ave** vs. Elm **St**, or a different street entirely). Once I have a confirmed, verifiable address, I can re-run the full listing-visibility check (Zillow, Trulia, Zumper, Realtor.com, Redfin, Apartments.com, Rent.com, Rentals.com, HotPads, Rentable, and the smaller regional networks) and pull live status, URLs, and listed phone numbers for each.

## Sources consulted

- https://www.zillow.com/waco-tx-76706/
- https://www.trulia.com/home/1212-elm-st-waco-tx-76704-52083661
- https://www.zumper.com/apartments-for-rent/waco-tx
- https://www.redfin.com/TX/Waco/812-E-Mitchell-St-76704/home/138969467
- https://www.apartments.com/malls/tx/waco/elm-street-retail/x5wpfpn/
- https://www.waco-texas.com/About-Waco/175th/175-Elm
- https://www.neighborhoodscout.com/tx/waco/baylor
- https://www.homes.com/local-guide/waco-tx/baylor-neighborhood/
- Bing search: "812 Elm St" Waco TX 76706 (no relevant results returned)
