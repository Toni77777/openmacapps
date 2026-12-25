import type { SVGProps } from "react";

/** The dusk landscape behind the first panel of the home page and its preview image. */
export function Hills(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 1440 500"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <circle cx="1090" cy="150" r="78" fill="#fff3d6" />
      <path
        d="M0 220C160 130 270 160 400 208S660 130 800 160s230 90 360 40 200-60 280-30V500H0Z"
        fill="#c9a3cf"
      />
      <path d="M0 290c130-60 260-80 420-10s250 60 400-10 300-90 620 30V500H0Z" fill="#8d79c4" />
      <path d="M0 370c190-90 330-50 500 0s330 40 480-20 320-50 460 0V500H0Z" fill="#4f55a6" />
      <path d="M0 440c200-60 420-40 640 0s520 20 800-40V500H0Z" fill="#27306f" />
    </svg>
  );
}
