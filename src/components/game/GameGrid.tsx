import React from 'react';
import { View, StyleSheet } from 'react-native';
import { GameTile } from './GameTile';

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
  const tileSize = count <= 4 ? 160 : count <= 6 ? 145 : 105;
  const columns = count <= 6 ? 2 : 3;
  const gap = 12;

  return (
    <View style={[styles.grid, { maxWidth: columns * tileSize + gap * (columns + 1), gap }]}>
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
