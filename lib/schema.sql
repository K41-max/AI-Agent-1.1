-- lib/schema.sql
create extension if not exists "pgcrypto";

create table subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  exam_type text not null check (exam_type in ('common', 'secondary')),
  target_score int,
  created_at timestamptz default now()
);

create table study_sessions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references subjects(id) on delete cascade,
  title text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'planned' check (status in ('planned','done','skipped')),
  actual_minutes int default 0,
  created_at timestamptz default now()
);

create table mock_exams (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references subjects(id) on delete cascade,
  exam_type text not null check (exam_type in ('common', 'secondary')),
  title text not null,
  total_questions int,
  correct_count int,
  score int,
  time_limit_minutes int,
  taken_at timestamptz,
  created_at timestamptz default now()
);

create table pdca_logs (
  id uuid primary key default gen_random_uuid(),
  phase text not null check (phase in ('plan','do','check','action')),
  subject_id uuid references subjects(id),
  content text not null,
  metric jsonb,
  created_at timestamptz default now()
);

alter publication supabase_realtime add table study_sessions;
alter publication supabase_realtime add table mock_exams;

alter table subjects enable row level security;
alter table study_sessions enable row level security;
alter table mock_exams enable row level security;
alter table pdca_logs enable row level security;

create policy "allow all anon subjects" on subjects for all using (true) with check (true);
create policy "allow all anon sessions" on study_sessions for all using (true) with check (true);
create policy "allow all anon exams" on mock_exams for all using (true) with check (true);
create policy "allow all anon pdca" on pdca_logs for all using (true) with check (true);

-- 初期科目データ
insert into subjects (name, exam_type, target_score) values
  ('数学', 'common', 80),
  ('数学', 'secondary', 70),
  ('英語', 'common', 80),
  ('英語', 'secondary', 70),
  ('国語', 'common', 75),
  ('理科', 'common', 70),
  ('社会', 'common', 70);
