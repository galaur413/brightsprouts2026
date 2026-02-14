import React from 'react';
import { View, StyleSheet } from 'react-native';
import { GameTile } from './GameTile';

interface GridTile {
  imageUri?: string;
  label: string;
  originalIndex: number;
}

interface GameGridProps {
  tiles: GridTile[];
  onTilePress: (originalIndex: number) => void;
  highlightedIndex: number | null;
  highlightColor: 'green' | 'red' | null;
  disabled: boolean;
}

export const GameGrid: React.FC<GameGridProps> = ({
  tiles,
  onTilePress,
  highlightedIndex,
  highlightColor,
  disabled,
}) => {
  return (
    <View style={styles.grid}>
      {tiles.map((tile, displayIndex) => (
        <GameTile
          key={`${tile.originalIndex}-${displayIndex}`}
          imageUri={tile.imageUri}
          label={tile.label}
          isHighlighted={highlightedIndex === displayIndex}
          highlightColor={
            highlightedIndex === displayIndex ? highlightColor : null
          }
          onPress={() => onTilePress(displayIndex)}
          disabled={disabled}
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
