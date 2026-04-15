import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme';

export type IconName =
  | 'plus'
  | 'gear'
  | 'back'
  | 'forward'
  | 'lock'
  | 'mic'
  | 'play'
  | 'stop'
  | 'camera'
  | 'check'
  | 'x'
  | 'star'
  | 'trash'
  | 'globe'
  | 'message'
  | 'volume'
  | 'share'
  | 'flag';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  accessibilityLabel?: string;
  testID?: string;
}

// SVG path data for each icon (24x24 viewBox)
const iconPaths: Record<IconName, string> = {
  plus: 'M12 4v16m-8-8h16',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zm6.7-2.1l1.1.6a1 1 0 01.4 1.3l-1 1.7a1 1 0 01-1.2.4l-1.1-.4a8 8 0 01-1.4.8v1.2a1 1 0 01-1 1h-2a1 1 0 01-1-1v-1.2a8 8 0 01-1.4-.8l-1.1.4a1 1 0 01-1.2-.4l-1-1.7a1 1 0 01.4-1.3l1.1-.6a8 8 0 010-1.8l-1.1-.6a1 1 0 01-.4-1.3l1-1.7a1 1 0 011.2-.4l1.1.4a8 8 0 011.4-.8V5.5a1 1 0 011-1h2a1 1 0 011 1v1.2a8 8 0 011.4.8l1.1-.4a1 1 0 011.2.4l1 1.7a1 1 0 01-.4 1.3l-1.1.6a8 8 0 010 1.8z',
  back: 'M15 18l-6-6 6-6',
  forward: 'M9 18l6-6-6-6',
  lock: 'M5 11V7a7 7 0 0114 0v4M3 11h18v11a1 1 0 01-1 1H4a1 1 0 01-1-1V11z',
  mic: 'M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zm-7 9a7 7 0 0014 0M12 19v4m-4 0h8',
  play: 'M5 3l14 9-14 9V3z',
  stop: 'M6 4h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2z',
  camera: 'M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2v11zM12 17a4 4 0 100-8 4 4 0 000 8z',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  trash: 'M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14zM10 11v6M14 11v6',
  globe: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 0c2.5 0 4.5 4.5 4.5 10s-2 10-4.5 10-4.5-4.5-4.5-10S9.5 2 12 2zM2 12h20',
  message: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z',
  volume: 'M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.08',
  share: 'M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7M16 6l-4-4-4 4M12 2v14',
  flag: 'M4 21V4a1 1 0 011-1h12l-2 4 2 4H5v10',
};

// Icons that use stroke (line-based) vs fill (solid)
const fillIcons: Set<IconName> = new Set(['play', 'stop', 'star']);

export const Icon: React.FC<IconProps> = ({
  name,
  size = 24,
  color = colors.textPrimary,
  accessibilityLabel,
  testID,
}) => {
  const pathData = iconPaths[name];
  const isFilled = fillIcons.has(name);

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityLabel={accessibilityLabel || name}
      accessibilityRole="image"
      testID={testID}
    >
      <Path
        d={pathData}
        stroke={isFilled ? 'none' : color}
        strokeWidth={isFilled ? 0 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={isFilled ? color : 'none'}
      />
    </Svg>
  );
};
