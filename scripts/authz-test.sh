#!/bin/bash
set -e
BASE="${BASE:-http://localhost:3100}"
TEST_OWNER_EMAIL="${TEST_OWNER_EMAIL:-owner@travelhub.local}"
: "${TEST_OWNER_PASSWORD:?Set TEST_OWNER_PASSWORD (wachtwoord van het testaccount)}"
COMPOSE="${COMPOSE:-docker compose -f $HOME/travel-hub/docker-compose.yml}"
cd /tmp

# create a second user (plain USER) directly in DB
HASH=$($COMPOSE exec -T -e TEST_OWNER_PASSWORD="$TEST_OWNER_PASSWORD" app node -e 'const b=require("bcryptjs");console.log(b.hashSync(process.env.TEST_OWNER_PASSWORD,12))')
$COMPOSE exec -T db psql -U travelhub -d travelhub -c \
  "INSERT INTO \"User\" (id,email,name,\"passwordHash\",\"globalRole\",\"isActive\",\"createdAt\",\"updatedAt\") VALUES ('user2','user2@travelhub.local','Tweede Gebruiker','$HASH','USER',true,now(),now()) ON CONFLICT (email) DO NOTHING;" >/dev/null

rm -f c2.txt
CSRF=$(curl -s -c c2.txt $BASE/api/auth/csrf | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
curl -s -b c2.txt -c c2.txt -o /dev/null -X POST $BASE/api/auth/callback/credentials \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "email=user2@travelhub.local" \
  --data-urlencode "password=$TEST_OWNER_PASSWORD" \
  --data-urlencode "callbackUrl=$BASE/admin"

echo "user2 admin page: $(curl -s -b c2.txt -o /dev/null -w '%{http_code}' $BASE/admin)"
echo "user2 admin users api: $(curl -s -b c2.txt -o /dev/null -w '%{http_code}' $BASE/api/admin/users)"
echo "user2 create trip: $(curl -s -b c2.txt -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"title":"Hack","slug":"hack"}' $BASE/api/trips)"
echo "user2 patch trip: $(curl -s -b c2.txt -o /dev/null -w '%{http_code}' -X PATCH -H 'Content-Type: application/json' -d '{"title":"Hacked"}' $BASE/api/trips/trip_china_2027)"
echo "user2 upload to trip: $(curl -s -b c2.txt -o /dev/null -w '%{http_code}' -F 'files=@/tmp/test.png;type=image/png' $BASE/api/trips/trip_china_2027/media)"
echo "user2 trip detail api: $(curl -s -b c2.txt -o /dev/null -w '%{http_code}' $BASE/api/trips/trip_china_2027)"
echo "user2 create person: $(curl -s -b c2.txt -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"displayName":"X","slug":"x"}' $BASE/api/people)"
echo "user2 create invite: $(curl -s -b c2.txt -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"email":"a@b.c"}' $BASE/api/invites)"
echo "anon admin users api: $(curl -s -o /dev/null -w '%{http_code}' $BASE/api/admin/users)"
echo "anon patch trip: $(curl -s -o /dev/null -w '%{http_code}' -X PATCH -H 'Content-Type: application/json' -d '{"title":"Hacked"}' $BASE/api/trips/trip_china_2027)"
