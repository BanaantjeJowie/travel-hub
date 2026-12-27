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

# create a small test image
python3 - <<'PY'
import struct, zlib
def png(w,h):
    raw=b''.join(b'\x00'+bytes([200,80,40])*w for _ in range(h))
    def chunk(t,d):
        c=t+d
        return struct.pack('>I',len(d))+c+struct.pack('>I',zlib.crc32(c)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b'')
open('/tmp/test.png','wb').write(png(64,48))
PY

echo "== upload =="
UP=$(curl -s -b c.txt -F "files=@/tmp/test.png;type=image/png" $BASE/api/trips/trip_china_2027/media)
echo "$UP" | head -c 300
MID=$(echo "$UP" | sed 's/.*"id":"\([^"]*\)".*/\1/')
echo
echo "media id=$MID"

echo "== public file before publish (expect 404) =="
curl -s -o /dev/null -w '%{http_code}\n' $BASE/api/media/$MID/file?v=thumb

echo "== submit =="
curl -s -b c.txt -X POST $BASE/api/media/$MID/submit | head -c 200
echo

echo "== approve =="
curl -s -b c.txt -X POST -H 'Content-Type: application/json' -d '{"decision":"approve"}' $BASE/api/media/$MID/review | head -c 200
echo

echo "== public file after publish (expect 200) =="
curl -s -o /dev/null -w '%{http_code}\n' $BASE/api/media/$MID/file?v=thumb

echo "== make trip public =="
curl -s -b c.txt -X PATCH -H 'Content-Type: application/json' -d '{"isPublic":true}' $BASE/api/trips/trip_china_2027 | head -c 120
echo

echo "== public gallery page =="
curl -s -o /dev/null -w '%{http_code}\n' $BASE/travels/china-2027/gallery
curl -s $BASE/travels/china-2027/gallery | grep -o 'api/media/[^"]*' | head -3
