-- Demo data (run after creating auth users via scripts/seed-users.mjs)

-- Profiles are created by auth trigger; this seed adds CRM data.
-- Demo user IDs are fixed in scripts/seed-users.mjs

-- Example seed for sales team profiles (if created manually):
-- INSERT INTO profiles (id, full_name, role) VALUES
--   ('11111111-1111-1111-1111-111111111101', 'Aigerim Sales', 'sales'),
--   ('11111111-1111-1111-1111-111111111102', 'Dias Sales', 'sales'),
--   ('11111111-1111-1111-1111-111111111103', 'Mira Manager', 'manager');
