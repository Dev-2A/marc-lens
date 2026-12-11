import type { FieldDef, IndicatorDef, SubfieldDef } from "./types";

/**
 * KORMARC 통합서지용 필드 사전 (MVP: 자주 쓰는 31개 필드)
 *
 * 출처: 국립중앙도서관, 「한국문헌자동화목록형식(KORMARC) - 통합서지용」(2014) 웹 공개본
 *       https://librarian.nl.go.kr/kormarc/kormarc_2014/index.html
 * - 필드명·지시기호 값·식별기호명·반복 여부는 표준과 대조해 옮겼다.
 * - description 문장은 표준 본문을 베끼지 않고 직접 요약해서 썼다.
 * - 2023년 개정판과의 차이는 v0.2.0에서 반영 예정.
 */

/** 지시기호 미정의 (공백만 허용) */
const UNDEFINED: IndicatorDef = { values: { " ": "미정의" } };

/** 거의 모든 데이터필드에 공통으로 붙는 식별기호 */
const LINKAGE: Record<string, SubfieldDef> = {
  "6": { name: "대체문자 연결", repeatable: false },
  "8": { name: "필드 링크와 일련번호", repeatable: true },
};

const sf = (name: string, repeatable: boolean): SubfieldDef => ({
  name,
  repeatable,
});

/** 인명 표목(100/700) 공통 식별기호 */
const PERSONAL_NAME_SUBFIELDS: Record<string, SubfieldDef> = {
  a: sf("개인명", false),
  b: sf("이름에 포함된 세계 숫자", false),
  c: sf("이름과 관련된 정보(직위·칭호 등)", true),
  d: sf("생몰년", false),
  e: sf("역할어", true),
  f: sf("저작 연도", false),
  g: sf("기타 정보", false),
  j: sf("속성 한정어", true),
  k: sf("형식부표목", true),
  l: sf("저작의 언어", false),
  n: sf("책·권차, 편차", true),
  p: sf("저작의 편제", true),
  q: sf("이름의 완전형", false),
  t: sf("저작의 표제", false),
  u: sf("소속", false),
  "0": sf("전거레코드 제어번호 또는 표준번호", true),
  "4": sf("역할어 부호", true),
};

/** 단체명 표목(110/710) 공통 식별기호 */
const CORPORATE_NAME_SUBFIELDS: Record<string, SubfieldDef> = {
  a: sf("기본요소(단체명)", false),
  b: sf("하위기관", true),
  c: sf("회의장소", false),
  d: sf("회의일자 또는 조약체결일자", true),
  e: sf("역할어", true),
  f: sf("저작 연도", false),
  g: sf("기타 정보", false),
  k: sf("형식부표목", true),
  l: sf("저작의 언어", false),
  n: sf("분과·부회·회의 회차", true),
  p: sf("저작의 편제", true),
  t: sf("저작의 표제", false),
  u: sf("소속", false),
  "0": sf("전거레코드 제어번호 또는 표준번호", true),
  "4": sf("역할어 부호", true),
};

const PERSONAL_NAME_TYPE: IndicatorDef = {
  label: "개인명의 유형",
  values: {
    "0": "성으로 시작하지 않는 이름",
    "1": "성으로 시작하는 이름",
    "3": "가계명",
  },
};

const INITIAL_ARTICLE_DISPLAY: IndicatorDef = {
  label: "관제 및 관사 출력형태",
  values: { "0": "그대로 인쇄", "1": "원괄호를 제외하고 인쇄" },
};

const PUBLICATION_SEQUENCE: IndicatorDef = {
  label: "발행사항의 순차",
  values: {
    " ": "해당 없음 / 정보 없음 / 최초",
    "2": "중간",
    "3": "현행 / 최근",
  },
};

const FIELDS: FieldDef[] = [
  // ── 00X 제어필드 ──────────────────────────────────────────
  {
    tag: "001",
    name: "제어번호",
    repeatable: false,
    level: "mandatory",
    description:
      "레코드를 만든 기관이 붙인 고유 번호. 레코드를 식별하고 처리하는 열쇠 역할을 해요.",
  },
  {
    tag: "003",
    name: "제어번호 식별기호",
    repeatable: false,
    description: "001 제어번호를 부여한 기관을 나타내는 부호예요.",
  },
  {
    tag: "005",
    name: "최종 처리일시",
    repeatable: false,
    description:
      "레코드를 마지막으로 처리한 날짜와 시각. 연월일시분초 형태로 기록해요.",
  },
  {
    tag: "006",
    name: "부호화정보필드 - 부가적 자료특성",
    repeatable: true,
    description:
      "008만으로 표현하기 어려운 다른 자료유형의 특성을 고정길이로 덧붙여요.",
  },
  {
    tag: "007",
    name: "형태기술필드",
    repeatable: true,
    description:
      "자료의 물리적 형태(지도·영상·전자자료 등)를 고정길이 부호로 기록해요.",
  },
  {
    tag: "008",
    name: "부호화정보필드",
    repeatable: false,
    level: "mandatory",
    description:
      "입력일자·발행년·발행국·언어 등을 자리(position)마다 정해진 의미로 담는 40자리 고정길이 필드예요.",
  },

  // ── 01X-09X 숫자와 부호 ──────────────────────────────────
  {
    tag: "020",
    name: "국제표준도서번호(ISBN)",
    repeatable: true,
    level: "if-applicable",
    description:
      "ISBN과 부가기호, 입수조건(가격 등)을 기록해요. 세트와 낱권 ISBN을 따로 둘 수 있어요.",
    ind1: {
      label: "세트 여부",
      values: { " ": "낱권 ISBN", "1": "세트 ISBN" },
    },
    ind2: UNDEFINED,
    subfields: {
      a: sf("국제표준도서번호", false),
      c: sf("입수조건", false),
      g: sf("부가기호", false),
      z: sf("취소·무효 ISBN", true),
      ...LINKAGE,
    },
  },
  {
    tag: "040",
    name: "목록작성기관",
    repeatable: false,
    level: "mandatory",
    description:
      "이 레코드를 처음 만들고, 입력하고, 수정한 기관의 부호를 기록해요.",
    ind1: UNDEFINED,
    ind2: UNDEFINED,
    subfields: {
      a: sf("최초 목록작성기관", false),
      b: sf("목록언어", false),
      c: sf("입력기관", false),
      d: sf("수정기관", true),
      e: sf("기술규칙", false),
      ...LINKAGE,
    },
  },
  {
    tag: "041",
    name: "언어부호",
    repeatable: true,
    level: "if-applicable",
    description:
      "본문·요약·원저작 등의 언어를 부호로 기록해요. 번역서라면 원저작의 언어도 함께 적어요.",
    ind1: {
      label: "번역물 표시",
      values: {
        " ": "해당정보 없음",
        "0": "번역물이 아님",
        "1": "번역물이거나 번역물을 포함",
      },
    },
    ind2: {
      label: "부호의 정보원",
      values: { " ": "MARC 언어구분 부호", "7": "▼2에 명시한 정보원" },
    },
    subfields: {
      a: sf("본문 언어", true),
      b: sf("요약·초록 언어", true),
      d: sf("노래·말로 된 본문의 언어", true),
      e: sf("가사의 언어", true),
      f: sf("내용목차의 언어", true),
      g: sf("딸림자료의 언어", true),
      h: sf("원저작의 언어", true),
      j: sf("자막의 언어", true),
      k: sf("중역의 언어", true),
      m: sf("딸림자료의 원어", true),
      n: sf("가사의 원어", true),
      "2": sf("부호의 정보원", false),
      ...LINKAGE,
    },
  },
  {
    tag: "049",
    name: "소장사항",
    repeatable: false,
    level: "optional",
    description:
      "이 기관이 가진 자료의 등록번호·권차·복본·별치 정보를 기록하는 로컬 필드예요.",
    ind1: {
      label: "배가위치",
      values: {
        "0": "모든 자료가 같은 곳에 배가됨",
        "1": "자료의 배가 위치가 서로 다름",
      },
    },
    ind2: UNDEFINED,
    subfields: {
      a: sf("소장기관부호", false),
      l: sf("등록번호", true),
      v: sf("권·연차기호", true),
      c: sf("복본기호", true),
      f: sf("별치기호", true),
    },
  },
  {
    tag: "056",
    name: "한국십진분류기호(KDC)",
    repeatable: true,
    level: "if-applicable",
    description: "KDC 분류기호와 도서기호, 사용한 KDC 판을 기록해요.",
    ind1: UNDEFINED,
    ind2: UNDEFINED,
    subfields: {
      a: sf("한국십진분류기호", true),
      b: sf("도서기호", false),
      "2": sf("판표시", false),
      "8": LINKAGE["8"],
    },
  },
  {
    tag: "082",
    name: "듀이십진분류기호(DDC)",
    repeatable: true,
    level: "optional",
    description: "DDC 분류기호와 사용한 판, 부여 기관을 기록해요.",
    ind1: { label: "판의 유형", values: { "0": "완전판", "1": "요약판" } },
    ind2: {
      label: "분류기호 부여 정보원",
      values: {
        " ": "해당정보 없음",
        "0": "LC에서 부여",
        "1": "국립중앙도서관에서 부여",
        "4": "그 밖의 기관에서 부여",
      },
    },
    subfields: {
      a: sf("듀이십진분류기호", true),
      b: sf("도서기호", false),
      m: sf("표준·임의규정 표시", false),
      q: sf("부여기관", false),
      "2": sf("판표시", false),
      ...LINKAGE,
    },
  },

  // ── 1XX 기본표목 ─────────────────────────────────────────
  {
    tag: "100",
    name: "기본표목 - 개인명",
    repeatable: false,
    level: "if-applicable",
    description:
      "저작에 주된 책임이 있는 개인을 표목으로 기록해요. 검색과 저자 집중의 기준이 돼요.",
    ind1: PERSONAL_NAME_TYPE,
    ind2: UNDEFINED,
    subfields: { ...PERSONAL_NAME_SUBFIELDS, ...LINKAGE },
  },
  {
    tag: "110",
    name: "기본표목 - 단체명",
    repeatable: false,
    level: "if-applicable",
    description:
      "저작에 주된 책임이 있는 단체(기관·회사 등)를 표목으로 기록해요.",
    ind1: UNDEFINED,
    ind2: UNDEFINED,
    subfields: { ...CORPORATE_NAME_SUBFIELDS, ...LINKAGE },
  },

  // ── 20X-24X 표제 ─────────────────────────────────────────
  {
    tag: "245",
    name: "표제와 책임표시사항",
    repeatable: false,
    level: "mandatory",
    description:
      "자료에 나타난 그대로의 표제와 저작자 표시를 기록하는 핵심 필드예요.",
    ind1: {
      label: "표제의 부출",
      values: {
        "0": "표제를 부출하지 않음",
        "1": "표제를 부출함",
        "2": "관제를 포함해서 표제를 부출함",
      },
    },
    ind2: INITIAL_ARTICLE_DISPLAY,
    subfields: {
      a: sf("본표제", true),
      b: sf("표제 관련 정보", true),
      d: sf("첫 번째 책임표시", true),
      e: sf("두 번째 이하의 책임표시", true),
      f: sf("수집 자료의 전체 포괄연도", false),
      g: sf("수집 자료 중 대다수의 포괄연도", false),
      h: sf("자료유형표시", false),
      k: sf("형식", true),
      n: sf("권차 또는 편차", true),
      p: sf("권제 또는 편제", true),
      s: sf("판(version)", false),
      x: sf("대등표제", true),
      ...LINKAGE,
    },
  },
  {
    tag: "246",
    name: "여러 형태의 표제",
    repeatable: true,
    level: "if-applicable",
    description:
      "본표제와 다른 표제(원표제·표지표제·대등표제 등)를 기록해서 그 표제로도 찾을 수 있게 해요.",
    ind1: {
      label: "주기 및 표제부출 제어",
      values: {
        "0": "주기함, 표제부출 안 함",
        "1": "주기함, 표제부출함",
        "2": "주기 안 함, 표제부출 안 함",
        "3": "주기 안 함, 표제부출함",
      },
    },
    ind2: {
      label: "표제의 유형",
      values: {
        " ": "표출어 생성 안 함",
        "0": "검색용 부분표제",
        "1": "대등표제",
        "2": "식별표제",
        "3": "기타표제",
        "4": "표지표제",
        "5": "부표제지표제",
        "6": "권두표제",
        "7": "난외표제",
        "8": "책등표제",
        "9": "원표제",
      },
    },
    subfields: {
      a: sf("본표제 / 간략표제", false),
      b: sf("표제 관련 정보", false),
      f: sf("권·연차표시", false),
      g: sf("기타정보", false),
      h: sf("자료유형표시", false),
      i: sf("설명어구", false),
      n: sf("권차·편차", true),
      p: sf("권제·편제", true),
      "5": sf("필드 적용 기관", false),
      ...LINKAGE,
    },
  },

  // ── 250-28X 판·발행 ──────────────────────────────────────
  {
    tag: "250",
    name: "판사항",
    repeatable: false,
    level: "if-applicable",
    description: "개정판·증보판처럼 판을 구별하는 표시를 기록해요.",
    ind1: UNDEFINED,
    ind2: UNDEFINED,
    subfields: {
      a: sf("판표시", false),
      b: sf("해당 판의 책임표시", false),
      ...LINKAGE,
    },
  },
  {
    tag: "260",
    name: "발행, 배포, 간사 사항",
    repeatable: true,
    level: "if-applicable",
    description:
      "발행지·발행처·발행년을 기록해요. 인쇄·제작 정보도 함께 적을 수 있어요.",
    ind1: PUBLICATION_SEQUENCE,
    ind2: UNDEFINED,
    subfields: {
      a: sf("발행지·배포지", true),
      b: sf("발행처·배포처", true),
      c: sf("발행년·배포년", true),
      e: sf("제작지·인쇄지", true),
      f: sf("제작처·인쇄처", true),
      g: sf("제작년·인쇄년", true),
      "3": sf("자료 범위지정", false),
      ...LINKAGE,
    },
  },
  {
    tag: "264",
    name: "생산, 발행, 배포, 제작, 저작권표시",
    repeatable: true,
    description:
      "생산·발행·배포·제작·저작권 정보를 기능별로 나눠 기록해요. 제2지시기호로 어떤 기능인지 구분해요.",
    ind1: {
      label: "순차",
      values: {
        " ": "해당 없음 / 정보 없음 / 최초",
        "2": "중간",
        "3": "현행 / 최근",
      },
    },
    ind2: {
      label: "기능",
      values: {
        "0": "생산",
        "1": "발행",
        "2": "배포",
        "3": "제작",
        "4": "저작권표시연도",
      },
    },
    subfields: {
      a: sf("생산지·발행지·배포지·제작지", true),
      b: sf("생산처·발행처·배포처·제작처", true),
      c: sf("연도(생산·발행·배포·제작·저작권)", true),
      "3": sf("자료 범위지정", false),
      ...LINKAGE,
    },
  },

  // ── 3XX 형태사항 ─────────────────────────────────────────
  {
    tag: "300",
    name: "형태사항",
    repeatable: true,
    level: "mandatory",
    description: "쪽수·삽화·크기·딸림자료 같은 자료의 물리적 모습을 기록해요.",
    ind1: UNDEFINED,
    ind2: UNDEFINED,
    subfields: {
      a: sf("특정자료종별과 수량", true),
      b: sf("기타 물리적 특성", false),
      c: sf("크기", true),
      e: sf("딸림자료", false),
      f: sf("단위의 유형", true),
      g: sf("단위의 크기", true),
      "3": sf("자료 범위지정", false),
      ...LINKAGE,
    },
  },

  // ── 4XX 총서 ────────────────────────────────────────────
  {
    tag: "490",
    name: "총서사항",
    repeatable: true,
    level: "if-applicable",
    description:
      "자료에 나타난 총서명과 총서번호를 기록해요. 총서로 찾게 하려면 8XX에 부출해요.",
    ind1: {
      label: "총서 부출 여부",
      values: { "0": "총서를 부출하지 않음", "1": "총서를 부출함" },
    },
    ind2: INITIAL_ARTICLE_DISPLAY,
    subfields: {
      a: sf("총서사항", true),
      v: sf("총서번호", true),
      x: sf("ISSN", true),
      "3": sf("자료 범위지정", false),
      ...LINKAGE,
    },
  },

  // ── 5XX 주기 ────────────────────────────────────────────
  {
    tag: "500",
    name: "일반주기",
    repeatable: true,
    level: "optional",
    description:
      "다른 주기 필드에 들어가지 않는 일반적인 설명을 자유롭게 기록해요.",
    ind1: UNDEFINED,
    ind2: UNDEFINED,
    subfields: {
      a: sf("일반주기", false),
      "3": sf("자료 범위지정", false),
      "5": sf("필드 적용 기관", false),
      ...LINKAGE,
    },
  },
  {
    tag: "504",
    name: "서지 등 주기",
    repeatable: true,
    description: "참고문헌·색인 수록 여부 같은 서지적 정보를 기록해요.",
    ind1: UNDEFINED,
    ind2: UNDEFINED,
    subfields: {
      a: sf("서지 등 주기", false),
      b: sf("참고문헌의 수", false),
      ...LINKAGE,
    },
  },
  {
    tag: "505",
    name: "내용주기",
    repeatable: true,
    level: "optional",
    description:
      "수록된 작품이나 장의 목록(목차)을 기록해요. 확장형은 표제·책임표시를 식별기호로 나눠 적어요.",
    ind1: {
      label: "표출어 제어",
      values: {
        "0": '완전한 내용 ("내용:")',
        "1": '불완전한 내용 ("불완전내용:")',
        "2": '부분 내용 ("부분내용:")',
        "8": "표출어 생성 안 함",
      },
    },
    ind2: {
      label: "내용표시의 수준",
      values: { " ": "기본형 (모두 ▼a에)", "0": "확장형 (식별기호로 구분)" },
    },
    subfields: {
      a: sf("형식화된 내용주기", false),
      d: sf("첫 번째 책임표시", true),
      e: sf("두 번째 이하 책임표시", true),
      g: sf("기타 정보", true),
      n: sf("권차", true),
      t: sf("표제", true),
      u: sf("URI", true),
      ...LINKAGE,
    },
  },
  {
    tag: "520",
    name: "요약 등 주기",
    repeatable: true,
    level: "optional",
    description:
      "자료 내용의 요약·초록·해제 등을 기록해요. 제1지시기호로 앞에 붙는 표출어가 정해져요.",
    ind1: {
      label: "표출어 제어",
      values: {
        " ": "요약",
        "0": "주제",
        "1": "평론",
        "2": "범위와 내용",
        "3": "초록",
        "4": "해제",
        "8": "표출어 생성 안 함",
      },
    },
    ind2: UNDEFINED,
    subfields: {
      a: sf("요약 등 주기", false),
      b: sf("추가요약정보", false),
      c: sf("출처", false),
      u: sf("URI", true),
      "3": sf("자료 범위지정", false),
      ...LINKAGE,
    },
  },

  // ── 6XX 주제 ────────────────────────────────────────────
  {
    tag: "650",
    name: "주제명부출표목 - 일반주제명",
    repeatable: true,
    level: "if-applicable",
    description:
      "통제된 주제명표(NLSH·LCSH 등)에서 고른 주제명을 기록해요. 제2지시기호로 어떤 주제명표인지 밝혀요.",
    ind1: {
      label: "주제의 수준",
      values: {
        " ": "해당정보 없음",
        "0": "수준 없음",
        "1": "1차 수준",
        "2": "2차 수준",
      },
    },
    ind2: {
      label: "주제명표 / 시소러스",
      values: {
        "0": "LCSH",
        "1": "LC 아동문학용 주제명표",
        "2": "MeSH",
        "3": "NAL 주제명전거",
        "4": "특정 정보원 없음",
        "7": "▼2에 명시",
        "8": "국립중앙도서관 주제명표(NLSH)",
      },
    },
    subfields: {
      a: sf("일반주제명", false),
      c: sf("사건발생지", false),
      d: sf("발생일자", false),
      e: sf("역할어", false),
      v: sf("형식세목", true),
      x: sf("일반세목", true),
      y: sf("시대세목", true),
      z: sf("지리세목", true),
      "0": sf("전거레코드 제어번호 또는 표준번호", true),
      "2": sf("주제명표/시소러스", false),
      "3": sf("자료 범위지정", false),
      "4": sf("역할어 부호", true),
      ...LINKAGE,
    },
  },
  {
    tag: "653",
    name: "비통제 색인어",
    repeatable: true,
    description: "주제명표에 얽매이지 않고 자유롭게 고른 키워드를 기록해요.",
    ind1: {
      label: "색인어의 수준",
      values: {
        " ": "해당정보 없음",
        "0": "수준 없음",
        "1": "1차 수준",
        "2": "2차 수준",
      },
    },
    ind2: {
      label: "용어나 이름의 유형",
      values: {
        " ": "해당정보 없음",
        "0": "주제명",
        "1": "개인명",
        "2": "단체명",
        "3": "회의명",
        "4": "시대명",
        "5": "지명",
        "6": "장르·형태명",
      },
    },
    subfields: { a: sf("비통제 색인어", true), ...LINKAGE },
  },

  // ── 70X-75X 부출표목 ─────────────────────────────────────
  {
    tag: "700",
    name: "부출표목 - 개인명",
    repeatable: true,
    level: "if-applicable",
    description:
      "공저자·역자·편자처럼 기본표목 외에 검색되어야 할 개인을 기록해요.",
    ind1: PERSONAL_NAME_TYPE,
    ind2: {
      label: "부출표목의 유형",
      values: { " ": "해당정보 없음", "2": "분출표목" },
    },
    subfields: {
      ...PERSONAL_NAME_SUBFIELDS,
      h: sf("자료유형표시", false),
      i: sf("관계정보", true),
      m: sf("연주수단", true),
      o: sf("편곡", false),
      r: sf("장·단조", false),
      s: sf("판(version)", false),
      x: sf("ISSN", false),
      "3": sf("자료 범위지정", false),
      "5": sf("필드 적용 기관", false),
      ...LINKAGE,
    },
  },
  {
    tag: "710",
    name: "부출표목 - 단체명",
    repeatable: true,
    level: "if-applicable",
    description: "기본표목 외에 검색되어야 할 단체를 기록해요.",
    ind1: UNDEFINED,
    ind2: {
      label: "부출표목의 유형",
      values: { " ": "해당정보 없음", "2": "분출표목" },
    },
    subfields: { ...CORPORATE_NAME_SUBFIELDS, ...LINKAGE },
  },

  // ── 80X-830 총서부출표목 ─────────────────────────────────
  {
    tag: "830",
    name: "총서부출표목 - 통일표제",
    repeatable: true,
    level: "if-applicable",
    description:
      "490에 적은 총서를 통일된 형태의 표제로 부출해서 같은 총서를 모아 찾을 수 있게 해요.",
    ind1: UNDEFINED,
    ind2: INITIAL_ARTICLE_DISPLAY,
    subfields: {
      a: sf("통일표제", false),
      d: sf("조약체결일자", true),
      f: sf("저작연도", false),
      g: sf("기타 정보", false),
      h: sf("자료유형표시", false),
      k: sf("형식부표목", true),
      l: sf("저작의 언어", false),
      m: sf("연주수단", true),
      n: sf("권차", true),
      o: sf("편곡", false),
      p: sf("권차표제", true),
      r: sf("장·단조", false),
      s: sf("판(version)", false),
      t: sf("저작의 표제", false),
      v: sf("권차/순차표시", false),
      w: sf("서지레코드 제어번호", true),
      x: sf("ISSN", false),
      "0": sf("전거레코드 제어번호", true),
      "3": sf("자료 범위지정", false),
      "5": sf("필드 적용 기관", false),
      ...LINKAGE,
    },
  },

  // ── 9XX 로컬 ────────────────────────────────────────────
  {
    tag: "950",
    name: "로컬정보 - 가격",
    repeatable: true,
    description:
      "기관에서 정의해 쓰는 로컬 필드로, 자료의 가격 정보를 기록해요.",
    ind1: {
      label: "가격 표시 여부",
      values: {
        "0": "자료에 가격이 표시됨",
        "1": "자료에 가격이 표시되지 않음",
      },
    },
    ind2: UNDEFINED,
    subfields: {
      a: sf("가격의 성격(비매품·가격불명 등)", false),
      b: sf("가격(정가·합산가·권당가 등)", false),
      c: sf("가격 잡정보", false),
    },
  },
];

export const KORMARC_FIELDS: ReadonlyMap<string, FieldDef> = new Map(
  FIELDS.map((f) => [f.tag, f]),
);

export const KORMARC_SOURCE = {
  title: "한국문헌자동화목록형식(KORMARC) - 통합서지용 (2014)",
  publisher: "국립중앙도서관",
  url: "https://librarian.nl.go.kr/kormarc/kormarc_2014/index.html",
} as const;
