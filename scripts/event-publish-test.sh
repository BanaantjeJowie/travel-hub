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

EID=$(curl -s -b c.txt $BASE/api/trips/trip_china_2027/events | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "event=$EID"
echo "== submit =="
curl -s -b c.txt -X POST $BASE/api/events/$EID/submit | head -c 120
echo
echo "== approve =="
curl -s -b c.txt -X POST -H 'Content-Type: application/json' -d '{"decision":"approve"}' $BASE/api/events/$EID/review | head -c 120
echo
echo "== public page shows event =="
curl -s $BASE/travels/china-2027 | grep -o 'Aankomst in Shenzhen' | head -1
curl -s $BASE/travels/china-2027 | grep -o 'api/media/[^"]*' | head -2
