#!/bin/bash
set -e
BASE="${BASE:-http://localhost:3100}"
TEST_OWNER_EMAIL="${TEST_OWNER_EMAIL:-owner@travelhub.local}"
: "${TEST_OWNER_PASSWORD:?Set TEST_OWNER_PASSWORD (wachtwoord van het testaccount)}"
cd /tmp
rm -f c.txt
CSRF=$(curl -s -c c.txt $BASE/api/auth/csrf | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
curl -s -b c.txt -c c.txt -o /dev/null -X POST $BASE/api/auth/callback/credentials \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "email=$TEST_OWNER_EMAIL" \
  --data-urlencode "password=$TEST_OWNER_PASSWORD" \
  --data-urlencode "callbackUrl=$BASE/admin"

MID=$(curl -s -b c.txt $BASE/api/trips/trip_china_2027/media | sed 's/.*"id":"\([^"]*\)".*/\1/')
echo "media=$MID"
echo "== patch published media (expect 202 revision) =="
RES=$(curl -s -b c.txt -X PATCH -H 'Content-Type: application/json' -d '{"title":"Nieuwe titel"}' $BASE/api/media/$MID)
echo "$RES" | head -c 200
echo
echo "== public title still old =="
curl -s $BASE/api/media/$MID | grep -o '"title":"[^"]*"' | head -2
RID=$(echo "$RES" | sed 's/.*"id":"\([^"]*\)".*/\1/')
echo "revision=$RID"
echo "== approve revision =="
curl -s -b c.txt -X POST -H 'Content-Type: application/json' -d '{"decision":"approve"}' $BASE/api/revisions/$RID | head -c 150
echo
echo "== public title now new =="
curl -s $BASE/api/media/$MID | grep -o '"title":"[^"]*"' | head -2
