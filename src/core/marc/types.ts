/**
 * MARC 레코드 도메인 모델 (AST)
 *
 * 세 가지 입력 형식(KORMARC 표시 형식 / MarcEdit .mrk / ISO 2709)을
 * 파서가 모두 이 하나의 모델로 변환하고, 화면은 이 모델만 보고 그린다.
 */

/** 서지 표준 */
export type MarcStandard = "KORMARC" | "MARC21";

/** 원본 입력 형식 */
export type SourceFormat = "kormarc-text" | "mrk" | "iso2709";

/**
 * 원본 안에서의 위치 (start 포함, end 미포함)
 * - 텍스트 형식: 문자(code unit) 오프셋
 * - ISO 2709: 바이트 오프셋 ← 한글은 UTF-8에서 3바이트라 둘이 다르다!
 */
export interface SourceSpan {
  start: number;
  end: number;
}

/** 리더: 항상 24자리 고정 길이 */
export interface Leader {
  raw: string;
  span?: SourceSpan;
}

/** 서브필드: 식별기호 1자리 + 값 (예: ▼a 본서명) */
export interface Subfield {
  code: string;
  value: string;
  span?: SourceSpan;
}

interface FieldBase {
  /** 화면에서 트리 ↔ 원본 뷰를 연결하기 위한 안정적인 id (예: "f-3") */
  id: string;
  /** 3자리 태그 (예: "245") */
  tag: string;
  span?: SourceSpan;
}

/** 제어필드(00X): 지시기호와 서브필드 없이 값만 가진다 */
export interface ControlField extends FieldBase {
  kind: "control";
  value: string;
}

/** 데이터필드(010~999): 지시기호 2개 + 서브필드 목록 */
export interface DataField extends FieldBase {
  kind: "data";
  /** 제1지시기호. 공백은 ' ' 로 정규화해서 저장 */
  ind1: string;
  /** 제2지시기호. 공백은 ' ' 로 정규화해서 저장 */
  ind2: string;
  subfields: Subfield[];
}

export type MarcField = ControlField | DataField;

/** ISO 2709 디렉토리 항목: 태그(3) + 필드 길이(4) + 시작 위치(5) = 12바이트 */
export interface DirectoryEntry {
  tag: string;
  /** 필드 길이(바이트, 필드 종단기호 포함) */
  length: number;
  /** 데이터 영역 시작(base address)부터의 상대 위치(바이트) */
  start: number;
  /** 이 디렉토리 항목 자체가 원본에서 차지하는 위치 */
  span: SourceSpan;
  /** 이 항목이 가리키는 필드 id */
  fieldId: string;
}

/** ISO 2709에서 읽어 들였을 때만 채워지는 구조 정보 */
export interface IsoStructure {
  recordLength: number;
  baseAddress: number;
  directory: DirectoryEntry[];
  directorySpan: SourceSpan;
  totalBytes: number;
}

/** 레코드 1건 */
export interface MarcRecord {
  leader: Leader;
  fields: MarcField[];
  iso?: IsoStructure;
}

export type IssueSeverity = "error" | "warning" | "info";

/** 파싱·검사 중 발견한 문제 */
export interface MarcIssue {
  severity: IssueSeverity;
  /** 프로그램용 식별 코드 (예: "LEADER_LENGTH") */
  code: string;
  /** 사용자에게 보여줄 한국어 메시지 */
  message: string;
  /** 관련 필드 id (있으면 트리에서 하이라이트) */
  fieldId?: string;
  /** 텍스트 형식일 때 1부터 시작하는 줄 번호 */
  line?: number;
  span?: SourceSpan;
}

/** 파서의 공통 반환 타입 */
export interface ParseResult {
  format: SourceFormat;
  record: MarcRecord | null;
  issues: MarcIssue[];
}
