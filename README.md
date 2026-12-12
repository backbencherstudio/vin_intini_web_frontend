# Live deploy QA: 12 Dec 2026

Test server: web `https://mindunite.softvenceomegaforce.cloud`, API `https://vini.softvenceomegaforce.cloud`.
Stripe is in **test mode** on this server; no real money moved.

## What was deployed

| Repo | Before (rollback tag) | After |
|---|---|---|
| Backend (`dev`) | `5de948a` (`live-backup-2026-12-12`) | `523b77e` |
| Frontend (`main`) | `e0537584` (`live-backup-2026-12-12`) | `eaa3bcf` |

11 database migrations ran (moderation, appeals, group suspension, report assignment,
account purge, content ownership, transaction currency/period, payment grace and
complimentary plans).

## Backups

- Git tags `live-backup-2026-12-12` in both repos point at the code that was live before.
- On the server, `/root/backups/predeploy-20261212/`: full database dump, both `.env` files,
  the previous frontend build (`.next`), the plans table before the feature change, and the
  server's one uncommitted change (`yarn.lock`).

### Rolling back

```bash
# Backend
cd /var/www/vin_intini_backend && git checkout live-backup-2026-12-12 \
  && php artisan optimize:clear && php artisan octane:reload && php artisan queue:restart
# Database (only if needed: this replaces all data written since the backup)
zcat /root/backups/predeploy-20261212/vin_intini_db.sql.gz | mysql vin_intini_db
# Frontend
cd /var/www/vin_intini_frontend && git checkout live-backup-2026-12-12 \
  && npm run build && pm2 restart vin-frontend
```

## Checks on live

QA accounts (`qa.basic.20261212@example.com`, id 55; `qa.premium.20261212@example.com`, id 56)
were created for this test.

| Check | Expected | Result |
|---|---|---|
| Basic member messages someone they are not connected with | Refused (`plan_required`) | 403 ✅ |
| Basic member applies to a job | Refused (Premium only) | 403 ✅ |
| Premium purchase (Stripe test card) | Subscription active, invoice recorded | Active, invoice MU-000020 $4.99 ✅ |
| Premium member messages a Basic member | Allowed | 200 ✅ |
| Basic member opens that conversation | Allowed (reply) | 200 ✅ (fixed during this deploy) |
| Premium member applies to a job | Passes the plan check | 422 form validation only ✅ |
| Plans API / pricing page | Premium has Direct Messaging; Industry Pro has no Job Applications (Submit) | ✅ |
| Site, admin login, API health | 200 | ✅ |
| Errors in the Laravel log since the deploy | None | None ✅ |

## Found and fixed during the deploy

1. **Deletion reminder emails were sent twice a day.** The command was scheduled in both
   `routes/channels.php` and `routes/console.php`. It is now scheduled once (10:00 New York)
   and a test guards it. Commit `b3acc2b`.
2. **A Basic member could not open a conversation a Premium member started** through
   `POST /conversations/with/{user}`. Commit `523b77e`, with a test.
3. **Premium plans on live lacked Direct Messaging** in their feature list. Added to
   Premium Monthly and Yearly (the client's rule).

## Open items

- Industry Pro Monthly's Stripe price is **$19.98**, the site shows **$19.99**.
- On a member's profile, "People you may know" lists the member being viewed.
- One profile photo file is missing on the server (404 in the frontend log).
- The admin dashboard was not checked on live: no admin login was available for testing.
- The QA accounts and their test subscription are still on the server.

## Screenshots

| | |
|---|---|
| Pricing (Basic member) | `screenshots/01-pricing-basic-member.png` |
| Billing history (Premium member) | `screenshots/02-billing-history-premium-member.png` |
| Basic member views a Premium profile: no Direct Message | `screenshots/03-basic-views-premium-profile-no-dm.png` |
| Premium member views a Basic profile: Direct Message shown | `screenshots/04-premium-views-basic-profile-with-dm.png` |
