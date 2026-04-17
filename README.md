# Groq Code Review Starter

`Next.js + Groq + GitHub webhook + BullMQ` 기반으로 코드 생성과 PR 리뷰 자동화를 시작할 수 있는 최소 프로젝트입니다.

## 포함된 기능

- 웹 입력폼에서 Groq로 코드 생성
- GitHub webhook 수신
- PR 리뷰 작업을 BullMQ 큐에 적재
- 별도 worker에서 diff 리뷰 후 GitHub PR 코멘트 등록
- 환경변수와 실행 순서 예시 제공

## 빠른 시작

1. 의존성 설치

```bash
npm install
```

2. 환경변수 준비

```bash
copy .env.example .env.local
```

3. Redis 실행

로컬 Redis가 없다면 Docker Compose:

```bash
docker compose up -d
```

단일 컨테이너로 띄우고 싶다면:

```bash
docker run -d --name groq-redis -p 6379:6379 redis:7
```

4. 개발 서버 실행

```bash
npm run dev
```

5. 리뷰 worker 실행

```bash
npm run worker
```

## 환경변수

- `GROQ_API_KEY`: Groq API 키
- `GROQ_MODEL`: 리뷰/생성에 사용할 모델명
- `REDIS_URL`: BullMQ 연결용 Redis URL
- `GITHUB_WEBHOOK_SECRET`: GitHub webhook 시크릿
- `GITHUB_TOKEN`: PR 코멘트 작성용 GitHub 토큰
- `GITHUB_REVIEW_COMMENT_MODE`: `pr_comment` 또는 `review`

## GitHub webhook 설정

GitHub 저장소의 webhook URL을 다음으로 지정합니다.

`POST /api/github/webhook`

추천 이벤트:

- `pull_request`
- `pull_request_review`
- `push` (선택)

이 스타터는 `pull_request`의 `opened`, `synchronize`, `reopened` 액션을 받으면 리뷰 작업을 큐에 넣습니다.

## 요청 흐름

1. GitHub webhook이 PR 이벤트를 전송
2. Next.js route handler가 서명 검증 후 job enqueue
3. BullMQ worker가 GitHub diff를 가져옴
4. Groq가 JSON 형식의 리뷰 결과를 생성
5. worker가 PR 코멘트로 결과를 등록

## 파일 구조

- `app/api/generate/route.ts`: 코드 생성 API
- `app/api/github/webhook/route.ts`: GitHub webhook 진입점
- `lib/groq.ts`: Groq 클라이언트와 프롬프트
- `lib/queue.ts`: BullMQ queue/worker 연결
- `lib/github.ts`: GitHub API 호출
- `workers/review-worker.ts`: 리뷰 worker

## 주의사항

- 이 프로젝트는 최소 뼈대입니다. 실제 운영 전에는 rate limit, dedupe, observability, retry policy, diff chunking을 강화하는 것이 좋습니다.
- `GITHUB_TOKEN`에는 최소한 PR 읽기/쓰기 권한이 필요합니다.
- 대형 PR은 파일 단위 혹은 diff chunk 단위로 쪼개서 리뷰하도록 확장하는 편이 안전합니다.
