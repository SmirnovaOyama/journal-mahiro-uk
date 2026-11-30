-- One lollipop a day for each giver (worker/api.ts, lollipopRoute): the day
-- (Singapore time) and who gave, as an account id or a hash of the
-- connection salted with the day. Rows older than yesterday are cleared as
-- new ones come. The count itself started again from 0 on 2026-11-30 in a
-- new row of gifts, 'xunxun:2'. The Worker makes this table itself too.

CREATE TABLE IF NOT EXISTS gift_days (
    day TEXT NOT NULL,
    giver TEXT NOT NULL,
    PRIMARY KEY (day, giver)
);
