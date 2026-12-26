import { ScanSearch, ClipboardCheck, MessagesSquare } from "lucide-react";
export default function Visual() {
  return (
    <div className="visual" aria-hidden>
      <svg viewBox="0 0 520 450" fill="none">
        <defs>
          <linearGradient id="top" x2="1" y2="1">
            <stop stopColor="#9afbdc" />
            <stop offset=".52" stopColor="#18c9ab" />
            <stop offset="1" stopColor="#008879" />
          </linearGradient>
          <linearGradient id="side">
            <stop stopColor="#007c71" />
            <stop offset=".48" stopColor="#004d4e" />
            <stop offset=".51" stopColor="#009687" />
            <stop offset="1" stopColor="#08b69d" />
          </linearGradient>
          <path
            id="tile"
            d="M110 175 Q89 164 110 152 L237 81 Q260 69 283 81 L410 152 Q431 164 410 175 L283 246 Q260 258 237 246Z"
          />
          <g id="slab">
            <path
              fill="url(#side)"
              d="M100 164H420V184Q420 192 410 197L283 268Q260 280 237 268L110 197Q100 192 100 184Z"
            />
            <use
              href="#tile"
              fill="url(#top)"
              stroke="#c5fff3"
              strokeWidth="2"
            />
          </g>
        </defs>
        <g stroke="#6ab9ae" strokeWidth="1.4" strokeDasharray="5 5">
          <path d="M0 94L260 241L515 94M0 378L260 231L520 378M260 22V430" />
          <ellipse cx="260" cy="235" rx="245" ry="140" />
        </g>
        <use href="#slab" y="104" />
        <use href="#tile" y="104" fill="#003c40" opacity=".62" />
        <use href="#slab" y="52" />
        <use href="#tile" y="52" fill="#00544f" opacity=".38" />
        <use href="#slab" />
        <use
          href="#tile"
          transform="translate(39 25) scale(.85)"
          stroke="white"
          opacity=".45"
        />
        <path
          fill="white"
          d="M250 111Q261 153 333 161Q261 169 250 211Q239 169 167 161Q239 153 250 111M313 114Q317 130 345 133Q317 136 313 152Q309 136 281 133Q309 130 313 114"
        />
        <g fill="#a0ffe9">
          {[0, 52, 104].map((y) => (
            <circle key={y} cx="375" cy={201 + y} r="4" />
          ))}
        </g>
      </svg>
      <b>
        <ScanSearch />
        Tìm nguồn hàng
      </b>
      <b>
        <ClipboardCheck />
        Kiểm duyệt
      </b>
      <b>
        <MessagesSquare />
        Tư vấn
      </b>
    </div>
  );
}
