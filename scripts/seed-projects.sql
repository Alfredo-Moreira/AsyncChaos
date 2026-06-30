-- ============================================================================
-- seed-projects.sql
--
-- Seeds the Home Assistant projects from PROJECTS.md into the database,
-- owned by a user you create separately.
--
-- HOW TO USE
--   1. Create your user first (app sign-up, or db:seed) and grab its `id`
--      from the "User" table (Prisma cuid, looks like "clx...").
--   2. Put that id in the single SET line below (line ~30).
--   3. Run the WHOLE file at once in your SQL tool (psql, DBeaver, TablePlus,
--      pgAdmin, Prisma Studio, Supabase/Neon SQL editor, …). Do not run the
--      statements one-by-one — they share one session variable.
--
-- This file is PURE SQL — no psql-only `\set` / `:'var'` syntax — so it runs
-- in any client that talks to Postgres.
--
-- NOTES
--   * Safe to re-run: each project is only inserted if a project with the same
--     name doesn't already exist for that owner (no duplicates).
--   * Wrapped in a transaction — any error rolls the whole thing back.
--   * Tasks are assigned to the owner. To leave them unassigned, delete the
--     `current_setting('app.owner_id')` value in each Task insert's assigneeId
--     column (replace with NULL).
-- ============================================================================

-- ┌──────────────────────────────────────────────────────────────────────────┐
-- │  SET THE OWNER ID HERE (the only thing you need to edit)                   │
-- └──────────────────────────────────────────────────────────────────────────┘
SET app.owner_id = 'cmpjbzxsg000001nwqmkjca91';

BEGIN;

-- ── Guard: make sure the owner user actually exists ─────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "User" WHERE id = current_setting('app.owner_id')) THEN
    RAISE EXCEPTION
      'No "User" row found with id = %. Create the user first, then fix the SET line at the top.',
      current_setting('app.owner_id');
  END IF;
END $$;

-- Each block inserts the Project (if missing), the OWNER ProjectMember row,
-- and the project's tasks in one statement via CTEs.

-- ─── 1. Dashboard Redesign (active) ─────────────────────────────────────────
WITH new_project AS (
  INSERT INTO "Project" (id, name, description, "ownerId", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         'Dashboard Redesign',
         'Build purpose-fit Home Assistant dashboards for three distinct use cases: main web, kiosk, and mobile.',
         current_setting('app.owner_id'), now(), now()
  WHERE NOT EXISTS (
    SELECT 1 FROM "Project" WHERE name = 'Dashboard Redesign' AND "ownerId" = current_setting('app.owner_id')
  )
  RETURNING id
),
member AS (
  INSERT INTO "ProjectMember" ("projectId", "userId", role, "joinedAt")
  SELECT id, current_setting('app.owner_id'), 'OWNER'::"ProjectRole", now() FROM new_project
)
INSERT INTO "Task" (id, title, status, priority, "sortOrder", "projectId", "assigneeId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, t.title, 'TODO'::"TaskStatus", 'MEDIUM'::"Priority",
       t.ord, np.id, current_setting('app.owner_id'), now(), now()
FROM new_project np
CROSS JOIN (VALUES
  (1, 'Define card layout per dashboard'),
  (2, 'Decide on dwains_dashboard vs. manual Lovelace YAML'),
  (3, 'Set up kiosk mode (browser_mod or kiosk-mode custom card)'),
  (4, 'Test mobile layout on Alfredo''s phone')
) AS t(ord, title);

-- ─── 2. NVR Setup (active) ──────────────────────────────────────────────────
WITH new_project AS (
  INSERT INTO "Project" (id, name, description, "ownerId", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         'NVR Setup',
         'Self-hosted network video recorder using Ring cameras and the Ugreen NAS, with 30-day rolling retention.',
         current_setting('app.owner_id'), now(), now()
  WHERE NOT EXISTS (
    SELECT 1 FROM "Project" WHERE name = 'NVR Setup' AND "ownerId" = current_setting('app.owner_id')
  )
  RETURNING id
),
member AS (
  INSERT INTO "ProjectMember" ("projectId", "userId", role, "joinedAt")
  SELECT id, current_setting('app.owner_id'), 'OWNER'::"ProjectRole", now() FROM new_project
)
INSERT INTO "Task" (id, title, status, priority, "sortOrder", "projectId", "assigneeId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, t.title, 'TODO'::"TaskStatus", 'MEDIUM'::"Priority",
       t.ord, np.id, current_setting('app.owner_id'), now(), now()
FROM new_project np
CROSS JOIN (VALUES
  (1, 'Determine if Ring cameras can be accessed via RTSP'),
  (2, 'Install Frigate as a Docker container on Ugreen NAS'),
  (3, 'Configure Frigate with Ring camera streams'),
  (4, 'Set retention policy to 30 days with automatic recycling'),
  (5, 'Integrate Frigate into Home Assistant via the Frigate HACS integration'),
  (6, 'Surface camera feeds and motion events on the Kiosk/Main dashboards'),
  (7, '(Optional) Enable hardware-accelerated video decoding on Ugreen NAS')
) AS t(ord, title);

-- ─── 3. Local LLM + HA AI Assistant (active) ────────────────────────────────
WITH new_project AS (
  INSERT INTO "Project" (id, name, description, "ownerId", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         'Local LLM + HA AI Assistant',
         'Run open-source LLMs locally on the Ugreen NAS via Docker and connect them to Home Assistant as a fully local conversational AI assistant.',
         current_setting('app.owner_id'), now(), now()
  WHERE NOT EXISTS (
    SELECT 1 FROM "Project" WHERE name = 'Local LLM + HA AI Assistant' AND "ownerId" = current_setting('app.owner_id')
  )
  RETURNING id
),
member AS (
  INSERT INTO "ProjectMember" ("projectId", "userId", role, "joinedAt")
  SELECT id, current_setting('app.owner_id'), 'OWNER'::"ProjectRole", now() FROM new_project
)
INSERT INTO "Task" (id, title, status, priority, "sortOrder", "projectId", "assigneeId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, t.title, 'TODO'::"TaskStatus", 'MEDIUM'::"Priority",
       t.ord, np.id, current_setting('app.owner_id'), now(), now()
FROM new_project np
CROSS JOIN (VALUES
  (1, 'Deploy Ollama Docker container on Ugreen NAS'),
  (2, 'Pull a model suitable for the NAS hardware (start small: Phi-3 Mini or Mistral 7B)'),
  (3, 'Expose Ollama API on the local network (bind to LAN IP)'),
  (4, 'Configure the OpenAI Conversation integration pointed at the local Ollama endpoint'),
  (5, 'Test basic voice/text commands through the HA conversation panel'),
  (6, '(Optional) Install extended_openai_conversation for tool-use and entity control'),
  (7, '(Optional) Add Open WebUI Docker container for a ChatGPT-style interface')
) AS t(ord, title);

-- ─── 4. His & Hers Bedtime Button Automations (COMPLETED) ───────────────────
WITH new_project AS (
  INSERT INTO "Project" (id, name, description, "ownerId", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         'His & Hers Bedtime Button Automations',
         'COMPLETED — One-press bedtime routines per person using programmable nightstand buttons, without disturbing the other side.',
         current_setting('app.owner_id'), now(), now()
  WHERE NOT EXISTS (
    SELECT 1 FROM "Project" WHERE name = 'His & Hers Bedtime Button Automations' AND "ownerId" = current_setting('app.owner_id')
  )
  RETURNING id
),
member AS (
  INSERT INTO "ProjectMember" ("projectId", "userId", role, "joinedAt")
  SELECT id, current_setting('app.owner_id'), 'OWNER'::"ProjectRole", now() FROM new_project
)
INSERT INTO "Task" (id, title, status, priority, "sortOrder", "projectId", "assigneeId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, t.title, 'DONE'::"TaskStatus", 'MEDIUM'::"Priority",
       t.ord, np.id, current_setting('app.owner_id'), now(), now()
FROM new_project np
CROSS JOIN (VALUES
  (1,  'His: identify which button/device is assigned to his side'),
  (2,  'His: turn off bedside lamp and other lights on his side'),
  (3,  'His: lock front door (if not already locked)'),
  (4,  'His: set thermostat to sleep temperature'),
  (5,  'His: turn off any TVs or switches still on'),
  (6,  'His: (optional) trigger Do Not Disturb on his phone'),
  (7,  'Hers: identify which button/device is assigned to her side'),
  (8,  'Hers: turn off bedside lamp and other lights on her side'),
  (9,  'Hers: apply same lock/climate actions (idempotent)'),
  (10, 'Hers: (optional) trigger Do Not Disturb on her phone'),
  (11, 'Shared: identify and pair the two programmable buttons in HA'),
  (12, 'Shared: confirm entity IDs for all lights, locks, and climate devices'),
  (13, 'Shared: create two automations in automations.yaml (one per button)'),
  (14, 'Shared: test each routine independently for cross-side interference'),
  (15, 'Shared: (optional) add a confirmation light flash on press')
) AS t(ord, title);

-- ─── 5. Ring Security System Integration (active) ───────────────────────────
WITH new_project AS (
  INSERT INTO "Project" (id, name, description, "ownerId", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         'Ring Security System Integration',
         'Bring the Ring alarm, contact/motion sensors, and keypads fully into Home Assistant for arm/disarm, breach alerts, and a unified security dashboard.',
         current_setting('app.owner_id'), now(), now()
  WHERE NOT EXISTS (
    SELECT 1 FROM "Project" WHERE name = 'Ring Security System Integration' AND "ownerId" = current_setting('app.owner_id')
  )
  RETURNING id
),
member AS (
  INSERT INTO "ProjectMember" ("projectId", "userId", role, "joinedAt")
  SELECT id, current_setting('app.owner_id'), 'OWNER'::"ProjectRole", now() FROM new_project
)
INSERT INTO "Task" (id, title, status, priority, "sortOrder", "projectId", "assigneeId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, t.title, 'TODO'::"TaskStatus", 'MEDIUM'::"Priority",
       t.ord, np.id, current_setting('app.owner_id'), now(), now()
FROM new_project np
CROSS JOIN (VALUES
  (1,  'Phase 1: confirm all Ring sensors appear as entities in HA'),
  (2,  'Phase 1: map each sensor entity to its physical location'),
  (3,  'Phase 1: confirm the alarm control panel entity is present and controllable'),
  (4,  'Phase 2: Away mode — arm Ring to Away when all phones leave the home zone'),
  (5,  'Phase 2: Home mode — arm Ring to Home at a set time or via bedtime button'),
  (6,  'Phase 2: disarm on arrival when a family member enters the home zone'),
  (7,  'Phase 2: ensure HA reflects keypad-driven state changes'),
  (8,  'Phase 3: intrusion alert — push notification with which sensor fired'),
  (9,  'Phase 3: notify if a door/window stays open while armed'),
  (10, 'Phase 3: notify on interior motion while in Away mode'),
  (11, 'Phase 3: siren control from the HA dashboard'),
  (12, 'Phase 4: add alarm control panel card to Main and Kiosk dashboards'),
  (13, 'Phase 4: add sensor grid with open/closed/motion status'),
  (14, 'Phase 4: color-code secured vs. open/triggered'),
  (15, 'Phase 5: handle guest arrival temporary disarm'),
  (16, 'Phase 5: suppress false-positive alerts (pets / zone filtering)'),
  (17, 'Phase 5: test arm/disarm round-trip HA to Ring to HA'),
  (18, 'Phase 5: ensure Ring professional monitoring still works independently')
) AS t(ord, title);

-- ─── 6. Govee to MQTT Bridge (COMPLETED) ────────────────────────────────────
WITH new_project AS (
  INSERT INTO "Project" (id, name, description, "ownerId", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         'Govee to MQTT Bridge',
         'COMPLETED — Local control of Govee lights/sensors via govee2mqtt instead of the cloud component.',
         current_setting('app.owner_id'), now(), now()
  WHERE NOT EXISTS (
    SELECT 1 FROM "Project" WHERE name = 'Govee to MQTT Bridge' AND "ownerId" = current_setting('app.owner_id')
  )
  RETURNING id
),
member AS (
  INSERT INTO "ProjectMember" ("projectId", "userId", role, "joinedAt")
  SELECT id, current_setting('app.owner_id'), 'OWNER'::"ProjectRole", now() FROM new_project
)
INSERT INTO "Task" (id, title, status, priority, "sortOrder", "projectId", "assigneeId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, t.title, 'DONE'::"TaskStatus", 'MEDIUM'::"Priority",
       t.ord, np.id, current_setting('app.owner_id'), now(), now()
FROM new_project np
CROSS JOIN (VALUES
  (1,  'Install Mosquitto broker from the HA Add-on Store'),
  (2,  'Create an MQTT user for govee2mqtt to authenticate with'),
  (3,  'Confirm the broker is reachable from the Ugreen NAS'),
  (4,  'Run govee2mqtt as a Docker container on the Ugreen NAS (network_mode: host)'),
  (5,  'Verify the container starts and discovers devices'),
  (6,  'Check MQTT topics being published'),
  (7,  'Enable the HA MQTT integration'),
  (8,  'Confirm Govee devices appear as auto-discovered entities'),
  (9,  'Map new MQTT entity IDs to the previous govee component IDs'),
  (10, 'Update automations referencing old Govee entity IDs'),
  (11, 'Update dashboard cards referencing old Govee entities'),
  (12, 'Disable/uninstall the old govee HACS custom component'),
  (13, 'Test lights: on/off, brightness, color temp, RGB color')
) AS t(ord, title);

-- ─── 7. Home Assistant Backup to Ugreen NAS (COMPLETED) ─────────────────────
WITH new_project AS (
  INSERT INTO "Project" (id, name, description, "ownerId", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         'Home Assistant Backup to Ugreen NAS',
         'COMPLETED — Automated daily full HA backups (config, database, add-ons) stored on the Ugreen NAS via HA''s native network-storage backups.',
         current_setting('app.owner_id'), now(), now()
  WHERE NOT EXISTS (
    SELECT 1 FROM "Project" WHERE name = 'Home Assistant Backup to Ugreen NAS' AND "ownerId" = current_setting('app.owner_id')
  )
  RETURNING id
),
member AS (
  INSERT INTO "ProjectMember" ("projectId", "userId", role, "joinedAt")
  SELECT id, current_setting('app.owner_id'), 'OWNER'::"ProjectRole", now() FROM new_project
)
INSERT INTO "Task" (id, title, status, priority, "sortOrder", "projectId", "assigneeId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, t.title, 'DONE'::"TaskStatus", 'MEDIUM'::"Priority",
       t.ord, np.id, current_setting('app.owner_id'), now(), now()
FROM new_project np
CROSS JOIN (VALUES
  (1, 'Create ha_backups shared folder on the Ugreen NAS'),
  (2, 'Mount via Add network storage (SMB, homeassistant user)'),
  (3, 'Enable the network drive as a backup location in HA'),
  (4, 'Confirm HA writes scheduled backups to the NAS automatically')
) AS t(ord, title);

-- ─── 8. Grafana + InfluxDB Metrics (active) ─────────────────────────────────
WITH new_project AS (
  INSERT INTO "Project" (id, name, description, "ownerId", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         'Grafana + InfluxDB Metrics',
         'Pipe Home Assistant sensor data into InfluxDB for long-term time-series storage and build Grafana dashboards to visualize trends.',
         current_setting('app.owner_id'), now(), now()
  WHERE NOT EXISTS (
    SELECT 1 FROM "Project" WHERE name = 'Grafana + InfluxDB Metrics' AND "ownerId" = current_setting('app.owner_id')
  )
  RETURNING id
),
member AS (
  INSERT INTO "ProjectMember" ("projectId", "userId", role, "joinedAt")
  SELECT id, current_setting('app.owner_id'), 'OWNER'::"ProjectRole", now() FROM new_project
)
INSERT INTO "Task" (id, title, status, priority, "sortOrder", "projectId", "assigneeId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, t.title, 'TODO'::"TaskStatus", 'MEDIUM'::"Priority",
       t.ord, np.id, current_setting('app.owner_id'), now(), now()
FROM new_project np
CROSS JOIN (VALUES
  (1,  'Phase 1: run InfluxDB 2.x as a Docker container on Ugreen NAS'),
  (2,  'Phase 1: complete the InfluxDB setup wizard (org, bucket, admin user)'),
  (3,  'Phase 1: generate an API token with write access to the homeassistant bucket'),
  (4,  'Phase 1: confirm the InfluxDB UI is accessible'),
  (5,  'Phase 2: add the influxdb integration config to configuration.yaml'),
  (6,  'Phase 2: add influxdb_token to secrets.yaml'),
  (7,  'Phase 2: restart HA and verify data is flowing'),
  (8,  'Phase 3: run Grafana as a Docker container on Ugreen NAS'),
  (9,  'Phase 3: complete Grafana initial login'),
  (10, 'Phase 3: add InfluxDB as a Flux data source'),
  (11, 'Phase 4: build the Air Quality dashboard'),
  (12, 'Phase 4: build the Temperature & Humidity dashboard'),
  (13, 'Phase 4: build the Energy dashboard'),
  (14, 'Phase 4: build the Fan & Purifier Runtime dashboard'),
  (15, 'Phase 4: (optional) embed Grafana panels into HA dashboards via iframe cards')
) AS t(ord, title);

COMMIT;

-- ── Summary (the session variable is still set after COMMIT) ────────────────
SELECT p.name AS project,
       count(t.id) AS tasks,
       count(t.id) FILTER (WHERE t.status = 'DONE') AS done
FROM "Project" p
LEFT JOIN "Task" t ON t."projectId" = p.id
WHERE p."ownerId" = current_setting('app.owner_id')
GROUP BY p.name
ORDER BY p.name;
