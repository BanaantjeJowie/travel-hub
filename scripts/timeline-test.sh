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

echo "== create event =="
EV=$(curl -s -b c.txt -X POST -H 'Content-Type: application/json' \
  -d '{"title":"Aankomst in Shenzhen","body":"Eerste indruk van de stad.","occurredAt":"2027-03-01T10:00"}' \
  $BASE/api/trips/trip_china_2027/events)
echo "$EV" | head -c 250
EID=$(echo "$EV" | sed 's/.*"id":"\([^"]*\)".*/\1/')
echo
echo "event=$EID"

echo "== upload media to event =="
curl -s -b c.txt -F "files=@/tmp/test.png;type=image/png" $BASE/api/events/$EID/media | head -c 200
echo

echo "== public page (trip is public) =="
curl -s -o /dev/null -w 'detail:%{http_code}\n' $BASE/travels/china-2027
curl -s $BASE/travels/china-2027 | grep -o 'Aankomst in Shenzhen' | head -1
curl -s $BASE/travels/china-2027 | grep -o 'api/media/[^"]*' | head -2
