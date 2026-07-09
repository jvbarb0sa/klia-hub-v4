-- Disable triggers temporarily to bypass handle_new_user
ALTER TABLE auth.users DISABLE TRIGGER ALL;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
('11111111-1111-1111-1111-111111111111', 'admin@kliahub.com', '{"account_type": "internal"}'),
('22222222-2222-2222-2222-222222222222', 'client_a@test.com', '{"account_type": "client"}'),
('33333333-3333-3333-3333-333333333333', 'client_b@test.com', '{"account_type": "client"}')
ON CONFLICT DO NOTHING;

ALTER TABLE auth.users ENABLE TRIGGER ALL;

INSERT INTO public.profiles (id, full_name) VALUES
('11111111-1111-1111-1111-111111111111', 'Admin User'),
('22222222-2222-2222-2222-222222222222', 'Client A User'),
('33333333-3333-3333-3333-333333333333', 'Client B User')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role) VALUES
('11111111-1111-1111-1111-111111111111', 'internal'),
('22222222-2222-2222-2222-222222222222', 'client'),
('33333333-3333-3333-3333-333333333333', 'client')
ON CONFLICT DO NOTHING;

INSERT INTO public.clients (id, name, company, email) VALUES
('aaaa-aaaa-aaaa-aaaa', 'Client A Name', 'Client A Corp', 'a@kliahub.com'),
('bbbb-bbbb-bbbb-bbbb', 'Client B Name', 'Client B Inc', 'b@kliahub.com')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.client_users (client_id, user_id) VALUES
('aaaa-aaaa-aaaa-aaaa', '22222222-2222-2222-2222-222222222222'),
('bbbb-bbbb-bbbb-bbbb', '33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (id, client_id, name, status, start_date, deadline, budget, spent, description) VALUES
('proj-aaaa-aaaa-aaaa', 'aaaa-aaaa-aaaa-aaaa', 'Project For A', 'active', '2026-01-01', '2026-12-31', 1000, 0, 'Desc A'),
('proj-bbbb-bbbb-bbbb', 'bbbb-bbbb-bbbb-bbbb', 'Project For B', 'active', '2026-01-01', '2026-12-31', 1000, 0, 'Desc B')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.updates (id, project_id, title, is_client_visible, author_id) VALUES
(gen_random_uuid(), 'proj-aaaa-aaaa-aaaa', 'Update for A (Visible)', true, '11111111-1111-1111-1111-111111111111'),
(gen_random_uuid(), 'proj-aaaa-aaaa-aaaa', 'Update for A (Internal)', false, '11111111-1111-1111-1111-111111111111'),
(gen_random_uuid(), 'proj-bbbb-bbbb-bbbb', 'Update for B (Visible)', true, '11111111-1111-1111-1111-111111111111'),
(gen_random_uuid(), 'proj-bbbb-bbbb-bbbb', 'Update for B (Internal)', false, '11111111-1111-1111-1111-111111111111');
