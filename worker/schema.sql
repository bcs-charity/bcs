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

INSERT OR REPLACE INTO services VALUES
('bcs-dropin','BCS drop-in support','Bereavement Care and Support','Adults bereaved at any time','["talk","group"]','["en","gu","pa"]','All faiths and none','Free','No wait — just come','Step-free, hearing loop','Harrow',1.2,'12 Dec 2026','Listening support, not counselling or crisis care','Phone callback if travel is hard','assets/img/possible-group.webp'),
('bcs-callback','BCS phone callback','Bereavement Care and Support','Anyone who would rather talk by phone','["talk"]','["en","ro","gu","pa","ta"]','All faiths and none','Free','Aim: within 2 working days','Interpreter can be booked','By phone',0,'12 Dec 2026','Office hours Mon/Wed/Thu 9–3','Samaritans 116 123 any time','assets/img/live-get-help-woman.jpg'),
('children','Children & young people support','BCS with local partners','Bereaved children, via a parent, carer or school','["child"]','["en","gu","ta"]','All faiths and none','Free','Referral reply aim: 5 working days','School or home-area venues','Harrow & Hillingdon',2.4,'9 Dec 2026','Adult must refer; no child chat','Child Bereavement UK 0800 02 888 40','assets/img/possible-child.webp'),
('hospice','Hospice bereavement team','Local hospice partner (dummy)','Families known to the hospice','["talk","group"]','["en","pa"]','All faiths and none','Free','About 3 weeks','Step-free, parking','Hillingdon',4.8,'2 Dec 2026','Hospice families first','BCS drop-in meanwhile','assets/img/live-bridge-father-daughters.jpg'),
('faith','Faith & culture listening','Community partners (dummy)','People who want support within their faith or culture','["talk","faith"]','["gu","pa","ta","ro"]','Hindu, Sikh, Muslim, Christian, Jewish — opt-in','Free','Varies by community','Places of worship & community rooms','Harrow',1.9,'28 Nov 2026','Secular BCS support always equally available','BCS callback with interpreter','assets/img/live-woodland-woman-listening.jpg'),
('sudden','Sudden & traumatic death help','Specialist partner (dummy)','After sudden, violent or traumatic death','["talk","practical"]','["en"]','All faiths and none','Free','Triage within 1 working day','Phone/video first','London-wide',6,'5 Dec 2026','Not an emergency service — 999 if unsafe','Samaritans 116 123','assets/img/original-hands-heart.jpg'),
('practical','Practical help after a death','BCS volunteers (dummy)','Paperwork, benefits, Tell Us Once, probate signposting','["practical"]','["en","ro","gu"]','All faiths and none','Free','Checklist now; help within a week','Large print & Easy Read','Phone / Harrow office',1.2,'15 Dec 2026','Signposting, not legal or financial advice','Citizens Advice','assets/img/live-volunteers-collecting.jpg'),
('young','Young widowed peer group','Partner group (dummy)','Widowed people under 51','["group","talk"]','["en"]','All faiths and none','Free','Next group in 9 days','Evening, step-free café venue','Harrow',2.1,'18 Dec 2026','Peer support, trained host','BCS drop-in','assets/img/donate-mother-daughter-tree.jpg');

INSERT OR REPLACE INTO groups VALUES
('g1','Harrow drop-in — Tuesday morning','Tue 6 Jan, 10:30am',12,'The Lodge, Harrow',1.2,'["en","gu"]',6,14,'Trained BCS volunteers','Step-free, hearing loop, parking nearby','Open listening — come as you are','assets/img/possible-group.webp'),
('g2','Hillingdon evening group','Thu 8 Jan, 7:00pm',14,'Community room, Hayes (dummy)',4.6,'["en","pa"]',0,12,'Trained BCS volunteers','Step-free','Sleep, evenings and the quiet house','assets/img/live-woodland-woman-listening.jpg'),
('g3','Gujarati-speaking women''s group','Wed 14 Jan, 11:00am',20,'Harrow (dummy venue)',1.8,'["gu","en"]',4,10,'Community host + BCS volunteer','Step-free, women-only space','Family expectations and grief','assets/img/live-get-help-woman.jpg'),
('g4','Online café — camera optional','Mon 5 Jan, 8:00pm',11,'Online (link after booking)',0,'["en"]',8,10,'Trained host, ground rules','Just listen if you prefer','Getting through January','assets/img/live-media-generation-candle-in-window-christmas-0.webp'),
('g5','Parents bereaved of a child','Sat 17 Jan, 10:00am',23,'Harrow (dummy venue)',2.2,'["en","ta"]',3,8,'Specialist facilitator','Step-free, quiet room','Anniversaries and other people''s children','assets/img/live-bridge-father-daughters.jpg');

CREATE TABLE IF NOT EXISTS luna_usage (
  day TEXT PRIMARY KEY, calls INTEGER DEFAULT 0, tokens INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS luna_log (
  id TEXT PRIMARY KEY, task TEXT, model TEXT, tokens INTEGER,
  latency_ms INTEGER, created_at TEXT
);
