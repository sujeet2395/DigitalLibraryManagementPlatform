Implement the following screen in the existing Digital Library Platform.

MODULE:
[LIBRARY / MARKETPLACE / EVENTS / FORUM / ADMIN]

SCREEN:
[SCREEN NAME]

ROLE:
[STUDENT / EDUCATOR / ADMIN / etc.]

USER JOURNEY:
[Describe where the user comes from and what they do on this screen.]

UI SOURCE:
Use the exported HTML/design available in:
[path/to/exported-screen.html]

FUNCTIONAL REQUIREMENTS:

* [requirement 1]
* [requirement 2]
* [requirement 3]

BACKEND APIs:

* [METHOD] [ENDPOINT]
* [METHOD] [ENDPOINT]

IMPLEMENTATION REQUIREMENTS:

1. Inspect existing shared components before creating new ones.
2. Reuse the existing application layout.
3. Match the exported UI design.
4. Make the screen responsive.
5. Connect the screen to the real backend API.
6. Keep API calls inside the appropriate API service.
7. Use feature hooks/state rather than putting business logic inside JSX.
8. Add loading, empty, error and success states.
9. Respect authentication and role permissions.
10. Update routing/navigation where required.
11. Do not modify unrelated modules.
12. Do not introduce duplicate components.
13. Use existing design tokens/components wherever possible.

Before coding:

* Inspect related screens.
* Inspect related API services.
* Inspect types/models.
* Inspect routing.
* Inspect authentication/authorization.

After coding:

* Run lint/type checks/tests if available.
* Verify the user journey end-to-end.
* Report files changed and APIs integrated.
* Report any backend/API gaps.
