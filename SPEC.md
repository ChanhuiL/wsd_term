# Library Management System Specification

## 1. Objective
도서관 회원이 도서를 대여 신청하고 관리자가
승인 및 반납 처리할 수 있는 웹서비스.

## 2. Actors
- USER: 일반 회원
- ADMIN: 도서관 관리자

## 3. Functional Requirements
- 회원가입 및 로그인
- 도서 목록 조회
- 관리자 도서 CRUD
- 대여 신청
- 본인 대여 내역 조회
- 본인 신청 취소
- 관리자 대여 승인 및 거절
- 관리자 반납 처리

## 4. Database Schema
### users
- id
- username
- password_hash
- name
- role
- created_at

### books
- id
- title
- author
- total_count
- available_count
- is_active
- created_at

### loans
- id
- user_id
- book_id
- status
- requested_at
- borrowed_at
- due_at
- returned_at

## 5. State Transitions
- PENDING -> BORROWED
- PENDING -> CANCELLED
- PENDING -> REJECTED
- BORROWED -> RETURNED

이외의 상태전이는 허용하지 않는다.

## 6. Loan Policy
- 대여 기간: 승인일로부터 14일
- 신청 시 재고를 차감하지 않는다.
- 승인 시 재고를 다시 검사한다.
- 승인 시 재고 1 감소
- 반납 시 재고 1 증가
- 동일 회원의 동일 도서 활성 대여 중복 금지
- 비활성 도서는 신청 및 승인 불가
- 비활성 도서의 기존 대여는 반납 가능
- 대여 이력이 있는 도서는 비활성화 처리
- 전체 수량 수정 시 대여 중인 수량을 보존

## 7. API
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

GET    /api/books
GET    /api/books/:id
POST   /api/books
PATCH  /api/books/:id
DELETE /api/books/:id

POST   /api/loans
GET    /api/loans/me
GET    /api/loans
PATCH  /api/loans/:id/approve
PATCH  /api/loans/:id/reject
PATCH  /api/loans/:id/cancel
PATCH  /api/loans/:id/return

## 8. Frontend Routes
- /login
- /register
- /books
- /my-loans
- /admin/books
- /admin/loans

## 9. Out of Scope
- 이메일 알림
- 도서 예약 대기열
- 외부 API 연동
- 대여 기간 연장
- 실시간 채팅
- 관리자 통계 대시보드

## 10. Deployment
Vue 빌드 결과를 Express에서 제공한다.
JCloud에서 단일 서버로 실행한다.
SQLite 데이터는 서버의 영구 저장소에 보관한다.