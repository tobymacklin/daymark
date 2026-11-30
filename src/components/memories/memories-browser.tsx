"use client";

import { useEffect, useState } from "react";
import { JournalList } from "@/components/memories/journal-list";
import { MonthCalendar } from "@/components/memories/month-calendar";
import type { Memory } from "@/features/memories/service";
import { addMonths, formatMonth, startOfWeek, yearMonthOf, type LocalDate, type YearMonth } from "@/lib/dates";

export function MemoriesBrowser({
  memories,
  dates,
  today,
}: {
  memories: Memory[];
  dates: LocalDate[];
  today: LocalDate;
}) {
  const monthsWithMemories = [...new Set(dates.map((date) => yearMonthOf(date)))].sort();
  const earliest = monthsWithMemories[0] ?? yearMonthOf(today);
  const latest = [yearMonthOf(today), monthsWithMemories[monthsWithMemories.length - 1] ?? yearMonthOf(today)]
    .sort()
    .at(-1)!;
  const [month, setMonth] = useState<YearMonth>(yearMonthOf(today));
  const [openWeeks, setOpenWeeks] = useState<Record<string, boolean>>({});
  const [scrollTarget, setScrollTarget] = useState<{ date: LocalDate; token: number } | null>(null);

  const monthMemories = memories.filter((memory) => yearMonthOf(memory.date) === month);
  const markedDates = dates.filter((date) => yearMonthOf(date) === month);

  useEffect(() => {
    if (!scrollTarget) return;
    document.getElementById(`memory-day-${scrollTarget.date}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [scrollTarget]);

  function selectDay(date: LocalDate) {
    const week = startOfWeek(date);
    setMonth(yearMonthOf(date));
    setOpenWeeks((current) => ({ ...current, [week]: true }));
    setScrollTarget((current) => ({ date, token: (current?.token ?? 0) + 1 }));
  }

  return (
    <div className="mt-6">
      <MonthCalendar
        month={month}
        markedDates={markedDates}
        today={today}
        canGoBack={month > earliest}
        canGoForward={month < latest}
        onPrevious={() => setMonth((current) => addMonths(current, -1))}
        onNext={() => setMonth((current) => addMonths(current, 1))}
        onSelectDay={selectDay}
      />

      {monthMemories.length === 0 ? (
        <p className="mt-5 text-[1.0625rem] leading-7 text-ink-soft">Nothing kept in {formatMonth(month)}.</p>
      ) : (
        <JournalList
          memories={monthMemories}
          today={today}
          openWeeks={openWeeks}
          onOpenChange={(start, open) => setOpenWeeks((current) => ({ ...current, [start]: open }))}
        />
      )}
    </div>
  );
}
