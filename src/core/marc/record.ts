import { BLANK_ALIASES, LEADER_ID, VISIBLE_BLANK } from "./constants";
import type {
  ControlField,
  DataField,
  MarcField,
  MarcRecord,
  MarcStandard,
  SourceFormat,
} from "./types";

/** 제어필드 태그(001~009)인지. "LDR"/"000"은 리더라 여기 포함하지 않는다 */
export function isControlTag(tag: string): boolean {
  return /^00[1-9]$/.test(tag);
}

/** 3자리 숫자 태그인지 (MARC 표준 범위 010~999 + 제어필드) */
export function isValidTag(tag: string): boolean {
  return /^\d{3}$/.test(tag) && tag !== "000";
}

export function isControlField(field: MarcField): field is ControlField {
  return field.kind === "control";
}

export function isDataField(field: MarcField): field is DataField {
  return field.kind === "data";
}

/** 공백 별칭(_ # \ ␣)을 실제 공백 ' '으로 정규화 */
export function normalizeIndicator(ch: string): string {
  return (BLANK_ALIASES as readonly string[]).includes(ch) ? " " : ch;
}

/** 화면 표시용: 공백 지시기호를 ␣ 로 바꿈 */
export function displayIndicator(ch: string): string {
  return ch === " " ? VISIBLE_BLANK : ch;
}

/** 특정 태그의 필드 전부 */
export function findFields(record: MarcRecord, tag: string): MarcField[] {
  return record.fields.filter((f) => f.tag === tag);
}

/** 데이터필드에서 특정 식별기호의 값 전부 */
export function getSubfieldValues(field: DataField, code: string): string[] {
  return field.subfields.filter((s) => s.code === code).map((s) => s.value);
}

/** 레코드에서 대표 서명(245 ▼a)을 꺼냄. 최근 기록 목록 제목 등에 사용 */
export function getTitleProper(record: MarcRecord): string | null {
  const field = record.fields.find(
    (f): f is DataField => f.tag === "245" && isDataField(f),
  );
  if (!field) return null;
  const value = getSubfieldValues(field, "a")[0];
  // 끝에 붙은 구두점( / : ; = . ) 정리
  return value ? value.replace(/\s*[/:;=.]\s*$/, "").trim() : null;
}

/**
 * 원본 위치(offset)를 포함하는 리더/필드의 id를 찾는다.
 * 입력창 커서 위치 → 트리 선택 연동에 사용 (텍스트 형식 전용)
 */
export function findIdAtOffset(
  record: MarcRecord,
  offset: number,
): string | null {
  const inside = (span?: { start: number; end: number }) =>
    span !== undefined && offset >= span.start && offset <= span.end;
  if (inside(record.leader.span)) return LEADER_ID;
  return record.fields.find((f) => inside(f.span))?.id ?? null;
}

/**
 * 레코드가 어느 표준으로 작성됐는지 추정한다. (v0.1.0의 간단한 휴리스틱)
 * - KORMARC 표시 형식(▼)으로 들어왔으면 KORMARC
 * - .mrk(MarcEdit)로 들어왔으면 MARC21
 * - ISO 2709는 245의 책임표시 식별기호로 구분: KORMARC은 ▼d/▼e, MARC21은 ▼c
 */
export function inferStandard(
  record: MarcRecord,
  format: SourceFormat,
): MarcStandard {
  if (format === "kormarc-text") return "KORMARC";
  if (format === "mrk") return "MARC21";
  const f245 = record.fields.find(
    (f): f is DataField => f.tag === "245" && isDataField(f),
  );
  const codes = new Set(f245?.subfields.map((s) => s.code));
  if (codes.has("c") && !codes.has("d")) return "MARC21";
  return "KORMARC";
}
