import React, { useCallback } from 'react';
import { View, StyleSheet, Pressable, Alert, FlatList } from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { Card } from '../components/ui/Card';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing, borderRadius } from '../theme';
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
    navigation.navigate('CreateGame');
  }, [navigation]);

  const formatDate = (date: Date): string => {
    const d = new Date(date);
    return d.toLocaleDateString();
  };

  const renderGameItem = useCallback(
    ({ item }: { item: CustomGame }) => (
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          handleEditGame(item.id);
        }}
        accessibilityLabel={`Edit ${item.name}`}
        accessibilityRole="button"
        style={({ pressed }) => [pressed && styles.itemPressed]}
      >
        <Card variant="outlined" style={styles.gameCard}>
          <View style={styles.gameCardContent}>
            <View style={styles.imageContainer}>
              {item.coverImageUrl ? (
                <Image
                  source={{ uri: item.coverImageUrl }}
                  style={styles.coverImage}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Icon name="camera" size={20} color={colors.textLight} />
                </View>
              )}
            </View>
            <View style={styles.gameInfo}>
              <Typography variant="bodyBold" numberOfLines={1}>
                {item.name}
              </Typography>
              <Typography variant="caption" color={colors.textSecondary}>
                {item.tiles.length} tiles
              </Typography>
              <Typography variant="small" color={colors.textLight}>
                Created {formatDate(item.createdAt)}
              </Typography>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                handleDeleteGame(item.id, item.name);
              }}
              accessibilityLabel={`Delete ${item.name}`}
              accessibilityRole="button"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.deleteButton}
            >
              <Icon name="trash" size={20} color={colors.error} />
            </Pressable>
          </View>
        </Card>
      </Pressable>
    ),
    [handleEditGame, handleDeleteGame],
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="star" size={48} color={colors.borderLight} />
      <Typography
        variant="h3"
        color={colors.textSecondary}
        align="center"
        style={styles.emptyTitle}
      >
        No Games Yet
      </Typography>
      <Typography
        variant="body"
        color={colors.textLight}
        align="center"
        style={styles.emptyDescription}
      >
        Create your first custom game with photos and voice recordings!
      </Typography>
      <Button
        onPress={handleCreateNew}
        accessibilityLabel="Create your first game"
        style={styles.emptyButton}
      >
        Create First Game
      </Button>
    </View>
  );

  return (
    <ScreenContainer testID="edit-my-games-screen">
      <Header
        title="My Games"
        showBack
        onBack={() => navigation.goBack()}
        rightAction={
          customGames.length > 0 ? (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                handleCreateNew();
              }}
              accessibilityLabel="Create new game"
              accessibilityRole="button"
            >
              <Icon name="plus" size={24} color={colors.primary} />
            </Pressable>
          ) : undefined
        }
      />
      <View style={styles.content}>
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
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  emptyListContent: {
    flex: 1,
    justifyContent: 'center',
  },
  gameCard: {
    marginBottom: spacing.md,
  },
  gameCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imageContainer: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
  },
  coverImage: {
    width: 56,
    height: 56,
  },
  imagePlaceholder: {
    width: 56,
    height: 56,
    backgroundColor: colors.borderLight,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  deleteButton: {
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
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyDescription: {
    marginBottom: spacing.lg,
  },
  emptyButton: {
    alignSelf: 'stretch',
  },
});
