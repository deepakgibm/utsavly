# Utsavly Test Cases (`TEST_CASES.md`)

| TC-ID | Feature | Preconditions | Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-001 | Registration validation | Unauthenticated user | `POST /auth/register` with invalid email, 1-char name, 3-char password | HTTP 400 validation error | HTTP 400 returned | PASS |
| TC-002 | Duplicate registration rejection | User A exists | `POST /auth/register` with User A's email | HTTP 409 Conflict | HTTP 409 returned | PASS |
| TC-003 | Login & invalid credentials | User A exists | `POST /auth/login` with wrong password; then valid password | 401 on wrong, 200 + JWT on valid | 401 and 200 returned | PASS |
| TC-004 | Refresh token rotation | Valid refresh token | `POST /auth/refresh`, then reuse old refresh token | New pair issued; old token returns 401 | Passed as expected | PASS |
| TC-005 | Password reset & enumeration protection | User A exists | `POST /auth/forgot-password` for existing & non-existing email; `POST /auth/reset-password` with invalid token | Identical 200 on forgot; 400 on invalid reset token | Passed as expected | PASS |
| TC-006 | Protected routes auth guard | No Authorization header | `GET /api/v1/events` | HTTP 401 Unauthorized | HTTP 401 returned | PASS |
| TC-007 | Multi-event creation & isolation | User A & B logged in | User A creates Wedding (3+ functions) & Birthday; User B creates Anniversary | Distinct isolated events per owner | Passed as expected | PASS |
| TC-008 | Functions CRUD & ordering | Wedding event exists | Create, edit, list, delete function | Ordered chronologically by `functionDate` | Passed as expected | PASS |
| TC-009 | Media upload security validation | Host logged in | Upload spoofed PNG (`not a real png file`) and malformed `eventId` | HTTP 400 Bad Request | Initially 500 on bad UUID (DEF-004); fixed -> 400 | PASS |
| TC-010 | Draft vs Published Snapshot Isolation | Event A1 published (V1) | `PATCH /invitation` with draft headline V2 without republish; fetch `/public/invite/:token`; then republish | Guest sees V1 until republish, then V2 | Initially leaked V2 (DEF-001); fixed -> isolated | PASS |
| TC-011 | Household CRUD, tokens & revocation | Event A1 published | Create households A, B, C; regenerate B; revoke C | Old B token -> 404; revoked C -> 410 Gone | Passed as expected | PASS |
| TC-012 | CSV import malformed rows & formula export | Event A1 exists | Import quoted `=CMD()` row + invalid email row; export CSV | 1 imported, 1 malformed rejected; export escapes `=CMD()` as `'=CMD()` | Initially imported malformed row (DEF-005); fixed | PASS |
| TC-013 | RSVP capacity=4 matrix & transitions | Household maxAttendees=4 | Test `-1`, `"abc"`, `0` Accepted, `3+2`, `2+2`, Accept->Decline->Accept | Invalid rejected 400; totals accurate across changes | Passed as expected | PASS |
| TC-014 | RSVP deadline, reopen & host override audit | Event A1 exists | Set past deadline -> submit; reopen -> submit; host override | Past deadline -> 400; reopen -> 201; `AuditLog` written | Passed as expected | PASS |
| TC-015 | 50 concurrent RSVP burst | Household maxAttendees=4 | Fire 50 simultaneous `POST /rsvp` requests | Zero 500s; capacity never exceeded | Passed (50/50 200/201) | PASS |
| TC-016 | Wishlist atomic reservation concurrency | Gift quantity=1 | Simultaneous `RESERVED` from Guest A & B | One 201, one 409 Conflict; zero payment data | Passed ([201, 409]) | PASS |
| TC-017 | Multi-tenant isolation (User B & D) | Event A1 owned by User A | User B & User D hit Event A1 read/patch/delete/guests/rsvp/export/planning/gifts | All return 403 Forbidden | Passed (all 403) | PASS |
| TC-018 | Collaborator granular permissions & removal | User C invited with `[MANAGE_GUESTS, VIEW_RSVP_REPORTS]` | User C reads guests/RSVPs (200), tries planning/gifts/settings (403); owner removes C -> 403 on guests | Permissions & immediate revocation enforced | Passed as expected | PASS |
| TC-019 | Full browser host-to-guest journey | Live API + Web | Register -> 6-step wizard -> publish -> add household -> share URL -> guest RSVP 2+1 | RSVP persisted & confirmed in browser | Passed (Desktop & Mobile) | PASS |
| TC-020 | Mobile guest journey (375×812) | Published demo invite | Open invite, verify schedule/directions, RSVP 2+1, reload page | Persisted RSVP shown after reload | Passed (Desktop & Mobile) | PASS |
| TC-021 | Responsive 7-viewport overflow check | Live Web | Inspect 5 routes across `320×568` to `1920×1080` | `scrollWidth <= innerWidth` on all 35 checks | Passed | PASS |
| TC-022 | WCAG 2.2 AA axe-core audit | Live Web | Run AxeBuilder on 5 public/guest + 5 dashboard routes | 0 critical/serious violations | Initially flagged Designer contrast & scroll (DEF-007); fixed -> 0 violations | PASS |
| TC-023 | PWA & backup/restore verification | Live Web + Docker PG | Fetch manifest/sw/offline; `pg_dump` + restore to `utsavly_restore_test` | Assets 200; 25 tables restored cleanly | Passed | PASS |
