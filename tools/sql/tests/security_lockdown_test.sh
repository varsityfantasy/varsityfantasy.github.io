#!/bin/bash
# Runs tests/checks.sql on the old rules, then on security_lockdown.sql, in a throwaway local Postgres. Touches nothing online.
# usage: tools/sql/tests/security_lockdown_test.sh <psql connection args...>   (an empty local database, superuser)
cd "$(dirname "$0")/.." || exit 1
q(){ psql "$@" -v ON_ERROR_STOP=0 -q; }
q "$@" -f tests/baseline.sql 2>&1 | grep ERROR
for f in admin_stay_unlocked admin_pin_login league_security_and_account_delete league_buyin_create_only league_buyin_accept league_commish_tools league_waivers mocks_policies ring_chaser_online push transfer_portal transfer_trades push_league push_more portal_listing_trades account_delete_everything safety security_lockdown_undo; do
  q "$@" -f $f.sql >/dev/null 2>/tmp/$$.e; sed "s/^/setup: /" /tmp/$$.e | grep ERROR; done
q "$@" -f tests/checks.sql > /tmp/before.txt 2>&1
q "$@" -f security_lockdown.sql 2>&1 | grep ERROR
q "$@" -f tests/checks.sql > /tmp/after.txt 2>&1
q "$@" -f security_lockdown.sql 2>&1 | grep ERROR   # safe to run twice
q "$@" -f security_lockdown_undo.sql 2>&1 | grep ERROR
q "$@" -f tests/checks.sql > /tmp/undone.txt 2>&1
diff <(grep '|' /tmp/before.txt) <(grep '|' /tmp/undone.txt) >/dev/null && echo "undo: same as before" || { echo "undo: DIFFERENT"; diff /tmp/before.txt /tmp/undone.txt; }
