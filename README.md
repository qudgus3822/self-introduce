# 모임 자기소개 게시판

링크만 있으면 누구나 자기소개를 남기고, 닉네임으로 찾아볼 수 있는 작은 게시판입니다.
로그인은 없고, 삭제는 관리자 비밀번호(접두어 + 오늘 날짜)로만 할 수 있습니다.

![링크 미리보기](public/og.png)

## 기능

- **작성**: 닉네임, 하고있는일, 직장위치, MBTI, 애인 유무, 주량/흡연, 이상형, 취미, 좋아하는/싫어하는 음식, 모임참석 가능한 요일, 하고 싶은 한마디
- **목록·검색**: 최신순 카드 목록, 닉네임 부분 검색
- **삭제**: 카드의 `삭제` → 관리자 비밀번호 입력
- 닉네임마다 정해지는 동물 아바타, 카카오톡 링크 미리보기(og:image)
- `/#write` 로 공유하면 작성 화면이 바로 열림

## 관리자 비밀번호

`ADMIN_PASSWORD_PREFIX` + 오늘 날짜(`Asia/Seoul` 기준, 기본 `YYYYMMDD`).

- 접두어가 `모임` 이고 오늘이 2026-12-04 이면 → `모임20261204`
- 한글 접두어는 한/영 전환 없이 영문 자판으로 친 값도 통과 → `ahdla20261204`
- 접두어를 설정하지 않으면 삭제 기능이 꺼집니다(저장소가 공개라 접두어는 코드에 두지 않음).

## 환경변수

| 이름 | 기본값 | 설명 |
|---|---|---|
| `ADMIN_PASSWORD_PREFIX` | (없음) | 삭제 비밀번호 접두어. 비밀값으로 관리 |
| `ADMIN_PASSWORD_DATE_FORMAT` | `YYYYMMDD` | `YYYY`, `YY`, `MM`, `DD` 조합 |
| `ADMIN_PASSWORD_TIMEZONE` | `Asia/Seoul` | 날짜 기준 시간대 |
| `APP_TITLE` | `우리 모임 자기소개` | 화면·링크 미리보기 제목 |
| `PUBLIC_URL` | (없음) | 공개 주소(끝 `/` 없이). 카카오톡 미리보기 이미지 주소에 쓰임 |
| `PORT` | `3000` (이미지는 `8080`) | 서버 포트 |
| `DB_PATH` | `./data/intros.db` (이미지는 `/data/intros.db`) | SQLite 파일 경로 |

## 실행

Node.js 22.13 이상(내장 `node:sqlite` 사용).

```sh
npm ci
cp .env.example .env   # ADMIN_PASSWORD_PREFIX 채우기
npm run dev            # http://localhost:3000
```

### Docker

```sh
docker compose up --build   # http://localhost:8080, 데이터는 intro-data 볼륨
```

또는 GHCR 이미지:

```sh
docker run -d -p 8080:8080 -v intro-data:/data \
  -e ADMIN_PASSWORD_PREFIX=접두어 -e PUBLIC_URL=https://example.com \
  ghcr.io/qudgus3822/self-introduce:latest
```

## 배포

`main` 에 푸시하면 [Deploy 워크플로](.github/workflows/deploy.yml)가

1. 이미지를 빌드해 `ghcr.io/qudgus3822/self-introduce:sha-<7자리>` 와 `:latest` 로 올리고
2. `k8s-config` 저장소의 `apps/selfIntroduce/kustomization.yaml` 태그를 갱신합니다(ArgoCD 가 반영).

필요한 시크릿: `K8S_CONFIG_DEPLOY_KEY` (k8s-config 에 쓰기 허용으로 등록한 deploy key 의 개인키).

데이터는 SQLite 파일 하나라서 쿠버네티스에서는 **PVC 1개 + `replicas: 1` + `Recreate`** 로 돌립니다.

## 링크 미리보기 이미지 다시 만들기

`design/og.html` 을 고친 뒤:

```sh
google-chrome --headless=new --hide-scrollbars --window-size=1200,630 --virtual-time-budget=8000 \
  --screenshot=public/og.png "file://$PWD/design/og.html"
```

## 카카오톡 게시판 자기소개 옮기기

오픈채팅 게시판 글(댓글 포함)을 통째로 복사해 텍스트 파일로 저장한 뒤 [옮기기 스크립트](src/scripts/import-kakao.ts)로 넣습니다.
댓글은 `작성자 줄 → 날짜 줄(12월 1일 오후 3:49) → 양식 본문` 으로 읽고, 작성 시각은 카카오톡에 보이던 시각(KST)으로 저장합니다.

```sh
npm run build
npm run import:kakao -- data/kakao.txt           # 미리보기(저장 안 함). data/ 는 git 에 안 올라감
npm run import:kakao -- data/kakao.txt --apply   # DB_PATH 의 DB 에 저장
```

- 삭제된 댓글, `(알 수 없음)`(방을 나간 멤버) 댓글, 양식이 아닌 댓글은 건너뜁니다.
- 닉네임은 카카오톡 닉네임 줄 그대로(예: `히웅 98 구로 남`) 들어갑니다.
- 애인 유무(`x`, `솔로`, `O` …), MBTI(`ISTP(J)` → `ISTP`), 요일(`평일`, `주말`, `금, 토`, `전부 가능` …)은 알아서 바꾸고, 바꾼 내역을 미리보기에 `↳` 로 보여 줍니다.
- 읽지 못한 항목은 `✗` 로 알려 주고 그 사람만 빠집니다. 원문 파일을 고쳐 다시 돌리면 됩니다.
- 같은 닉네임·작성 시각이 이미 있으면 건너뛰므로, 댓글이 늘면 전체를 다시 복사해 돌려도 새 댓글만 들어갑니다.

운영(쿠버네티스) DB 에 바로 넣을 때는 이 스크립트가 들어간 이미지가 배포된 뒤 표준입력으로 넘깁니다.

```sh
kubectl exec -i -n <네임스페이스> deploy/<디플로이먼트> -- node dist/scripts/import-kakao.js < data/kakao.txt           # 미리보기
kubectl exec -i -n <네임스페이스> deploy/<디플로이먼트> -- node dist/scripts/import-kakao.js --apply < data/kakao.txt   # 저장
```

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| `GET` | `/api/intros?q=닉네임` | 목록(최신순), `q` 는 닉네임 부분 검색 |
| `POST` | `/api/intros` | 작성. 잘못된 값은 `400 { errors: [...] }` |
| `DELETE` | `/api/intros/:id` | 본문 `{ "password": "..." }`. 틀리면 `403` |
| `GET` | `/healthz` | 상태 확인 |
