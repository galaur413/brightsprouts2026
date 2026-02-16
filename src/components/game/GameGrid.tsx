import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { GameTile } from './GameTile';
import { spacing } from '../../theme';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CONTENT_PADDING = spacing.md; // matches GamePlayScreen paddingHorizontal
const GAP = 10;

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
  const availableWidth = SCREEN_WIDTH - 2 * CONTENT_PADDING;
  const tileSize = Math.floor((availableWidth - (columns - 1) * GAP) / columns);

  return (
    <View style={[styles.grid, { width: availableWidth, gap: GAP }]}>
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
