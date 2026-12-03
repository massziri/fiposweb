const paths = {
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18',
  building:
    'M2 22h20M5 22V6l7-4 4 3v17m0-13 4 2v11M8 9h.01M8 13h.01M8 17h.01M12 9h.01M12 13h.01M12 17h.01',
  trend: 'M3 20h18M5 17v-4m5 4v-6m5 6V8m5 9V5M3 10l6-4 4 1 7-5m-5 0h5v4',
  check: 'm12 22 4-2c3-2 5-5 5-8V5l-9-3-9 3v7c0 3 2 6 5 8l4 2Zm-4-10 3 3 5-5',
  bolt: 'm14 2-10 12h7l-1 8 10-12h-7l1-8Z',
  support:
    'M3 14v-2a9 9 0 0 1 18 0v3m-18-2h3v6H4a1 1 0 0 1-1-1v-5Zm18 0h-3v6h2a1 1 0 0 0 1-1v-5Zm-1 6c-1 2-3 3-7 3',
  layers: 'm12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5',
};

export default function Icon({ name, size = 42, className = 'icon', strokeWidth = 1.6 }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
