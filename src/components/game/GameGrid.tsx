import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { GameTile } from './GameTile';
import { spacing } from '../../theme';
import { tabletScale } from '../../utils/scaling';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;
const CONTENT_PADDING = spacing.md;
const GAP = tabletScale(10);
const MAX_TILE_SIZE = 200;

// Space used by header + prompt + back button areas
const TOP_RESERVED = tabletScale(300);
const BOTTOM_RESERVED = tabletScale(90);
const AVAILABLE_HEIGHT = SCREEN_HEIGHT - TOP_RESERVED - BOTTOM_RESERVED;

interface GridTile {
  imageUri?: string | number;
  label: string;
  originalIndex: number;
}

interface GameGridProps {
  tiles: GridTile[];
  onTilePress: (displayIndex: number) => void;
  completedIndices: number[];
  incorrectIndex: number | null;
  disabled: boolean;
  tileCount?: number;
}

export const GameGrid: React.FC<GameGridProps> = ({
  tiles,
  onTilePress,
  completedIndices,
  incorrectIndex,
  disabled,
  tileCount,
}) => {
  const count = tileCount ?? tiles.length;
  const columns = count <= 6 ? 2 : 3;
  const rows = Math.ceil(count / columns);
  const availableWidth = SCREEN_WIDTH - 2 * CONTENT_PADDING;

  const maxByWidth = Math.floor((availableWidth - (columns - 1) * GAP) / columns);
  const maxByHeight = Math.floor((AVAILABLE_HEIGHT - (rows - 1) * GAP) / rows);
  const tileSize = Math.min(maxByWidth, maxByHeight, MAX_TILE_SIZE);

  return (
    <View style={[styles.grid, { width: columns * tileSize + (columns - 1) * GAP, gap: GAP }]}>
      {tiles.map((tile, displayIndex) => (
        <GameTile
          key={`${tile.originalIndex}-${displayIndex}`}
          imageUri={tile.imageUri}
          label={tile.label}
          isCompleted={completedIndices.includes(displayIndex)}
          isIncorrect={incorrectIndex === displayIndex}
          onPress={() => onTilePress(displayIndex)}
          disabled={disabled}
          size={tileSize}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
