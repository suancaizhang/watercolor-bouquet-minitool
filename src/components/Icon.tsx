const motifs = {
  flower: 'M12 9C3 1 1 12 8.3 12.5 0 19 12 24 12 15.2 14 24 25 17 16 12.5 25 13 22 2 15 8 19-1 6-1 9 7.8M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z',
  vase: 'M8 3q4-1 8 0l-1.3 4.4c-.6 2.4 4.7 4.4 4.2 9.1S15 22 12 22s-6.4-.9-6.9-5.5 4.8-6.7 4.2-9.1L8 3Zm1 2q3 .7 6 0M8 17q.2 1.6 2 2',
  leaf: 'M4 22C7 14 12 11 17 7M8 15C5 9 9 4 21 2c-.5 9-2.8 16-11 15M6 16C1 14 2 10 3 7c2 1 3 2 4 4',
  mood: 'M12 3a9 9 0 1 0 0 18c2 0 2.8-1 1.5-3-1.5-2.4.9-3.6 3.6-3.3 6.4.6 5.8-10.9-5.1-11.7ZM7 13h.6M8.7 8.7h.6M13.4 7.2h.6M17.2 10h.6',
  shuffle: 'M4 5h2c5 0 6 14 12 14h3m-3-3 3 3-3 3M4 19h2q2.1 0 4-4m4-6q2-4 4-4h3m-3-3 3 3-3 3',
  archive: 'M5 4h14a1 1 0 0 1 1 1v16H6a2.5 2.5 0 0 1-2.5-2.5v-12A2.5 2.5 0 0 1 6 4m-2.5 14.5A2.5 2.5 0 0 1 6 16h14M15 3v8l-2.5-2L10 11V3',
  undo: 'M4 10h10a6 6 0 0 1 0 12h-4M9 5l-5 5 5 5',
  expand: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  add: 'M4 12h16M12 4v16',
  close: 'M5 5l14 14M19 5 5 19',
  edit: 'M4 21l1-5L17 4a2 2 0 0 1 3 3L8 19l-4 2Zm11-15 3 3M4 21h16',
  mail: 'M3 6q0-1 1-1h16q1 0 1 1v12q0 1-1 1H4q-1 0-1-1V6Zm0 .5L12 13l9-6.5',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  arrow: 'M3 12h18m-6-6 6 6-6 6',
  check: 'M4 12l5 5 11-11',
  save: 'M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5',
  share: 'M3 19c.6-7 4.1-11 11.5-11.5V3l7 7-7 7v-4c-6.2 0-9.5 3-11.5 6Z',
  heart: 'M12 20C7 16 2 12 2 8.5 2 3 8 1.5 12 6c4-4.5 10-3 10 2.5 0 3.5-5 7.5-10 11.5Z',
  none: 'M4 19 20 5M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0',
  star: 'M13 3c0 5-3 9-9 10 6 1 9 4 9 9 1-5 3-8 9-9-6-1-8-5-9-10ZM5 2v5M2.5 4.5h5'
}

export function Icon({ name, size = 20 }: { name: keyof typeof motifs; size?: number }) {
  return <svg aria-hidden='true' className='icon' viewBox='0 0 24 24' width={size} height={size} fill='none' stroke='currentColor' strokeWidth={1.65} strokeLinecap='round' strokeLinejoin='round'>
    <path d={motifs[name]} />
  </svg>
}

export function Brand() {
  return <div className='brand'>
    <svg aria-hidden='true' width='38' height='40' viewBox='0 0 46 48' fill='none'>
      <g stroke='#607357' strokeWidth='1.65' strokeLinecap='round' strokeLinejoin='round'>
        <path d='M26 13Q23 30 12 45M18 36Q25 29 37 29M20 32 10 21'/>
        <path d='M19 34C13 25 7 29 5 17 18 20 18 26 19 34Z' fill='#95a283'/>
        <path d='M22 33C27 25 36 23 42 28 34 32 29 35 22 33Z' fill='#b2b89b'/>
      </g>
      <g transform='translate(27 13) rotate(18)' stroke='#a24853' strokeWidth='1.15'>
        {[0, 72, 144, 216, 288].map((a, i) => <path key={a} fill={i % 2 ? '#f9ded4' : '#eaa8a3'} transform={`rotate(${a})`} d='M0 2C-6 0-8-11-3-11Q0-13 3-11C8-11 6 0 0 2Z'/>)}
        <circle r='3.4' fill='#ebbd69'/>
      </g>
    </svg>
    <h1>花间小笺</h1>
  </div>
}

