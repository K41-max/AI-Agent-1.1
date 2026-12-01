-- lib/schema.sql（末尾の初期データ部分を差し替え）

-- ↓既存データを消してから再投入する場合のみ実行
-- delete from pdca_logs;
-- delete from mock_exams;
-- delete from study_sessions;
-- delete from subjects;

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
