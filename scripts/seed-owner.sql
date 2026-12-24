INSERT INTO "User" (id, email, name, "passwordHash", "globalRole", "isActive", "createdAt", "updatedAt")
VALUES ('owner1', 'owner@travelhub.local', 'Hub Owner', '$2b$12$lh00u69MsSkiivBtr7jbMeSp0m.DtZ8x1s9huEoaorALXBcQJQPpK', 'HUB_OWNER', true, now(), now())
ON CONFLICT (email) DO NOTHING;

INSERT INTO "Trip" (id, slug, title, summary, description, "startDate", "endDate", timezone, countries, cities, "isPublic", "isArchived", "requireApproval", "createdAt", "updatedAt")
VALUES ('trip_china_2027', 'china-2027', 'VIVES China Tech Trip 2027',
  'Bedrijfsbezoeken, steden en cultuur in China met VIVES.',
  'De VIVES China Tech Trip 2027 brengt studenten en docenten naar China voor bedrijfsbezoeken, technologie en cultuur.',
  '2027-03-01', '2027-03-14', 'Asia/Shanghai', ARRAY['China'], ARRAY['Shenzhen','Xi''an','Beijing'], false, false, true, now(), now())
ON CONFLICT (slug) DO NOTHING;

INSERT INTO "TripMember" (id, "tripId", "userId", role, "createdAt")
VALUES ('tm_owner_china', 'trip_china_2027', 'owner1', 'TRIP_OWNER', now())
ON CONFLICT DO NOTHING;
