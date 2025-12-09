-- Enable Row Level Security
alter table public.leads enable row level security;

-- =========================
-- SELECT POLICY
-- =========================
create policy "counselors can read their leads or team leads"
on public.leads
for select
using (
    auth.jwt()->>'role' = 'admin'
    OR (
        owner_id = auth.uid()
        OR EXISTS (
            select 1
            from user_teams ut
            join user_teams ut2 on ut.team_id = ut2.team_id
            where ut.user_id = auth.uid()
              and ut2.user_id = public.leads.owner_id
        )
    )
);

-- =========================
-- INSERT POLICY
-- =========================
create policy "counselors can insert only their own leads"
on public.leads
for insert
with check (
    auth.jwt()->>'role' = 'admin'
    OR (owner_id = auth.uid())
);
