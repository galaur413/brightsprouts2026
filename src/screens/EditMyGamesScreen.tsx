import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, FlatList } from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useGameStore } from '../stores/gameStore';
import type { MainScreenProps } from '../navigation/types';
import type { CustomGame } from '../types';

export const EditMyGamesScreen: React.FC<MainScreenProps<'EditMyGames'>> = ({
  navigation,
}) => {
  const customGames = useGameStore((s) => s.customGames);
  const deleteGame = useGameStore((s) => s.deleteGame);

  const handleEditGame = useCallback(
    (gameId: string) => {
      navigation.navigate('EditGame', { gameId });
    },
    [navigation],
  );

  const handleDeleteGame = useCallback(
    (gameId: string, gameName: string) => {
      Alert.alert(
        'Delete Game?',
        `Are you sure you want to delete "${gameName}"? This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deleteGame(gameId),
          },
        ],
      );
    },
    [deleteGame],
  );

  const handleCreateNew = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('CreateGame');
  }, [navigation]);

  const formatDate = (date: Date): string => {
    const d = new Date(date);
    return d.toLocaleDateString();
  };

  const renderGameItem = useCallback(
    ({ item }: { item: CustomGame }) => {
      const completedTiles = item.tiles.filter(
        (t) => t.imageUrl && (t.audioUrl || t.label.trim()),
      ).length;

      return (
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            handleEditGame(item.id);
          }}
          accessibilityLabel={`Edit ${item.name}`}
          accessibilityRole="button"
          style={({ pressed }) => [pressed && styles.itemPressed]}
        >
          <View style={styles.gameCard}>
            <View style={styles.imageContainer}>
              {item.coverImageUrl || item.tiles?.[0]?.imageUrl ? (
                <Image
                  source={{ uri: item.coverImageUrl || item.tiles[0]?.imageUrl }}
                  style={styles.coverImage}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Icon name="camera" size={20} color="#B0A898" />
                </View>
              )}
            </View>
            <View style={styles.gameInfo}>
              <Text style={styles.gameName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.tileCount}>
                {completedTiles}/{item.tiles.length} tiles
              </Text>
              <Text style={styles.createdDate}>
                Created {formatDate(item.createdAt)}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                handleDeleteGame(item.id, item.name);
              }}
              accessibilityLabel={`Delete ${item.name}`}
              accessibilityRole="button"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.deleteIconButton}
            >
              <Icon name="trash" size={20} color={colors.error} />
            </Pressable>
          </View>
        </Pressable>
      );
    },
    [handleEditGame, handleDeleteGame],
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="star" size={48} color="#E8E0D0" />
      <Text style={styles.emptyTitle}>No Games Yet</Text>
      <Text style={styles.emptyDescription}>
        Create your first custom game with photos and voice recordings!
      </Text>
      <Pressable
        onPress={handleCreateNew}
        style={({ pressed }) => [
          styles.createButton,
          pressed && styles.createButtonPressed,
        ]}
        accessibilityLabel="Create your first game"
        accessibilityRole="button"
      >
        <Text style={styles.createButtonText}>CREATE FIRST GAME</Text>
      </Pressable>
    </View>
  );

  return (
    <ScreenContainer testID="edit-my-games-screen">
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.screenTitle}>MY GAMES</Text>
          {customGames.length > 0 && (
            <Pressable
              onPress={handleCreateNew}
              accessibilityLabel="Create new game"
              accessibilityRole="button"
              style={styles.addButton}
            >
              <Icon name="plus" size={24} color="#8ECFC0" />
            </Pressable>
          )}
        </View>

        <FlatList
          data={customGames}
          keyExtractor={(item) => item.id}
          renderItem={renderGameItem}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={
            customGames.length === 0
              ? styles.emptyListContent
              : styles.listContent
          }
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* Back button */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          navigation.goBack();
        }}
        style={styles.backButtonAbsolute}
        accessibilityLabel="Go back"
        accessibilityRole="button"
      >
        <Icon name="back" size={28} color="#8ECFC0" />
      </Pressable>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 80,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  screenTitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 22,
    color: colors.textPrimary,
  },
  addButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 100,
  },
  emptyListContent: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: '20%',
  },
  gameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F0E1',
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  imageContainer: {
    width: 60,
    height: 60,
    borderRadius: 12,
    overflow: 'hidden',
  },
  coverImage: {
    width: 60,
    height: 60,
  },
  imagePlaceholder: {
    width: 60,
    height: 60,
    backgroundColor: '#E8E0D0',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  gameName: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textPrimary,
  },
  tileCount: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  createdDate: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: '#B0A898',
    marginTop: 2,
  },
  deleteIconButton: {
    padding: spacing.sm,
  },
  itemPressed: {
    opacity: 0.8,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyDescription: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: '#B0A898',
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  createButton: {
    backgroundColor: '#8ECFC0',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  createButtonPressed: {
    opacity: 0.8,
  },
  createButtonText: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  backButtonAbsolute: {
    position: 'absolute',
    bottom: 30,
    left: spacing.lg,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
