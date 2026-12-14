import {
  COMMON_LANGUAGE_CODES,
  KNOWN_COUNTRY_CODES,
  type PositionDef,
} from "./fixedFields";

/**
 * ok: 정의된 값 / warn: 정의에 없는 값·형식 오류 / auto: 시스템 계산값 / info: 부호표가 필요한 값 등
 */
export type PositionStatus = "ok" | "warn" | "auto" | "info";

export interface PositionReading {
  start: number;
  end: number;
  name: string;
  /** 실제 들어 있는 값 (원문 그대로) */
  value: string;
  /** 사람이 읽는 풀이 */
  meaning: string;
  status: PositionStatus;
  note?: string;
}

const isBlank = (s: string) => s.trim().length === 0;

function readCode(
  value: string,
  def: PositionDef,
): Pick<PositionReading, "meaning" | "status"> {
  const meaning = def.values?.[value];
  return meaning !== undefined
    ? { meaning, status: "ok" }
    : { meaning: `정의되지 않은 값 '${value}'`, status: "warn" };
}

/** 여러 자리 각각이 부호인 경우 (예: 삽화표시 "ab  " → 삽화, 지도) */
function readMultiCode(
  value: string,
  def: PositionDef,
): Pick<PositionReading, "meaning" | "status"> {
  if (isBlank(value))
    return { meaning: def.values?.[" "] ?? "해당 없음", status: "ok" };
  if (/^\|+$/.test(value)) return { meaning: "부호화하지 않음", status: "ok" };

  const meanings: string[] = [];
  let status: PositionReading["status"] = "ok";
  for (const ch of value.replace(/ +$/, "")) {
    const m = ch === " " ? undefined : def.values?.[ch];
    if (m === undefined) {
      status = "warn";
      meanings.push(ch === " " ? "(중간 공백)" : `정의되지 않은 값 '${ch}'`);
    } else meanings.push(m);
  }
  return { meaning: meanings.join(", "), status };
}

function readDate(value: string): Pick<PositionReading, "meaning" | "status"> {
  const m = /^(\d{2})(\d{2})(\d{2})$/.exec(value);
  if (!m) return { meaning: "YYMMDD 숫자 6자리가 아니에요", status: "warn" };
  const [, yy, mm, dd] = m;
  const month = Number(mm);
  const day = Number(dd);
  if (month < 1 || month > 12 || day < 1 || day > 31)
    return { meaning: "날짜 범위를 벗어났어요", status: "warn" };
  return { meaning: `${yy}년 ${month}월 ${day}일`, status: "ok" };
}

function readYear(value: string): Pick<PositionReading, "meaning" | "status"> {
  if (isBlank(value)) return { meaning: "해당 없음", status: "ok" };
  if (value === "9999") return { meaning: "계속 간행 중", status: "ok" };
  if (value === "||||") return { meaning: "부호화하지 않음", status: "ok" };
  if (value === "uuuu") return { meaning: "연도 미상", status: "ok" };
  if (/^\d{4}$/.test(value))
    return { meaning: `${Number(value)}년`, status: "ok" };
  if (/^[\du]{4}$/.test(value))
    return {
      meaning: `${value.replaceAll("u", "?")}년 (일부 자리 미상)`,
      status: "ok",
    };
  return { meaning: "4자리 연도 형식이 아니에요", status: "warn" };
}

function readCountry(
  value: string,
): Pick<PositionReading, "meaning" | "status"> {
  const known = KNOWN_COUNTRY_CODES[value];
  if (known) return { meaning: known, status: "ok" };
  if (isBlank(value) || value.includes("|"))
    return {
      meaning: "발행국명은 비우거나 |로 채울 수 없어요",
      status: "warn",
    };
  return {
    meaning: `부호 '${value.trim()}' (국가부호표 풀이는 v0.2.0 예정)`,
    status: "info",
  };
}

function readLanguage(
  value: string,
): Pick<PositionReading, "meaning" | "status"> {
  if (isBlank(value)) return { meaning: "해당 없음", status: "ok" };
  if (value === "|||") return { meaning: "부호화하지 않음", status: "ok" };
  const known = COMMON_LANGUAGE_CODES[value];
  if (known) return { meaning: known, status: "ok" };
  if (/^[a-z]{3}$/.test(value))
    return { meaning: `언어부호 '${value}'`, status: "info" };
  return { meaning: "언어부호는 영문 소문자 3자리예요", status: "warn" };
}

/** 고정길이 문자열을 자리 정의에 따라 풀이한다 */
export function interpretFixed(
  raw: string,
  defs: PositionDef[],
): PositionReading[] {
  return defs.map((def) => {
    const value = raw
      .slice(def.start, def.end + 1)
      .padEnd(def.end - def.start + 1, " ");
    const base = {
      start: def.start,
      end: def.end,
      name: def.name,
      value,
      note: def.note,
    };

    switch (def.kind) {
      case "code":
        return { ...base, ...readCode(value, def) };
      case "multi-code":
        return { ...base, ...readMultiCode(value, def) };
      case "auto-number":
        if (!/^\d+$/.test(value))
          return { ...base, meaning: "숫자가 아니에요", status: "warn" };
        // 텍스트 형식 레코드는 보통 00000 같은 자리표시자를 넣어 둔다
        return Number(value) === 0
          ? {
              ...base,
              meaning: "자리표시자 (ISO 2709로 바꿀 때 계산돼요)",
              status: "auto",
            }
          : {
              ...base,
              meaning: `${Number(value).toLocaleString()} (시스템 계산값)`,
              status: "auto",
            };
      case "fixed":
        return value === def.expected
          ? { ...base, meaning: `항상 ${def.expected}`, status: "ok" }
          : { ...base, meaning: `${def.expected}이어야 해요`, status: "warn" };
      case "date-yymmdd":
        return { ...base, ...readDate(value) };
      case "year":
        return { ...base, ...readYear(value) };
      case "country":
        return { ...base, ...readCountry(value) };
      case "language":
        return { ...base, ...readLanguage(value) };
      case "code-table":
        return isBlank(value)
          ? { ...base, meaning: "해당 없음", status: "ok" }
          : {
              ...base,
              meaning: `부호 '${value}' (부호표 풀이는 v0.2.0 예정)`,
              status: "info",
            };
    }
  });
}
