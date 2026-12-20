-- Manual rollback script for 20261219120000_add_save_the_date
-- Only drops the newly introduced Save the Date tables and enum.
-- Existing Invitation, Event, Guest, and RSVP tables are completely untouched.

DROP TABLE IF EXISTS "save_the_date";
DROP TABLE IF EXISTS "save_the_date_templates";
DROP TYPE IF EXISTS "SaveTheDateStatus";
