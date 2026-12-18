# 도서관 도서 대여·반납 시스템

## 1. 프로젝트 개요

### 1.1 프로젝트 목적

도서관 회원이 도서 대여를 신청하고, 관리자가 승인·거절·반납 처리를 수행할 수 있는 웹서비스를 구현한다. 수작업으로 관리하던 도서 재고와 대여 상태를 시스템으로 관리하여 업무 흐름과 재고 일관성을 확보하는 것을 목표로 한다.

### 1.2 개발 범위

- 회원가입 및 로그인
- 도서 목록 조회
- 관리자 도서 등록·수정·비활성화
- 회원의 대여 신청 및 신청 취소
- 회원의 본인 대여 내역 조회
- 관리자의 대여 승인·거절·반납
- 대여 상태와 도서 재고의 일관성 유지

이메일 알림, 예약 대기열, 외부 도서 API, 대여 기간 연장, 실시간 채팅, 관리자 통계 대시보드는 범위에서 제외했다.

## 2. 요구사항 분석

### 2.1 사용자 역할

| 역할 | 권한 |
|---|---|
| USER | 도서 조회, 대여 신청, 본인 신청 취소, 본인 대여 내역 조회 |
| ADMIN | 도서 CRUD, 전체 대여 조회, 승인, 거절, 반납 |

대여 신청은 USER만 가능하도록 구현했으며, 승인·거절·반납은 ADMIN만 수행한다. 클라이언트 라우트 가드는 화면 접근을 제어하고, 실제 권한 검사는 서버 Middleware에서 수행한다.

### 2.2 대여 상태

```text
PENDING -> BORROWED -> RETURNED
PENDING -> CANCELLED
PENDING -> REJECTED
```

위 상태 전이 이외의 변경은 허용하지 않는다. 종료 상태의 대여는 다시 변경할 수 없다.

## 3. 시스템 설계

제출물용 ERD, 상태전이도, API 표와 상태 변경 사양은 [SUBMISSION_DESIGN.md](./SUBMISSION_DESIGN.md)에 정리했다.

### 3.1 아키텍처

```text
Vue 3 + Vue Router + Axios
              |
        Express REST API
       /       |       \
  Middleware Routes  Error Handler
              |
        Service Layer
              |
      SQLite / better-sqlite3
```

Production 환경에서는 Vue를 `client/dist`로 빌드하고 Express가 정적 파일과 SPA history fallback을 제공한다. JCloud에서는 단일 VM에서 Node.js와 SQLite를 함께 실행하는 구성을 사용한다.

### 3.2 데이터베이스 설계

- `users`: 사용자 계정, bcrypt 비밀번호 해시, 역할
- `books`: 도서 정보, 전체 수량, 대여 가능 수량, 활성 여부
- `loans`: 사용자·도서 관계, 상태와 신청·대여·반납 시각

주요 제약사항:

- 사용자 역할과 대여 상태를 SQLite CHECK 제약으로 제한
- 활성 상태(`PENDING`, `BORROWED`)의 동일 사용자·도서 중복을 부분 unique index로 차단
- 외래 키 활성화
- 모든 SQL에 parameterized query 사용

## 4. 구현 내용

### 4.1 인증 및 보안

- 회원 비밀번호는 bcrypt로 해시하여 저장
- JWT 기반 인증 사용
- JWT 만료 시간은 10분
- JWT 서명 키는 `JWT_SECRET` 환경변수 사용
- 관리자 계정명은 seed에 `admin`으로 정의
- 관리자 비밀번호는 `ADMIN_PASSWORD` 환경변수 사용
- `db:init` 재실행 시 seed된 관리자 비밀번호 해시를 현재 환경변수 값으로 갱신
- 서버에서 `JWT_SECRET`이 없으면 시작하지 않음
- Express의 `X-Powered-By` 비활성화 및 JSON 요청 크기 제한 적용

### 4.2 도서 및 대여 업무

- 대여 신청 시 재고를 차감하지 않음
- 승인 시 재고를 다시 확인한 뒤 재고 1 감소
- 반납 시 재고 1 증가
- 승인·반납에서 상태와 재고 변경을 하나의 SQLite 트랜잭션으로 처리
- 도서 비활성화는 soft delete 방식으로 처리하여 대여 이력 보존
- 전체 수량 변경 시 현재 대여 중인 수량을 보존

### 4.3 프론트엔드

- `/login`, `/register`
- `/books`, `/my-loans`
- `/admin/books`, `/admin/loans`

Axios 요청에 JWT를 연결하고, 인증 만료 시 저장된 토큰을 제거하여 로그인 화면으로 유도한다. 사용자에게 표시되는 오류와 안내 문구는 한국어로 작성했다.

## 5. 주요 설계 결정

### 5.1 SQLite 선택

1인 개발 및 단일 서버 배포 범위에서 별도 DB 서버 없이 운영할 수 있고, 데이터 구조가 관계형이므로 SQLite를 선택했다. 대여 승인과 반납의 원자성이 중요하므로 better-sqlite3 트랜잭션을 사용했다.

### 5.2 신청과 승인 시점의 재고 처리 분리

신청 시점에 재고를 차감하면 취소·거절 시 복구 처리가 복잡해진다. 따라서 신청은 `PENDING`으로 저장하고, 관리자가 승인하는 순간 재고를 재검사하고 차감한다.

### 5.3 soft delete

대여 이력이 있는 도서를 실제 삭제하면 과거 대여 기록의 의미가 사라진다. 이에 `is_active`를 사용해 신규 신청만 차단하고 기존 이력과 반납 처리는 유지했다.

### 5.4 서버 중심 권한 검사

프론트엔드의 라우트 가드는 사용자 경험을 위한 보조 수단이다. 실제 권한 우회 방지를 위해 모든 관리자 API는 서버의 JWT 및 역할 Middleware에서 다시 검사한다.

### 5.5 선택한 방법과 이유, 재사용 범위, 개발 중 해결한 문제

#### 선택한 방법과 이유

| 선택한 방법 | 선택 이유 |
|---|---|
| Vue 3 + Vite | 컴포넌트 단위 화면 구성과 빠른 개발 서버·Production build를 사용할 수 있어 1인 개발에 적합함 |
| Express REST API | 회원·도서·대여 기능을 리소스별 API로 분리하기 쉽고 프론트엔드와 서버의 책임을 명확히 나눌 수 있음 |
| SQLite + better-sqlite3 | 단일 JCloud VM에서 별도 DB 서버 없이 운영할 수 있으며, 대여 승인·반납의 트랜잭션을 간단하게 처리할 수 있음 |
| JWT + bcryptjs | 서버가 인증 정보를 검증하는 구조를 만들 수 있고, 비밀번호를 원문으로 저장하지 않을 수 있음 |
| Bootstrap 5 + 공통 CSS | 기본 반응형 레이아웃을 빠르게 구성하고, 프로젝트의 색상·버튼·상태 배지를 공통 스타일로 확장할 수 있음 |
| 상태 전이 기반 대여 처리 | 대여 업무의 허용된 흐름을 명시적으로 제한하여 잘못된 승인·취소·반납을 방지할 수 있음 |
| soft delete | 대여 이력이 있는 도서를 실제 삭제하지 않고 신규 신청만 차단하여 과거 이력을 보존할 수 있음 |

#### 재사용 범위

이번 구현에서 만든 코드는 다음 프로젝트나 기능에서도 재사용할 수 있다.

- `requireAuth`, `requireAdmin` Middleware: JWT 인증과 역할 기반 API 권한 검사
- `loanService`의 상태 전이·트랜잭션 구조: 재고가 있는 대여·예약 시스템의 승인/반납 업무
- SQLite schema의 CHECK 제약과 partial unique index: 허용 상태 제한과 활성 데이터 중복 방지
- Axios client interceptor: 공통 Authorization 헤더 처리와 인증 만료 대응
- Vue Router 인증 가드와 `authState`: 로그인 사용자와 관리자 화면 분리
- 공통 CSS의 색상 토큰·상태 배지: 주문 상태, 예약 상태, 처리 상태를 사용하는 관리 화면
- Vitest/Supertest 테스트 DB 격리 방식: 실제 운영 DB를 보호하는 API 통합 테스트

다만 데이터베이스 테이블과 API 경로는 도서관 도메인에 맞춰져 있으므로, 다른 업무에 재사용할 때는 업무 객체와 상태 목록을 변경해야 한다.

#### 개발 중 해결한 문제

1. **실행 위치에 따라 `.env`를 읽지 못하는 문제**
   - 원인: `dotenv`가 현재 작업 디렉터리 기준으로 `.env`를 찾음
   - 해결: 서버 파일 위치를 기준으로 프로젝트 루트의 `.env`를 명시적으로 읽도록 수정

2. **기존 관리자 비밀번호가 변경된 환경변수와 일치하지 않는 문제**
   - 원인: seed가 기존 `admin` 행을 `INSERT OR IGNORE`로 보존함
   - 해결: `db:init` 재실행 시 현재 `ADMIN_PASSWORD`의 bcrypt 해시를 관리자 계정에 갱신하는 upsert 적용

3. **새로고침 직후 로그인 화면으로 잘못 이동하는 문제**
   - 원인: Router guard와 App 초기화가 동시에 인증 복구를 호출할 때 이미 진행 중인 요청을 기다리지 않음
   - 해결: 인증 복구 Promise를 공유하여 모든 호출이 같은 `/api/auth/me` 요청의 완료를 기다리도록 수정

4. **대여 승인·반납 중 일부 변경만 반영될 수 있는 문제**
   - 원인: 대여 상태와 도서 재고를 별도로 변경하면 중간 실패 시 데이터가 불일치할 수 있음
   - 해결: SQLite transaction으로 묶고 각 UPDATE 결과를 확인하여 실패 시 rollback하도록 구현

5. **중복 대여 신청과 UI 우회 요청 문제**
   - 원인: 화면 버튼 비활성화만으로는 직접 API 호출을 막을 수 없음
   - 해결: 서버에서 `PENDING`·`BORROWED` 활성 대여를 다시 검사하고, DB partial unique index로 최종 중복 방지

6. **Production에서 Vue 경로를 새로고침하면 404가 발생하는 문제**
   - 원인: 브라우저가 `/my-loans`나 `/admin/loans`를 서버에 직접 요청함
   - 해결: Express가 `client/dist/index.html`을 SPA history fallback으로 제공하고, `/api/*`는 JSON 404로 분리

## 6. 검증 방법 및 결과

### 6.1 자동화 테스트

실행 명령:

```bash
npm.cmd test
```

결과:

- 테스트 파일 7개 통과
- 테스트 27개 통과
- 인증·권한 검사 통과
- 도서 CRUD 통과
- 대여 상태 전이 및 중복 요청 통과
- 재고 일관성 통과
- 승인·반납 트랜잭션 롤백 통과
- 관리자 seed 비밀번호 갱신 통과

테스트 DB는 임시 SQLite 파일을 사용하여 운영 DB와 분리했다.

### 6.2 Production build 검증

```bash
npm.cmd run build
```

Vue production build와 `client/dist` 생성을 확인했다. Express의 정적 파일 제공, `/api/health`, 미존재 API의 JSON 404 응답을 확인했다.

### 6.3 수동 통합 검증

- USER 회원가입 및 로그인
- 도서 목록 확인
- 대여 신청
- 본인 대여 내역 확인
- ADMIN 로그인
- 관리자 도서 관리 화면 확인
- 관리자 대여 관리 화면 확인

### 6.4 보안 점검

```bash
npm.cmd audit --omit=dev
```

운영 의존성 취약점은 0개였다. 전체 의존성에서는 개발 도구 체인의 취약점 6개가 보고되었으나, 강제 수정 시 Vitest 주 버전 변경이 발생하므로 호환성 검토 후 처리할 항목으로 남겼다.

## 7. 배포 계획

JCloud Ubuntu VM에 Node.js와 PM2를 설치하고, Nginx를 80/443 reverse proxy로 구성하여 Express의 `127.0.0.1:3000`으로 요청을 전달한다. Vue build 결과는 Express가 제공하고, SQLite DB는 JCloud 영구 볼륨 경로에 저장하여 `DB_PATH` 환경변수로 연결한다. `ADMIN_PASSWORD`, `JWT_SECRET`은 서버 환경변수로만 주입한다. 상세 절차는 [DEPLOYMENT_NGINX.md](./DEPLOYMENT_NGINX.md)에 정리했다.

배포 후 기록할 내용:

- JCloud VM 공인 URL: `[배포 후 입력]`
- 배포 일시: `[배포 후 입력]`
- Node.js 버전: `[배포 후 입력]`
- PM2 상태: `[배포 후 입력]`
- 배포 화면 캡처: `[삽입]`

## 8. 한계 및 개선 방향

- SQLite 단일 서버 구조이므로 대규모 동시 접속에는 적합하지 않다.
- 이메일 알림과 예약 대기열은 구현하지 않았다.
- 관리자 통계 및 대여 기간 연장 기능은 범위에서 제외했다.
- 운영 시 정기적인 SQLite 백업과 HTTPS 구성이 필요하다.

## 9. 결론

본 프로젝트는 Vue 3, Express, SQLite를 이용하여 도서 대여의 전체 흐름을 구현했다. 특히 서버 권한 검사, 대여 상태 전이 제한, 중복 대여 방지, 재고 변경 트랜잭션, 실패 시 롤백 검증을 통해 핵심 업무 규칙의 안정성을 확인했다.

## 부록

- 프로젝트 명세: [`SPEC.md`](../SPEC.md)
- 작업 목록: [`TASKS.md`](../TASKS.md)
- 테스트 상세: [`TEST_RESULTS.md`](./TEST_RESULTS.md)
- AI 활용 기록: [`AI_USAGE.md`](./AI_USAGE.md)
