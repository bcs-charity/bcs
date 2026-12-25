-- BCS Possible 2 schema. Public BCS information checked 23 Dec 2026; submissions dummy, no personal-data columns.
-- BCS Possible 2 dummy schema. No personal-data columns anywhere.
CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY, name TEXT, org TEXT, who TEXT, need TEXT, lang TEXT,
  faith TEXT, cost TEXT, wait TEXT, access TEXT, where_ TEXT, dist REAL,
  checked TEXT, boundary TEXT, alt TEXT, img TEXT
);
CREATE TABLE IF NOT EXISTS groups (
  id TEXT PRIMARY KEY, name TEXT, when_ TEXT, days INTEGER, venue TEXT,
  dist REAL, lang TEXT, places INTEGER, cap INTEGER, host TEXT, access TEXT,
  topic TEXT, img TEXT
);
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY, group_id TEXT, service_id TEXT, kind TEXT, when_pref TEXT,
  status TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS ask_threads (
  id TEXT PRIMARY KEY, reply_by TEXT, chars INTEGER, lang TEXT,
  status TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS referrals (
  id TEXT PRIMARY KEY, route TEXT, lang TEXT, status TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY, date TEXT, lang TEXT, status TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS propositions (
  id TEXT PRIMARY KEY, source TEXT, chars INTEGER, status TEXT, created_at TEXT
);

DELETE FROM services;
DELETE FROM groups;
INSERT INTO services VALUES
('visiting','One-to-one bereavement visiting','Bereavement Care and Support','Adults in Harrow, Hillingdon and nearby, whenever the death happened','["talk"]','["en"]','All faiths and none','Free','Call in office hours; assessment, then a trained visitor is assigned','Home, The Lodge, another agreed venue, phone or video','Harrow & Hillingdon',0,'23 Dec 2026','Listening support, not counselling or crisis care; home visits depend on location and volunteer availability','Drop-in group, or Samaritans 116 123 any time','group'),
('dropins','Drop-in support groups','Bereavement Care and Support','Bereaved adults who want to meet others who understand','["group","talk"]','["en"]','All faiths and none — several groups meet in churches, support is not religious unless you want it','Free','Just turn up — no booking needed','Six venues across Harrow, Hillingdon, Mill Hill, Northwood, Ickenham, Uxbridge and Wealdstone','6 venues · 8 sessions',0,'23 Dec 2026','Private chat with a bereavement visitor available at groups; check bank-holiday closures','One-to-one visiting if a group feels too much','group'),
('children','Children''s Visiting Group','Bereavement Care and Support','Children and young people after the death of a family member, friend or teacher — via a parent, carer or school','["child"]','["en"]','All faiths and none','Free','Referral assessed by the office; Ferah Ud-Din is first contact for referrals','Home or school, online or face to face; play, art and storytelling for younger children','Harrow & Hillingdon',0,'23 Dec 2026','Parental consent; school visits with headteacher permission; children''s visitors have extra training and enhanced DBS','Child Bereavement UK 0800 02 888 40','children'),
('remembered','Remembered podcasts — faith, culture and grief','BCS with the Faith and Belief Forum','Anyone exploring how faith and culture shape grief','["faith","talk"]','["en"]','Jewish, Sikh, Mauritian, Chinese, Muslim, Caribbean, Somali and other voices — opt-in listening','Free','Listen any time — 12 conversations, 14–31 minutes','Online audio; explanations document for episodes 1–12','Online',0,'23 Dec 2026','Conversations, not advice for your situation','Ask BCS about faith-matched local support','listening'),
('training','Initial Bereavement Training','Bereavement Care and Support','People supporting bereaved adults or children in their community or workplace','["practical"]','["en"]','All faiths and none','£100 · £65 members (12 & 19 Jan 2027)','Tue 12 and 19 Jan 2027, 10am–3.30pm, The Lodge — places limited','Sponsorship by a professional group or individual required','The Lodge, 64 Pinner Rd, Harrow HA1 4HZ',0,'23 Dec 2026','Not accepted within two years of a close bereavement; training does not guarantee acceptance as a visitor','Children & Grief one-day course £90 — ask office for dates','visitor'),
('lastwishes','My Last Wishes — advance personal information','Bereavement Care and Support','Anyone wanting to record wishes and ease death admin for family','["practical"]','["en"]','All faiths and none','Free download','Download any time','Document to complete and keep safely; tell family where it is','Online / office',0,'23 Dec 2026','Not a will and not legal advice','Office can talk it through Mon/Wed/Thu 9–3','visitor'),
('cruse','Cruse Bereavement Support','Cruse — national partner signpost','Adults needing national helpline or online support','["talk"]','["en"]','All faiths and none','Free','Check Cruse for current helpline hours','Phone and online','National',0,'23 Dec 2026','National service, not BCS','BCS local visiting and drop-ins','listening'),
('cbuk','Child Bereavement UK','Child Bereavement UK — national partner signpost','Parents, carers, children, young people and schools','["child"]','["en"]','All faiths and none','Free helpline','Mon–Fri 8am–8pm, excluding bank holidays','Phone, online, schools guide and age-banded books','National',0,'23 Dec 2026','National service, not BCS','BCS Children''s Visiting Group locally','children'),
('way','WAY — Widowed and Young','WAY — partner signpost','People widowed before their 51st birthday','["group","talk"]','["en"]','All faiths and none','See WAY for membership','Office Mon–Fri 9.30am–5pm','Peer community, online and local groups','National',0,'23 Dec 2026','Peer support; membership organisation','BCS drop-ins — no age limit','group'),
('crisis','Samaritans, Shout and Childline','24-hour crisis signposts','Anyone who needs help right now','["talk","child"]','["en"]','All faiths and none','Free','24 hours, every day','Samaritans 116 123 · text SHOUT to 85258 · Childline 0800 1111','Phone / text',0,'23 Dec 2026','BCS is not a crisis service — call 999 in immediate danger','BCS office next open day','listening');

INSERT INTO groups VALUES
('g1','Uxbridge Footprints drop-in','Every Monday 10.30–11.30am · next Mon 4 Jan',10,'St Margaret''s Church, Windsor Street, Uxbridge UB8 1AB',0,'["en"]',NULL,NULL,'Trained BCS volunteers — private chat available','Just turn up, no booking · 01895 258766','Informal support group — join the conversation or just listen','group'),
('g2','Hillingdon Dovetail drop-in','1st Monday 10.00–11.30am · next Mon 4 Jan',10,'Hillingdon Park Baptist Church, 25 Hercies Road, Hillingdon UB10 9LS',0,'["en"]',NULL,NULL,'Dovetail Bereavement Care with BCS','Just turn up, no booking · 07503 772428','Friendly monthly drop-in','group'),
('g3','Wealdstone drop-in','Every Thursday 10.30am–12 noon · next Thu 7 Jan',13,'Holy Trinity Church, High Street, Wealdstone HA3 5QX',0,'["en"]',NULL,NULL,'Trained BCS volunteers — private chat available','Just turn up, no booking · 020 8863 6131','Weekly group — “such wonderful love and caring” (BCS testimonial)','group'),
('g4','Mill Hill evening drop-in','2nd Monday 6.30–8.00pm · next Mon 11 Jan',17,'Hartley Hall (Green Room), Flower Lane, Mill Hill NW7 2JA',0,'["en"]',NULL,NULL,'Edgware & Mill Hill Bereavement Support Group','Just turn up, no booking · 07773 618712','Evening group for people who cannot come in the day','group'),
('g5','Ickenham drop-in','3rd Monday 2.00–3.30pm · next Mon 18 Jan',24,'St Giles Church Hall, 1 High Road, Ickenham UB10 8LE',0,'["en"]',NULL,NULL,'Ickenham Churches'' Bereavement Support Group','Just turn up, no booking · 01895 622971','Monthly afternoon group','group'),
('g6','Northwood drop-in','3rd Tuesday 10.00am–12 noon · next Tue 19 Jan',25,'Holy Trinity Church Hall, Gateway Close, off Rickmansworth Road, Northwood HA6 2RP',0,'["en"]',NULL,NULL,'Holy Trinity Northwood bereavement team','Just turn up, no booking · 01923 822990','Monthly group; Bereavement Journey course also runs here — ask for dates','group'),
('g7','Mill Hill afternoon drop-in','Last Friday 1.30–3.00pm · next Fri 29 Jan',35,'Hartley Hall (Green Room), Flower Lane, Mill Hill NW7 2JA',0,'["en"]',NULL,NULL,'Edgware & Mill Hill Bereavement Support Group','Just turn up, no booking · 07773 618712','Monthly afternoon group','group'),
('g8','Mill Hill Men''s Group','Last Friday 3.30–5.00pm · next Fri 29 Jan',35,'Hartley Hall (Green Room), Flower Lane, Mill Hill NW7 2JA',0,'["en"]',NULL,NULL,'Trained BCS volunteers','Just turn up, no booking · 07773 618712','Men-only space to talk, or just listen','group');

CREATE TABLE IF NOT EXISTS luna_usage (
  day TEXT PRIMARY KEY, calls INTEGER DEFAULT 0, tokens INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS luna_log (
  id TEXT PRIMARY KEY, task TEXT, model TEXT, tokens INTEGER,
  latency_ms INTEGER, created_at TEXT
);

CREATE TABLE IF NOT EXISTS cms_events (id TEXT PRIMARY KEY, action TEXT, collection TEXT, role TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS test_feedback (id TEXT PRIMARY KEY, task TEXT, rating TEXT, created_at TEXT);
