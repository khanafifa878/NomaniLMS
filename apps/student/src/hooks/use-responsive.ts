import { useWindowDimensions } from "react-native";

// Sizes that follow the phone's screen instead of fixed pixels.
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const scale = Math.min(Math.max(width / 390, 0.86), 1.2);
  const pad = width < 360 ? 16 : width < 420 ? 20 : 24;

  return {
    width,
    height,
    pad,
    scale,
    isSmall: width < 360,
    // A font or icon size that grows and shrinks a little with the screen width.
    size: (value: number) => Math.round(value * scale),
    // A width that is a share of the screen, kept between a minimum and a maximum.
    rail: (share: number, min: number, max: number) => Math.round(Math.min(Math.max(width * share, min), max)),
  };
}