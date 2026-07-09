-- SET up the environment for Client A
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222"}';

-- Client A should see 1 project and 1 update (is_client_visible = true)
SELECT 'Client A Projects' as test, id, name FROM public.projects;
SELECT 'Client A Updates' as test, id, title FROM public.updates;
ROLLBACK;

-- SET up the environment for Client B
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333"}';

-- Client B should see 1 project and 1 update
SELECT 'Client B Projects' as test, id, name FROM public.projects;
SELECT 'Client B Updates' as test, id, title FROM public.updates;
ROLLBACK;

-- SET up the environment for Internal User
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111"}';

-- Internal should see all 2 projects and all 4 updates
SELECT 'Internal Projects' as test, id, name FROM public.projects;
SELECT 'Internal Updates' as test, id, title FROM public.updates;
ROLLBACK;

-- SET up the environment for Anonymous User
BEGIN;
SET LOCAL role anon;

-- Anon should see nothing
SELECT 'Anon Projects' as test, count(*) FROM public.projects;
SELECT 'Anon Updates' as test, count(*) FROM public.updates;
ROLLBACK;
