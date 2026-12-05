export function BentoCard({
  children,
  className = '',
  accent = 'none',
  padding = 'p-4 sm:p-5',
}) {
  const accentStyles = {
    none: 'border-[#15445a]/10',
    navy: 'border-[#15445a]/20 border-t-4 border-t-[#15445a]',
    emerald: 'border-[#07a869]/25 border-t-4 border-t-[#07a869]',
    teal: 'border-[#19a9a6]/25 border-t-4 border-t-[#19a9a6]',
    gold: 'border-[#c1b48a]/50 border-t-4 border-t-[#c1b48a]',
  };

  return (
    <div
      className={`rounded-2xl bg-white border shadow-[0_2px_14px_-4px_rgba(21,68,90,0.08)] ${accentStyles[accent] || accentStyles.none} ${padding} ${className}`}
    >
      {children}
    </div>
  );
}
