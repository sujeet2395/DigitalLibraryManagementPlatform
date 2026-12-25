# ScholarLink: internal physical-book sharing

## What exists today

**The main journey is not implemented.** Members can borrow from library inventory or confirm a marketplace order, but neither workflow lets two members compare their own physical copies, agree on terms, and confirm a handoff. A marketplace `CONFIRMED` order is a buyer action, not a mutual agreement or a payment.

| Area | Implemented in source | Boundary |
| --- | --- | --- |
| Accounts | Registration, sign-in, logout, and role-based API rules; `/login` and `/register` exist, with `/auth` redirecting to login. | A signed-in account or self-selected public role is not proof of membership in a particular internal group. Reset and SSO are not wired. |
| Library | Catalog search, filters, pagination and detail; borrow or reserve; My Borrowings and return. | This tracks library inventory. Borrowing uses a 14-day rule; reservations do not queue or convert automatically. Return is immediate in the API, not a verified physical drop-off. |
| Marketplace | Academic resource browsing/filtering, listing creation, asset upload, order confirmation/history and buyer reviews. Drafts are stored but cannot be reopened by the seller. | No two-copy proposal, condition grading, fair-value comparison, second-party acceptance, payment capture or shipping workflow. |
| Supporting modules | Event browsing, creation and registration; forum threads and replies; admin overview and analytics. Backend routes also cover memberships, notifications, moderation and user lookup. | Dedicated event, inventory, moderator, notifications, membership and profile mockups should not be counted as completed Angular journeys. |

Sources: [Angular routes](../frontend/src/app/app.routes.ts), [library controller](../backend/src/main/java/com/digital/library/library/LibraryController.java), [marketplace controller](../backend/src/main/java/com/digital/library/marketplace/MarketplaceController.java), [role flows](user-role-use-case-flows.md).

## Plans and screenshot consistency

- The [UI refactor spec](ui-functionality-refactor-spec.md#1-purpose) already identifies nearby physical sharing by mutual agreement. It leaves it to the follow-on domain phase without defining value comparability or condition. Move that journey ahead of secondary module redesigns. Its baseline route/auth description predates the current implementation; its assumption that returning to a requested route is deferred also needs updating because checkout sign-in already passes a `returnUrl`.
- The [Student Library Flow Plan](library-flow-implementation-plan.md) and the refactor spec agree about institution-owned inventory, the 14-day loan, and immediate return. Keep those plans as a separate lane; do not rename a reservation as a member proposal.
- The [role flows](user-role-use-case-flows.md#use-case-3-buy-a-marketplace-service) correctly describe checkout as order recording without payment. The payment and order-confirmed exports depict a paid transaction, receipt, and resource access; they are not evidence of those capabilities.
- The visual check used representative PNGs from the local `enterprise_digital_library_screens/` export and an inventory of the screen folders. The export is Git-ignored, so agree on a versioned design link or a shared approved snapshot for other contributors. Use ScholarLink as specified in the refactor plan, not the mixed brands from the exports. No editable Figma frames were verified.

| Screen references (under `enterprise_digital_library_screens/`) | Reuse | Do not copy as behavior |
| --- | --- | --- |
| `login_scholararchive`, `registration_scholararchive`, design system | Form hierarchy and shared tokens. | Inactive reset, Google or institutional SSO actions; mock usage counts. |
| `standardized_library_catalog_scholararchive`, `book_detail_scholararchive` | Search/filter layout, cards, bibliographic details and availability. For member sharing, add a separate browse surface. | Institution-only labels or digital access actions on peer copies. |
| `borrow_confirmation_modal_scholararchive`, `return_book_scholararchive`, `lending_history_scholararchive` | Reuse confirmation layout and status cards; keep lending history for institutional reporting. | Sample dates, fines and the 48-hour drop-off workflow are not today's return contract. |
| `create_listing_scholararchive`, `standardized_resource_marketplace_scholararchive` | Form sections, photo upload area, discovery cards and filters. | Replace license price and Add to Cart with declared used-copy value, condition, approximate pickup area and Propose Exchange. |
| `order_confirmed_scholararchive`, `checkout_shipping_details_scholararchive`, `checkout_payment_method_scholararchive` | Borrow the confirmation layout only for an accepted agreement. | No payment step, receipt, shipping address, or automatic completion for the pilot. |
| Events, forum, admin, analytics, moderator, notifications, membership and profile exports | Reference existing secondary modules and plan dedicated views only where justified. | Do not implement every exported screen as an MVP requirement. |

## Recommended delivery order

**Confirm the product rule first:** does “almost equal fair price and condition” mean exchanging two books of similar used value, or lending one book for an agreed fee? The proposed pilot below assumes a **one-for-one swap within one verified group**, with no payment or cash adjustment. Use a single currency and a shared condition rubric. Before building matching, agree on who estimates used value, which value difference and condition pairings count as comparable, and whether an out-of-band proposal is blocked or simply warned about. Treat declared values as estimates, not market appraisals.

| Phase | Deliverable and screens | Exit check |
| --- | --- | --- |
| 0 — Baseline and scope | Align README, role flows and context docs around three distinct journeys: member exchange, institutional lending, and digital marketplace. Stabilize sign-in, shared shell/branding and the existing loan flow; agree on group membership and comparison rules. | A staff reviewer can distinguish the three flows; library borrow and return still work; static designs do not advertise unavailable actions. |
| 1 — Physical copies and discovery | Add **Offer a Book**, **Browse Shared Books**, **Copy Detail** and **My Offers**. Store owner, group, ISBN/edition, photos, condition grade and damage notes, declared value/currency, coarse pickup area, and availability. Reuse the catalog and listing layout. | Members of the same group can list and find eligible copies; non-members cannot view them; no home address or exact location appears in discovery. |
| 2 — Mutual agreement | Design new **Propose Exchange**, **Compare Copies**, **Requests Inbox**, and **Agreement** screens. Show both editions, photos, damage, grades, values, their difference, and the comparison rule. Allow accept, counter, decline, withdraw, or expire. Keep a versioned snapshot of terms and each member's acceptance. | Both must accept the same version; counteroffers invalidate prior acceptance; an accepted agreement reserves both copies atomically so neither can be committed to another swap. |
| 3 — Handoff and pilot | Add **Coordinate Pickup**, **Confirm Handoff**, **My Exchanges**, and a basic **Report a Problem** path. Agree on a public pickup point after acceptance; share exact arrangements only with participants. Define cancellation, no-show, and condition-mismatch handling. | Both members confirm the exchange before completion; cancellations/expiry release held copies; a mismatch can be reported without marking handoff complete. |
| Later — Optional expansion | Add peer lending with return terms, reminders and richer moderation if pilot demand supports them. Improve events, forum, profile, membership and analytics separately. | Treat paid checkout, deposits, shipping and SSO as separately scoped integrations, not placeholders in the swap path. |

For Phase 2, test the two-member journey from posting through mutual acceptance, plus group boundaries, stale acceptance, simultaneous requests for the same copy, and releasing holds. Extend the two-member test through handoff in Phase 3. Keep institutional inventory and marketplace orders independent of member-exchange state.

## Verification

- Reviewed Angular routes and page/API wiring, Spring controllers, the plan documents, and representative exported screenshots. This verifies the implementation baseline, not a live end-to-end exchange.
- `npm.cmd run build` passed. The 10 existing Playwright auth scenarios timed out waiting for selectors from the old combined Login/Register UI; those selectors already predate the checkout change. Backend tests could not start: Maven's default repository was inaccessible and the workspace-local offline run was missing the Spring Boot parent POM.
