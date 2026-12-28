import { DOTS } from "./logo-dots";

/** The AP logo, in the same place and size as the one in 3D that takes over from it. */
const BIG = "M418 576H150L452 26L491 1L531 26L976 838L970 888L938 899H498V656H508A160 160 0 0 0 508 336H418z";
const FOOT = "M105 658H418V899H42L2 865L7 834z";
const DOT = "M498 576A80 80 0 0 0 498 416z";
export const LOGO_PATHS = [BIG, FOOT, DOT] as const;
const BOX = "-14 -14 1006 928";

/**
 * While the 3D loads, gold points gather into the logo. Name, links and menu are already there, so nobody has to wait for it.
 * All points turn and close in together, as one picture, so no point can cross another.
 */
export function LoadingLogo() {
  return (
    <div className="loading" aria-hidden="true">
      <div className="logo-build">
        <div className="logo-dots">
          {DOTS.map((d, i) => (
            <svg key={i} viewBox={BOX}>
              <path d={d} />
            </svg>
          ))}
        </div>
        <svg className="logo-whole" viewBox={BOX}>
          {LOGO_PATHS.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      </div>
    </div>
  );
}
