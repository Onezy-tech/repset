// src/components/GridBackground.tsx
export function GridBackground() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 -z-10 w-full h-full"
      width="100%"
      height="100%"
      viewBox="0 0 1920 1080"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ pointerEvents: "none" }}
    >
      <defs>
        <pattern
          id="grid"
          width="240"
          height="180"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 240 0 L 0 0 0 180"
            fill="none"
            stroke="white"
            strokeWidth="1"
            opacity="0.08"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid)" />
    </svg>
  );
}
