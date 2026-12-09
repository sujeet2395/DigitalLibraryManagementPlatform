Switch context to the LIBRARY module.

Read:

* `docs/Digital Library Platform — AI/Codex Project Context.md`
* existing Library screens/components
* existing library API services
* existing authentication/role permissions

Current task:

Implement the Student Library flow:

Library List
→ Search/Filter
→ Book Detail
→ Borrow/Reserve
→ Borrowing Confirmation
→ My Borrowings
→ Return Book

Backend APIs:

GET /api/library/books
POST /api/library/borrow
POST /api/library/return/{recordId}
GET /api/library/borrow/user/{userId}

Use the existing design and component system.

Do not change Marketplace, Events, Forum, or Admin unless required for shared components/navigation.

First inspect the existing implementation, then implement the flow.
