# JCloud Nginx 배포 구성

## 1. 권장 구조

```text
사용자 브라우저
      |
  Nginx : 80/443
      |
  Express : 127.0.0.1:3000
      |
  client/dist + REST API + SQLite
```

현재 Express가 Vue production build와 `/api`를 함께 제공하므로, Nginx가 정적 파일과 API를 각각 다른 서버로 나눌 필요 없이 모든 요청을 Express로 전달한다.

## 2. 현재 코드와의 연결

[server/src/server.js](../server/src/server.js)는 `PORT` 환경변수로 Express 포트를 설정한다. JCloud 운영 환경에서는 다음처럼 애플리케이션 포트는 외부에 직접 공개하지 않고 Nginx만 외부에 공개하는 것을 권장한다.

- Express: `127.0.0.1:3000`
- Nginx: `0.0.0.0:80` 또는 `0.0.0.0:443`
- JCloud 보안 그룹: 80/443 허용, 3000 외부 차단

현재 `app.listen(port)`는 host를 명시하지 않으므로, 배포 전 `HOST=127.0.0.1`을 지원하도록 수정하거나 운영 환경에서 3000번 포트를 외부에 노출하지 않도록 방화벽을 확인해야 한다.

## 3. Nginx 설치

Ubuntu VM에서 실행한다.

```bash
sudo apt update
sudo apt install -y nginx
sudo systemctl enable --now nginx
sudo systemctl status nginx
```

Ubuntu 공식 문서도 `apt install nginx` 후 systemd 서비스 상태를 확인하는 방식을 안내한다.

## 4. Reverse proxy 설정

사이트 설정 파일을 만든다.

```bash
sudo nano /etc/nginx/sites-available/library-management
```

도메인이 아직 없다면 `_`를 사용한다.

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name _;

    client_max_body_size 100k;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Nginx의 `proxy_pass`가 upstream HTTP 서버로 요청을 전달하고, `proxy_set_header`로 원래 Host와 클라이언트 IP 정보를 전달하는 구조다. [Nginx reverse proxy 공식 문서](https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/)

설정을 활성화한다.

```bash
sudo ln -s /etc/nginx/sites-available/library-management /etc/nginx/sites-enabled/library-management
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

## 5. 실행 순서

프로젝트에서 환경변수를 먼저 설정하고 build한다.

```bash
cd /opt/library-management-system
npm ci
npm test
npm run db:init
npm run build
```

그 다음 PM2로 Express를 실행한다.

```bash
pm2 start npm --name library-management -- start
pm2 save
pm2 status
```

로컬 upstream을 먼저 확인한다.

```bash
curl http://127.0.0.1:3000/api/health
```

그 후 Nginx 경로를 확인한다.

```bash
curl http://127.0.0.1/api/health
```

두 요청 모두 다음 응답을 반환해야 한다.

```json
{"ok":true}
```

최종 브라우저 접속은 `http://공인_IP/books` 또는 연결한 도메인의 `/books`로 한다.

## 6. 방화벽 및 HTTPS

- JCloud 보안 그룹에는 SSH 22번과 웹 80/443만 외부 허용
- Express 3000번은 외부 허용하지 않음
- 도메인이 있으면 Certbot으로 443 HTTPS를 추가
- IP만 사용하는 초기 검증 단계에서는 HTTP 80으로 먼저 확인 가능

HTTPS 적용 후에는 Nginx의 80번 서버 블록을 HTTPS로 redirect하고, 인증서가 갱신되는지 확인한다.

## 7. 배포 후 점검

```bash
sudo nginx -t
sudo systemctl status nginx
pm2 status
pm2 logs library-management --lines 100
curl http://127.0.0.1/api/health
curl http://127.0.0.1/books
```

브라우저에서 다음을 점검한다.

- `/books` 접속
- 로그인 및 회원가입
- 도서 목록 조회
- 대여 신청 및 관리자 승인
- 관리자 반납 처리
- `/admin/books`, `/admin/loans` 새로고침
- VM 또는 PM2 재시작 후 SQLite 데이터 유지
