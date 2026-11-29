-- Lollipops given to 寻寻 on her page (src/components/Lollipop.tsx): one
-- running count, shared by everyone. Nothing about who gave one is kept.
-- The Worker also makes this table itself the first time it's needed
-- (worker/api.ts, lollipopRoute), so a deploy works before this is applied.

CREATE TABLE IF NOT EXISTS gifts (
    id TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0
);
