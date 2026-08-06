# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## WPM Property Visibility Intelligence Platform (PVIP)

Version: 1.0
Prepared For: Software Development Team
Project Owner: Walls Property Management
Prepared By: Executive Office

## 1. Project Overview

### Goal

Develop a web-based Property Visibility Intelligence Platform (PVIP) that continuously evaluates the online visibility, marketing quality, leasing readiness, and digital health of every property managed by Walls Property Management.

The application should automatically audit properties, generate actionable recommendations, track unresolved issues, monitor improvements over time, and provide executive-level dashboards that enable proactive portfolio management.

The system is intended to replace manual spreadsheet audits with an intelligent, automated workflow.

## 2. Business Objectives

The platform must enable Walls Property Management to:

- Monitor every managed property from one central system.
- Automatically evaluate digital visibility and listing quality.
- Detect issues before they impact leasing performance.
- Track all recommendations from creation to resolution.
- Prevent duplicate recommendations.
- Preserve complete historical records.
- Measure property health over time.
- Produce executive dashboards for leadership.

## 3. Target Users

**Executive** — Portfolio health, KPIs, trends, operational visibility.

**Property Managers** — Assigned recommendations, outstanding issues, resolution tracking.

**Marketing Team** — Listing quality, SEO, Google visibility, syndication status.

**Leasing Team** — Leasing readiness, missing information, contact issues, listing quality.

**Operations** — Property audit workflow, exception handling, reporting.

## 4. Core Business Problem

Walls Property Management currently audits properties manually. Problems include: duplicate work, no historical tracking, inconsistent recommendations, spreadsheet complexity, no workflow, no ownership, no lifecycle, limited executive visibility.

## 5. Project Goals

The application shall: audit every property; evaluate visibility; detect issues; create recommendations; track recommendations; track history; prevent duplicates; measure improvements; produce dashboards; scale to thousands of properties.

## 6. Data Sources

**Property Management**: AppFolio.

**Google**: Google Search, Google Maps, Google Business Profile, Google Reviews.

**Listing Sites**: Zillow, Apartments.com, Rent.com, ApartmentFinder, HotPads, Realtor.com, Homes.com, Facebook Marketplace, Craigslist, and any additional supported syndication partner.

**Property Data**: Property Address, Property Name, Property ID, Units, Vacancy Status, Listing URLs, Photos, Amenities, Pricing, Phone Numbers, Emails, Website.

**SEO Data**: Title, Description, Indexed Pages, Ranking, Search Visibility, Keyword Matches.

**Listing Quality**: Photo Count, Video, Floor Plans, Amenities, Description Quality, CTA Presence, Contact Information.

**Reputation**: Review Count, Average Rating, Review Velocity, Response Time.

**Marketing**: Social Media Links — YouTube, Instagram, Facebook, TikTok.

## 7. System Modules

**A. Property Repository** — Stores all managed properties.

**B. Audit Engine** — Runs property audits; supports multiple audit rules.

**C. Rule Engine** — Configurable audit rules, e.g. missing photos, missing CTA, no floorplan, poor title, Google visibility, phone mismatch, duplicate listing, low review count.

**D. Recommendation Engine** — Produces recommendations from rule results.

**E. Action Workflow Engine** — Manages recommendation lifecycle: Open → Needs Review → Closed.

**F. Repository Layer** — Stores actions, history, properties, rules, sequences.

**G. Dashboard Engine** — Produces executive dashboards.

**H. Reporting Engine** — Exports Excel, PDF, CSV.

**I. Administration** — Rules, users, permissions, settings.

## 8. Recommendation Lifecycle

Every recommendation follows: Candidate → Action Created → Open → Needs Review → Closed.

No duplicate Actions may exist for the same (Property ID + Rule ID + Discriminator).

## 9. Property Health

Every property receives a health score:

| Category | Weight |
|---|---|
| Visibility | 30% |
| Marketing | 25% |
| Leasing | 20% |
| Reputation | 15% |
| Compliance | 10% |
| **Overall Score** | **0–100** |

## 10. Executive Dashboard

Portfolio Health; Open Actions; Closed Actions; Needs Review; Top Performing Properties; Worst Performing Properties; Most Common Issues; Issues by Category; Issues by Priority; Average Resolution Time; Trend Charts (Health Trends, Monthly Improvements).

## 11. Property Dashboard

For every property display: Health Score; Current Issues; History; Google Visibility; Listing Sites; Reviews; Recommendations; Action Timeline; Audit Results.

## 12. History

Maintain complete audit history. Never overwrite historical audit results. Track: Created, Updated, Closed, Reopened, Assignments, Comments.

## 13. User Management

Roles: Administrator, Executive, Property Manager, Marketing, Leasing, Read Only.

## 14. Search

Search by: Property, Address, Rule, Status, Priority, Category, Assigned User, Date.

## 15. Filters

Filter by: City, Neighborhood, Property Type, Status, Health Score, Visibility, Vacancy, Owner.

## 16. Reporting

Generate: Executive Summary, Property Report, Open Actions, Closed Actions, Marketing Report, Visibility Report, Leasing Report, Audit History.

## 17. Automation

Automatically: run audits; create recommendations; update actions; generate dashboards; send notifications; track trends.

## 18. Non-Functional Requirements

- **Performance**: Support 10,000+ properties.
- **Security**: Role-based permissions.
- **Scalability**: Modular architecture.
- **Auditability**: Every change logged.
- **Reliability**: No duplicate recommendations.
- **Maintainability**: Layered architecture.
- **Testability**: Unit tests, integration tests, repository tests, workflow tests.

## 19. Architecture

```
Google Data Sources
        │
        ▼
Property Service
        │
        ▼
Audit Engine
        │
        ▼
Rule Engine
        │
        ▼
Recommendation Engine
        │
        ▼
Action Workflow Service
        │
        ▼
Repositories
        │
        ▼
Dashboard Engine
        │
        ▼
Reporting Engine
```

## 20. Expected Deliverables

Complete web application; responsive UI; database schema; REST API; Google integrations; AppFolio integration (where feasible); authentication & authorization; admin panel; executive dashboard; property dashboard; reporting module; automated audit engine; rule engine; recommendation engine; workflow engine; notification engine; full technical documentation; database documentation; API documentation; user documentation; deployment guide; automated tests; source code repository.

### Definition of Done

The project is complete when a user can:

1. Import or synchronize all managed properties.
2. Run an audit across the portfolio.
3. Automatically generate recommendations.
4. Prevent duplicate recommendations.
5. Track recommendations through their lifecycle.
6. View portfolio health and executive dashboards.
7. Search, filter, assign, and resolve actions.
8. Export reports.
9. Review complete historical records.
10. Operate the system reliably at portfolio scale with documented installation, testing, and user guidance.
