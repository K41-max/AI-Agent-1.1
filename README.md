# 受験勉強エージェント

NVIDIA Nemotron API + Next.js + Supabase で動く、受験勉強の司令塔。

## 機能
- AIコーチとのチャット（ツール呼び出しで達成率取得・時間割生成・模試生成）
- 本番形式の模試（タイマー付き、Nemotronで採点）
- 達成率ダッシュボード
- カメラ撮影（シャッター音なし、OCR）
- 時間割のリアルタイム表示
- 毎朝のPDCA自動更新（GitHub Actions）

## セットアップ
1. `npm install`
2. Supabaseで `lib/schema.sql` を実行
3. `.env.local.example` をコピーして `.env.local` を作成し、値を埋める
4. `npm run dev`

## 環境変数
- `NVIDIA_API_KEY` … build.nvidia.com で取得
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`（cron用）
- `CRON_SECRET`

## デプロイ
- Vercelにインポートし、環境変数を登録
- `vercel.json` のcron、または `.github/workflows/daily-plan.yml` で毎朝更新
