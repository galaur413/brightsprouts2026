import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { fontFamilies } from '../../theme/typography';

export const LETTER_COLORS: Record<string, string[]> = {
  BRIGHT: ['#F4B8C1', '#F9E07F', '#A8D4E6', '#A8D8B9', '#C5B8D9', '#8ECFC0'],
  SPROUTS: [
    '#8ECFC0',
    '#A8D4E6',
    '#9DD5ED',
    '#F9E07F',
    '#A8D8B9',
    '#F5CDA7',
    '#A8D8B9',
  ],
};

interface ColoredTitleProps {
  text: string;
  fontSize?: number;
  lineHeight?: number;
  letterColors?: Record<string, string[]>;
  style?: ViewStyle;
}

export const ColoredTitle: React.FC<ColoredTitleProps> = ({
  text,
  fontSize = 52,
  lineHeight = 60,
  letterColors = LETTER_COLORS,
  style,
}) => {
  const words = text.split(' ');
  return (
    <View style={style}>
      {words.map((word, wordIdx) => {
        const wordColors = letterColors[word] || [];
        return (
          <View key={wordIdx} style={styles.wordRow}>
            {word.split('').map((char, charIdx) => (
              <Text
                key={charIdx}
                style={[
                  styles.char,
                  { fontSize, lineHeight, color: wordColors[charIdx] || '#C5B8D9' },
                ]}
              >
                {char}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wordRow: {
    flexDirection: 'row',
  },
  char: {
    fontFamily: fontFamilies.title,
  },
});
