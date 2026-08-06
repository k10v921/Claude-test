# User Guide

## Signing in

Go to the web app and sign in with your email and password. If you don't
have an account, an Administrator can create one from **Admin → Users**.

The 🔔 bell in the top bar shows your notifications — most importantly, an
automatic alert to every Property Manager whenever a **Critical**-priority
issue is created or recurs on a property. Click a notification to mark it
read; it stays in the list either way, so nothing gets lost.

## Executive Dashboard

The landing page after login. Shows:

- **Portfolio Health** — the average health score across every active
  property, plus counts of Open, Needs Review, and Closed actions.
- **Health Trend** — the portfolio's average health score over time.
- **Open Issues by Category** — how open issues break down across
  Visibility, Marketing, Leasing, Reputation, and Compliance.
- **Top / Worst Performing Properties** — the five highest- and lowest-
  scoring properties, linked directly to their property page.
- **Most Common Issues** — which rule fails most often across the
  portfolio, i.e. where to focus process or template changes.
- **Open Issues by Priority** — a quick read on how much Critical/High
  priority work is outstanding.

## Properties

Search by name, address, or city; filter by city, neighborhood, owner,
vacancy status, or health score range (PRD §15). Each row shows the
property's current health score (a colored circle — green 80+, yellow
60–79, red below 60). Click a property to open its dashboard.

Administrators additionally see **Add Property**, **Edit**, and **Remove**
controls here for managing the Property Repository directly, and a **Run
Portfolio Audit** button that immediately audits every active property
(the same operation a nightly scheduled job would run — see
`docs/DEPLOYMENT.md`) and reports how many properties succeeded or failed.

## Property Dashboard

For a single property:

- **Health Score** — overall plus the five category sub-scores.
- **Run Audit Now** — triggers a fresh audit for just this property
  immediately (rather than waiting for the next scheduled portfolio audit).
- **Current Issues** — every open or needs-review recommendation for this
  property.
- **Google Visibility** / **Listing Sites** / **Reviews** — the latest
  data pulled from each channel.
- **Action Timeline** — a chronological log of everything that happened to
  this property's recommendations (created, reopened, closed, comments).
- **Audit History** — every audit run ever executed for this property,
  with a findings/failures count. Nothing here is ever overwritten.

## Actions

The full, portfolio-wide list of recommendations. Filter by status,
priority, or category, or search by title/description. Each row lets you
move the action to its next lifecycle state:

```
Open ⇄ Needs Review → Closed
```

You can also reopen a Closed action manually if you've verified the issue
actually recurred. Note: if the underlying issue is still present, the
**next scheduled audit will reopen a closed action automatically** — closing
an action doesn't stop it from being re-detected; fix the underlying
listing/property data to make it stay closed.

Click any action's title to open its detail page: the full description,
lifecycle controls, an **assignment** dropdown (any active user), a
**comment thread**, and the complete **history** timeline (created,
assigned, commented, status changes, reopens) in one place — this is the
per-action view of PRD §12's history requirement.

## Reports

Download CSV or Excel exports of open actions, closed actions, audit
history, category-scoped Marketing/Visibility/Leasing reports, and a PDF
executive summary — for offline analysis or leadership review, per §16 of
the PRD. The category reports are one row per property: that property's
score in the category plus every open issue currently flagged in it.

## Admin (Administrator role only)

- **Properties** (on the main Properties page) — add, edit, or remove
  properties from the active portfolio, and trigger a portfolio-wide audit.
- **Rules** — enable or disable individual audit rules. A disabled rule is
  skipped on every future audit and has no further effect on health scores
  until re-enabled; it does **not** retroactively close existing actions
  for that rule (those remain visible until manually resolved).
- **Users** — create accounts and assign roles (`Administrator`,
  `Executive`, `Property Manager`, `Marketing`, `Leasing`, `Read Only`), or
  disable an account without deleting it.

## Roles at a glance

| Role | Can do |
|---|---|
| Administrator | Everything, including managing properties, rules, and users |
| Executive | View all dashboards and reports (read access to everything else) |
| Property Manager | Run audits, work actions, view dashboards |
| Marketing | Run audits, work actions, view dashboards |
| Leasing | Run audits, work actions, view dashboards |
| Read Only | View dashboards, properties, and actions; cannot change anything |
