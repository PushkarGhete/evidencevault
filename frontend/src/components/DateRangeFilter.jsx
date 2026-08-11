import { CalendarRange } from 'lucide-react';
import { inputClasses } from './FormField';

export default function DateRangeFilter({ dateFrom, dateTo, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <CalendarRange className="h-4 w-4 text-text-muted" />
      <input
        type="date"
        value={dateFrom}
        onChange={(e) => onChange({ dateFrom: e.target.value, dateTo })}
        className={`${inputClasses} w-auto`}
        title="From date"
      />
      <span className="text-text-muted">–</span>
      <input
        type="date"
        value={dateTo}
        onChange={(e) => onChange({ dateFrom, dateTo: e.target.value })}
        className={`${inputClasses} w-auto`}
        title="To date"
      />
    </div>
  );
}
