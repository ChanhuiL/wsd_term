# AGENTS.md

## Project Overview

도서관 도서 대여 및 반납 관리 시스템.
대학교 웹서비스설계 Term Project이며 1인 개발 프로젝트이다.

## Source of Truth

- docs/assignment.pdf: 과제 요구사항
- SPEC.md: 프로젝트 기능 및 기술 명세
- TASKS.md: 구현 순서 및 완료 조건

작업 전 위 문서를 확인한다.
문서 간 충돌이 있으면 임의로 결정하지 않고 질문한다.

## Tech Stack

- Language: JavaScript
- Frontend: Vue 3, Vite, Vue Router
- UI: Bootstrap 5
- HTTP Client: Axios
- Backend: Node.js, Express
- Database: SQLite, better-sqlite3
- Authentication: JWT, bcryptjs
- Testing: Vitest, Supertest
- Deployment: JCloud, PM2

## Architecture

- client/: Vue frontend
- server/: Express backend
- docs/: 설계 및 검증 문서

백엔드는 routes, services, middleware, db로 구성한다.
불필요한 추상화와 과도한 계층 분리를 피한다.

## Development Rules

- 단순하고 이해하기 쉬운 코드를 우선한다.
- 명세에 없는 기능을 임의로 추가하지 않는다.
- 기술 스택을 임의로 변경하지 않는다.
- 새로운 의존성은 필요한 경우에만 추가한다.
- 모든 SQL은 parameterized query를 사용한다.
- 비밀번호는 반드시 해시하여 저장한다.
- 인증 및 권한 검사는 서버에서 수행한다.
- 비밀정보를 소스코드에 하드코딩하지 않는다.
- 사용자에게 표시하는 UI와 오류 메시지는 한국어로 작성한다.
- 변수명과 함수명은 영어로 작성한다.

## Business Rules

- 대여 상태는 다음 5개로 제한한다.
  - PENDING
  - BORROWED
  - RETURNED
  - CANCELLED
  - REJECTED

- 승인과 반납은 관리자만 수행할 수 있다.
- 회원은 본인의 신청만 취소할 수 있다.
- 종료된 대여 상태는 변경할 수 없다.
- 대여 승인 시 재고를 1 감소시킨다.
- 반납 처리 시 재고를 1 증가시킨다.
- 상태 변경과 재고 변경은 트랜잭션으로 처리한다.
- 재고가 음수가 되거나 전체 수량을 초과할 수 없다.
- 동일 회원의 동일 도서 중복 신청 및 대여를 방지한다.

## Testing Rules

- 핵심 업무 규칙에 자동화 테스트를 작성한다.
- 테스트 DB와 운영 DB를 분리한다.
- 정상 처리와 예외 처리를 모두 검증한다.
- 실패 시 기존 데이터가 유지되는지 검사한다.
- 실제 실행하지 않은 테스트를 통과했다고 보고하지 않는다.
- 테스트를 통과시키기 위해 업무 규칙을 완화하지 않는다.

## Workflow

1. 현재 코드와 관련 명세를 확인한다.
2. 요청받은 작업 범위를 파악한다.
3. 해당 작업만 구현한다.
4. 관련 테스트를 작성하고 실행한다.
5. 변경 사항과 테스트 결과를 보고한다.
6. TASKS.md의 진행 상태를 갱신한다.
7. 다음 작업은 별도 요청을 받은 후 시작한다.

## Restrictions

- 승인 없이 git commit, push를 수행하지 않는다.
- 기존 사용자 데이터를 삭제하지 않는다.
- 승인 없이 배포하거나 외부 서버를 변경하지 않는다.
- 관련 없는 파일을 수정하지 않는다.

## Completion Report

작업 완료 후 다음 내용을 보고한다.

1. 구현한 기능
2. 변경한 파일
3. 주요 설계 결정과 이유
4. 실행한 명령 및 테스트 결과
5. 남아 있는 문제
6. 개발자가 이해해야 할 핵심 코드

AI 활용 내역은 docs/AI_USAGE.md에 기록한다.