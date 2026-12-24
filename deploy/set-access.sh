#!/usr/bin/env bash
# Sets the login and the password of one admin access, on the server. The password is typed without being shown,
# goes to the hash function through a pipe, and only its hash is kept, in .env.
#
# Usage: ./set-access.sh admin|author
set -euo pipefail
cd "$(dirname "$0")"
dc() { docker compose -f docker-compose.prod.yml "$@"; }
fail() { echo "$*" >&2; exit 1; }

case ${1:-} in
  admin) WHO=ADMIN OTHER=AUTHOR ;;
  author) WHO=AUTHOR OTHER=ADMIN ;;
  *) fail "Usage: $0 admin|author" ;;
esac
[[ -t 0 ]] || fail "Run this in a terminal (ssh -t): the password is typed by hand."
[[ -f .env ]] || fail "Missing .env"

read -rp "Login: " login
[[ -n $login && $login != *[\'\"\$\\]* ]] || fail "A login cannot be empty or hold a quote, a \$ or a backslash."
other=$(sed -n "s/^${OTHER}_LOGIN=//p" .env | tr -d "'")
[[ ${login,,} != "${other,,}" ]] || fail "The other access already uses this login."
read -rsp "Password (hidden, 10 characters or more): " password; echo
read -rsp "Same again: " again; echo
[[ $password == "$again" ]] || fail "The two do not match, nothing changed."

hash=$(printf '%s' "$password" | dc exec -T web node scripts/password.mjs)
unset password again
[[ $hash == scrypt:* ]] || fail "No hash came back, nothing changed."

umask 077
tmp=$(mktemp .env.XXXXXX)
trap 'rm -f "$tmp"' EXIT
grep -vE "^${WHO}_(LOGIN|PASSWORD)=" .env > "$tmp" || true
printf "%s_LOGIN='%s'\n%s_PASSWORD='%s'\n" "$WHO" "$login" "$WHO" "$hash" >> "$tmp"
mv "$tmp" .env
dc up -d --no-build --wait --wait-timeout 90 web
echo "Done: sign in at /admin with the login $login."
