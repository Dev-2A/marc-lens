import type { MarcStandard, SourceFormat } from "@/core/marc/types";

/**
 * 직접 만든 가상의 서지 레코드 샘플.
 * 실제 도서관 레코드를 복사하지 않았고, ISBN·인명·출판사 모두 가상이다.
 *
 * ⚠️ 리더(24자)와 008(40자)은 끝에 공백이 있어서 템플릿 리터럴로 쓰면
 *    에디터의 "후행 공백 제거" 설정에 잘려나갈 수 있다.
 *    그래서 한 줄씩 따옴표 문자열로 쓰고 join 한다.
 * ⚠️ 텍스트 형식의 리더 길이(00000)·기본주소(00000)는 자리표시자다.
 *    ISO 2709로 변환할 때 직렬화기가 실제 값을 계산한다 (Step 4).
 */
export interface SampleRecord {
  id: string;
  title: string;
  description: string;
  standard: MarcStandard;
  format: SourceFormat;
  text: string;
}

const kormarcMonograph = [
  "LDR 00000nam  2200000 c 4500",
  "001 MLS000000001",
  "005 20261207171100",
  "008 261207s2026    ulka          001a  kor  ",
  "020    ▼a9791100000007 ▼g93020 :▼c₩22000▲",
  "040    ▼aMLS▼cMLS▲",
  "056    ▼a025.3▼26▲",
  "100 1  ▼a김사서▲",
  "245 10 ▼a마크 렌즈 입문 :▼b서지 레코드를 읽는 개발자를 위하여 /▼d김사서 지음▲",
  "260    ▼a서울 :▼b파스텔북스,▼c2026▲",
  "300    ▼a215 p. :▼b삽화 ;▼c23 cm▲",
  "504    ▼a참고문헌과 색인 수록▲",
  "653    ▼a목록법▼a서지학▼aMARC▲",
  "950 0  ▼b₩22000▲",
].join("\n");

const kormarcTranslation = [
  "LDR 00000nam  2200000 c 4500",
  "001 MLS000000002",
  "005 20261207171100",
  "008 261207s2025    ulk           000a  kor  ",
  "020    ▼a9791100000014 ▼g03800 :▼c₩18000",
  "040    ▼aMLS▼cMLS",
  "041 1  ▼akor▼hjpn",
  "100 1  ▼a야마다 하나코",
  "245 10 ▼a도서관의 조용한 알고리즘 /▼d야마다 하나코 지음 ;▼e박번역 옮김",
  "246 19 ▼a図書館の静かなアルゴリズム",
  "250    ▼a개정판",
  "260    ▼a서울 :▼b하늘색출판,▼c2025",
  "300    ▼a312 p. ;▼c21 cm",
  "490 10 ▼a문헌정보 개발자 총서 ;▼v3",
  "500    ▼a원저자명: 山田花子",
  "700 1  ▼a박번역",
  "830  0 ▼a문헌정보 개발자 총서 ;▼v3",
].join("\n");

const marc21Mrk = [
  "=LDR  00000nam a2200000 i 4500",
  "=001  mls-m21-0001",
  "=005  20261207171100.0",
  "=008  261207s2026\\\\\\\\nyua\\\\\\\\\\b\\\\\\\\001\\0\\eng\\d",
  "=020  \\\\$a9780000000002",
  "=040  \\\\$aMLS$beng$erda$cMLS",
  "=100  1\\$aRivera, Sam,$eauthor.",
  "=245  10$aCataloging for curious developers :$ba visual guide to MARC /$cSam Rivera.",
  "=264  \\1$aNew York :$bPastel Press,$c2026.",
  "=300  \\\\$axii, 240 pages :$billustrations ;$c24 cm",
  "=336  \\\\$atext$btxt$2rdacontent",
  "=504  \\\\$aIncludes bibliographical references and index.",
  "=650  \\0$aMARC formats.",
  "=650  \\0$aCataloging$xData processing.",
].join("\n");

export const SAMPLE_RECORDS: SampleRecord[] = [
  {
    id: "kormarc-monograph",
    title: "국내 단행본",
    description: "KORMARC 표시 형식 · ▼ 서브필드, ▲ 필드 종단 표시 포함",
    standard: "KORMARC",
    format: "kormarc-text",
    text: kormarcMonograph,
  },
  {
    id: "kormarc-translation",
    title: "번역서 + 총서",
    description:
      "KORMARC 표시 형식 · 041 언어, 246 원서명, 490/830 총서 · ▲ 생략",
    standard: "KORMARC",
    format: "kormarc-text",
    text: kormarcTranslation,
  },
  {
    id: "marc21-mrk",
    title: "English monograph (MARC21)",
    description: "MarcEdit .mrk 형식 · $ 서브필드, \\ 공백 표기, RDA 264/336",
    standard: "MARC21",
    format: "mrk",
    text: marc21Mrk,
  },
];
