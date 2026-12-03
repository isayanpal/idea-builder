# Idea Builder

A private vault for your ideas.
Drop an HTML artifact or a Markdown file, and it is stored and rendered here.
Every idea is a folder that can hold many files and keeps a version history.

## What it does

- Drag and drop `.html` or `.md` files anywhere in the app.
- HTML renders in a sandboxed frame, so flow diagrams and animations from Claude or ChatGPT artifacts just work.
- Markdown renders with tables, task lists, code highlighting and Mermaid diagrams.
- Update a file in place. The old content stays in a version history you can view or restore.
- One account, username and password only. Nobody else can read anything.
- Quick view: look at a file without logging in. It stays in the browser tab and is never uploaded.

## Stack

- Next.js (App Router) and TypeScript, hosted on Vercel.
- Firestore through the Firebase Admin SDK, on the free Spark plan.
- Login is a custom API route: `bcryptjs` password hash and a signed `jose` session cookie.

## How data is stored

```
users/{username}                              passwordHash
meta/setup                                    exists once the first account is made
loginAttempts/{hash}                          failed login counters
ideas/{ideaId}                                ownerId, title, tags, status, timestamps
ideas/{ideaId}/files/{fileId}                 name, type, currentVersion, size, hash
ideas/{ideaId}/files/{fileId}/versions/{n}    gzip content, size, hash, note
```

Content is gzipped before it is stored, so a Firestore document (1 MiB limit) fits roughly 3-5 times more text.
Each file keeps at most 5 versions.
Nothing is deleted automatically: at the limit you delete an old version in History before saving a new one.
The current version cannot be deleted.
Uploading a file identical to the current version changes nothing.

## Security model

- The browser never talks to Firestore. Firestore rules deny all client access (`firestore.rules`).
- Every data route checks the session cookie and the owner of the record.
- The session cookie is `httpOnly`, `Secure` in production and `SameSite=Strict`.
- Mutating routes also check that the `Origin` header matches the host.
- Signup works only once. It needs `SETUP_TOKEN` from the server environment and then closes for good.
- Login locks for 15 minutes after 5 failures, per IP and username.
- Uploaded HTML runs in `<iframe sandbox="allow-scripts ...">` without `allow-same-origin`.
  It cannot read the app's cookies, storage or API.
- Markdown is sanitized and raw HTML in it is not rendered.

Known limits:

- Sessions last 30 days and cannot be revoked one by one.
  Changing `SESSION_SECRET` logs everyone out.
- Artifacts that use `localStorage` or Claude-only APIs will not fully work inside the sandbox.
- Markdown images with local paths do not show, because only the `.md` file is stored.

## Quick view

Quick view opens a `.md` or `.html` file without an account.
It is at `/view`, and the login page links to it.

How it works:

- Drop files anywhere on the page, or use Open.
- Files are read in the browser and kept in the tab's memory.
- Nothing is sent to the server, and nothing is stored in Firebase.
- Refresh or close the tab and everything is gone.
- Files render exactly as they do in the vault, with the same sandboxed frame, Markdown rendering and "On this page" outline.
- It needs no environment variables and works before Firebase is set up.

Quick view cannot see anything in your vault, because it never calls the API.

## Setup

### 1. Create the Firebase project

1. Open the Firebase console and choose Add project. Turn Google Analytics off.
2. Build, then Firestore Database, then Create database. Pick production mode and a region near you.
3. Open the Rules tab, paste the contents of `firestore.rules`, and Publish.
4. Project settings, then Service accounts, then Generate new private key. A JSON file downloads.

The free Spark plan is enough. Do not enable Cloud Storage, because it needs a paid plan.

### 2. Configure the environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

- `FIREBASE_SERVICE_ACCOUNT`: the downloaded JSON, minified to one line and wrapped in single quotes.
  `jq -c . path/to/key.json` prints it in that form.
- `SESSION_SECRET`: output of `openssl rand -base64 48`.
- `SETUP_TOKEN`: output of `openssl rand -base64 24`.

Delete the downloaded JSON file after copying it.
Never commit `.env.local`.

### 3. Run it

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.
On first run the login page asks for the setup token, a username and a password of at least 12 characters.
After that it is a normal login page.

### 4. Deploy to Vercel

1. Import this repository in Vercel.
2. Add the same three environment variables in Project Settings.
3. Deploy.

If you set up the account locally against the same Firebase project, production already has it.

## Scripts

```bash
npm run dev         # development server
npm run build       # production build
npm run lint        # eslint
npm run typecheck   # tsc
npm test            # unit tests
```

## Adding a new file type

Add the extension in `src/lib/content.ts` and `src/lib/scan.ts`, add the type to `FileType` in `src/lib/types.ts`, and add one case in `src/components/file-viewer.tsx`.
