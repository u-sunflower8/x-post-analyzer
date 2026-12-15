import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * iPhone home-screen icon: the BrandMark drawn full-bleed (iOS rounds the corners itself,
 * and a transparent corner would show up black anyway).
 */
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#000"/>
  <rect x="14" y="36" width="9" height="14" rx="4.5" fill="#fff"/>
  <rect x="27.5" y="27" width="9" height="23" rx="4.5" fill="#fff"/>
  <rect x="41" y="20" width="9" height="30" rx="4.5" fill="#fff"/>
  <path d="M45.5 6.5 L47.6 11.9 L53 14 L47.6 16.1 L45.5 21.5 L43.4 16.1 L38 14 L43.4 11.9 Z" fill="#1d9bf0"/>
</svg>`;

export default function AppleIcon() {
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`data:image/svg+xml;base64,${Buffer.from(SVG).toString("base64")}`} width={180} height={180} alt="" />
    ),
    size,
  );
}
