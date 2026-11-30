# ポケモンダメージ計算

`ai-ajent` と同じスタック（Next.js 16 / React 19 / Prisma / PostgreSQL / Tailwind v4 / Gemini）で動く火力計算アプリです。

## できること

- 自分のパーティを DB に登録
- 選出画面スクショ（または名前）から相手を読み、努力値パターンごとに確定数を先読み
- 音声入力（「カイリューのげきりんをドヒドイデに HB特化」など）
- 専門用語（確1、乱2、ぶっぱ、襷、珠、STAB など）

## 起動

```bash
createdb pokemon_damage   # ローカル PostgreSQL。Docker を使う場合は docker compose up -d
cp .env.example .env      # 必要なら GEMINI_API_KEY を入れる
npm install
npx prisma db push
npm run db:seed
npm run dev
```

既定の DB は `postgresql://johndoe@localhost:5432/pokemon_damage` です。Docker 利用時は `docker-compose.yml` の 5433 番に合わせて `.env` を書き換えてください。

選出スクショの自動認識には `GEMINI_API_KEY` が必要です。未設定でも名前入力・音声でプレ計算できます。
