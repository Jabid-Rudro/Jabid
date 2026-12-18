import { useState } from 'react';
import { Maximize2, Minimize2, Monitor } from 'lucide-react';
import { RoomAvailabilitySummary, seatKey, SeatState } from '../types/planner';

interface SeatSignProps {
  state: SeatState;
  className?: string;
}

export function SeatSign({ state, className = 'w-4 h-4' }: SeatSignProps) {
  if (state === 'occupied') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M5 3.75h14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          opacity="0.55"
        />
        <circle cx="12" cy="8.25" r="2.25" fill="currentColor" />
        <path
          d="M7.75 15.25c0-2.15 1.85-3.65 4.25-3.65s4.25 1.5 4.25 3.65"
          fill="currentColor"
          fillOpacity="0.32"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M4.75 11.75v4a2.25 2.25 0 0 0 2.25 2.25h10a2.25 2.25 0 0 0 2.25-2.25v-4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8 18v2.25M16 18v2.25"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (state === 'out_of_use') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M7.5 13.75V8.5a2.25 2.25 0 0 1 2.25-2.25h4.5a2.25 2.25 0 0 1 2.25 2.25v5.25"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path
          d="M5 12v3.75A2.25 2.25 0 0 0 7.25 18h9.5A2.25 2.25 0 0 0 19 15.75V12"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path
          d="M4.5 4.5l15 15"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 3.75h14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M7.25 14V8.5a2.25 2.25 0 0 1 2.25-2.25h5a2.25 2.25 0 0 1 2.25 2.25V14"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.75 11.75v4a2.25 2.25 0 0 0 2.25 2.25h10a2.25 2.25 0 0 0 2.25-2.25v-4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 18v2.25M16 18v2.25"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface SeatGridProps {
  summary: RoomAvailabilitySummary;
  mode: 'readonly' | 'interactive';
  onSeatClick?: (row: number, col: number, currentState: SeatState) => void;
  onColumnClick?: (col: number) => void;
  onRowClick?: (row: number) => void;
  onReadOnlyClick?: () => void;
  examSelection?: {
    selectedSet: Set<string>;
    bookedOtherSet: Set<string>;
    bookedOwnerBySeat?: Map<string, string>;
  };
}

export function SeatGrid({
  summary,
  mode,
  onSeatClick,
  onColumnClick,
  onRowClick,
  onReadOnlyClick,
  examSelection,
}: SeatGridProps) {
  const { room, occupiedSet, outOfUseSet, columns } = summary;
  const [compact, setCompact] = useState(room.columns > 10);
  const [hoveredSeat, setHoveredSeat] = useState<{
    row: number;
    col: number;
    state: SeatState;
    selected?: boolean;
    bookedOther?: boolean;
  } | null>(null);

  const getSeatState = (row: number, col: number): SeatState => {
    const key = seatKey(row, col);
    if (occupiedSet.has(key)) return 'occupied';
    if (outOfUseSet.has(key)) return 'out_of_use';
    return 'available';
  };

  const stateLabel: Record<SeatState, string> = {
    available: 'Empty',
    occupied: 'Occupied',
    out_of_use: 'Out',
  };

  const examSelectableEmptyCount = useMemoCountEmpty(summary, examSelection);

  return (
    <div className="space-y-5">
      {/* Top Legend & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-300 border-b border-zinc-800 pb-4">
        <div className="flex flex-wrap items-center gap-5">
          {examSelection ? (
            <>
              <span className="inline-flex items-center gap-2.5 font-semibold text-[#F4CF7B]">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-[#E5B85A] border-b-2 border-b-[#F4CF7B] bg-[#E5B85A]/20 text-[#F4CF7B]">
                  <SeatSign state="occupied" className="w-4 h-4" />
                </span>
                <span className="tabular-nums">Selected ({examSelection.selectedSet.size})</span>
              </span>
              <span className="inline-flex items-center gap-2.5 font-medium text-cyan-300">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-cyan-500/40 border-b-2 border-b-cyan-400 bg-cyan-500/10 text-cyan-400">
                  <SeatSign state="available" className="w-4 h-4" />
                </span>
                <span className="tabular-nums">Empty ({examSelectableEmptyCount})</span>
              </span>
              {examSelection.bookedOtherSet.size > 0 && (
                <span className="inline-flex items-center gap-2.5 font-medium text-rose-300">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-rose-500/40 border-b-2 border-b-rose-400 bg-rose-500/15 text-rose-400">
                    <SeatSign state="occupied" className="w-4 h-4" />
                  </span>
                  <span className="tabular-nums">Booked ({examSelection.bookedOtherSet.size})</span>
                </span>
              )}
              {summary.occupiedCount > 0 && (
                <span className="inline-flex items-center gap-2.5 font-medium text-violet-300">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-violet-500/40 border-b-2 border-b-violet-400 bg-violet-500/15 text-violet-300">
                    <SeatSign state="occupied" className="w-4 h-4" />
                  </span>
                  <span className="tabular-nums">Occupied ({summary.occupiedCount})</span>
                </span>
              )}
              <span className="inline-flex items-center gap-2.5 font-medium text-orange-300">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-orange-500/40 border-b-2 border-b-orange-400 bg-orange-500/15 text-orange-400">
                  <SeatSign state="out_of_use" className="w-4 h-4" />
                </span>
                <span className="tabular-nums">Out ({summary.outOfUseCount})</span>
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-2.5 font-medium text-cyan-300">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-cyan-500/40 border-b-2 border-b-cyan-400 bg-cyan-500/10 text-cyan-400">
                  <SeatSign state="available" className="w-4 h-4" />
                </span>
                <span className="tabular-nums">Empty ({summary.availableSeats})</span>
              </span>
              <span className="inline-flex items-center gap-2.5 font-medium text-violet-300">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-violet-500/40 border-b-2 border-b-violet-400 bg-violet-500/15 text-violet-300">
                  <SeatSign state="occupied" className="w-4 h-4" />
                </span>
                <span className="tabular-nums">Occupied ({summary.occupiedCount})</span>
              </span>
              <span className="inline-flex items-center gap-2.5 font-medium text-orange-300">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-orange-500/40 border-b-2 border-b-orange-400 bg-orange-500/15 text-orange-400">
                  <SeatSign state="out_of_use" className="w-4 h-4" />
                </span>
                <span className="tabular-nums">Out ({summary.outOfUseCount})</span>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          {hoveredSeat && (
            <span className="font-mono tabular-nums text-[#F4CF7B] font-medium">
              C{hoveredSeat.col}-S{hoveredSeat.row} ·{' '}
              {hoveredSeat.selected
                ? 'Selected'
                : hoveredSeat.bookedOther
                  ? 'Booked'
                  : stateLabel[hoveredSeat.state]}
            </span>
          )}
          <button
            type="button"
            onClick={() => setCompact((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-zinc-700 bg-[#12151F] rounded-xl text-xs font-medium text-zinc-300 hover:bg-[#E5B85A]/15 hover:text-[#F4CF7B] hover:border-[#E5B85A]/60 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            {compact ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
            <span>{compact ? 'Expand' : 'Compact'}</span>
          </button>
        </div>
      </div>

      {/* Exam Hall Floor Plan Container */}
      <div className="bg-[#090B10] border border-zinc-800 rounded-2xl p-5 sm:p-7 space-y-6">
        {/* Invigilator Podium / Front Board */}
        <div className="flex items-center justify-center">
          <div className="w-full max-w-md py-2 px-4 rounded-xl bg-[#12151F] border border-zinc-800 text-center text-xs font-medium text-zinc-300 flex items-center justify-center gap-2">
            <Monitor className="w-3.5 h-3.5 text-[#E5B85A]" />
            <span>Front</span>
          </div>
        </div>

        {/* Scrollable Desk Matrix */}
        <div className="overflow-x-auto pb-1">
          <div className="inline-block min-w-full">
            {/* Column Headers with per-column availability */}
            <div
              className="grid gap-3 mb-3.5 items-end"
              style={{
                gridTemplateColumns: `54px repeat(${room.columns}, minmax(${compact ? '50px' : '74px'}, 1fr))`,
              }}
            >
              <div className="text-[11px] font-medium text-zinc-500 text-right pr-2 pb-1">
                Seat
              </div>
              {columns.map((col) => {
                let colSelected = 0;
                let colSelectable = 0;
                if (examSelection) {
                  for (let r = 1; r <= col.totalSeatsInColumn; r++) {
                    const k = seatKey(r, col.columnIndex);
                    if (occupiedSet.has(k) || outOfUseSet.has(k) || examSelection.bookedOtherSet.has(k)) {
                      continue;
                    }
                    colSelectable++;
                    if (examSelection.selectedSet.has(k)) colSelected++;
                  }
                }
                const ratio = examSelection
                  ? colSelectable > 0
                    ? Math.round((colSelected / colSelectable) * 100)
                    : 0
                  : col.totalSeatsInColumn > 0
                    ? Math.round((col.availableSeats / col.totalSeatsInColumn) * 100)
                    : 0;
                return (
                  <button
                    key={col.columnIndex}
                    type="button"
                    disabled={mode !== 'interactive' || !onColumnClick}
                    onClick={() => onColumnClick?.(col.columnIndex)}
                    title={
                      mode === 'interactive'
                        ? `Toggle Column ${col.columnIndex}`
                        : `C${col.columnIndex}: ${col.availableSeats}/${col.totalSeatsInColumn}`
                    }
                    className={`text-center rounded-xl border border-zinc-800 bg-[#12151F] py-2 px-1.5 transition-colors ${mode === 'interactive' && onColumnClick
                        ? 'hover:bg-[#E5B85A]/15 hover:border-[#E5B85A]/60 hover:text-[#F4CF7B] cursor-pointer'
                        : 'cursor-default'
                      }`}
                  >
                    <div className="text-[11px] font-semibold text-zinc-100">
                      C{col.columnIndex}
                    </div>
                    <div
                      className={`text-[11px] font-mono tabular-nums font-semibold ${examSelection
                          ? colSelected > 0
                            ? 'text-[#F4CF7B]'
                            : colSelectable === 0
                              ? 'text-rose-400'
                              : 'text-cyan-400'
                          : col.availableSeats === 0
                            ? 'text-rose-400'
                            : 'text-cyan-400'
                        }`}
                    >
                      {examSelection
                        ? `${colSelected}/${colSelectable}`
                        : `${col.availableSeats}/${col.totalSeatsInColumn}`}
                    </div>
                    <div className="mt-1.5 h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${examSelection
                            ? colSelected > 0
                              ? 'bg-[#E5B85A]'
                              : 'bg-zinc-700'
                            : col.availableSeats === 0
                              ? 'bg-rose-500'
                              : 'bg-cyan-400'
                          }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Seat Rows */}
            <div className="space-y-3">
              {Array.from(
                { length: Math.max(room.rows, ...columns.map((c) => c.totalSeatsInColumn)) },
                (_, rIdx) => {
                  const rowNum = rIdx + 1;
                  return (
                    <div
                      key={rowNum}
                      className="grid gap-3 items-center"
                      style={{
                        gridTemplateColumns: `54px repeat(${room.columns}, minmax(${compact ? '50px' : '74px'}, 1fr))`,
                      }}
                    >
                      <button
                        type="button"
                        disabled={mode !== 'interactive' || !onRowClick}
                        onClick={() => onRowClick?.(rowNum)}
                        title={`Toggle Row S${rowNum}`}
                        className={`rounded-xl border border-zinc-800 bg-[#12151F] text-xs font-mono tabular-nums text-zinc-400 flex items-center justify-center transition-colors ${compact ? 'h-12' : 'h-16'
                          } ${mode === 'interactive' && onRowClick
                            ? 'hover:bg-[#E5B85A]/15 hover:border-[#E5B85A]/60 hover:text-[#F4CF7B] cursor-pointer'
                            : 'cursor-default'
                          }`}
                      >
                        S{rowNum}
                      </button>

                      {Array.from({ length: room.columns }, (_, cIdx) => {
                        const colNum = cIdx + 1;
                        const colSeatLimit = columns[cIdx]?.totalSeatsInColumn ?? room.rows;
                        const coord = `C${colNum}-S${rowNum}`;
                        if (rowNum > colSeatLimit) {
                          return <div key={coord} aria-hidden="true" />;
                        }
                        const key = seatKey(rowNum, colNum);
                        const state = getSeatState(rowNum, colNum);

                        const isSelectedForExam = examSelection?.selectedSet.has(key) ?? false;
                        const isBookedOther = examSelection?.bookedOtherSet.has(key) ?? false;
                        const isExamBlocked =
                          Boolean(examSelection) &&
                          (isBookedOther || state === 'occupied' || state === 'out_of_use');

                        const styleByState: Record<SeatState, string> = {
                          available:
                            'border-cyan-500/35 border-b-[3px] border-b-cyan-400 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/25 hover:border-cyan-300',
                          occupied:
                            'border-violet-500/35 border-b-[3px] border-b-violet-400 bg-violet-500/15 text-violet-200 hover:bg-violet-500/30 hover:border-violet-300',
                          out_of_use:
                            'border-orange-500/35 border-b-[3px] border-b-orange-400 bg-orange-500/15 text-orange-200 hover:bg-orange-500/30 hover:border-orange-300',
                        };

                        const topDeskBarByState: Record<SeatState, string> = {
                          available: 'bg-cyan-400',
                          occupied: 'bg-violet-400',
                          out_of_use: 'bg-orange-400',
                        };

                        const cellStyle = isSelectedForExam
                          ? 'border-[#E5B85A] border-b-[3px] border-b-[#F4CF7B] bg-[#E5B85A]/25 text-[#FDE68A] hover:bg-[#E5B85A]/40 hover:border-[#F4CF7B]'
                          : isBookedOther
                            ? 'border-rose-500/35 border-b-[3px] border-b-rose-400 bg-rose-500/15 text-rose-300 cursor-not-allowed opacity-75'
                            : isExamBlocked
                              ? `${styleByState[state]} cursor-not-allowed opacity-50`
                              : styleByState[state];

                        const topBarColor = isSelectedForExam
                          ? 'bg-[#F4CF7B]'
                          : isBookedOther
                            ? 'bg-rose-400'
                            : topDeskBarByState[state];

                        const iconState: SeatState = isSelectedForExam || isBookedOther ? 'occupied' : state;

                        const ownerLabel = examSelection?.bookedOwnerBySeat?.get(key);
                        const titleText = isSelectedForExam
                          ? `${coord} — Selected for Exam`
                          : isBookedOther
                            ? `${coord} — Booked${ownerLabel ? ` (${ownerLabel})` : ''}`
                            : `${coord} — ${stateLabel[state]}`;

                        return (
                          <button
                            key={coord}
                            type="button"
                            disabled={isExamBlocked}
                            onMouseEnter={() =>
                              setHoveredSeat({
                                row: rowNum,
                                col: colNum,
                                state,
                                selected: isSelectedForExam,
                                bookedOther: isBookedOther,
                              })
                            }
                            onMouseLeave={() => setHoveredSeat(null)}
                            onClick={() => {
                              if (isExamBlocked) return;
                              if (mode === 'interactive' && onSeatClick) {
                                onSeatClick(rowNum, colNum, state);
                              } else if (mode === 'readonly' && onReadOnlyClick) {
                                onReadOnlyClick();
                              }
                            }}
                            title={titleText}
                            aria-label={titleText}
                            className={`group relative overflow-hidden border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B85A] flex flex-col items-center justify-center ${isExamBlocked ? 'cursor-not-allowed' : 'cursor-pointer'
                              } ${compact ? 'h-12 rounded-xl gap-0.5 text-[10px]' : 'h-16 rounded-2xl gap-1 text-[11px]'
                              } ${mode === 'interactive' && !isExamBlocked ? 'hover:-translate-y-0.5' : ''
                              } font-mono tabular-nums ${cellStyle}`}
                          >
                            <span
                              className={`absolute top-1.5 inset-x-3.5 h-[2.5px] rounded-full opacity-85 ${topBarColor}`}
                              aria-hidden="true"
                            />
                            <SeatSign
                              state={iconState}
                              className={`shrink-0 transition-transform duration-150 ${!isExamBlocked ? 'group-hover:scale-105' : ''
                                } ${compact ? 'w-3.5 h-3.5 mt-1' : 'w-5 h-5 mt-1.5'
                                }`}
                            />
                            <span className="font-medium leading-none tracking-tight">
                              {compact ? `${colNum}-${rowNum}` : coord}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function useMemoCountEmpty(
  summary: RoomAvailabilitySummary,
  examSelection?: {
    selectedSet: Set<string>;
    bookedOtherSet: Set<string>;
  }
): number {
  if (!examSelection) return summary.availableSeats;
  let emptyCount = 0;
  for (const col of summary.columns) {
    for (let r = 1; r <= col.totalSeatsInColumn; r++) {
      const k = seatKey(r, col.columnIndex);
      if (
        !summary.occupiedSet.has(k) &&
        !summary.outOfUseSet.has(k) &&
        !examSelection.bookedOtherSet.has(k) &&
        !examSelection.selectedSet.has(k)
      ) {
        emptyCount++;
      }
    }
  }
  return emptyCount;
}
