-- SmartFlow – Demo Seed Data (Optional)
-- Clearly identified as demo data for initial testing in Supabase SQL Editor.

INSERT INTO public.teams (id, name, description) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Engineering', 'Core platform, API, and automation infrastructure'),
  ('11111111-1111-1111-1111-111111111102', 'Operations', 'Daily business operations, compliance, and SLAs'),
  ('11111111-1111-1111-1111-111111111103', 'Product & Design', 'UX architecture, product roadmap, and QA')
ON CONFLICT (name) DO NOTHING;

