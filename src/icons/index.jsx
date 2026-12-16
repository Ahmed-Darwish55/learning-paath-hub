// Duotone icon set — 24px grid, stroke 1.75, round caps. `.ic-fill` = 20% accent fill.
// Usage: <Icon name="server" size={24} accent="gold|green|none" title="…"/>
const P = {
  // ---- nav / state ----
  home: '<path class="ic-fill" d="M10 20v-5h4v5z"/><path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
  path: '<circle class="ic-fill" cx="12" cy="12" r="2.5"/><path d="M4 18c2-4 4-6 8-6s6-2 8-6" stroke-dasharray="3 3"/><circle cx="4" cy="18" r="2"/><circle cx="12" cy="12" r="2.5"/><circle cx="20" cy="6" r="2"/>',
  courses: '<rect class="ic-fill" x="7" y="3" width="14" height="12" rx="2"/><rect x="7" y="3" width="14" height="12" rx="2"/><path d="M3 8v10a2 2 0 0 0 2 2h12"/>',
  lesson: '<path class="ic-fill" d="M12 6c2-1.5 5-1.5 8-.5v13c-3-1-6-1-8 .5z"/><path d="M12 6c-2-1.5-5-1.5-8-.5v13c3-1 6-1 8 .5 2-1.5 5-1.5 8-.5v-13c-3-1-6-1-8 .5z"/><path d="M12 6v13"/>',
  quiz: '<path class="ic-fill" d="M4 5h16v11H9l-5 4z"/><path d="M4 5h16v11H9l-5 4z"/><path d="M10 9a2 2 0 1 1 3 1.7c-.6.4-1 .8-1 1.3M12 14.2h.01"/>',
  task: '<rect class="ic-fill" x="9" y="2.5" width="6" height="3" rx="1"/><path d="M9 4H6.5A1.5 1.5 0 0 0 5 5.5v14A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-14A1.5 1.5 0 0 0 17.5 4H15"/><rect x="9" y="2.5" width="6" height="3" rx="1"/><path d="M8.5 13l2.5 2.5 4.5-5"/>',
  glossary: '<path class="ic-fill" d="M15 3h4v7l-2-1.5L15 10z"/><path d="M5 4a2 2 0 0 1 2-2h12v18H7a2 2 0 0 0-2 2z"/><path d="M5 20a2 2 0 0 1 2-2h12M15 3v7l2-1.5L19 10V3"/>',
  report: '<rect class="ic-fill" x="15" y="6" width="4" height="12" rx="1"/><rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M7 15v3M11 11v7M15 7v11"/>',
  settings: '<circle class="ic-fill" cx="9" cy="7" r="2"/><circle class="ic-fill" cx="15" cy="17" r="2"/><path d="M3 7h4M11 7h10M3 17h10M17 17h4"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  sun: '<circle class="ic-fill" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path class="ic-fill" d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
  lang: '<path class="ic-fill" d="M12 3a9 9 0 0 1 0 18z"/><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/>',
  collapse: '<rect class="ic-fill" x="3" y="4" width="6" height="16" rx="2"/><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16M17 9.5 14.5 12 17 14.5"/>',
  search: '<circle class="ic-fill" cx="10.5" cy="10.5" r="6"/><circle cx="10.5" cy="10.5" r="6"/><path d="m20 20-4.8-4.8"/>',
  copy: '<rect class="ic-fill" x="4" y="4" width="11" height="11" rx="2"/><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  more: '<circle class="ic-fill" cx="12" cy="12" r="2"/><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  'check-circle': '<circle class="ic-fill" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  external: '<rect class="ic-fill" x="4" y="6" width="12" height="14" rx="2"/><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  play: '<path class="ic-fill" d="M8 5.5v13l10-6.5z"/><path d="M8 5.5v13l10-6.5z"/>',
  flag: '<path class="ic-fill" d="M5 4h12l-2.5 4L17 12H5z"/><path d="M5 21V4h12l-2.5 4L17 12H5"/>',
  clock: '<path class="ic-fill" d="M12 3a9 9 0 0 1 9 9h-9z"/><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  streak: '<path class="ic-fill" d="M12 13c-1.2 1-1.5 2-1.2 3a1.6 1.6 0 0 0 3.1-.3c.1-1.2-.9-1.8-1.9-2.7z"/><path d="M12 3c1 3.2 4.5 4.8 4.5 9a4.5 4.5 0 0 1-9 0c0-1.8.8-3 1.6-3.8.3 1.3 1 2 1.6 2.3C10.2 8.2 9.8 5.8 12 3z"/>',
  warning: '<path class="ic-fill" d="M12 4 21 20H3z"/><path d="M12 4 21 20H3z"/><path d="M12 10v4M12 17h.01"/>',
  lock: '<rect class="ic-fill" x="5" y="11" width="14" height="10" rx="2.5"/><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/>',
  unlock: '<rect class="ic-fill" x="5" y="11" width="14" height="10" rx="2.5"/><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/><circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/>',
  focus: '<circle class="ic-fill" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="3"/><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/>',
  speaker: '<path class="ic-fill" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  calendar: '<rect class="ic-fill" x="3" y="9" width="18" height="4"/><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  trophy: '<path class="ic-fill" d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>',
  print: '<rect class="ic-fill" x="7" y="14" width="10" height="6" rx="1"/><path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><rect x="7" y="14" width="10" height="6" rx="1"/>',
  // ---- concepts ----
  terminal: '<rect class="ic-fill" x="2.5" y="4.5" width="19" height="15" rx="3"/><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M6.5 9.5l3 2.5-3 2.5M12 15h5"/>',
  server: '<rect class="ic-fill" x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><circle cx="7" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="7" cy="16.5" r="1" fill="currentColor" stroke="none"/><path d="M15 7.5h3M15 16.5h3"/>',
  rack: '<rect class="ic-fill" x="6" y="3" width="12" height="4.5" rx="1"/><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 7.5h14M5 12h14M5 16.5h14M8 5h.01M8 9.75h.01M8 14.25h.01M8 19h.01"/>',
  kernel: '<path class="ic-fill" d="m12 7 4.3 2.5v5L12 17l-4.3-2.5v-5z"/><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m12 7 4.3 2.5v5L12 17l-4.3-2.5v-5z"/>',
  shell: '<path class="ic-fill" d="M4 5h16v11H9l-5 4z"/><path d="M4 5h16v11H9l-5 4z"/><path d="m8 8 3 2.5L8 13M13 13h4"/>',
  package: '<path class="ic-fill" d="M3 8l9 4v9l-9-4z"/><path d="M12 3 3 7.5 12 12l9-4.5zM3 7.5v9L12 21l9-4.5v-9M12 12v9"/>',
  user: '<circle class="ic-fill" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  group: '<circle class="ic-fill" cx="16" cy="8" r="3"/><circle cx="9" cy="8" r="3.5"/><circle cx="16" cy="8" r="3"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15.5 14.5a5 5 0 0 1 6 5.5"/>',
  key: '<circle class="ic-fill" cx="8" cy="15" r="4"/><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l2 2M14 9l2 2"/>',
  disk: '<circle class="ic-fill" cx="12" cy="12" r="3.5"/><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none"/><path d="M18 16h.01"/>',
  raid: '<rect class="ic-fill" x="10" y="10" width="4" height="4" rx="1"/><rect x="2.5" y="5" width="7" height="14" rx="1.5"/><rect x="14.5" y="5" width="7" height="14" rx="1.5"/><path d="M9.5 10h5M9.5 14h5"/>',
  folder: '<path class="ic-fill" d="M3 8h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  file: '<path class="ic-fill" d="M14 3v5h5z"/><path d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  pipe: '<path class="ic-fill" d="M3 7h6v4H3zM15 13h6v4h-6z"/><path d="M3 7h6v4H3zM15 13h6v4h-6zM9 9h2a4 4 0 0 1 4 4v2"/>',
  cron: '<path class="ic-fill" d="M12 3a9 9 0 0 1 9 9h-9z"/><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2M16 2.5l2 1.5-1.5 2"/>',
  network: '<rect class="ic-fill" x="9" y="3" width="6" height="5" rx="1"/><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2h12v2"/>',
  wifi: '<circle class="ic-fill" cx="12" cy="18" r="2"/><circle cx="12" cy="18" r="1.2" fill="currentColor" stroke="none"/><path d="M8.5 14.5a5 5 0 0 1 7 0M5.5 11.5a9 9 0 0 1 13 0M2.5 8.5a13 13 0 0 1 19 0"/>',
  cloud: '<path class="ic-fill" d="M6.5 18A3.5 3.5 0 0 1 6 11.04 6 6 0 0 1 17.6 9.2 4.4 4.4 0 0 1 17.5 18z"/><path d="M6.5 18A3.5 3.5 0 0 1 6 11.04 6 6 0 0 1 17.6 9.2 4.4 4.4 0 0 1 17.5 18z"/>',
  router: '<rect class="ic-fill" x="3" y="13" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 13V7M17 13V9"/><circle cx="7" cy="16.5" r=".9" fill="currentColor" stroke="none"/><circle cx="11" cy="16.5" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="16.5" r=".9" fill="currentColor" stroke="none"/>',
  ssh: '<rect class="ic-fill" x="9" y="11" width="6" height="5" rx="1"/><rect x="2.5" y="4" width="19" height="15" rx="3"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9.5a2 2 0 0 1 4 0V11"/>',
  apache: '<path class="ic-fill" d="M12 3a9 9 0 0 1 0 18z"/><circle cx="12" cy="12" r="9"/><path d="M3 12h18M9 9.5 6.5 12 9 14.5M15 9.5l2.5 2.5-2.5 2.5"/>',
  samba: '<path class="ic-fill" d="M3 8h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M10 15.5 14.5 11M11 11h3.5v3.5"/>',
  log: '<rect class="ic-fill" x="8" y="15" width="8" height="2"/><path d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M8 10h5M8 13h8M8 16h8"/>',
  cpu: '<rect class="ic-fill" x="10" y="10" width="4" height="4" rx=".5"/><rect x="7" y="7" width="10" height="10" rx="2"/><rect x="10" y="10" width="4" height="4" rx=".5"/><path d="M9 2v3M12 2v3M15 2v3M9 19v3M12 19v3M15 19v3M2 9h3M2 12h3M2 15h3M19 9h3M19 12h3M19 15h3"/>',
  ram: '<rect class="ic-fill" x="6" y="9" width="3" height="4"/><rect class="ic-fill" x="11" y="9" width="3" height="4"/><rect x="2.5" y="6" width="19" height="10" rx="1.5"/><path d="M2.5 16v3M21.5 16v3M8 16v3M16 16v3M6 9h3v4H6zM11 9h3v4h-3zM16 9h3v4h-3z"/>',
  firewall: '<path class="ic-fill" d="M3 8h18v4H3z"/><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 8h18M3 12h18M3 16h18M9 4v4M15 4v4M6 8v4M12 8v4M18 8v4M9 12v4M15 12v4M6 16v4M12 16v4M18 16v4"/>',
  dns: '<path class="ic-fill" d="M7 5h11l3 3-3 3H7z"/><path d="M7 5h11l3 3-3 3H7zM7 3v18M4 21h6"/>',
  shutdown: '<path class="ic-fill" d="M7 6.5a8 8 0 1 0 10 0v8a3 3 0 0 1-10 0z"/><path d="M12 3v8M7 6.5a8 8 0 1 0 10 0"/>',
  permissions: '<rect class="ic-fill" x="3" y="9" width="5" height="6" rx="1"/><rect class="ic-fill" x="9.5" y="9" width="5" height="6" rx="1"/><rect x="3" y="9" width="5" height="6" rx="1"/><rect x="9.5" y="9" width="5" height="6" rx="1"/><rect x="16" y="9" width="5" height="6" rx="1"/>',
  container: '<rect class="ic-fill" x="8" y="9" width="4" height="4"/><path d="M3 13h15a3 3 0 0 0 3-3h-2M3 13v4a3 3 0 0 0 3 3h10a5 5 0 0 0 5-5"/><path d="M4 9h4v4H4zM8 9h4v4H8zM12 9h4v4h-4zM8 5h4v4H8z"/>',
  database: '<ellipse class="ic-fill" cx="12" cy="6" rx="8" ry="3"/><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  'map-pin': '<circle class="ic-fill" cx="12" cy="10" r="3"/><path d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="3"/>',
  map: '<path class="ic-fill" d="M9 4v14l6 2V6z"/><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  globe: '<path class="ic-fill" d="M12 3a9 9 0 0 1 0 18z"/><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="3.5" ry="9"/><path d="M3 12h18"/>',
  shield: '<path class="ic-fill" d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  gear: '<circle class="ic-fill" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  laptop: '<rect class="ic-fill" x="4" y="5" width="16" height="10" rx="1.5"/><rect x="4" y="5" width="16" height="10" rx="1.5"/><path d="M2 18h20l-1.5 2h-17z"/>',
  tablet: '<rect class="ic-fill" x="5" y="3" width="14" height="18" rx="2"/><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>',
  toolbox: '<rect class="ic-fill" x="3" y="9" width="18" height="11" rx="2.5"/><rect x="3" y="9" width="18" height="11" rx="2.5"/><path d="M8.5 9V6.5A1.5 1.5 0 0 1 10 5h4a1.5 1.5 0 0 1 1.5 1.5V9M3 14h7.5M13.5 14H21M10.5 12.5h3v3h-3z"/>',
  dashboard: '<rect class="ic-fill" x="3" y="3" width="8" height="8" rx="2"/><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',
  sparkle: '<path class="ic-fill" d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
  info: '<circle class="ic-fill" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  bulb: '<path class="ic-fill" d="M9 18h6v-2.5a6 6 0 1 0-6 0z"/><path d="M9 18h6v-2.5a6 6 0 1 0-6 0zM10 21h4"/>',
  briefcase: '<rect class="ic-fill" x="3" y="12" width="18" height="2"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
  envelope: '<path class="ic-fill" d="M3 7l9 6 9-6v2l-9 6-9-6z"/><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  download: '<path class="ic-fill" d="M8 11h8l-4 5z"/><path d="M12 3v13M8 12l4 4 4-4M4 20h16"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20v-4h-4"/>',
  usb: '<rect class="ic-fill" x="8" y="10" width="8" height="11" rx="1.5"/><rect x="8" y="10" width="8" height="11" rx="1.5"/><path d="M10 10V5h4v5M11 7h.01M13 7h.01"/>',
  edit: '<path class="ic-fill" d="m14.5 6.5 3 3L8 19H5v-3z"/><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/>',
  bell: '<path class="ic-fill" d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0M12 3v2"/>',
  image: '<rect class="ic-fill" x="3" y="4" width="18" height="16" rx="2.5"/><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="m3.5 17.5 5-5 4 4 2.5-2.5 5.5 5"/>',
  mic: '<rect class="ic-fill" x="9" y="3" width="6" height="11" rx="3"/><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
  reply: '<path class="ic-fill" d="M4 5h16v11H9l-5 4z"/><path d="M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5"/>',
  undo: '<path d="M8 7H4V3M4.5 7A8 8 0 1 1 4 13"/>',
  'arrow-right': '<path d="M4 12h16M13 5l7 7-7 7"/>'
}
const FLIP = new Set(['chevron', 'external', 'collapse', 'play', 'pipe', 'arrow-right', 'undo'])
export const iconNames = Object.keys(P)

export function Icon({ name, size = 24, accent, title, className = '', style }) {
  const d = P[name] || P.file
  const cls = ['ic', 'ic-' + name, accent ? 'ac-' + accent : '', FLIP.has(name) ? 'ic-flip' : '', className].filter(Boolean).join(' ')
  return <svg className={cls} style={style} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} dangerouslySetInnerHTML={{ __html: (title ? `<title>${title}</title>` : '') + d }} />
}

/** Best concept icon for a glossary/command entry, by keyword. */
export function conceptIcon(s = '') {
  const t = s.toLowerCase()
  const map = [['ssh', 'ssh'], ['apache', 'apache'], ['samba', 'samba'], ['smb', 'samba'], ['raid', 'raid'], ['mdadm', 'raid'], ['cron', 'cron'], ['chmod', 'permissions'], ['chown', 'permissions'], ['acl', 'permissions'], ['permission', 'permissions'],
    ['sudo', 'key'], ['root', 'key'], ['passwd', 'key'], ['password', 'key'], ['user', 'user'], ['group', 'group'], ['disk', 'disk'], ['mount', 'disk'], ['fstab', 'disk'], ['mkfs', 'disk'], ['fdisk', 'disk'], ['partition', 'disk'], ['df', 'disk'],
    ['apt', 'package'], ['package', 'package'], ['dpkg', 'package'], ['kernel', 'kernel'], ['shell', 'shell'], ['bash', 'shell'], ['pipe', 'pipe'], ['grep', 'pipe'], ['less', 'log'], ['log', 'log'], ['syslog', 'log'],
    ['ip ', 'network'], ['ifconfig', 'network'], ['netplan', 'network'], ['eth', 'network'], ['network', 'network'], ['ping', 'network'], ['dns', 'dns'], ['dhcp', 'router'], ['gateway', 'router'], ['wlan', 'wifi'], ['wifi', 'wifi'],
    ['shutdown', 'shutdown'], ['reboot', 'shutdown'], ['runlevel', 'shutdown'], ['systemd', 'gear'], ['service', 'gear'], ['daemon', 'gear'], ['cpu', 'cpu'], ['ram', 'ram'], ['memory', 'ram'], ['server', 'server'], ['ubuntu', 'kernel'], ['linux', 'kernel'],
    ['folder', 'folder'], ['directory', 'folder'], ['mkdir', 'folder'], ['cd', 'folder'], ['ls', 'folder'], ['file', 'file'], ['cat', 'file'], ['nano', 'edit'], ['cp', 'copy'], ['mv', 'copy'], ['rsync', 'copy'], ['iso', 'usb'], ['usb', 'usb'], ['man', 'lesson'], ['help', 'lesson'], ['terminal', 'terminal'], ['date', 'clock'], ['time', 'clock']]
  const ar = [['كلمة المرور', 'key'], ['كلمات المرور', 'key'], ['صلاحي', 'permissions'], ['مستخدم', 'user'], ['مجموع', 'group'], ['فريق', 'group'], ['مجلد', 'folder'], ['ملف', 'file'], ['شبك', 'network'], ['خادم', 'server'], ['سيرفر', 'server'], ['قرص', 'disk'], ['تخزين', 'disk'], ['حزم', 'package'], ['تثبيت', 'download'], ['تنزيل', 'download'], ['أمر', 'terminal'], ['طرفية', 'terminal'], ['سجل', 'log'], ['قاعدة بيانات', 'database'], ['قواعد البيانات', 'database'], ['جدول', 'database'], ['استعلام', 'database'],
    ['خريط', 'map'], ['طبق', 'map'], ['إحداثي', 'map-pin'], ['موقع', 'map-pin'], ['نقطة', 'map-pin'], ['عالم', 'globe'], ['ويب', 'globe'], ['إنترنت', 'globe'], ['متصفح', 'globe'], ['سحاب', 'cloud'], ['أمان', 'shield'], ['أمن', 'shield'], ['جدار', 'firewall'], ['حماية', 'shield'], ['إعداد', 'gear'], ['خدمة', 'gear'], ['ذاكرة', 'ram'], ['معالج', 'cpu'], ['نواة', 'kernel'], ['وقت', 'clock'], ['موعد', 'calendar'], ['تقرير', 'report'], ['لوحة', 'dashboard'], ['نسخ', 'copy'], ['تعديل', 'edit'], ['تحذير', 'warning'], ['فكرة', 'bulb'], ['نصيحة', 'bulb'], ['عميل', 'briefcase'], ['عمل', 'briefcase'], ['حاوية', 'container'], ['هاتف', 'tablet'], ['حاسوب', 'laptop'], ['جهاز', 'laptop']]
  const en2 = [['database', 'database'], ['sql', 'database'], ['postgres', 'database'], ['query', 'database'], ['postgis', 'map'], ['qgis', 'map'], ['map', 'map'], ['layer', 'map'], ['gis', 'map'], ['coordinate', 'map-pin'], ['geoserver', 'globe'], ['web', 'globe'], ['http', 'globe'], ['browser', 'globe'], ['docker', 'container'], ['container', 'container'], ['firewall', 'firewall'], ['ufw', 'firewall'], ['security', 'shield'], ['backup', 'copy'], ['dashboard', 'dashboard'], ['report', 'report'], ['client', 'briefcase'], ['cloud', 'cloud'], ['laptop', 'laptop'], ['install', 'download'], ['download', 'download']]
  for (const [k, v] of ar) if (s.includes(k)) return v
  for (const [k, v] of en2) if (t.includes(k)) return v
  for (const [k, v] of map) if (t.includes(k)) return v
  return 'terminal'
}
