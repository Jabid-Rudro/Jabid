import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { Exam, RoomAvailabilitySummary, seatKey } from '../types/planner';

interface NoticeBoardPrintViewProps {
  summaries: RoomAvailabilitySummary[];
  exams: Exam[];
  onClose: () => void;
}

export function NoticeBoardPrintView({
  summaries,
  exams,
  onClose,
}: NoticeBoardPrintViewProps) {
  const [includeSeatMaps, setIncludeSeatMaps] = useState(true);
  const roomMap = new Map(summaries.map((s) => [s.room.id, s]));

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center overflow-y-auto p-4 sm:p-8 print:static print:bg-white print:p-0">
      <div className="bg-white text-slate-900 border border-slate-300 rounded-xl max-w-5xl w-full p-8 space-y-8 print-only-sheet">
        {/* Controls (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 no-print">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Notice Board Print Preview
            </h2>
            <p className="text-xs text-slate-500">
              White paper layout ready for examination notice board printing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSeatMaps}
                onChange={(e) => setIncludeSeatMaps(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Include Seat Maps</span>
            </label>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg hover:bg-[#0284C7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Print Notice Board</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-blue-50 hover:text-[#1D4ED8] hover:border-blue-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Printable Document Header */}
        <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Daffodil International University · Examination Control Office
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
              Exam Room & Seat Availability Notice
            </h1>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 sm:text-right">
            <div>Generated: {new Date().toLocaleDateString()}</div>
            <div>Total Rooms: {summaries.length} · Scheduled Exams: {exams.length}</div>
          </div>
        </div>

        {/* Scheduled Exams Summary */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            01. Scheduled Exams & Assigned Rooms
          </h3>
          {exams.length === 0 ? (
            <p className="text-sm text-slate-600">No exams scheduled.</p>
          ) : (
            <table className="w-full text-left border-collapse text-sm border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-xs text-slate-700">
                  <th className="p-2.5 font-semibold">Course</th>
                  <th className="p-2.5 font-semibold">Dept / Batch / Sec</th>
                  <th className="p-2.5 font-semibold">Date & Time</th>
                  <th className="p-2.5 font-semibold">Assigned Rooms</th>
                  <th className="p-2.5 font-semibold text-right">Available Seats</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {exams.map((ex) => {
                  const assigned = ex.roomIds
                    .map((id) => roomMap.get(id))
                    .filter((s): s is RoomAvailabilitySummary => Boolean(s));
                  const hasCustomSeats = Boolean(ex.roomSeats && Object.keys(ex.roomSeats).length > 0);
                  const customSeatCount = assigned.reduce(
                    (acc, s) => acc + (ex.roomSeats?.[s.room.id]?.length ?? 0),
                    0
                  );
                  const avail = assigned.reduce((acc, s) => acc + s.availableSeats, 0);
                  const total = assigned.reduce((acc, s) => acc + s.totalSeats, 0);
                  return (
                    <tr key={ex.id}>
                      <td className="p-2.5 font-medium text-slate-900">{ex.course}</td>
                      <td className="p-2.5 text-slate-700">
                        {ex.department}
                        {ex.slot ? ` · Slot ${ex.slot}` : ''} · Batch {ex.batch} · Sec{' '}
                        {ex.section === 'ALL' ? 'All' : ex.section}
                      </td>
                      <td className="p-2.5 font-mono tabular-nums text-xs text-slate-700">
                        {ex.examDate} · {ex.examTime}
                      </td>
                      <td className="p-2.5 font-mono text-xs text-slate-800">
                        {assigned.length > 0
                          ? assigned
                              .map((s) => {
                                const sc = ex.roomSeats?.[s.room.id]?.length;
                                return typeof sc === 'number'
                                  ? `${s.room.name} (${sc} seats)`
                                  : s.room.name;
                              })
                              .join(', ')
                          : 'None'}
                      </td>
                      <td className="p-2.5 font-mono tabular-nums text-right font-semibold">
                        {hasCustomSeats ? `${customSeatCount} / ${total}` : `${avail} / ${total}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {/* Room-by-Room & Column-by-Column Breakdown */}
        <section className="space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            02. Room Capacity & Column-by-Column Availability
          </h3>
          {summaries.length === 0 ? (
            <p className="text-sm text-slate-600">No rooms configured.</p>
          ) : (
            <div className="space-y-4">
              {summaries.map((s) => (
                <div
                  key={s.room.id}
                  className="border border-slate-300 rounded-lg p-4 space-y-3 break-inside-avoid"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                    <div className="font-display font-bold text-slate-900">
                      Room {s.room.name}{' '}
                      <span className="font-mono font-normal text-xs text-slate-600">
                        ({s.room.columns} Col · {s.totalSeats} seats)
                      </span>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-800">
                      Available: <strong>{s.availableSeats}</strong> / {s.totalSeats} · Occupied:{' '}
                      {s.occupiedCount} · Out of Use: {s.outOfUseCount}
                    </div>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-10 gap-2 text-xs font-mono tabular-nums">
                    {s.columns.map((c) => (
                      <div
                        key={c.columnIndex}
                        className="border border-slate-200 rounded px-2 py-1 text-center"
                      >
                        <div className="text-slate-500">Col {c.columnIndex}</div>
                        <div className="font-semibold text-slate-900">
                          {c.availableSeats}/{c.totalSeatsInColumn}
                        </div>
                      </div>
                    ))}
                  </div>

                  {includeSeatMaps && (
                    <div className="pt-2 border-t border-slate-200 space-y-1">
                      <div className="text-[11px] text-slate-500 font-mono">
                        Seat Matrix (OK = Available, OCC = Occupied, OUT = Out of Use)
                      </div>
                      <div className="space-y-1">
                        {Array.from(
                          { length: Math.max(s.room.rows, ...s.columns.map((c) => c.totalSeatsInColumn)) },
                          (_, rIdx) => {
                            const r = rIdx + 1;
                            return (
                              <div key={r} className="flex flex-wrap gap-1 font-mono text-[10px]">
                                {Array.from({ length: s.room.columns }, (_, cIdx) => {
                                  const c = cIdx + 1;
                                  const colLimit = s.columns[cIdx]?.totalSeatsInColumn ?? s.room.rows;
                                  if (r > colLimit) return null;
                                  const key = seatKey(r, c);
                                  const st = s.occupiedSet.has(key)
                                    ? 'OCC'
                                    : s.outOfUseSet.has(key)
                                      ? 'OUT'
                                      : 'OK';
                                  return (
                                    <span
                                      key={key}
                                      className={`px-1.5 py-0.5 border rounded ${
                                        st === 'OCC'
                                          ? 'bg-slate-800 text-white border-slate-900'
                                          : st === 'OUT'
                                            ? 'bg-amber-100 text-amber-900 border-amber-400'
                                            : 'bg-white text-slate-800 border-slate-300'
                                      }`}
                                    >
                                      {r}-{c}:{st}
                                    </span>
                                  );
                                })}
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
