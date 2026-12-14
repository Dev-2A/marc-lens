/**
 * 리더(24자리)와 008(40자리) 자리별 정의 — KORMARC 통합서지용(2014) 기준
 *
 * 출처: 국립중앙도서관 KORMARC 통합서지용 웹 공개본
 *  - 리더:        https://librarian.nl.go.kr/kormarc/kormarc_2014/sub/info_003.html
 *  - 008 공통:    https://librarian.nl.go.kr/kormarc/kormarc_2014/sub/00X_008_1.html
 *  - 008 도서:    https://librarian.nl.go.kr/kormarc/kormarc_2014/sub/00X_008_2.html
 *
 * ⚠️ KORMARC 008은 MARC21과 자리 구성이 다르다.
 *    (26-27 한국대학부호, 28 수정레코드, 32 목록전거, 38-39 한국정부기관부호 등)
 */

/** 자리를 어떻게 해석할지 */
export type PositionKind =
  | "code" // 한 글자 부호 → values에서 찾기
  | "multi-code" // 여러 자리 각각이 부호 (예: 008/18-21 삽화표시)
  | "auto-number" // 시스템이 계산하는 숫자 (레코드 길이, 기본번지)
  | "fixed" // 항상 같은 값이어야 하는 자리 (expected)
  | "date-yymmdd" // 입력일자
  | "year" // 발행년 1·2
  | "country" // 발행국명
  | "language" // 언어부호
  | "code-table"; // 별도 부호표가 필요한 자리 (한국대학부호 등) → 값만 보여줌

export interface PositionDef {
  start: number;
  /** 마지막 자리 (포함) */
  end: number;
  name: string;
  kind: PositionKind;
  values?: Record<string, string>;
  /** kind === 'fixed'일 때 기대값 */
  expected?: string;
  /** 한 줄 보충 설명 */
  note?: string;
}

const NOT_CODED = { "|": "부호화하지 않음" };

// ── 리더 ──────────────────────────────────────────────────
export const KORMARC_LEADER: PositionDef[] = [
  {
    start: 0,
    end: 4,
    name: "레코드 길이",
    kind: "auto-number",
    note: "레코드 종단기호까지 포함한 전체 바이트 수. 시스템이 계산해요.",
  },
  {
    start: 5,
    end: 5,
    name: "레코드 상태",
    kind: "code",
    values: {
      a: "기존 레코드를 완전수준으로 갱신",
      c: "수정 또는 변경된 레코드",
      d: "삭제할 레코드",
      n: "신규 레코드",
      p: "CIP 레코드를 완전수준으로 갱신",
    },
  },
  {
    start: 6,
    end: 6,
    name: "레코드 유형",
    kind: "code",
    values: {
      a: "문자자료(필사본 제외)",
      c: "악보(필사본 제외)",
      d: "필사 악보",
      e: "지도자료(필사본 제외)",
      f: "필사 지도자료",
      g: "평면영사자료",
      i: "음악 외 녹음자료",
      j: "음악 녹음자료",
      k: "평면비영사자료",
      m: "전자자료(컴퓨터 파일)",
      o: "키트",
      p: "복합자료",
      r: "입체자료·실물",
      t: "필사 문자자료",
      w: "고서",
    },
  },
  {
    start: 7,
    end: 7,
    name: "서지수준",
    kind: "code",
    values: {
      a: "단행자료의 구성요소",
      b: "연속간행물의 구성요소",
      c: "집서",
      d: "집서의 하위단위",
      i: "갱신자료",
      m: "단행자료",
      s: "연속간행물",
    },
  },
  {
    start: 8,
    end: 8,
    name: "제어유형",
    kind: "code",
    values: { " ": "특정 유형 없음", a: "기록물 제어" },
  },
  {
    start: 9,
    end: 9,
    name: "문자부호화체계",
    kind: "code",
    values: {
      " ": "KS X 1001",
      a: "UCS/Unicode",
      z: "KS X 1001·유니코드 외 체계",
    },
  },
  { start: 10, end: 10, name: "지시기호 자리수", kind: "fixed", expected: "2" },
  { start: 11, end: 11, name: "식별기호 자리수", kind: "fixed", expected: "2" },
  {
    start: 12,
    end: 16,
    name: "데이터 기본번지",
    kind: "auto-number",
    note: "리더 + 디렉토리 + 필드종단기호 길이. 첫 필드가 시작하는 위치예요.",
  },
  {
    start: 17,
    end: 17,
    name: "입력수준",
    kind: "code",
    values: {
      " ": "완전수준 (자료를 보고 작성)",
      "1": "완전수준 (기존 레코드 기반, 자료 미확인)",
      "2": "완전수준 미만 (자료 미확인)",
      "3": "간략수준",
      "4": "핵심수준",
      "5": "부분(예비)수준",
      "7": "최소수준",
      "8": "출판 전 수준(CIP)",
      u: "미상",
      z: "해당 없음",
    },
  },
  {
    start: 18,
    end: 18,
    name: "목록기술형식",
    kind: "code",
    values: {
      " ": "ISBD 구두점 미사용",
      a: "AACR2",
      c: "한국목록규칙(KCR) 3판 이상",
      i: "ISBD",
      k: "KORMARC 기술규칙",
      u: "미상",
    },
  },
  {
    start: 19,
    end: 19,
    name: "다권본 자원의 레코드 수준",
    kind: "code",
    values: {
      " ": "세분하지 않음 / 해당 없음",
      a: "세트",
      b: "독립표제가 있는 부분",
      c: "종속표제가 있는 부분",
    },
  },
  { start: 20, end: 20, name: "필드길이 자리수", kind: "fixed", expected: "4" },
  {
    start: 21,
    end: 21,
    name: "필드시작위치 자리수",
    kind: "fixed",
    expected: "5",
  },
  { start: 22, end: 22, name: "실행위치 자리수", kind: "fixed", expected: "0" },
  {
    start: 23,
    end: 23,
    name: "미지정 엔트리 맵 자리수",
    kind: "fixed",
    expected: "0",
  },
];

// ── 008 공통 (모든 자료유형) ───────────────────────────────
const COMMON_00_17: PositionDef[] = [
  {
    start: 0,
    end: 5,
    name: "입력일자",
    kind: "date-yymmdd",
    note: "레코드를 처음 입력한 날(YYMMDD). 수정해도 바뀌지 않아요. 수정 일시는 005에 기록해요.",
  },
  {
    start: 6,
    end: 6,
    name: "발행년유형",
    kind: "code",
    values: {
      b: "기원전",
      s: "단일 발행년",
      e: "상세 발행일자(연월일)",
      i: "집서의 전체 포괄연도",
      k: "집서 대다수의 포괄연도",
      m: "여러 해에 걸친 발행",
      p: "배포년/제작년",
      r: "복제년/원본년",
      t: "발행년/저작권년",
      n: "발행년 미상",
      q: "추정 발행년",
      c: "계속 간행 중",
      d: "간행 종료",
      u: "간행 상태 미상",
      ...NOT_CODED,
    },
  },
  { start: 7, end: 10, name: "발행년 1", kind: "year" },
  {
    start: 11,
    end: 14,
    name: "발행년 2",
    kind: "year",
    note: "단일 발행년이면 비워두고, 계속 간행 중이면 9999를 써요.",
  },
  { start: 15, end: 17, name: "발행국명", kind: "country" },
];

const COMMON_26_28: PositionDef[] = [
  {
    start: 26,
    end: 27,
    name: "한국대학부호",
    kind: "code-table",
    note: "대학 발행물이 아니면 비워요.",
  },
  {
    start: 28,
    end: 28,
    name: "수정레코드",
    kind: "code",
    values: {
      " ": "수정하지 않음",
      b: "입력 불가 문자를 공백으로 입력",
      h: "한자를 한글로 입력",
      r: "비로마자를 로마자로 입력",
      s: "레코드를 축약함",
      x: "한자 외 문자를 한글로 바꿔 입력",
      ...NOT_CODED,
    },
  },
];

const COMMON_32: PositionDef = {
  start: 32,
  end: 32,
  name: "목록전거",
  kind: "code",
  values: {
    " ": "국가서지작성기관",
    a: "자관(로컬 도서관)",
    c: "협력기관",
    d: "기타 기관",
    u: "미상",
    ...NOT_CODED,
  },
};

const COMMON_35_39: PositionDef[] = [
  { start: 35, end: 37, name: "언어", kind: "language" },
  {
    start: 38,
    end: 39,
    name: "한국정부기관부호",
    kind: "code-table",
    note: "정부기관 발행물이 아니면 비워요.",
  },
];

// ── 008 도서(BK) 전용 18-34 ───────────────────────────────
const BOOKS_18_34: PositionDef[] = [
  {
    start: 18,
    end: 21,
    name: "삽화표시",
    kind: "multi-code",
    note: "최대 4개까지 왼쪽부터 채우고 남는 자리는 비워요.",
    values: {
      " ": "해당 없음",
      a: "삽화",
      b: "지도",
      c: "초상화·인물사진",
      d: "표",
      e: "설계도",
      f: "도판",
      g: "악보",
      h: "영인물",
      i: "문장(紋章)",
      j: "계보",
      k: "서식·양식",
      l: "견본",
      m: "녹음자료",
      o: "사진",
      p: "채색장식",
      ...NOT_CODED,
    },
  },
  {
    start: 22,
    end: 22,
    name: "이용대상자 수준",
    kind: "code",
    values: {
      " ": "일반이용자용",
      a: "취학 전 아동",
      b: "초등학생",
      c: "중학생",
      d: "고등학생",
      e: "성인용",
      f: "특수계층",
      j: "아동용",
      z: "미상·세분하지 않음",
      ...NOT_CODED,
    },
  },
  {
    start: 23,
    end: 23,
    name: "개별자료 형태",
    kind: "code",
    values: {
      " ": "기타(일반 인쇄자료)",
      a: "마이크로필름",
      b: "마이크로피시",
      c: "마이크로오패크",
      d: "큰활자 인쇄자료",
      f: "점자자료",
      o: "온라인 전자자료",
      q: "직접 접근 전자자료",
      r: "인쇄물 형태로 복제된 자료",
      s: "전자자료",
      ...NOT_CODED,
    },
  },
  {
    start: 24,
    end: 25,
    name: "내용형식",
    kind: "multi-code",
    note: "최대 2개까지 왼쪽부터 채워요.",
    values: {
      " ": "해당 없음",
      a: "초록",
      b: "서지",
      c: "목록",
      d: "사전",
      e: "백과사전",
      f: "편람",
      g: "법률논문",
      i: "색인",
      j: "족보",
      k: "음반목록",
      l: "법령집",
      m: "학위논문",
      n: "조사보고",
      o: "평론",
      p: "프로그램화된 텍스트",
      q: "영화작품목록",
      r: "명감",
      s: "통계자료",
      t: "기술보고서",
      u: "표준·표준해설자료",
      v: "판례집·판례요약집",
      w: "판결보도·판결평석",
      y: "연감",
      z: "조약·협정문",
      "2": "별쇄본",
      "5": "역서(曆書)",
      "6": "만화·그래픽 노블",
      ...NOT_CODED,
    },
  },
  ...COMMON_26_28,
  {
    start: 29,
    end: 29,
    name: "회의간행물",
    kind: "code",
    values: { "0": "회의간행물이 아님", "1": "회의간행물임", ...NOT_CODED },
  },
  {
    start: 30,
    end: 30,
    name: "기념논문집",
    kind: "code",
    values: { "0": "기념논문집이 아님", "1": "기념논문집임", ...NOT_CODED },
  },
  {
    start: 31,
    end: 31,
    name: "색인",
    kind: "code",
    values: { "0": "색인 없음", "1": "색인 있음", ...NOT_CODED },
  },
  COMMON_32,
  {
    start: 33,
    end: 33,
    name: "문학형식",
    kind: "code",
    values: {
      " ": "해당 없음",
      d: "희곡·시나리오",
      e: "수필",
      f: "소설",
      h: "풍자문학",
      i: "서간문학",
      j: "단편소설(콩트 포함)",
      k: "추리소설",
      l: "논픽션",
      m: "기행문·일기문·수기",
      p: "시",
      s: "연설문",
      t: "논설문",
      u: "평론",
      v: "문집",
      w: "향가·시조·가사·구비문학",
      ...NOT_CODED,
    },
  },
  {
    start: 34,
    end: 34,
    name: "전기",
    kind: "code",
    values: {
      " ": "해당 없음",
      a: "자서전",
      b: "개인전기서",
      c: "전기물의 합저서",
      d: "전기적 정보가 포함된 자료",
      ...NOT_CODED,
    },
  },
];

/** 도서(문자자료 단행본 등)용 008 전체 */
export const KORMARC_008_BOOKS: PositionDef[] = [
  ...COMMON_00_17,
  ...BOOKS_18_34,
  ...COMMON_35_39,
];

/** 도서가 아닌 자료: 공통 자리만 (18-34 중 공통인 26-28, 32 포함) */
export const KORMARC_008_COMMON_ONLY: PositionDef[] = [
  ...COMMON_00_17,
  ...COMMON_26_28,
  COMMON_32,
  ...COMMON_35_39,
];

/**
 * 리더/06(레코드 유형)·07(서지수준)을 보고 008의 도서용 정의를 쓸 수 있는지 판단.
 * 도서(BK) = 문자자료(a) 또는 필사 문자자료(t) + 서지수준 a/c/d/m
 */
export function isBooksLeader(leader: string): boolean {
  const type = leader.charAt(6);
  const level = leader.charAt(7);
  // ''.includes 검사는 항상 true라서 빈 문자를 먼저 걸러낸다
  return (
    type !== "" && level !== "" && "at".includes(type) && "acdm".includes(level)
  );
}

/** 언어부호 일부 (MARC 언어부호 체계). 나머지는 부호만 보여준다 */
export const COMMON_LANGUAGE_CODES: Record<string, string> = {
  kor: "한국어",
  eng: "영어",
  jpn: "일본어",
  chi: "중국어",
  fre: "프랑스어",
  ger: "독일어",
  spa: "스페인어",
  rus: "러시아어",
  mul: "다국어",
  und: "언어 미상",
  zxx: "언어 내용 없음",
  sgn: "수어",
};

/** 발행국 부호: 표준 본문에서 확인한 것만. 전체 국가부호표는 v0.2.0 */
export const KNOWN_COUNTRY_CODES: Record<string, string> = {
  ulk: "서울",
  "xx ": "발행지 미상",
  "vp ": "여러 발행지",
};
