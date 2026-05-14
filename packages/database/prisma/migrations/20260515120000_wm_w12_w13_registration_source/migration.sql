-- W12 / W13 — optional **`registrationSource`** on definitions (owning component) and instances (start audit), especially for **SYSTEM**-class workflows when **`WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET`** is set on WM.
ALTER TABLE "askable_wm_definitions" ADD COLUMN "registrationSource" VARCHAR(256);
ALTER TABLE "askable_wm_instances" ADD COLUMN "registrationSource" VARCHAR(256);
