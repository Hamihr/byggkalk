export function Card({ children, className = '' }) {
  return (
    <div className={`card p-5 ${className}`}>
      {children}
    </div>
  );
}

export function KPI({ label, value, unit, color = 'text-blue-600', sub }) {
  return (
    <div className="card p-4 flex flex-col gap-1">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>
        {value ?? '—'}
        {unit && <span className="text-sm font-medium text-gray-500 ml-1">{unit}</span>}
      </p>
      {sub && <p className="text-xs text-gray-400">{sub}</p>}
    </div>
  );
}

export function Badge({ children, color = 'bg-blue-100 text-blue-700' }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>
      {children}
    </span>
  );
}

export function Btn({ children, onClick, variant = 'primary', disabled, className = '', type = 'button' }) {
  const cls = variant === 'secondary' ? 'btn-secondary' : 'btn-primary';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${cls} disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );
}
