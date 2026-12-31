# Deployment

These steps put MemLab on a Linux server with HTTPS. Caddy requests and renews the certificate by itself.

1. Install Docker with the Compose plugin.
2. Point a domain name at the server's public IP address.
3. Open ports 80 and 443. On Oracle Cloud this means both the security list and the firewall on the machine.
4. Clone the repository and create the settings file:

   ```bash
   cp .env.example .env
   ```

5. Edit `.env`. Set `SITE_ADDRESS` to your domain, and replace `JWT_SECRET` and `DB_PASSWORD` with the output of `openssl rand -hex 32`, run once for each.
6. Start it:

   ```bash
   docker compose up -d --build --wait
   ```

7. Open `https://your-domain/api/health`. All three values should be `ok`.

To remove the public demo account, leave `DEMO_PASSWORD` empty before the first start.

## Update

```bash
git pull
docker compose up -d --build --wait
```

New migrations run when the API starts.

## Back up the database

```bash
docker compose exec -T db pg_dump -U memlab memlab > memlab.sql
```

`DB_PASSWORD` is only read when the database is first created. Changing it later needs an `ALTER USER` in PostgreSQL as well.
