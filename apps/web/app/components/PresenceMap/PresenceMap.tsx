import Image from "next/image";

// Native pixel size of the map art (map-pins.webp, with the India store pins).
// Coordinates below were fitted against it; re-measure if it changes.
const VIEWBOX_W = 3072;
const VIEWBOX_H = 2048;

const MUMBAI = { x: 1345, y: 1095 };

// Quadratic-bezier fits of the dashed lines baked into the map art, used
// only as invisible motion paths for the travelling glow dots.
const ROUTES = [
  { id: "dubai", path: "M1345,1095 Q976,1087 703,690", delay: 0 },
  { id: "srilanka", path: "M1345,1095 Q1405,1460 1818,1710", delay: 0.8 },
  { id: "mauritius", path: "M1345,1095 Q1060,1510 540,1512", delay: 1.6 },
];

// Map art + stat text are baked into flat mockup PNGs (placeholder) — not translatable until the designer's layered SVG replaces them.
export default function PresenceMap() {
  return (
    <section className="relative w-full bg-black py-16 md:py-24">
      <div className="mx-auto w-full max-w-[1400px] px-4">
        <div className="relative w-full" style={{ aspectRatio: `${VIEWBOX_W} / ${VIEWBOX_H}` }}>
          <Image
            src="/presence-map/map-pins.webp"
            alt="Gokaido's presence: 50+ years, 4 countries (India, Dubai, Sri Lanka and Mauritius), 20+ stores and 10,000+ dojos served"
            fill
            sizes="(min-width: 1400px) 1400px, 100vw"
            className="object-contain"
          />

          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            {ROUTES.map((route) => (
              <circle key={route.id} r="9" fill="#ff5252" style={{ filter: "drop-shadow(0 0 6px #ff2d2d)" }}>
                <animateMotion dur="3s" begin={`${route.delay}s`} repeatCount="indefinite" path={route.path} />
                <animate
                  attributeName="opacity"
                  values="0;1;1;0"
                  keyTimes="0;0.1;0.85;1"
                  dur="3s"
                  begin={`${route.delay}s`}
                  repeatCount="indefinite"
                />
              </circle>
            ))}
            <circle cx={MUMBAI.x} cy={MUMBAI.y} r="14" fill="none" stroke="#ff2d2d" strokeWidth="2">
              <animate attributeName="r" values="14;46;14" dur="2.4s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.7;0;0.7" dur="2.4s" repeatCount="indefinite" />
            </circle>
          </svg>
        </div>
      </div>
    </section>
  );
}
