// Line icons drawn on a 24-unit grid, rendered as inline SVG.
const P = {
  hazine: 'M8 4h8l-2 3q6 3 6 9 0 4-8 4t-8-4q0-6 6-9z M9 7h6 M12 11v6 M10 13q0-2 2-2t2 1.5-2 1.5-2 1.5 2 1.5 2-1',
  sun: 'M12 8a4 4 0 1 0 .1 0 M12 2v2 M12 20v2 M4 12H2 M22 12h-2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
  crescent: 'M15 3a9 9 0 1 0 6 12 7 7 0 1 1-6-12z',
  lantern: 'M9 6h6l1 3v8l-1 2H9l-1-2V9z M10 3h4v3h-4z M8 9h8 M8 17h8 M12 11v4',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14',
  play: 'M7 4l13 8-13 8z',
  sound: 'M4 9h4l5-4v14l-5-4H4z M16 9q2 3 0 6 M18.5 6.5q4 5.5 0 11',
  mute: 'M4 9h4l5-4v14l-5-4H4z M16 9l5 6 M21 9l-5 6',
  gamepad: 'M7 8h10a4.5 4.5 0 0 1 4.5 4.5v1.5a3 3 0 0 1-5.3 1.9L15 14.5H9l-1.2 1.4A3 3 0 0 1 2.5 14v-1.5A4.5 4.5 0 0 1 7 8z M7.5 10.5v3 M6 12h3 M15.5 11.5h.1 M17.5 13h.1',
  close: 'M6 6l12 12 M18 6L6 18',
  check: 'M5 12l5 5 9-10',
  retry: 'M4 12a8 8 0 1 0 2.5-5.8 M4 4v4h4',
  flag: 'M6 21V3 M6 4h11l-3 4 3 4H6',
  hand: 'M8 13V6a1.5 1.5 0 0 1 3 0v5 M11 11V4.5a1.5 1.5 0 0 1 3 0V11 M14 11V6a1.5 1.5 0 0 1 3 0v7 M8 13l-1.5-2a1.6 1.6 0 0 0-2.6 1.8L7.5 18q2 3 5.5 3 4 0 4-5v-3',
  horse: 'M19 21v-5q0-7-4-10l1-3.5-3 2.5q-3 .5-5.5 4L5 13.5l1 2h3l2.5-2q-.5 4-1.5 7.5 M12 8.6h.1',
  horseshoe: 'M6.5 20v-8a5.5 5.5 0 0 1 11 0v8 M4.5 20h4 M15.5 20h4 M9.3 8.6h.1 M14.7 8.6h.1 M8.6 13.5h.1 M15.4 13.5h.1',
  boat: 'M3 14h18l-3 5H6z M12 14V4 M12 4l6 8h-6 M7 21q2-1 5 0t5 0',
  anchor: 'M12 7a2 2 0 1 1 0-.1 M12 7v13 M7 11h10 M4 15q1 5 8 5t8-5 M4 15l2 1 M20 15l-2 1',
  drop: 'M12 3q7 8 7 12a7 7 0 0 1-14 0q0-4 7-12z',
  tulip: 'M12 21v-8 M12 13q-5 0-5-7l2.5 2L12 4l2.5 4L17 6q0 7-5 7 M12 17q-4 0-5-3 M12 18q4 0 5-3',
  mask: 'M3 8q9-4 18 0 0 7-4 9-3 1-5-2-2 3-5 2-4-2-4-9z M8 11h2 M14 11h2',
  bowl: 'M3 11h18q0 8-9 8t-9-8z M8 8q1-3 0-5 M12 8q1-3 0-5 M16 8q1-3 0-5'
};
export function icon(name, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name] || P.hand}"/></svg>`;
}
