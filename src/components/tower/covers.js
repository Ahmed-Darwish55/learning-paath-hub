/* «المبنى» look — every course has its own illustrated world as its cover (a night server room for Linux, a
 * harbour of containers for Docker, stacked map layers for QGIS…). Pure SVG strings, colours are part of the art. */
const CV = {
 linux:{a:'#0F2A33',b:'#1E5560',m:(u)=>`<circle cx="80" cy="70" r="26" fill="#F6E7C1" opacity=".9"/>${stars(u)}
   <path d="M0 230 Q100 200 200 220 T400 210 V300 H0Z" fill="#0B1F26"/>
   ${[0,1,2].map(i=>`<g transform="translate(${70+i*70},${118-i*8})"><rect width="56" height="${120+i*8}" rx="6" fill="#163C45"/><rect x="0" y="0" width="56" height="${120+i*8}" rx="6" fill="none" stroke="#2F6D78"/>${[0,1,2,3,4,5].map(k=>`<rect x="8" y="${12+k*18}" width="40" height="9" rx="2" fill="#0E2A31"/><circle cx="42" cy="${16.5+k*18}" r="2.2" fill="${(k+i)%3?'#7CE3A8':'#FFB27A'}"/>`).join('')}</g>`).join('')}
   <text x="300" y="250" font-family="JetBrains Mono" font-size="40" fill="#7CE3A8" text-anchor="middle" direction="ltr" unicode-bidi="bidi-override">&gt;_</text>`},
 net:{a:'#2B1B3D',b:'#C0656B',m:()=>`<circle cx="90" cy="80" r="30" fill="#FFC9A0" opacity=".85"/>
   <path d="M0 220 Q120 190 220 215 T400 200 V300 H0Z" fill="#24162F"/>
   ${[[70,190],[170,140],[260,180],[330,120],[210,90]].map(([x,y],i,a)=>a.slice(i+1).map(([x2,y2])=>`<path d="M${x} ${y} Q${(x+x2)/2} ${Math.min(y,y2)-40} ${x2} ${y2}" stroke="#FFD9B8" stroke-opacity=".45" fill="none" stroke-width="1.5" stroke-dasharray="4 5"/>`).join('')).join('')}
   ${[[70,190],[170,140],[260,180],[330,120],[210,90]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="11" fill="#2B1B3D" stroke="#FFD9B8" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="4" fill="#FFB27A"/>`).join('')}`},
 docker:{a:'#0E3A5C',b:'#4D9BC9',m:()=>`<circle cx="80" cy="64" r="24" fill="#FFF3D6"/>
   <path d="M0 210 Q50 200 100 210 T200 210 T300 210 T400 210 V300H0Z" fill="#0B2C47"/>
   <path d="M70 200 H330 L305 240 H95Z" fill="#132F45"/>
   ${[[90,'#E8734A'],[140,'#F2C14E'],[190,'#5FB0A6'],[240,'#E8734A'],[110,'#5FB0A6',1],[160,'#E8734A',1],[210,'#F2C14E',1]].map(([x,c,r])=>`<rect x="${x}" y="${r?140:170}" width="46" height="28" rx="3" fill="${c}"/><path d="M${x+8} ${r?146:176}v16M${x+16} ${r?146:176}v16M${x+24} ${r?146:176}v16M${x+32} ${r?146:176}v16" stroke="#000" stroke-opacity=".18"/>`).join('')}
   <path d="M0 250 Q60 240 120 250 T240 250 T400 248" stroke="#9FD3F0" stroke-opacity=".5" fill="none" stroke-width="2"/>`},
 session:{a:'#5B3A29',b:'#E3A06A',m:()=>`<rect x="70" y="190" width="260" height="14" rx="7" fill="#3A2418"/>
   <circle cx="140" cy="140" r="26" fill="#F3D9BC"/><path d="M100 200 Q140 150 180 200Z" fill="#2F4858"/>
   <circle cx="260" cy="140" r="26" fill="#E9C29E"/><path d="M220 200 Q260 150 300 200Z" fill="#8C3B2E"/>
   <rect x="150" y="60" width="100" height="44" rx="14" fill="#FFF4E6"/><path d="M190 104 l10 12 6-12Z" fill="#FFF4E6"/><circle cx="182" cy="82" r="4" fill="#5B3A29"/><circle cx="200" cy="82" r="4" fill="#5B3A29"/><circle cx="218" cy="82" r="4" fill="#5B3A29"/>`},
 db:{a:'#3D2A12',b:'#D6913C',m:()=>[0,1,2].map(i=>`<g transform="translate(${90+i*80},${120-i*20})"><ellipse cx="30" cy="0" rx="30" ry="10" fill="#F6D7A8"/><path d="M0 0v${110+i*20}a30 10 0 0 0 60 0V0" fill="#B26A22"/><ellipse cx="30" cy="0" rx="30" ry="10" fill="#F6D7A8"/><path d="M0 40a30 10 0 0 0 60 0M0 80a30 10 0 0 0 60 0" stroke="#F6D7A8" stroke-opacity=".5" fill="none"/></g>`).join('')},
 qgis:{a:'#123A2E',b:'#5BA585',m:()=>[0,1,2].map(i=>`<g transform="translate(200 ${190-i*45}) scale(1 .5) rotate(45)"><rect x="-90" y="-90" width="180" height="180" rx="10" fill="${['#1F5A46','#2E7D60','#9FD8BE'][i]}" opacity="${i==2?.95:1}"/>${i==2?'<path d="M-70 40 Q-20 -30 30 10 T70 -60" stroke="#123A2E" stroke-width="5" fill="none"/>':''}</g>`).join('')},
 postgis:{a:'#1B1D4A',b:'#4E58B8',m:()=>`<circle cx="200" cy="150" r="90" fill="#2B2F7A"/><ellipse cx="200" cy="150" rx="90" ry="30" fill="none" stroke="#AEB6FF" stroke-opacity=".6"/><ellipse cx="200" cy="150" rx="40" ry="90" fill="none" stroke="#AEB6FF" stroke-opacity=".6"/><path d="M110 150h180M200 60v180" stroke="#AEB6FF" stroke-opacity=".35"/><circle cx="235" cy="120" r="7" fill="#FFB27A"/>`},
 model:{a:'#2A2A33',b:'#6E6E80',m:()=>[[70,80],[230,70],[150,180]].map(([x,y])=>`<rect x="${x}" y="${y}" width="100" height="70" rx="8" fill="#F3F1EC"/><rect x="${x}" y="${y}" width="100" height="18" rx="8" fill="#C9A47C"/><path d="M${x+10} ${y+32}h60M${x+10} ${y+46}h70M${x+10} ${y+58}h40" stroke="#888" stroke-width="3"/>`).join('')+'<path d="M170 115 H230 M120 150 V180 M280 140 V200 H250" stroke="#F3F1EC" stroke-width="2" fill="none" stroke-dasharray="5 4"/>'},
 dash:{a:'#14262B',b:'#3B7A84',m:()=>`<rect x="60" y="70" width="280" height="170" rx="16" fill="#0E1C20"/>${[40,70,55,95,80,120].map((h,i)=>`<rect x="${90+i*38}" y="${210-h}" width="22" height="${h}" rx="5" fill="${i==5?'#FFB27A':'#7FC7C9'}"/>`).join('')}`},
 geo:{a:'#0F1A33',b:'#3462A8',m:()=>`<circle cx="200" cy="170" r="70" fill="#20407A"/><path d="M130 170h140M200 100v140" stroke="#9EC1FF" stroke-opacity=".4"/>${[30,55,80].map(r=>`<path d="M${200-r} ${70-r/3} Q200 ${40-r} ${200+r} ${70-r/3}" stroke="#9EC1FF" stroke-width="3" fill="none" opacity="${1-r/120}"/>`).join('')}`},
 apps:{a:'#2B2440',b:'#7E68B8',m:()=>[0,1,2,3,4,5].map(i=>`<rect x="${100+(i%3)*72}" y="${80+Math.floor(i/3)*80}" width="56" height="56" rx="16" fill="${['#F2C14E','#E8734A','#5FB0A6','#9EC1FF','#F3F1EC','#FF8A9A'][i]}"/>`).join('')},
 docs:{a:'#33302A',b:'#8C826F',m:()=>[0,1,2].map(i=>`<g transform="translate(${110+i*40} ${70+i*14}) rotate(${-8+i*8})"><rect width="120" height="150" rx="10" fill="#F6F1E6"/><path d="M18 30h80M18 50h70M18 70h84M18 90h60" stroke="#B6AC98" stroke-width="5"/></g>`).join('')},
 field:{a:'#2F4A2E',b:'#A9C77F',m:()=>`<path d="M0 200 Q100 140 200 190 T400 170 V300H0Z" fill="#3E6B3A"/><path d="M0 240 Q120 210 240 235 T400 230 V300H0Z" fill="#2A4A28"/><path d="M190 200 L210 120 L230 200M210 120 L210 205" stroke="#2A1E12" stroke-width="4" fill="none"/><rect x="198" y="104" width="26" height="18" rx="4" fill="#F2C14E"/>`},
 review:{a:'#2A2F3A',b:'#7C8AA8',m:()=>`<rect x="80" y="70" width="240" height="170" rx="12" fill="#E8ECF3"/><path d="M100 200 Q160 120 220 170 T300 110" stroke="#6B7BA0" stroke-width="4" fill="none"/><circle cx="230" cy="140" r="44" fill="none" stroke="#1E2330" stroke-width="10"/><path d="M262 172 L300 210" stroke="#1E2330" stroke-width="14" stroke-linecap="round"/>`},
 print:{a:'#3A2A2A',b:'#B07A6E',m:()=>`<rect x="110" y="150" width="180" height="80" rx="14" fill="#2A1F1F"/><rect x="135" y="70" width="130" height="100" rx="6" fill="#F6F1E6"/><path d="M150 140 Q190 90 230 130 T255 95" stroke="#B07A6E" stroke-width="4" fill="none"/><rect x="135" y="210" width="130" height="50" fill="#F6F1E6"/>`},
 hand:{a:'#2D3A33',b:'#7FA593',m:()=>`<rect x="130" y="110" width="140" height="110" rx="10" fill="#C9A47C"/><path d="M130 140h140M200 110v110" stroke="#8C3B2E" stroke-width="10"/><path d="M200 110 q-30 -40 -40 -10 q20 10 40 10 q20 0 40 -10 q-10 -30 -40 10" fill="#8C3B2E"/>`},
 summit:{a:'#1E2433',b:'#E0A46A',m:()=>`<circle cx="90" cy="80" r="26" fill="#FFE0B5"/><path d="M0 260 L120 130 L180 190 L250 90 L400 260Z" fill="#2A3146"/><path d="M250 90 L280 125 L262 120 L250 135 L236 118 L222 125Z" fill="#F3F1EC"/><path d="M250 90 V40" stroke="#F3F1EC" stroke-width="3"/><path d="M250 40 L282 50 L250 60Z" fill="#FF8A3D"/>`},
 claude:{a:'#3A1F18',b:'#D9775A',m:()=>`<g transform="translate(200 150)">${[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>`<rect x="-5" y="-92" width="10" height="70" rx="5" fill="#FFE6D9" transform="rotate(${i*30})"/>`).join('')}<circle r="22" fill="#FFE6D9"/></g>`}
};
function stars(u){let s='';for(let i=0;i<18;i++){s+=`<circle cx="${(i*73+u*13)%400}" cy="${(i*41)%120+10}" r="${i%4?1:1.6}" fill="#fff" opacity="${.3+(i%3)*.2}"/>`}return s}
let uid = 0
const KEY = { linux: 'linux', networks: 'net', docker: 'docker', 'buddy-demo': 'session', postgresql: 'db', qgis: 'qgis', postgis: 'postgis',
  'data-modelling': 'model', dashboards: 'dash', geoserver: 'geo', 'maps-apps-admin': 'apps', 'office-apps': 'docs', field: 'field',
  review: 'review', print: 'print', handover: 'hand', 'practice-case': 'summit', claude: 'claude' }
export const hasCover = id => !!KEY[id]
export function cover(id) {
  const c = CV[KEY[id]] || CV.model, gid = 'twg' + (++uid)
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient></defs><rect width="400" height="300" fill="url(#${gid})"/>${c.m(uid)}</svg>`
}
