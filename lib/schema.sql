-- lib/schema.sql
-- Supabase の SQL Editor にこの全体を貼り付けて実行する

-- 1. 拡張（gen_random_uuid 用。既に有効なら何もしない）
create extension if not exists "pgcrypto";

-- 2. テーブル作成
create table subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  exam_type text not null check (exam_type in ('common', 'secondary')),
  target_score int,
  created_at timestamptz default now(),
  unique (name, exam_type)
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

-- 3. Realtime 配信を有効化（時間割・模試の変更をブラウザへプッシュ）
alter publication supabase_realtime add table study_sessions;
alter publication supabase_realtime add table mock_exams;

-- 4. RLS を有効化
alter table subjects enable row level security;
alter table study_sessions enable row level security;
alter table mock_exams enable row level security;
alter table pdca_logs enable row level security;

-- 5. RLS ポリシー（個人利用前提：anon でも全操作を許可）
create policy "allow all anon subjects" on subjects
  for all using (true) with check (true);
create policy "allow all anon sessions" on study_sessions
  for all using (true) with check (true);
create policy "allow all anon exams" on mock_exams
  for all using (true) with check (true);
create policy "allow all anon pdca" on pdca_logs
  for all using (true) with check (true);

-- 6. 初期科目データ（共通テスト9科目＋2次試験4科目）
insert into subjects (name, exam_type, target_score) values
  -- 共通テスト
  ('数学1A', 'common', null),
  ('数学2BC', 'common', null),
  ('国語', 'common', null),
  ('物理', 'common', null),
  ('化学', 'common', null),
  ('政治経済', 'common', null),
  ('情報', 'common', null),
  ('英語L', 'common', null),
  ('英語R', 'common', null),
  -- 2次試験
  ('数学', 'secondary', null),
  ('物理', 'secondary', null),
  ('化学', 'secondary', null),
  ('英語', 'secondary', null)
on conflict (name, exam_type) do nothing;
