# 📇 MARC Lens

**KORMARC · MARC21 서지 레코드를 붙여넣으면, 필드 구조와 의미를 한눈에 보여주는 시각화 도구**

[![Deploy](https://github.com/Dev-2A/marc-lens/actions/workflows/deploy.yml/badge.svg)](https://github.com/Dev-2A/marc-lens/actions/workflows/deploy.yml)
![version](https://img.shields.io/badge/version-0.1.0-2569af)

👉 **바로 써보기: <https://dev-2a.github.io/marc-lens/>**

사서로 일할 때 MARC 레코드를 보면서 "이 지시기호가 뭐였더라", "008 몇 번째 자리가 뭐였지" 하고 매번 표준 문서를 뒤적이던 경험에서 시작한 프로젝트예요.
레코드를 붙여넣거나 `.mrc` 파일을 끌어다 놓으면 **태그·지시기호·식별기호의 뜻을 바로 풀어서** 보여주고, ISO 2709 파일이 **바이트 단위로 어떻게 생겼는지**까지 들여다볼 수 있어요.

![MARC Lens 메인 화면](docs/screenshots/main.png)

---

## ✨ 주요 기능

| 기능 | 설명 |
| --- | --- |
| 🔍 **형식 자동 감지** | KORMARC 표시 형식(`▼a`), MarcEdit `.mrk`(`$a`), ISO 2709(`.mrc` 바이너리)를 자동으로 알아봐요 |
| 🌳 **레코드 트리** | 필드를 0XX~9XX 그룹 색으로 나누고, 태그·지시기호·식별기호에 마우스를 올리면 KORMARC 정의를 보여줘요 |
| 🔢 **고정길이 필드 해석** | 리더 24자리와 008 40자리를 한 칸씩 풀이해요 (발행국 `ulk` → 서울, 리더/18 `c` → KCR 3판 이상 등) |
| 🧬 **ISO 2709 구조 뷰** | 리더 · 디렉토리 · 데이터 영역을 막대로 보여주고, 디렉토리 표와 16진수 덤프를 필드 단위로 연결해요 |
| ✅ **검사기** | ISBN 체크숫자, 필수 필드, 반복 불가 필드, 정의되지 않은 지시기호·식별기호, 리더/008 자리값 등을 검사해요 |
| 📤 **내보내기 · 변환** | KORMARC 표시 형식 · `.mrk` · MARC-in-JSON · ISO 2709로 내보내고, 바이너리 `.mrc`를 편집 가능한 텍스트로 바꿀 수 있어요 |
| 🕘 **최근 기록 · 링크 공유** | 작업한 레코드를 브라우저에 자동 저장하고, 레코드를 담은 링크 하나로 공유할 수 있어요 |
| ♿ **접근성** | 키보드만으로 트리·탭 조작, WCAG AA 색 대비, 다크 모드, "동작 줄이기" 설정 지원 |

### 레코드 트리 — 지시기호·식별기호 풀이

![레코드 트리](docs/screenshots/tree.png)

### ISO 2709 구조 — 디렉토리와 바이트가 어떻게 맞물리는지

디렉토리 항목을 클릭하면 같은 필드의 바이트가 16진수 덤프에서 함께 강조돼요. UTF-8 한글이 1자 = 3바이트라서 길이가 어떻게 계산되는지도 볼 수 있어요.

![ISO 2709 구조 뷰](docs/screenshots/structure.png)

### 다크 모드

![다크 모드](docs/screenshots/dark.png)

---

## 🔒 개인정보

- 레코드는 **브라우저 안에서만** 처리돼요. 서버로 보내는 데이터가 없어요.
- 최근 기록은 이 브라우저의 `localStorage`에만 저장돼요 (최대 10건).
- 공유 링크는 레코드를 압축해 주소의 `#` 뒤에 담아요. `#` 뒤는 서버로 전송되지 않아요.

## 📚 참고한 표준

필드·지시기호·식별기호 설명과 리더·008 풀이는 국립중앙도서관 「[한국문헌자동화목록형식(KORMARC) - 통합서지용 (2014)](https://librarian.nl.go.kr/kormarc/kormarc_2014/index.html)」을 기준으로 했어요.

- v0.1.0의 사전은 단행본 목록에서 자주 쓰는 **필드 31개**를 담고 있어요.
- `090`(청구기호)은 도서관마다 쓰는 방식이 달라서 일부러 넣지 않았어요.
- MARC21 레코드는 읽고 구조를 보여주지만, 풀이는 KORMARC 사전으로 **참고 표시**만 해요 (경고는 하지 않아요).

---

## 🛠 기술 스택

- **React 19** · **TypeScript** · **Vite 8**
- **Tailwind CSS v4** · **Zustand** · **lucide-react**
- **Vitest** (테스트 105개) · **oxlint**
- **GitHub Actions** → **GitHub Pages** 자동 배포

외부 라이브러리 없이 직접 구현한 것:

- ISO 2709 파서·직렬화기 (바이트 단위 길이 계산)
- KORMARC 텍스트·`.mrk` 파서
- 공유 링크 압축 (브라우저 내장 `CompressionStream`)

## 🚀 로컬에서 실행

```bash
git clone https://github.com/Dev-2A/marc-lens.git
cd marc-lens
npm install
npm run dev
```

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 (<http://localhost:5173/marc-lens/>) |
| `npm run test` | 테스트 (watch 모드) |
| `npm run test:run` | 테스트 한 번 실행 |
| `npm run lint` | oxlint 검사 |
| `npm run build` | 타입 검사 + 프로덕션 빌드 |

## 📁 폴더 구조

```
src/
├─ core/                 # UI와 무관한 순수 로직 (테스트 대상)
│  ├─ marc/              # 레코드 타입 · 상수 · 필드 그룹
│  ├─ parsers/           # KORMARC 텍스트 · .mrk · ISO 2709 파서
│  ├─ serializers/       # ISO 2709 · 텍스트 · JSON 직렬화기
│  ├─ dictionary/        # KORMARC 필드 사전 · 리더/008 정의
│  ├─ validator/         # 검사 규칙
│  ├─ iso/               # 구조 뷰용 바이트 지도
│  └─ history/           # 최근 기록 모델
├─ components/           # 화면 (input · tree · fixed · structure · export …)
├─ store/                # Zustand 스토어
├─ hooks/                # 자동 저장 · 공유 링크 열기 · 탭 제목
├─ lib/                  # 다운로드 · base64 · 공유 링크 · 시간 표시
└─ data/samples.ts       # 샘플 레코드 3종
```

## 🗺 다음 버전 (v0.2.0 후보)

- [ ] MARC21 사전과 MARC21 008 해석
- [ ] EUC-KR(KS X 1001) 인코딩 ISO 2709 파일 읽기
- [ ] 국가부호표 전체 반영
- [ ] KORMARC 2023 개정 사항 반영
- [ ] 폼으로 레코드를 만드는 빌더
- [ ] MARCXML 읽기·쓰기
- [ ] 두 레코드 비교(diff)

## 📄 라이선스

[MIT](./LICENSE)
