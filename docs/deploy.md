# Deployment

One container, one SQLite file. The image holds no story: the text lives in the database only.

```
Web server :443 (Let's Encrypt)  →  127.0.0.1:3400  web (Next.js)  →  volume /data (site.db, backups/)
```

- `scripts/deploy.sh` builds the image on your machine, sends it with `docker save | ssh docker load` and restarts the stack. The server never needs the source code.
- The container listens on the loopback only, runs without root, with a read-only file system and a memory cap.
- Migrations run by themselves on the first request after a start.

## First install (once)

1. Create the folder and the settings, then fill `SITE_URL`:
   ```bash
   ssh <server> 'mkdir -p /opt/tallula && chmod 700 /opt/tallula'
   scp deploy/.env.example <server>:/opt/tallula/.env
   ```
2. Deploy with the story from your `private/` folder:
   ```bash
   DEPLOY_HOST=<server> scripts/deploy.sh --with-story
   ```
3. Put the web server in front. It must pass the host and **append** the caller's address, which the rate limits and the daily audience mark rely on. Apache:
   ```apache
   ProxyPreserveHost On
   RequestHeader set X-Forwarded-Proto "https"
   ProxyPass        / http://127.0.0.1:3400/
   ProxyPassReverse / http://127.0.0.1:3400/
   Header always set Strict-Transport-Security "max-age=31536000"
   ```
   Nginx: `proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto https;`
   Keep access logs short, or without addresses, to stay true to the privacy page.
4. Create the two accesses. Each command prints a link, valid 7 days and usable once, where the person picks their own password:
   ```bash
   dc exec web node scripts/invite.mjs "<name>"
   ```
5. In the admin, under *Réglages*, fill the hosting company and the public contact: the legal notice needs them. Then submit `/sitemap.xml` to the search engines.
6. Daily backup (30 kept, inside the volume; copy them elsewhere too):
   ```bash
   echo '30 3 * * * root cd /opt/tallula && docker compose -f docker-compose.prod.yml exec -T web node scripts/backup.mjs' > /etc/cron.d/tallula-backup
   ```

## Day to day

On the server, in `/opt/tallula`; `dc` stands for `docker compose -f docker-compose.prod.yml`.

| Task | Command |
|---|---|
| Deploy a version (from its tag) | `DEPLOY_HOST=<server> scripts/deploy.sh` |
| Status, logs | `dc ps`, `dc logs -f --tail 100 web` |
| Lost password | `dc exec web node scripts/invite.mjs "<same name>"` |
| Backup now | `dc exec web node scripts/backup.mjs` |
| Get a backup | `dc cp web:/data/backups/<file> .` |
| Restore | `dc stop web`, then `dc run --rm --no-deps web sh -c 'rm -f /data/site.db-*; cp /data/backups/<file> /data/site.db'`, then `dc start web` |

Rollback: deploy the older tag. Migrations are not undone: if the older version cannot read the newer database, restore the copy taken just before the deploy.
