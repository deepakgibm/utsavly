# Super Admin Provisioning & Security Guide (Hamara Utsav)

The `/super-admin` portal is restricted to explicitly provisioned `SUPER_ADMIN` accounts.
No user is ever auto-promoted on signup, and no passwords are stored or hardcoded in source control.

## 1. Initial Super Admin Provisioning (CLI)

Run the provisioning script with database access (`DATABASE_URL` configured):

### Option A: One-time Setup Link (Recommended for local / password auth)
```bash
npm run provision:super-admin --workspace=@utsavly/api -- --email=owner@hamarautsav.com --name="Platform Owner"
```
This:
1. Creates (or upgrades) the user record with `role = SUPER_ADMIN`, `accountStatus = ACTIVE`.
2. Sets Firebase Auth custom claims `{ superAdmin: true, role: "SUPER_ADMIN" }` if Firebase Admin credentials and a matching Firebase account exist.
3. Prints a single-use 24-hour password setup link when creating a new local account without a password.

### Option B: With Operator Environment Password (CI / Initial Bootstrap)
```bash
SUPER_ADMIN_INITIAL_PASSWORD="<strong-random-password>" npm run provision:super-admin --workspace=@utsavly/api -- --email=owner@hamarautsav.com --name="Platform Owner"
```

### Option C: Google Sign-In Account
1. Have the administrator sign in once normally via Google, OR pass `--firebase-uid=<UID>`.
2. Run the provisioning command with their Google email.
3. Set `SUPER_ADMIN_REQUIRE_FIREBASE_CLAIM=true` in production if Firebase custom claims must strictly be present on Firebase-authenticated Super Admin requests.

## 2. Revoking Super Admin Access

```bash
npm run provision:super-admin --workspace=@utsavly/api -- --email=former-admin@hamarautsav.com --revoke
```
This demotes the database role back to `USER` and clears the Firebase `superAdmin` custom claim.
