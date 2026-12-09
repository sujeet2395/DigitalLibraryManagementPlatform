# Student Library Flow Plan

## Screen sequence

| Step | Screen / route | Main interaction | Backend contract |
| --- | --- | --- | --- |
| 1 | Dashboard (`/`) → Library (`/library`) | Open catalog | Existing app navigation, then `GET /api/library/books` |
| 2 | Catalog search and filters | Search title/author/category/description; filter category, availability, author; paginate | `GET /api/library/books`; title query can be server-side, other filters remain client-side |
| 3 | Book detail (`/library/:bookId`) | Review metadata, inventory, digital access, and loan period | Reuse catalog response; there is no book-by-ID endpoint |
| 4 | Borrow or reserve confirmation | Borrow when inventory is available; reserve when inventory is zero | `POST /api/library/borrow` with `userId`, `bookId`, and `reservationOnly` |
| 5 | My Borrowings (`/library/borrowings`) | View All, Borrowed, Reserved, and Returned records | `GET /api/library/borrow/user/{userId}` plus catalog matching by `bookId` |
| 6 | Return confirmation and success | Confirm immediate return; refresh status and show success | `POST /api/library/return/{recordId}` |

## API and UI constraints

- The backend loan period is 14 days. Borrow confirmation shows the rule; the create response does not include `dueAt`, so the UI reads the exact due date from borrowing history.
- Reservation creates a `RESERVED` record but has no queue position, availability notification, or automatic conversion to a loan. The UI does not promise those behaviors.
- Only `BORROWED` records expose a return action. The API immediately changes the record to `RETURNED` and restores inventory.
- Borrow history contains IDs and dates but not book metadata. The UI matches records against the catalog response and provides an ID-based fallback when a title is missing.
- Search/filters are presentation-side against the catalog data. The backend supports only optional `q` (title) and `category` query parameters and has no availability or author parameters.
- Student-specific routes rely on the current authenticated user's `userId`; frontend visibility does not replace backend authorization.

## Reference screens used

- `standardized_library_catalog_scholararchive` for catalog layout, search, filters, and result cards.
- `book_detail_scholararchive` for bibliographic information and context-sensitive actions.
- `borrow_confirmation_modal_scholararchive` for the explicit review/confirm step.
- `return_book_scholararchive` for student active loans and return controls.
- `lending_history_scholararchive` is an institutional report and is not the student borrowing screen.
