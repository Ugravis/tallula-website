# Deployment

One container, one SQLite file. The image holds no story: the text lives in the database only.

```
Web server :443 (Let's Encrypt)  →  127.0.0.1:3400  web (Next.js)  →  volume /data (site.db, backups/)
```

- `scripts/deploy.sh` builds the image on your machine, sends it with `docker save | ssh docker load` and restarts the stack. The server never needs the source code.
- The container listens on the loopback only, runs without root, with a read-only file system and a memory cap.
- Migrations run by themselves on the first request after a start.

## First install (once)

1. Create the folder and the settings, then fill `SITE_URL`. Leave the two accesses empty: they stay closed until step 5. `PRODUCTION=false` keeps search engines out while you check:
   ```bash
   ssh <server> 'mkdir -p /opt/tallula && chmod 700 /opt/tallula'
   scp deploy/.env.example <server>:/opt/tallula/.env
   ssh <server> 'chmod 600 /opt/tallula/.env'
   ```
2. Deploy with the story from your `private/` folder:
   ```bash
   DEPLOY_HOST=<server> scripts/deploy.sh --with-story
   ```
3. Put the web server in front. It must pass the host and **append** the caller's address, which the rate limits and the daily audience mark rely on. Its own logs must hold no address, to stay true to the privacy page.
   - Apache: start from `deploy/apache.conf`. Enable its port 80 half first, get the certificate, then add the other half:
     ```bash
     certbot certonly --webroot -w /var/www/<domain> -d <domain> --deploy-hook 'systemctl reload apache2'
     ```
   - Nginx: `proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto https;`
4. Daily backup (30 kept in the volume, 30 in `/opt/backups/tallula`; copy them to another machine too):
   ```bash
   scp deploy/tallula-backup.* <server>:/etc/systemd/system/
   ssh <server> 'systemctl daemon-reload && systemctl enable --now tallula-backup.timer'
   ```
5. Open the two accesses. The password is asked for without being shown, and only its hash is kept:
   ```bash
   ssh -t <server> /opt/tallula/set-access.sh admin
   ssh -t <server> /opt/tallula/set-access.sh author
   ```
6. In the admin, under *Réglages*, fill the hosting company and the public contact: the legal notice needs them.
7. Set `PRODUCTION=true` in `.env`, run `dc up -d web`, then submit `/sitemap.xml` to the search engines.

## Day to day

On the server, in `/opt/tallula`; `dc` stands for `docker compose -f docker-compose.prod.yml`.

| Task | Command |
|---|---|
| Deploy a version (from its tag) | `DEPLOY_HOST=<server> scripts/deploy.sh` |
| Status, logs | `dc ps`, `dc logs -f --tail 100 web` |
| Change a login or a password | `./set-access.sh admin` or `./set-access.sh author`; the sessions of that person close |
| Backup now | `./backup.sh` |
| Get a backup | `dc cp web:/data/backups/<file> .` |
| Restore | `dc stop web`, then `dc run --rm --no-deps web sh -c 'rm -f /data/site.db-*; cp /data/backups/<file> /data/site.db'`, then `dc start web` |

Rollback: deploy the older tag. Migrations are not undone: if the older version cannot read the newer database, restore the copy taken just before the deploy.
