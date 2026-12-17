import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { LEADER_ID } from "@/core/marc/constants";
import { inferStandard } from "@/core/marc/record";
import type { MarcRecord, SourceFormat } from "@/core/marc/types";
import {
  interpretFixed,
  isBooksLeader,
  KORMARC_008_BOOKS,
  KORMARC_008_COMMON_ONLY,
  KORMARC_LEADER,
} from "@/core/dictionary";
import { useRecordStore } from "@/store/recordStore";
import { FixedFieldView } from "./FixedFieldView";
import { onTabListKeyDown } from "@/components/common/tabKeys";

type Tab = "leader" | "008";

export function FixedFieldPanel({
  record,
  format,
}: {
  record: MarcRecord;
  format: SourceFormat;
}) {
  const [tab, setTab] = useState<Tab>("leader");
  const selectedFieldId = useRecordStore((s) => s.selectedFieldId);
  const selectionNonce = useRecordStore((s) => s.selectionNonce);

  const standard = inferStandard(record, format);
  const f008 = record.fields.find((f) => f.tag === "008");
  const value008 = f008?.kind === "control" ? f008.value : null;
  const books = isBooksLeader(record.leader.raw);

  // 트리나 입력창에서 리더/008을 고르면 해당 탭으로 전환.
  // effect 대신 "렌더 중에 이전 선택과 비교" 패턴을 써서 불필요한 연쇄 렌더를 피한다.
  // (https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes)
  const selectionKey = `${selectedFieldId}:${selectionNonce}`;
  const [prevSelectionKey, setPrevSelectionKey] = useState(selectionKey);
  if (selectionKey !== prevSelectionKey) {
    setPrevSelectionKey(selectionKey);
    if (selectedFieldId === LEADER_ID) setTab("leader");
    else if (f008 && selectedFieldId === f008.id) setTab("008");
  }

  const tabButton = (key: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      id={`fixed-tab-${key}`}
      aria-selected={tab === key}
      aria-controls="fixed-tabpanel"
      tabIndex={tab === key ? 0 : -1}
      onClick={() => setTab(key)}
    >
      {label}
    </button>
  );

  return (
    <section
      aria-label="고정길이 필드 해석"
      className="rounded-2xl border border-border bg-surface p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">고정길이 필드 해석</h3>
        <div
          role="tablist"
          aria-label="해석할 고정길이 필드"
          onKeyDown={onTabListKeyDown}
          className="flex gap-1"
        >
          {tabButton("leader", "리더 (24자리)")}
          {tabButton("008", "008 (40자리)")}
        </div>
      </div>

      {standard === "MARC21" && (
        <p className="mb-3 flex items-start gap-1.5 rounded-lg bg-grp-7/10 px-3 py-2 text-xs text-grp-7">
          <TriangleAlert
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          MARC21 레코드로 보여요. 리더는 대부분 같지만 일부 값의 뜻이 다를 수
          있고, 008은 자리 구성 자체가 달라서 v0.2.0에서 지원할 예정이에요.
        </p>
      )}

      <div
        role="tabpanel"
        id="fixed-tabpanel"
        aria-labelledby={`fixed-tab-${tab}`}
      >
        {tab === "leader" && (
          <FixedFieldView
            raw={record.leader.raw}
            rows={interpretFixed(record.leader.raw, KORMARC_LEADER)}
          />
        )}

        {tab === "008" &&
          (standard === "MARC21" ? (
            <p className="py-6 text-center text-sm text-muted">
              MARC21 008 해석은 v0.2.0에서 지원할 예정이에요.
            </p>
          ) : value008 === null ? (
            <p className="py-6 text-center text-sm text-muted">
              이 레코드에는 008 필드가 없어요.
            </p>
          ) : (
            <>
              {!books && (
                <p className="mb-3 text-xs text-muted">
                  리더/06·07로 보면 도서(문자자료 단행본)가 아니라서, 자료유형별
                  자리(18-34)는 빼고 공통 자리만 풀이했어요.
                </p>
              )}
              <FixedFieldView
                raw={value008}
                rows={interpretFixed(
                  value008,
                  books ? KORMARC_008_BOOKS : KORMARC_008_COMMON_ONLY,
                )}
              />
            </>
          ))}
      </div>
    </section>
  );
}
