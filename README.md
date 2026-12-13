# 첫 홀드 (First Hold)

클라이밍 입문자를 위한 가이드 웹사이트입니다. 기술, 장비, 매너를 움직이는 그림과 3D로 배우고, 게시판에서 팁을 나눕니다.

- 배포 주소: https://first-hold.onrender.com
- 사용 기술: HTML / CSS / JavaScript, Three.js(CDN), Node.js + Express

## 실행

Node.js 18 이상이 필요합니다.

```bash
npm install
npm start          # http://localhost:3000
```

## 기본 계정 (게시판에서 로그인)

| 아이디 | 비밀번호 | 권한 |
|---|---|---|
| test | test1234 | 일반 (본인 글 삭제) |
| admin | admin1234 | 관리자 (모든 글 삭제) |

## 데이터 저장

- 서버가 시작할 때 `data/db.json`이 없으면 `data/seed.json`을 복사해 만듭니다. 그래서 처음 배포해도 기본 데이터와 계정이 있습니다.
- 글과 좋아요는 `db.json`에 저장됩니다. `db.json`을 지우고 서버를 다시 켜면 처음 상태가 됩니다.
- 비밀번호 원문은 저장하지 않고 해시만 저장합니다.

## 배포 (Render)

GitHub 저장소를 Web Service로 연결하고 Build Command `npm install`, Start Command `npm start`를 넣습니다. 환경 변수 `SESSION_SECRET`에는 긴 임의 문자열을 넣습니다.

무료 플랜은 재시작하면 작성한 글이 사라지고, 15분 동안 접속이 없으면 잠들어 첫 접속이 느립니다.
