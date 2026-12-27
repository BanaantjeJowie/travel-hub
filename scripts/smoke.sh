#!/bin/bash
set -e
BASE="${BASE:-http://localhost:3100}"
TEST_OWNER_EMAIL="${TEST_OWNER_EMAIL:-owner@travelhub.local}"
: "${TEST_OWNER_PASSWORD:?Set TEST_OWNER_PASSWORD (wachtwoord van het testaccount)}"
cd /tmp
rm -f c.txt
CSRF=$(curl -s -c c.txt $BASE/api/auth/csrf | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
echo "csrf=$CSRF"
curl -s -b c.txt -c c.txt -o /dev/null -w 'login:%{http_code}\n' -X POST $BASE/api/auth/callback/credentials \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "email=$TEST_OWNER_EMAIL" \
  --data-urlencode "password=$TEST_OWNER_PASSWORD" \
  --data-urlencode "callbackUrl=$BASE/admin"
curl -s -b c.txt -o /dev/null -w 'admin:%{http_code}\n' $BASE/admin
echo "trips:"
curl -s -b c.txt $BASE/api/trips | head -c 400
echo
echo "unauth trips:"
curl -s $BASE/api/trips | head -c 200
echo
echo "unauth admin api:"
curl -s -o /dev/null -w '%{http_code}\n' $BASE/api/admin/users
