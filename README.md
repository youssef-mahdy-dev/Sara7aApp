# Sara7a - Anonymous Messages API

A REST API for anonymous messaging. A user shares their profile link (or their user id) with friends, anyone can send them a message without an account, and the receiver reads everything in a private inbox.

Built with Node.js and Express 5, backed by MongoDB, with JWT access and refresh tokens, email OTP verification and Cloudinary image uploads.

> **How to read this file.** It describes the project as it is meant to work after a round of hardening fixes: a private recipient-scoped inbox, an admin-only account list, session revocation on logout, a working refresh endpoint, rate limiting on the auth routes, and no stack traces in responses outside development. Those controls are the intended design; they have not been independently re-verified on every copy of this repository, so treat them as what the code is aiming at rather than a guarantee. There is no verified live demo link yet.

> **Work in progress.** Account management (profile update, freeze, restore, delete) is unfinished and should not be relied on. Google sign-in and image uploads need external credentials and have not been verified end to end.

## Features

- Email and password signup with a 6-digit OTP sent by email, stored hashed and expiring after five minutes.
- Login with JWT access and refresh tokens, using separate signing secrets for normal users and admins.
- Session revocation: logging out records the token id, so the session's tokens stop working.
- Refresh endpoint that issues a new access token without asking for the password again.
- Google sign-in with an ID token (requires a Google client id, not verified here).
- Profile and cover image uploads to Cloudinary, restricted by MIME type, file size and a magic-number check.
- Anonymous message sending that needs no account, and a recipient-scoped inbox for the signed-in user.
- Request validation with Joi, one central error handler, request logging with morgan, Helmet headers, a CORS allowlist, and rate limiting on the auth routes.

## Tech stack

| Layer | Choice |
| --- | --- |
| Runtime | Node.js, ES modules |
| Framework | Express 5 |
| Database | MongoDB with Mongoose |
| Auth | jsonwebtoken (access and refresh), bcrypt |
| Validation | Joi |
| Email | Nodemailer with a Gmail app password |
| Uploads | Multer and Cloudinary |
| Hardening | Helmet, CORS allowlist, express-rate-limit |

## Getting started

You need a current Node.js LTS release and a MongoDB database, local or Atlas.

`package.json` declares no `engines` field, so no minimum version is enforced. The dev script uses `node --watch`, which needs Node 18.11 or newer, and the code uses ES modules with top-level await, so an up-to-date LTS is the safe choice.

```bash
git clone https://github.com/youssef-mahdy-dev/Sara7aApp.git
cd Sara7aApp
npm install
```

Create the configuration file. `index.js` loads this exact path, so keep the location:

```
src/config/.env.dev
```

Fill it from the Configuration section below, then start the app:

```bash
npm run dev
```

The API listens on `http://localhost:3000`. The port is set in `index.js`.

On first start the app generates an RSA key pair, `private_key.pem` and `public_key.pem`, in the project root. It uses that pair to encrypt phone numbers before they are stored. Keep both files out of version control and never commit or share them.

## Configuration

`src/config/.env.dev`, names only:

| Key | Purpose |
| --- | --- |
| `DB_URI` | MongoDB connection string |
| `SALT` | bcrypt salt rounds, for example `10` |
| `TOKEN_ACCESS_USER_SECRET` / `TOKEN_REFRESH_USER_SECRET` | signing secrets for normal user tokens |
| `TOKEN_ACCESS_ADMIN_SECRET` / `TOKEN_REFRESH_ADMIN_SECRET` | signing secrets for admin tokens |
| `TOKEN_ACCESS_SECRET` / `TOKEN_REFRESH_SECRET` | fallback signing secrets, used where a route does not pass a role-specific one, and by the Google sign-in path |
| `ACCESS_TOKEN_EXPIRES_IN` / `REFRESH_TOKEN_EXPIRES_IN` | token lifetimes in seconds |
| `EMAIL` / `PASSWORD` | Gmail address and app password for Nodemailer |
| `WHITELIST` | comma-separated allowed CORS origins |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary credentials, needed only for image uploads |
| `CLIENT_ID` | Google OAuth client id, needed only for Google sign-in |

Use different, long random values for each secret.

## Authentication

Protected routes read the token from the `Authorization` header:

```
Authorization: USER <accessToken>
Authorization: ADMIN <accessToken>
```

The prefix selects which signing secret the token must match, so a user token and an admin token are not interchangeable. The refresh endpoint uses the same convention with the refresh token instead of the access token.

## Endpoints

### Auth - `/api/v1/auth`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/signup` | Public | Create an account and email a confirmation OTP |
| POST | `/login` | Public | Return an access token and a refresh token |
| PATCH | `/confirm-email` | Public | Confirm the account with the OTP |
| POST | `/resend-otp` | Public | Send a new confirmation OTP |
| POST | `/refresh-token` | Refresh token | Exchange a refresh token for a new access token |
| POST | `/logout` | Signed-in user | Revoke the current session |
| PATCH | `/forget-password` | Public | Email a password reset code |
| PATCH | `/reset-password` | Public | Set a new password with the reset code |
| POST | `/social-login` | Public | Sign in with a Google ID token (needs setup, not verified) |

### Users - `/api/v1/user`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/` | Admin | List accounts, limited to non-sensitive fields |
| PATCH | `/profile-image` | Signed-in user | Upload a profile image (needs Cloudinary, not verified) |
| PATCH | `/cover-images` | Signed-in user | Upload up to four cover images (needs Cloudinary, not verified) |
| PATCH | `/update` | Admin | Update a profile (in progress) |
| DELETE | `/freeze-account{/:userId}` | User or Admin | Freeze an account (in progress) |
| PATCH | `/restore-account/:userId` | Admin | Restore a frozen account (in progress) |
| DELETE | `/:userId` | Admin | Delete a frozen account (in progress) |

### Messages - `/api/v1/message`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/send-message/:receiverId` | Public | Send an anonymous message to a user |
| GET | `/get-message` | Signed-in user | Read your own inbox |

## Project structure

```
index.js                      entry point: loads config, builds the app, starts listening
src/app.controller.js         express setup: helmet, cors, rate limiting, routers, 404, error handler
src/DB/                       mongoose connection, models, dbService helpers
src/modules/auth/             signup, login, OTP, refresh, logout, password reset
src/modules/user/             profile, images, account management
src/modules/message/          sending and reading anonymous messages
src/middlewares/              authentication, authorization, Joi validation, magic-number check
src/utils/                    tokens, hashing, encryption, email, cloudinary, logging, errors
```

Each module keeps the same shape: a router, a service with the logic, and a validation file.

## Security measures

These are the intended properties of the design:

- Passwords and OTPs are hashed with bcrypt and never stored in plain text.
- Access and refresh tokens use different secrets, and user and admin tokens use different secrets again.
- Revoked sessions are recorded by token id and checked before a protected route does anything.
- A refresh token only renews the role it was issued for, so a changed role means a fresh login.
- Phone numbers are encrypted with an RSA public key before they are stored.
- Uploads are checked by MIME type, size and file signature, not only by extension.
- Helmet sets security headers, CORS uses an explicit allowlist, and the auth routes are rate limited per IP.
- Outside development, error responses carry a generic message with no stack trace.

## Known limitations

- Account management is unfinished: profile update, freeze, restore and delete are not ready to rely on.
- Phone numbers are encrypted at rest, but no endpoint returns them decrypted yet.
- Google sign-in and the image upload routes need credentials that are not part of this repository, and they have not been verified end to end.
- There are no automated tests; the project is exercised by hand with Postman.
- The port is fixed at `3000` in `index.js`, so a host that injects a `PORT` variable would need that line changed.
- No verified live demo link yet.