export default function MobilityArtwork({ variant = "city", className = "" }) {
  const isSeat = variant === "seat";
  const isTrack = variant === "track";

  return (
    <svg
      className={`mobility-art mobility-art-${variant} ${className}`.trim()}
      viewBox="0 0 760 470"
      role="img"
      aria-label={isSeat ? "A shuttle interior with bookable seats" : isTrack ? "A campus route with sample pickup stops" : "A UniRide shuttle passing through Karachi"}
    >
      <defs>
        <linearGradient id={`sky-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={isTrack ? "#b9d8ff" : "#7bd8d2"} />
          <stop offset="1" stopColor={isTrack ? "#e5dcff" : "#ffd28c"} />
        </linearGradient>
        <linearGradient id={`bus-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#32d2b2" />
          <stop offset="1" stopColor="#16a68e" />
        </linearGradient>
        <filter id={`shadow-${variant}`} x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#14234d" floodOpacity=".18" />
        </filter>
      </defs>
      <rect x="14" y="12" width="732" height="446" rx="38" fill={`url(#sky-${variant})`} />
      <circle className="art-sun" cx="622" cy="93" r="44" fill="#ffcb69" />
      <g className="art-cloud art-cloud-one" fill="#fff5d8" opacity=".92">
        <circle cx="139" cy="86" r="21" /><circle cx="166" cy="73" r="29" /><circle cx="197" cy="88" r="19" /><rect x="135" y="85" width="66" height="20" rx="10" />
      </g>
      <g className="art-cloud art-cloud-two" fill="#fff5d8" opacity=".72">
        <circle cx="424" cy="127" r="15" /><circle cx="446" cy="116" r="22" /><circle cx="470" cy="128" r="15" /><rect x="420" y="126" width="55" height="16" rx="8" />
      </g>

      {isSeat ? (
        <g className="art-seat-scene">
          <path d="M92 356V237c0-47 38-85 85-85h406c47 0 85 38 85 85v119z" fill="#173568" />
          <path d="M122 255c0-39 32-71 71-71h375c39 0 71 32 71 71v101H122z" fill="#fdf1d1" />
          <path d="M145 205h178v82H145zm292 0h178v82H437z" fill="#9adbd1" />
          <path d="M164 220h136v51H164zm292 0h136v51H456z" fill="#d6f1db" />
          <path d="M116 354h528" stroke="#152653" strokeWidth="19" strokeLinecap="round" />
          <g className="art-seat-one" filter={`url(#shadow-${variant})`}>
            <path d="M204 304h71v52h-71c-16 0-28-12-28-26s12-26 28-26z" fill="#ff8a76" />
            <path d="M204 288h50c11 0 20 9 20 20v17h-74v-17c0-11 0-20 4-20z" fill="#ffac94" />
            <text x="225" y="336" fill="#6b3044" fontSize="18" fontWeight="800" textAnchor="middle">08</text>
          </g>
          <g className="art-seat-two">
            <path d="M353 304h71v52h-71c-16 0-28-12-28-26s12-26 28-26z" fill="#9b82e8" />
            <path d="M353 288h50c11 0 20 9 20 20v17h-74v-17c0-11 0-20 4-20z" fill="#b9a7f4" />
            <text x="374" y="336" fill="#38246f" fontSize="18" fontWeight="800" textAnchor="middle">09</text>
          </g>
          <g className="art-seat-three">
            <path d="M502 304h71v52h-71c-16 0-28-12-28-26s12-26 28-26z" fill="#1db89c" />
            <path d="M502 288h50c11 0 20 9 20 20v17h-74v-17c0-11 0-20 4-20z" fill="#5ad6bd" />
            <text x="523" y="336" fill="#134d51" fontSize="18" fontWeight="800" textAnchor="middle">10</text>
          </g>
          <path d="M76 381h608" stroke="#fff1d2" strokeWidth="9" strokeLinecap="round" />
          <circle cx="104" cy="381" r="13" fill="#ffcb69" />
          <circle cx="656" cy="381" r="13" fill="#ffcb69" />
        </g>
      ) : isTrack ? (
        <g className="art-track-scene">
          <path d="M20 329c89-87 134-4 221-72s112-73 197-10 134 34 302-96" fill="none" stroke="#fff1d1" strokeWidth="39" strokeLinecap="round" />
          <path className="art-route-dashes" d="M20 329c89-87 134-4 221-72s112-73 197-10 134 34 302-96" fill="none" stroke="#ff8a76" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 16" />
          <g className="art-pin art-pin-one" transform="translate(128 261)">
            <path d="M0-36c-19 0-34 15-34 34 0 26 34 59 34 59S34 24 34-2C34-21 19-36 0-36z" fill="#ff8a76" />
            <circle cy="-3" r="11" fill="#fff4d8" />
          </g>
          <g className="art-pin art-pin-two" transform="translate(451 252)">
            <path d="M0-36c-19 0-34 15-34 34 0 26 34 59 34 59S34 24 34-2C34-21 19-36 0-36z" fill="#a78bfa" />
            <circle cy="-3" r="11" fill="#fff4d8" />
          </g>
          <g className="art-pin art-pin-three" transform="translate(669 151)">
            <path d="M0-36c-19 0-34 15-34 34 0 26 34 59 34 59S34 24 34-2C34-21 19-36 0-36z" fill="#20bfa9" />
            <circle cy="-3" r="11" fill="#fff4d8" />
          </g>
          <g className="art-mini-bus" transform="translate(321 206)">
            <rect width="83" height="47" rx="14" fill={`url(#bus-${variant})`} />
            <path d="M10 10h25v15H10zm32 0h27c7 0 10 5 10 10v5H42z" fill="#e2fff3" />
            <circle cx="20" cy="46" r="7" fill="#142653" /><circle cx="64" cy="46" r="7" fill="#142653" />
          </g>
          <g fill="#fff5d8">
            <rect x="64" y="140" width="76" height="76" rx="8" /><rect x="574" y="285" width="92" height="56" rx="8" />
          </g>
          <g fill="#7284bf">
            <path d="M84 160h12v16H84zm23 0h12v16h-12zm-23 27h12v16H84zm23 0h12v16h-12z" />
            <path d="M595 302h13v13h-13zm24 0h13v13h-13zm-24 23h13v13h-13zm24 0h13v13h-13z" />
          </g>
        </g>
      ) : (
        <g className="art-city-scene">
          <path d="M15 325c78-45 153-40 224-8 71-51 138-56 209-9 85-49 178-38 297 12v138H15z" fill="#6fc79f" />
          <path d="M15 367c83-35 178-35 258 1 77-41 151-37 226 1 83-36 168-31 246 0v106H15z" fill="#4aaf89" />
          <g className="art-city-buildings">
            <path d="M48 333V207h71v126zm86 0V164h82v169zm96 0V227h76v106zm93 0V187h74v146zm86 0V220h77v113zm97 0V166h79v167zm98 0V203h94v130z" fill="#344b85" />
            <path d="M58 226h14v18H58zm26 0h14v18H84zm-26 31h14v18H58zm26 0h14v18H84zm61-74h15v19h-15zm30 0h15v19h-15zm-30 32h15v19h-15zm30 0h15v19h-15zm92 35h15v18h-15zm27 0h15v18h-15zm-27 30h15v18h-15zm118-70h15v18h-15zm28 0h15v18h-15zm-28 31h15v18h-15zm28 0h15v18h-15zm97 26h15v18h-15zm30 0h15v18h-15zm-30 30h15v18h-15zm114-78h15v18h-15zm30 0h15v18h-15zm-30 31h15v18h-15z" fill="#ffcf83" />
            <path d="M215 164v-28h27v28m-21-28v-22h15v22m245 84v-41h41v41m8-41v-21h26v21m69 60v-31h30v31m16-31v-16h18v16" fill="#ff8a76" />
          </g>
          <path d="M23 331h713v43H23z" fill="#18305f" />
          <path d="M23 374h713v64H23z" fill="#263663" />
          <path d="M46 407h108m46 0h108m46 0h108m46 0h108m46 0h43" stroke="#ffcb69" strokeWidth="5" strokeLinecap="round" strokeDasharray="23 20" opacity=".9" />
          <path className="art-city-route" d="M55 346c76-66 138 9 217-20s125 12 199-28 115 4 185-30" fill="none" stroke="#fff3cd" strokeWidth="4" strokeDasharray="3 13" strokeLinecap="round" />
          <g className="art-pin art-pin-one" transform="translate(77 322)">
            <path d="M0-19c-11 0-20 9-20 20 0 16 20 36 20 36S20 17 20 1C20-10 11-19 0-19z" fill="#ff8a76" /><circle cy="0" r="6" fill="#fff5d8" />
          </g>
          <g className="art-pin art-pin-two" transform="translate(651 256)">
            <path d="M0-19c-11 0-20 9-20 20 0 16 20 36 20 36S20 17 20 1C20-10 11-19 0-19z" fill="#a78bfa" /><circle cy="0" r="6" fill="#fff5d8" />
          </g>
          <g className="art-tree" transform="translate(683 336)">
            <path d="M-5 0h10v35H-5z" fill="#7b4d43" /><circle cy="-18" r="22" fill="#ff8a76" /><circle cx="-16" cy="-7" r="13" fill="#ffb179" />
          </g>
          <g className="art-bus" transform="translate(252 316)" filter={`url(#shadow-${variant})`}>
            <path d="M8 15c0-11 9-20 20-20h166c14 0 24 10 24 24v54H8z" fill={`url(#bus-${variant})`} />
            <path d="M20 17c0-7 5-12 12-12h63v29H20zm84-12h75c8 0 13 6 13 14v15h-88z" fill="#e7fff0" />
            <path d="M18 45h185v14H18z" fill="#ffcb69" />
            <path d="M26 48h58v8H26zm68 0h53v8H94z" fill="#fff2bf" />
            <path d="M17 67h190" stroke="#11796f" strokeWidth="5" />
            <circle className="art-wheel" cx="55" cy="73" r="15" fill="#16224d" /><circle cx="55" cy="73" r="6" fill="#ffcb69" />
            <circle className="art-wheel" cx="175" cy="73" r="15" fill="#16224d" /><circle cx="175" cy="73" r="6" fill="#ffcb69" />
            <rect x="205" y="39" width="11" height="13" rx="4" fill="#ff8a76" />
            <text x="38" y="55" fill="#124b51" fontSize="9" fontFamily="Arial, sans-serif" fontWeight="900" letterSpacing="2">UNIRIDE</text>
          </g>
          <g fill="#173568">
            <path d="M151 336v-44h10v44m-15-44 20 0-10-19z" /><path d="M188 336v-36h8v36m-12-36h16l-8-16z" />
          </g>
          <path d="M55 338v-39m-9 7c9-22 18-22 27 0m-27 0c9 12 18 12 27 0m0 32v-45m-10 8c10-20 20-20 30 0m-30 0c10 12 20 12 30 0" fill="none" stroke="#1b8c76" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      <path d="M55 438h650" stroke="#173568" strokeWidth="4" strokeLinecap="round" opacity=".22" />
    </svg>
  );
}
