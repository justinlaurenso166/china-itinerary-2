const paths = {
  plane: (
    <>
      <path d="M10.5 3.5c.6-.9 1.9-.9 2.5 0l2.3 3.6 5.2 1.2c.8.2 1.2 1 .9 1.7l-.2.5-6.4 1 1.6 5.1-1.9 1.7-2.9-5.6-3.6.6-1 2.4-1.6-1.2.9-3.1-.9-3.1 1.6-1.2 1 2.4 3.6.6 2.9-5.6" />
    </>
  ),
  train: (
    <>
      <rect x="6" y="3" width="12" height="13" rx="3" />
      <path d="M6 10h12M9.5 19l-2 2.5M14.5 19l2 2.5M7 21h10" />
      <circle cx="9.5" cy="13" r=".8" />
      <circle cx="14.5" cy="13" r=".8" />
    </>
  ),
  car: (
    <>
      <path d="M4 17h16M3.5 17v-4.2l2.1-4.6A2 2 0 0 1 7.4 7h9.2a2 2 0 0 1 1.8 1.2l2.1 4.6V17" />
      <path d="M6 17v2M18 17v2M6.5 12.5h11" />
      <circle cx="7.5" cy="17" r="1.2" />
      <circle cx="16.5" cy="17" r="1.2" />
    </>
  ),
  food: (
    <>
      <path d="M4 3v7a2.5 2.5 0 0 0 5 0V3M6.5 12.5V21" />
      <path d="M17.5 3c-1.6 1.6-2.3 3.4-2.3 5.4 0 1.7.8 2.6 2.3 2.6s2.3-.9 2.3-2.6c0-2-.7-3.8-2.3-5.4zM17.5 11v10" />
    </>
  ),
  bag: (
    <>
      <path d="M6 8h12l-1.1 12.2a1 1 0 0 1-1 .8H8.1a1 1 0 0 1-1-.8L6 8z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  temple: (
    <>
      <path d="M3 21h18M12 3l9 6H3l9-6z" />
      <path d="M6 21V11M18 21V11M10 21v-6h4v6" />
      <path d="M6 11h12" />
    </>
  ),
  museum: (
    <>
      <path d="M3 10l9-6 9 6M5 10v9M19 10v9M3 21h18" />
      <path d="M9 19v-6M15 19v-6M12 19v-6" />
    </>
  ),
  tree: (
    <>
      <path d="M12 3l4.5 6.5H14l4.5 6H5.5L10 9.5H7.5L12 3z" />
      <path d="M12 15.5V21" />
    </>
  ),
  tower: (
    <>
      <path d="M12 2.5l1.6 5h-3.2l1.6-5zM10.4 7.5h3.2l-.8 4h-1.6l-.8-4z" />
      <path d="M11.2 11.5L9.5 21M12.8 11.5L14.5 21M7 21h10" />
    </>
  ),
  camera: (
    <>
      <path d="M3 8.5h4l1.8-2.8h6.4L17 8.5h4V19H3V8.5z" />
      <circle cx="12" cy="13.5" r="3.4" />
    </>
  ),
  bed: (
    <>
      <path d="M3 18V7M3 18h18v-5.5a2.5 2.5 0 0 0-2.5-2.5H9V15" />
      <path d="M6 12.5h.01" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3l1.9 5.4L19.5 10l-5.6 1.6L12 17l-1.9-5.4L4.5 10l5.6-1.6L12 3z" />
      <path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" />
    </>
  ),
  ticket: (
    <>
      <path d="M3 9V6h18v3a3 3 0 0 0 0 6v3H3v-3a3 3 0 0 0 0-6z" />
      <path d="M9 6v12" strokeDasharray="2 3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10.5c0 6.2-8 11.5-8 11.5S4 16.7 4 10.5a8 8 0 0 1 16 0z" />
      <circle cx="12" cy="10.3" r="2.7" />
    </>
  ),
  check: <path d="M20 6.5L9.5 17 4 11.5" />,
  pencil: (
    <>
      <path d="M4 20l3.8-.9L19.3 7.6a2.1 2.1 0 0 0-3-3L4.9 16.2 4 20z" />
      <path d="M14.5 6.5l3 3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  trash: (
    <>
      <path d="M3.5 6.5h17M9 6.5V4h6v2.5" />
      <path d="M5.5 6.5L7 20.5h10l1.5-14" />
      <path d="M10 10.5v6M14 10.5v6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20.5 20.5L16.2 16.2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
  download: (
    <>
      <path d="M12 3v12M7.5 10.5L12 15l4.5-4.5" />
      <path d="M4 20h16" />
    </>
  ),
  print: (
    <>
      <path d="M6.5 9V3.5h11V9" />
      <path d="M6.5 18H4.5V9h15v9h-2" />
      <rect x="7.5" y="14" width="9" height="7" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  wallet: (
    <>
      <path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h11.5" />
      <rect x="3.5" y="6" width="17" height="13" rx="2.5" />
      <path d="M16 12.5h2.5" />
      <circle cx="16" cy="12.5" r=".6" />
    </>
  ),
  list: <path d="M4 6.5h16M4 12h16M4 17.5h10" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5" />
      <circle cx="12" cy="8" r=".8" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6L6 18" />,
  arrow: <path d="M4 12h15M13.5 6.5L20 12l-6.5 5.5" />,
  'chevron-up': <path d="M6 15l6-6 6 6" />,
  'chevron-down': <path d="M6 9l6 6 6-6" />,
  footprints: (
    <>
      <path d="M8.6 4.6c-1.5 1.7-2.2 3.9-1.8 6 .3 1.5 1.3 2.4 2.5 2.2 1.2-.2 1.8-1.3 1.6-2.8-.2-1.8-.7-3.9-2.3-5.4Z" />
      <path d="M15.4 8.6c-1.3 1.5-1.9 3.5-1.6 5.4.2 1.4 1.2 2.3 2.3 2.1 1.1-.2 1.7-1.2 1.5-2.6-.2-1.6-.7-3.6-2.2-4.9Z" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4l-9.5 9.5" />
      <path d="M18.5 14.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V7A1.5 1.5 0 0 1 5 5.5h4.5" />
    </>
  ),
  umbrella: <path d="M3 12a9 9 0 0 1 18 0H3zM12 12v6.5a2 2 0 0 0 4 0" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.4 3.8 5.3 3.8 8.5S14.5 18.1 12 20.5C9.5 18.1 8.2 15.2 8.2 12S9.5 5.9 12 3.5z" />
    </>
  ),
  filter: <path d="M3.5 6h17M6.5 12h11M10 18h4" />,
  bookmark: <path d="M6.5 3.5h11v17l-5.5-4-5.5 4v-17z" />,
  cloud: (
    <>
      <path d="M7 18.5h10.4a3.8 3.8 0 0 0 .3-7.6 5.7 5.7 0 0 0-10.9-1.4A4.4 4.4 0 0 0 7 18.5z" />
    </>
  ),
  refresh: (
    <>
      <path d="M3.5 12a8.5 8.5 0 0 1 14.4-6.1L21 9" />
      <path d="M21 4v5h-5" />
      <path d="M20.5 12a8.5 8.5 0 0 1-14.4 6.1L3 15" />
      <path d="M3 20v-5h5" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.2" />
      <path d="M15.5 5.5H6A1.5 1.5 0 0 0 4.5 7v9.5" />
    </>
  ),  flag: (
    <>
      <path d="M5 21V4M5 4h11l-1.5 4L16 12H5" />
    </>
  ),
  bedDouble: (
    <>
      <path d="M3 20V8M3 20h18v-4.5" />
      <path d="M21 15.5V12a2 2 0 0 0-2-2H9v5.5M3 15.5h18" />
    </>
  ),
}

export default function Icon({ name, size = 18, className = '', strokeWidth = 1.7 }) {
  const content = paths[name] || paths.info
  return (
    <svg
      className={`icon ${className}`}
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
      {content}
    </svg>
  )
}