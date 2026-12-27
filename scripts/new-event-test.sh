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

echo "== create event with locationName =="
EV=$(curl -s -b c.txt -X POST -H 'Content-Type: application/json' \
  -d '{"title":"Bezoek aan Tencent","body":"Rondleiding door het hoofdkantoor.","locationName":"Shenzhen","occurredAt":"2027-03-02T14:00"}' \
  $BASE/api/trips/trip_china_2027/events)
echo "$EV" | head -c 300
EID=$(echo "$EV" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo
echo "event=$EID"

echo "== upload media =="
curl -s -b c.txt -F "files=@/tmp/test.png;type=image/png" $BASE/api/events/$EID/media | head -c 150
echo

echo "== submit + approve =="
curl -s -b c.txt -X POST $BASE/api/events/$EID/submit >/dev/null
curl -s -b c.txt -X POST -H 'Content-Type: application/json' -d '{"decision":"approve"}' $BASE/api/events/$EID/review >/dev/null

echo "== public page =="
curl -s $BASE/travels/china-2027 | grep -o 'Bezoek aan Tencent' | head -1
curl -s $BASE/travels/china-2027 | grep -o 'Shenzhen' | head -1
curl -s $BASE/travels/china-2027 | grep -c 'api/media'
