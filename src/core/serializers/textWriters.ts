import {
  KORMARC_FIELD_END_MARK,
  KORMARC_SUBFIELD_MARK,
  MRK_BLANK,
  MRK_SUBFIELD_MARK,
} from "@/core/marc/constants";
import type { MarcRecord } from "@/core/marc/types";

export interface KormarcTextOptions {
  /** 줄 끝에 ▲(필드 종단 표시)를 붙일지 */
  fieldEndMark?: boolean;
}

/**
 * MarcRecord → KORMARC 표시 형식
 *
 *   LDR 00000nam  2200000 c 4500
 *   001 MLS000000001
 *   245 10 ▼a제목 :▼b부제 /▼d저자
 */
export function toKormarcText(
  record: MarcRecord,
  options: KormarcTextOptions = {},
): string {
  const end = options.fieldEndMark ? KORMARC_FIELD_END_MARK : "";
  const lines = [`LDR ${record.leader.raw}`];
  for (const field of record.fields) {
    if (field.kind === "control") {
      lines.push(`${field.tag} ${field.value}`);
    } else {
      const subfields = field.subfields
        .map((sf) => `${KORMARC_SUBFIELD_MARK}${sf.code}${sf.value}`)
        .join("");
      lines.push(`${field.tag} ${field.ind1}${field.ind2} ${subfields}${end}`);
    }
  }
  return lines.join("\n");
}

/** MarcEdit 규칙: 값 속 리터럴 $ 는 {dollar} 로 이스케이프 */
const escapeMrk = (value: string) =>
  value.replaceAll(MRK_SUBFIELD_MARK, "{dollar}");
/** MarcEdit 규칙: 리더·제어필드·지시기호의 공백은 \ 로 */
const blankToBackslash = (value: string) => value.replaceAll(" ", MRK_BLANK);

/**
 * MarcRecord → MarcEdit 니모닉(.mrk)
 *
 *   =LDR  00000nam\\a2200000\i\4500
 *   =245  10$aTitle :$bsubtitle /$cAuthor.
 */
export function toMrk(record: MarcRecord): string {
  const lines = [`=LDR  ${blankToBackslash(record.leader.raw)}`];
  for (const field of record.fields) {
    if (field.kind === "control") {
      lines.push(`=${field.tag}  ${blankToBackslash(escapeMrk(field.value))}`);
    } else {
      const subfields = field.subfields
        .map((sf) => `${MRK_SUBFIELD_MARK}${sf.code}${escapeMrk(sf.value)}`)
        .join("");
      lines.push(
        `=${field.tag}  ${blankToBackslash(field.ind1 + field.ind2)}${subfields}`,
      );
    }
  }
  return lines.join("\n");
}

/** MARC-in-JSON 필드 하나 */
type MarcJsonField =
  | Record<string, string>
  | Record<
      string,
      { ind1: string; ind2: string; subfields: Record<string, string>[] }
    >;

export interface MarcJson {
  leader: string;
  fields: MarcJsonField[];
}

/**
 * MarcRecord → MARC-in-JSON
 * (Ross Singer가 제안해 여러 라이브러리 도구가 쓰는 JSON 표현)
 *
 *   { "leader": "...", "fields": [ { "001": "..." },
 *     { "245": { "ind1": "1", "ind2": "0", "subfields": [ { "a": "..." } ] } } ] }
 */
export function toMarcJson(record: MarcRecord): MarcJson {
  return {
    leader: record.leader.raw,
    fields: record.fields.map((field) =>
      field.kind === "control"
        ? { [field.tag]: field.value }
        : {
            [field.tag]: {
              ind1: field.ind1,
              ind2: field.ind2,
              subfields: field.subfields.map((sf) => ({ [sf.code]: sf.value })),
            },
          },
    ),
  };
}
