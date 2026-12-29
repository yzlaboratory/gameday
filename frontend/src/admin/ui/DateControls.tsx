import {
  Button as AriaButton,
  Calendar,
  CalendarCell,
  CalendarGrid,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  Group,
  Header,
  Heading,
  I18nProvider,
  Label,
  Popover,
  TimeField,
} from "react-aria-components";
import {
  parseDate,
  parseTime,
  type CalendarDate,
  type Time,
} from "@internationalized/date";
import * as Icons from "./Icons";

function parseDateValue(value: string): CalendarDate | null {
  if (!value) return null;
  try {
    return parseDate(value);
  } catch {
    return null;
  }
}

function parseTimeValue(value: string): Time {
  try {
    return parseTime(value);
  } catch {
    return parseTime("00:00");
  }
}

export function DateFieldInput(
  props: Readonly<{
    label: string;
    value: string;
    onChange: (value: string) => void;
    className?: string;
  }>,
) {
  const { label, value, onChange, className = "" } = props;
  return (
    <div className={`block ${className}`.trim()}>
      <span
        className="mb-1 block text-[11px] caps"
        style={{ color: "var(--ink-3)" }}
      >
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        <I18nProvider locale="de-DE">
          <DatePicker
            granularity="day"
            value={parseDateValue(value)}
            onChange={(next) => onChange(next ? next.toString() : "")}
            className="min-w-0 flex-1"
          >
          <Label className="sr-only">{label}</Label>
          <Group className="cs-input rac-group flex items-center gap-1">
            <DateInput className="rac-date-input flex min-w-0 flex-1 items-center gap-0.5">
              {(segment) => (
                <DateSegment segment={segment} className="rac-segment" />
              )}
            </DateInput>
            <AriaButton
              className="cs-focus inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
              style={{ color: "var(--ink-2)", background: "var(--paper-3)" }}
            >
              <Icons.Calendar size={13} />
            </AriaButton>
          </Group>
          <Popover className="admin-shell rac-popover" offset={6}>
            <Dialog className="rac-dialog">
              <Calendar>
                <Header className="mb-2 flex items-center justify-between gap-2">
                  <AriaButton
                    slot="previous"
                    className="cs-focus inline-flex h-7 w-7 items-center justify-center rounded-md"
                    style={{
                      color: "var(--ink-2)",
                      background: "var(--paper-3)",
                    }}
                  >
                    <Icons.Chevron size={12} className="rotate-180" />
                  </AriaButton>
                  <Heading className="text-[13px] font-medium" />
                  <AriaButton
                    slot="next"
                    className="cs-focus inline-flex h-7 w-7 items-center justify-center rounded-md"
                    style={{
                      color: "var(--ink-2)",
                      background: "var(--paper-3)",
                    }}
                  >
                    <Icons.Chevron size={12} />
                  </AriaButton>
                </Header>
                <CalendarGrid className="border-separate border-spacing-0.5">
                  {(date) => <CalendarCell date={date} className="rac-cell" />}
                </CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
        </I18nProvider>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="cs-focus h-8 shrink-0 rounded-md px-2 text-[12px]"
            style={{ color: "var(--ink-2)", background: "var(--paper-3)" }}
          >
            Leeren
          </button>
        )}
      </div>
    </div>
  );
}

export function TimeFieldInput(
  props: Readonly<{
    label: string;
    value: string;
    onChange: (value: string) => void;
  }>,
) {
  const { label, value, onChange } = props;
  return (
    <I18nProvider locale="de-DE">
      <TimeField
        granularity="minute"
        hourCycle={24}
        value={parseTimeValue(value)}
        onChange={(next) => next && onChange(next.toString().slice(0, 5))}
        className="block"
      >
        <Label
          className="mb-1 block text-[11px] caps"
          style={{ color: "var(--ink-3)" }}
        >
          {label}
        </Label>
        <DateInput className="cs-input rac-date-input flex items-center gap-0.5">
          {(segment) => (
            <DateSegment segment={segment} className="rac-segment" />
          )}
        </DateInput>
      </TimeField>
    </I18nProvider>
  );
}
