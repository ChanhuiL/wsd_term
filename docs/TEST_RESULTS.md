# 테스트 및 검증 결과

## 실행 환경

- Node.js/npm: 로컬 개발 환경
- 테스트 데이터베이스: 테스트별 임시 SQLite 파일
- 운영 데이터베이스: 테스트에 사용하지 않음

## 자동화 테스트

실행 명령:

```bash
npm.cmd test
```

결과:

- 테스트 파일 7개 통과
- 테스트 27개 통과
- 인증·권한, 도서 CRUD, 대여 상태 전이, 중복 신청, 재고 일관성, 트랜잭션 롤백 검증
- seed 재실행 시 관리자 비밀번호 해시 갱신 검증
- 실행 중 npm 11이 Node.js 20.16.0을 지원 범위보다 낮은 버전으로 인식하는 경고가 출력되었으나 테스트 결과에는 영향을 주지 않음

## Production build

실행 명령:

```bash
npm.cmd run build
```

결과:

- Vue production build 성공
- `client/dist` 생성 확인
- Express 정적 파일 제공 및 SPA history fallback 확인

## 수동 통합 검증

- `/books` 접속 확인
- `/api/health` 정상 응답 확인
- 미존재 API의 JSON 404 응답 확인
- USER 회원가입 및 로그인 확인
- 도서 대여 신청 확인
- 본인 대여 내역 확인
- ADMIN 로그인 확인
- 관리자 도서 관리 및 대여 관리 화면 접근 확인

## 의존성 보안 점검

```bash
npm.cmd audit --omit=dev
```

- 운영 의존성 취약점 0개

전체 의존성 점검에서는 개발 도구 체인에 6개 취약점이 보고되었습니다. `npm audit fix --force`는 Vitest 주 버전 변경을 포함하므로 호환성 검토 없이 적용하지 않았습니다.

## 남은 검증 및 제출 작업

- JCloud 실제 배포: T24
- 최종 보고서: T25
- 시연 영상 촬영 및 제출: T26
