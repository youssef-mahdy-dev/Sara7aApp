# Sara7a Front-end

A small front-end for the **Sara7a** anonymous-messages API.

Built with HTML5, CSS, Bootstrap 5, jQuery and plain JavaScript (`fetch`, `async/await`).
No React, no npm, no build step: every file works as-is when served over http.

## Folder structure

```
sara7a-frontend/
├── index.html                  landing page
├── css/
│   └── style.css               the custom theme
├── js/
│   ├── api.js                  API base URL, tokens, request(), apiFetch(), alerts, escapeHtml()
│   ├── auth.js                 signup page + login page
│   ├── inbox.js                user page (inbox)
│   ├── profile.js              user page (profile)
│   ├── admin.js                user page (admin)
│   └── send.js                 message page
├── pages/
│   ├── auth/                   login.html, signup.html, forget-password.html
│   ├── user/                   inbox.html, profile.html, admin.html
│   └── message/                send.html
└── README.md
```

Each backend module has its own folder under `pages/` and its own file under `js/`:
`auth` owns login, signup and password reset, `user` owns the inbox, the profile and the admin page,
`message` owns the send page.

## How the front-end talks to the backend

- The API runs at `http://localhost:3000`, and every route starts with `/api/v1`.
- Protected routes need this header, with `USER` in capitals, not `Bearer`:

  ```
  Authorization: USER <accessToken>
  ```

- A successful response looks like `{ "message": "...", "data": { ... } }`.
- A failed response looks like `{ "message": "Something went wrong", "error": "...", "stack": "..." }`.
  The `error` and `stack` fields only appear when the backend runs in development mode.
- A validation failure returns `400` with `{ "message": "Validation Error", "details": [...] }`.
  `api.js` collects every message from `details` and shows them together.
- The tokens are kept in `localStorage` under `sara7a_access` and `sara7a_refresh`.
  When a request fails with `401`, `apiFetch()` refreshes the access token once and retries.

## Endpoints used

| Page | Method | Endpoint |
| --- | --- | --- |
| auth/signup.html | POST | `/auth/signup` |
| auth/signup.html | PATCH | `/auth/confirm-email` |
| auth/signup.html | POST | `/auth/resend-otp` |
| auth/login.html | POST | `/auth/login` |
| auth/forget-password.html | PATCH | `/auth/forget-password` |
| auth/forget-password.html | PATCH | `/auth/reset-password` |
| user/inbox.html | GET | `/message/get-message` |
| user/inbox.html | POST | `/auth/logout` |
| user/profile.html | PATCH | `/user/profile-image` (multipart) |
| user/profile.html | PATCH | `/user/cover-images` (multipart, up to 4) |
| user/profile.html | DELETE | `/user/freeze-account` |
| user/admin.html | GET | `/user` (admin) |
| user/admin.html | PATCH | `/user/restore-account/:userId` (admin) |
| user/admin.html | DELETE | `/user/:userId` (admin) |
| message/send.html | POST | `/message/send-message/:receiverId` |

## Run it locally

1. **Start the backend.** In the `Sara7aApp` folder run `npm run dev`.
   It listens on `http://localhost:3000`.

2. **Allow this origin in the backend.** Open `src/config/.env.dev` and add the
   front-end origin to `WHITELIST`:

   ```
   WHITELIST=http://127.0.0.1:5500,http://localhost:5500
   ```

   Then restart the backend. Do not change any other backend file.

3. **Serve the front-end over http.** Never open the html files by double clicking:
   a `file://` page sends the origin `null` and the backend rejects it.
   Use the **Live Server** extension in VS Code on `index.html`,
   or run `python -m http.server 5500` inside this folder and open
   `http://127.0.0.1:5500`.

4. **Try the flow.**
   - Sign up with an email you can actually open, then confirm with the OTP.
   - Log in: the tokens are saved and you land on the inbox.
   - Copy your user id from the top of the inbox page.
   - Open `pages/message/send.html` in a second tab (or a private window) and send a
     message to that id.
   - Go back to the inbox and press **Refresh**.

5. **Do not spam the forms.** The auth routes allow 50 requests per 15 minutes per IP.

## Notes

- The API has no endpoint to look a user up by email or name, so the send page
  asks for the receiver's user id directly.
- The API does not return who sent a message, so the inbox never shows a sender.
- `escapeHtml()` is applied to every value that comes from the API before it goes
  into the page.
