# Digital Life Lessons

A site where people write down what life taught them and read what it taught others. Lessons can be public or private, and free or for Premium members, who pay once.

Live site: https://digital-life-lessons-client.vercel.app

| Light theme | Dark theme |
| --- | --- |
| ![Home page in the light theme](.github/screenshots/home-light.png) | ![Home page in the dark theme](.github/screenshots/home-dark.png) |

## What is in here

| Folder | What it is |
| --- | --- |
| `client/` | Web app: React 19, Vite, Tailwind CSS |
| `server/` | API: Node.js, Express 5, MongoDB (Mongoose) |

Firebase handles sign-in (email and Google). Stripe handles the Premium payment.

## Run it locally

You need Node.js 24.12 or newer, a MongoDB database, a Firebase project and a Stripe account in test mode.

```bash
cd server
npm install
cp .env.example .env    # then fill it in
npm run dev             # http://localhost:5000
```

```bash
cd client
npm install
cp .env.example .env    # then fill it in
npm run dev             # http://localhost:5173
```

Both `.env.example` files explain every setting. The server stops with a clear message if one is missing.

To receive Stripe events locally:

```bash
stripe listen --forward-to localhost:5000/api/stripe/webhook
```

## Check your changes

| Command | Where | What it does |
| --- | --- | --- |
| `npm run lint` | both | ESLint |
| `npm run test:ci` | both | Unit and API tests. The API tests use an in-memory MongoDB. |
| `npm run test:e2e` | `client` | Real browser against the real API, on desktop and mobile sizes, with accessibility checks. Needs `npm install` in `server` too. |

The browser tests need no accounts or keys. Run `npx playwright install chromium` once, or set `PW_CHANNEL=chrome` to use your installed Chrome.

## Who can do what

| Role | Can |
| --- | --- |
| Visitor | Read free public lessons |
| Member | Write, like, save, comment and report |
| Premium member | Also read and publish premium lessons |
| Moderator | Also review reports, and feature or delete lessons and comments |
| Admin | Also edit any lesson, manage members and see site statistics |

To make the first admin, set `ADMIN_EMAIL` on the server. That person becomes an admin when they sign in with that address, once it is verified. After that, admins assign roles on the Members page.

## Deploy

**API.** On Vercel, set the root directory to `server`. Any Node.js 24 host also works with `npm start`. Set everything in `server/.env.example`. In production `CLIENT_URL` is required and must be the exact address of the site.

**Web app.** Set the root directory to `client` and set everything in `client/.env.example`. `vercel.json` and `firebase.json` contain the security headers. If your API is not at `digital-life-lessons-server.vercel.app`, change that address in `connect-src` in the file your host uses, or browsers will block it.

**Firebase.** Add the site's domain under Authentication > Settings > Authorized domains.

**Stripe.** Add a webhook to `https://<your API>/api/stripe/webhook` with these events:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `charge.refunded`
- `charge.dispute.closed`

**Monitoring.** `/api/health` answers when the API is up. `/api/health/ready` also checks the database.
