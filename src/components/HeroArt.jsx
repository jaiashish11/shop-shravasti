export default function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <svg viewBox="0 0 520 580" className="hero-art__svg" role="presentation">
        <defs>
          <linearGradient id="archWine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a1f2d" />
            <stop offset="60%" stopColor="#6b1522" />
            <stop offset="100%" stopColor="#48101a" />
          </linearGradient>
          <linearGradient id="archGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f0d398" />
            <stop offset="100%" stopColor="#c99a3f" />
          </linearGradient>
          <radialGradient id="sunGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#f6d27a" />
            <stop offset="100%" stopColor="#e8a93c" />
          </radialGradient>
          <pattern id="jaali" width="26" height="26" patternUnits="userSpaceOnUse">
            <path d="M13 0 26 13 13 26 0 13Z" fill="none" stroke="#c99a3f" strokeOpacity=".22" />
          </pattern>
        </defs>

        <path d="M36 552V266C36 142 134 44 258 44s222 98 222 222v286Z" fill="url(#archWine)" />
        <path d="M36 552V266C36 142 134 44 258 44s222 98 222 222v286" fill="url(#jaali)" opacity=".7" />
        <path
          d="M58 552V268C58 153 148 63 263 63s205 90 205 205v284"
          fill="none"
          stroke="url(#archGold)"
          strokeWidth="1.4"
          strokeDasharray="3 6"
          opacity=".75"
        />
        <path
          d="M48 552V267C48 148 142 54 258 54s210 94 210 213v285"
          fill="none"
          stroke="#c99a3f"
          strokeWidth="2"
        />

        <circle cx="258" cy="190" r="86" fill="url(#sunGlow)" opacity=".92" />
        <circle cx="258" cy="190" r="100" fill="none" stroke="#f0d398" strokeWidth="1" opacity=".5" />
        {Array.from({ length: 16 }).map((_, i) => {
          const angle = (i / 16) * Math.PI * 2;
          return (
            <circle
              key={i}
              cx={258 + Math.cos(angle) * 118}
              cy={190 + Math.sin(angle) * 118}
              r={i % 2 ? 2 : 3}
              fill="#e8b04b"
              opacity=".55"
            />
          );
        })}

        <path
          d="M70 424c38-28 68-20 98 4 26 20 46 7 62-2 28-16 54-15 82 2 20 12 40 8 62-2 20-9 36-6 54 4v122H70Z"
          fill="#3b0c14"
          opacity=".55"
        />

        <g fill="#f3dcb0" opacity=".92">
          <path d="M258 292l44 30v92h-88v-92Z" fill="#f7ead2" />
          <path d="M258 262c26 0 44 17 44 38h-88c0-21 18-38 44-38Z" fill="#fbf3e2" />
          <path d="M252 244h12v22h-12Z" fill="#f4d79b" />
          <circle cx="258" cy="238" r="6" fill="#e8b04b" />
          <path d="M214 414h88v10h-88z" fill="#e9d3ab" />
          <path d="M202 424h112v12H202z" fill="#dcc091" />
          <path d="M190 436h136v12H190z" fill="#cbae7d" />
        </g>

        <g fill="none" stroke="#f7ead2" strokeWidth="2" opacity=".85">
          <path d="M226 318h64M226 332h64M226 346h64" />
        </g>

        <g stroke="#3b0c14" strokeWidth="2" fill="none" opacity=".35">
          <path d="M226 294h64" />
        </g>

        <g className="hero-art__tree">
          <path d="M352 420c-4-36-2-66 10-92" stroke="#2f3b28" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M360 358c14-18 32-25 48-22" stroke="#2f3b28" strokeWidth="4" fill="none" />
          <path d="M354 382c-12-14-26-20-42-18" stroke="#2f3b28" strokeWidth="4" fill="none" />
          <g fill="#3f5b3b">
            <ellipse cx="400" cy="318" rx="28" ry="16" />
            <ellipse cx="372" cy="298" rx="26" ry="15" />
            <ellipse cx="342" cy="322" rx="24" ry="14" />
            <ellipse cx="378" cy="338" rx="30" ry="15" />
          </g>
          <g fill="#58794f" opacity=".85">
            <ellipse cx="388" cy="306" rx="16" ry="9" />
            <ellipse cx="354" cy="312" rx="13" ry="8" />
            <ellipse cx="368" cy="330" rx="12" ry="7" />
          </g>
        </g>

        <g stroke="#c99a3f" strokeWidth="1.4" opacity=".9">
          <path d="M100 176c44 26 88 40 132 40s88-14 132-40" fill="none" strokeDasharray="1 0" />
          <path d="M100 176l6 18 6-18-6 4zM142 193l6 18 6-18-6 4zM184 204l6 18 6-18-6 4zM228 211l6 18 6-18-6 4zM272 211l6 18 6-18-6 4zM316 204l6 18 6-18-6 4zM358 193l6 18 6-18-6 4zM400 176l6 18 6-18-6 4z" fill="#e8b04b" />
        </g>

        <g fill="#f3dcb0">
          <path d="M154 470c-10-16-2-34 14-38 2 17 0 29-14 38Z" opacity=".8" />
          <path d="M362 470c10-16 2-34-14-38-2 17 0 29 14 38Z" opacity=".8" />
        </g>

        <g transform="translate(258 490)">
          {[-60, -30, 0, 30, 60].map((offset, i) => (
            <path
              key={i}
              d={`M${offset} 0c-18-8-26-24-20-40 14 4 24 16 20 40Z`}
              fill="#e8b04b"
              opacity={0.55 + i * 0.08}
            />
          ))}
          <circle cx="0" cy="2" r="7" fill="#f6d27a" />
        </g>

        <g stroke="#f3dcb0" strokeWidth="1.3" fill="none" opacity=".7">
          <path d="M96 112c6-7 12-7 18 0M126 92c6-7 12-7 18 0" />
        </g>
      </svg>

      <div className="hero-art__chip hero-art__chip--delivery">
        <span className="hero-art__chip-icon">⚡</span>
        <div>
          <strong>15 minutes</strong>
          <span>at your door</span>
        </div>
      </div>

      <div className="hero-art__chip hero-art__chip--local">
        <span className="hero-art__chip-icon">🪔</span>
        <div>
          <strong>Local & handmade</strong>
          <span>by Shravasti artisans</span>
        </div>
      </div>

      <div className="hero-art__seal">
        <span>श्रा</span>
        <small>वस्ती</small>
      </div>
    </div>
  );
}
