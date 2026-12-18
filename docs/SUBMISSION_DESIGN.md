# 제출물 설계 도식 및 API 사양

## 1. ERD

```mermaid
erDiagram
    USERS ||--o{ LOANS : requests
    BOOKS ||--o{ LOANS : contains

    USERS {
        INTEGER id PK
        TEXT username UK
        TEXT password_hash
        TEXT name
        TEXT role "USER or ADMIN"
        TEXT created_at
    }

    BOOKS {
        INTEGER id PK
        TEXT title
        TEXT author
        INTEGER total_count
        INTEGER available_count
        INTEGER is_active
        TEXT created_at
    }

    LOANS {
        INTEGER id PK
        INTEGER user_id FK
        INTEGER book_id FK
        TEXT status
        TEXT requested_at
        TEXT borrowed_at
        TEXT due_at
        TEXT returned_at
    }
```

### 관계 및 제약사항

- `USERS 1 : N LOANS`: 한 회원은 여러 대여 이력을 가질 수 있다.
- `BOOKS 1 : N LOANS`: 한 도서는 여러 회원의 대여 이력을 가질 수 있다.
- `LOANS.user_id -> USERS.id`: 존재하지 않는 회원의 대여를 허용하지 않는다.
- `LOANS.book_id -> BOOKS.id`: 존재하지 않는 도서의 대여를 허용하지 않는다.
- `users.username`은 unique다.
- `users.role`은 `USER`, `ADMIN`만 허용한다.
- `books.available_count`는 0 이상이며 `total_count`를 초과할 수 없다.
- `loans.status`는 `PENDING`, `BORROWED`, `RETURNED`, `CANCELLED`, `REJECTED`만 허용한다.
- 동일 회원·도서 조합에서 `PENDING` 또는 `BORROWED` 상태는 하나만 허용한다.

## 2. 핵심 대여 상태전이도

```mermaid
stateDiagram-v2
    [*] --> PENDING : USER 대여 신청
    PENDING --> BORROWED : ADMIN 승인 + 재고 차감
    PENDING --> CANCELLED : 본인 신청 취소
    PENDING --> REJECTED : ADMIN 거절
    BORROWED --> RETURNED : ADMIN 반납 처리 + 재고 증가
    RETURNED --> [*]
    CANCELLED --> [*]
    REJECTED --> [*]
```

### 상태 변경 규칙

| 현재 상태 | 요청 주체 | 변경 상태 | 조건 및 부수효과 |
|---|---|---|---|
| 없음 | USER | `PENDING` | 활성 도서이며 동일 도서의 활성 대여가 없어야 함. 신청 시 재고는 차감하지 않음 |
| `PENDING` | ADMIN | `BORROWED` | 활성 도서, 재고 1개 이상, 중복 활성 대여 없음. 상태 변경과 재고 1 감소를 트랜잭션 처리 |
| `PENDING` | 본인 USER | `CANCELLED` | 본인의 신청만 취소 가능 |
| `PENDING` | ADMIN | `REJECTED` | 재고 변경 없음 |
| `BORROWED` | ADMIN | `RETURNED` | 상태 변경과 재고 1 증가를 트랜잭션 처리 |
| 종료 상태 | 임의 사용자 | 변경 불가 | `RETURNED`, `CANCELLED`, `REJECTED`에서 추가 상태 변경 불가 |

신청 화면에서 재고가 0인 도서는 버튼을 비활성화한다. 단, 서버 정책상 신청 시점에는 재고를 차감하지 않으므로 직접 API 요청은 `PENDING`으로 생성될 수 있고, 실제 승인 시 재고를 다시 검사하여 실패 처리한다.

## 3. 주요 API

### 인증 API

| Method | Endpoint | 인증 | 설명 | 주요 응답 |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | 없음 | USER 회원가입 | `201`, 사용자 정보와 JWT |
| `POST` | `/api/auth/login` | 없음 | 로그인 | `200`, 사용자 정보와 JWT |
| `GET` | `/api/auth/me` | USER/ADMIN | 현재 로그인 사용자 조회 | `200`, 사용자 정보 |

### 도서 API

| Method | Endpoint | 인증 | 설명 |
|---|---|---|---|
| `GET` | `/api/books` | 선택 | 활성 도서 목록 조회. ADMIN은 `includeInactive=true` 사용 가능 |
| `GET` | `/api/books/:id` | 선택 | 도서 상세 조회 |
| `POST` | `/api/books` | ADMIN | 도서 등록 |
| `PATCH` | `/api/books/:id` | ADMIN | 도서 정보·수량 수정 |
| `DELETE` | `/api/books/:id` | ADMIN | 도서 비활성화(soft delete) |

### 대여 API

| Method | Endpoint | 인증 | 설명 |
|---|---|---|---|
| `POST` | `/api/loans` | USER | 도서 대여 신청 |
| `GET` | `/api/loans/me` | USER | 본인 대여 내역 조회 |
| `GET` | `/api/loans` | ADMIN | 전체 대여 내역 조회 |
| `PATCH` | `/api/loans/:id/approve` | ADMIN | 대여 승인 및 재고 차감 |
| `PATCH` | `/api/loans/:id/reject` | ADMIN | 대여 거절 |
| `PATCH` | `/api/loans/:id/cancel` | USER | 본인의 대기 중 신청 취소 |
| `PATCH` | `/api/loans/:id/return` | ADMIN | 대여 반납 및 재고 증가 |

## 4. 상태 변경 공통 사양

### 인증과 권한

- 로그인 성공 시 JWT를 발급한다.
- JWT 만료 시간은 10분이다.
- 서버는 `Authorization: Bearer <token>`을 검증한다.
- 권한 검사는 서버 Middleware에서 수행한다.
- ADMIN 전용 API를 USER가 호출하면 `403`을 반환한다.
- 인증 토큰이 없거나 유효하지 않으면 `401`을 반환한다.

### 오류 응답

주요 오류 응답은 다음 형식을 사용한다.

```json
{
  "message": "사용자에게 표시할 한국어 오류 메시지"
}
```

- 잘못된 입력: `400`
- 인증 실패: `401`
- 권한 부족: `403`
- 리소스 없음: `404`
- 상태 전이·중복·재고 충돌: `409`

### 트랜잭션 및 일관성

승인과 반납은 SQLite transaction 안에서 처리한다.

```text
승인: PENDING -> BORROWED + books.available_count - 1
반납: BORROWED -> RETURNED + books.available_count + 1
```

둘 중 하나라도 실패하면 전체 변경을 rollback하여 대여 상태와 재고가 함께 원래 값으로 돌아간다.

## 5. 제출물 삽입 위치

- ERD: 시스템 설계 또는 데이터베이스 설계 장
- 상태전이도: 업무 규칙 또는 대여 프로세스 장
- API 표: 구현 결과 또는 시스템 인터페이스 장
- 상태 변경 사양: 핵심 설계 결정 및 검증 결과 장
