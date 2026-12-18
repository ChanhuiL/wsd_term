# 도서관 도서 대여·반납 시스템

웹서비스 설계 Term Project를 위한 도서관 도서 대여·반납 관리 시스템입니다.

## 기술 스택

- Frontend: Vue 3, Vite, Vue Router, Bootstrap 5, Axios
- Backend: Node.js, Express
- Database: SQLite, better-sqlite3
- Authentication: JWT, bcryptjs
- Testing: Vitest, Supertest

## 주요 기능

- 회원가입 및 로그인
- 도서 목록 조회
- 관리자 도서 등록·수정·비활성화
- USER의 도서 대여 신청 및 본인 대여 내역 조회
- USER의 대기 중 신청 취소
- ADMIN의 대여 승인·거절·반납 처리
- 대여 상태 변경과 재고 변경의 트랜잭션 처리

## 요구 환경

- Node.js 20 이상 권장
- npm

## 설치 및 환경변수

```bash
npm install
```

`.env.example`을 참고하여 프로젝트 루트에 `.env`를 작성합니다. 서버를 루트 또는 `server` 디렉터리에서 실행해도 루트 `.env`를 읽도록 구성되어 있습니다.

```env
HOST=127.0.0.1
PORT=3000
DB_PATH=./data/library.db
ADMIN_PASSWORD=관리자_비밀번호
JWT_SECRET=충분히_긴_랜덤_문자열
```

- 관리자 계정명은 `admin`으로 seed됩니다.
- 관리자 비밀번호는 `ADMIN_PASSWORD`에서 읽으며 소스 코드에 저장하지 않습니다.
- 운영 환경에서는 반드시 별도의 강한 `JWT_SECRET`을 사용해야 합니다.

## 실행

최초 실행 또는 데이터베이스를 새로 만들 때:

```bash
npm run db:init
```

`db:init`을 다시 실행하면 seed된 `admin` 계정의 비밀번호 해시가 현재 `ADMIN_PASSWORD` 값으로 갱신됩니다. 기존 사용자, 도서, 대여 이력은 삭제하지 않습니다.

개발 서버:

```bash
npm run dev
```

Production build 및 실행:

```bash
npm run build
npm start
```

Production 실행 시 Express가 `client/dist`를 정적 파일로 제공하고 Vue Router의 history fallback을 처리합니다.

## 테스트

```bash
npm test
```

테스트는 별도의 임시 SQLite 데이터베이스를 사용하므로 운영 데이터베이스와 분리됩니다.

## 화면 경로

- `/login`: 로그인
- `/register`: 회원가입
- `/books`: 도서 목록 및 대여 신청
- `/my-loans`: 본인 대여 내역
- `/admin/books`: 관리자 도서 관리
- `/admin/loans`: 관리자 대여 관리

## API 개요

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/books`
- `GET /api/books/:id`
- `POST /api/books`
- `PATCH /api/books/:id`
- `DELETE /api/books/:id`
- `POST /api/loans`
- `GET /api/loans/me`
- `GET /api/loans`
- `PATCH /api/loans/:id/approve`
- `PATCH /api/loans/:id/reject`
- `PATCH /api/loans/:id/cancel`
- `PATCH /api/loans/:id/return`

## 프로젝트 문서

- [SPEC.md](./SPEC.md): 기능 및 기술 명세
- [TASKS.md](./TASKS.md): 구현 단계 및 완료 조건
- [docs/TEST_RESULTS.md](./docs/TEST_RESULTS.md): 테스트 및 검증 결과
- [docs/REPORT_DRAFT.md](./docs/REPORT_DRAFT.md): 제출 보고서 초안
- [docs/SUBMISSION_DESIGN.md](./docs/SUBMISSION_DESIGN.md): ERD·상태전이도·API 사양
- [docs/DEPLOYMENT_NGINX.md](./docs/DEPLOYMENT_NGINX.md): JCloud Nginx reverse proxy 배포 구성
- [docs/AI_USAGE.md](./docs/AI_USAGE.md): AI 활용 기록

## 현재 진행 범위

Phase 1~5와 Phase 6의 T22~T23까지 완료되었습니다.
JCloud 배포, 최종 보고서, 시연 영상은 이후 작업으로 남아 있습니다.
