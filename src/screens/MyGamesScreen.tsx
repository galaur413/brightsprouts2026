import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  FlatList,
  Share,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { useGameStore } from '../stores/gameStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useAuthStore } from '../stores/authStore';
import * as sharingService from '../services/firebase/sharingService';
import { buildShareMessage } from '../utils/shareUrl';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainStackParamList, RootStackParamList } from '../navigation/types';
import type { CustomGame, SharedPack } from '../types';

type MyGamesScreenProps = CompositeScreenProps<
  NativeStackScreenProps<MainStackParamList, 'MyGames'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const MyGamesScreen: React.FC<MyGamesScreenProps> = ({ navigation }) => {
  const customGames = useGameStore((s) => s.customGames);
  const deleteGame = useGameStore((s) => s.deleteGame);
  const subscriptionStatus = useUserProfileStore((s) => s.subscriptionStatus);
  const displayName = useUserProfileStore((s) => s.displayName);
  const user = useAuthStore((s) => s.user);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeShares, setActiveShares] = useState<Map<string, SharedPack>>(new Map());

  const isPremium = subscriptionStatus === 'premium' || subscriptionStatus === 'trial';

  const refreshShares = useCallback(async () => {
    if (!isPremium || !user?.uid) {
      setActiveShares(new Map());
      return;
    }
    try {
      const list = await sharingService.listMyShares(user.uid);
      const map = new Map<string, SharedPack>();
      for (const pack of list) {
        if (!pack.revokedAt) map.set(pack.gameId, pack);
      }
      setActiveShares(map);
    } catch (err) {
      console.warn('[MyGames] failed to load shares', err);
    }
  }, [isPremium, user?.uid]);

  useFocusEffect(
    useCallback(() => {
      refreshShares();
    }, [refreshShares]),
  );

  const handleEditGame = useCallback(
    (game: CustomGame) => {
      if (game.sourceShareCode) {
        Alert.alert(
          'Shared Pack',
          `This pack was shared with you${
            game.sourceCreatorName ? ` by ${game.sourceCreatorName}` : ''
          } and can't be edited. You can remove it from your library using the trash icon.`,
        );
        return;
      }
      navigation.navigate('EditGame', { gameId: game.id });
    },
    [navigation],
  );

  const handleDeleteGame = useCallback(
    (game: CustomGame) => {
      const isImported = !!game.sourceShareCode;
      Alert.alert(
        isImported ? 'Remove Shared Pack?' : 'Delete Game?',
        isImported
          ? `Remove "${game.name}" from your library? The creator's original pack is unaffected.`
          : `Are you sure you want to delete "${game.name}"? This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: isImported ? 'Remove' : 'Delete',
            style: 'destructive',
            onPress: () => {
              deleteGame(game.id);
              setActiveShares((prev) => {
                if (!prev.has(game.id)) return prev;
                const next = new Map(prev);
                next.delete(game.id);
                return next;
              });
            },
          },
        ],
      );
    },
    [deleteGame],
  );

  const sharePack = useCallback(async (pack: SharedPack) => {
    try {
      await Share.share({
        message: buildShareMessage({
          shareCode: pack.shareCode,
          packName: pack.name,
          creatorName: pack.creatorDisplayName,
        }),
      });
    } catch {
      // user cancelled
    }
  }, []);

  const copyShareCode = useCallback(async (pack: SharedPack) => {
    try {
      await Clipboard.setStringAsync(pack.shareCode);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Alert.alert('Copied', `Share code ${pack.shareCode} copied to clipboard.`);
    } catch {
      Alert.alert('Failed', 'Could not copy the code. Please try again.');
    }
  }, []);

  const handleCreateShare = useCallback(
    async (game: CustomGame) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

      if (!isPremium) {
        navigation.navigate('StartTrial', { feature: 'Sharing game packs' });
        return;
      }
      if (!user?.uid) {
        Alert.alert(
          'Sign In Required',
          'You need to be signed in to share game packs. Open Parent Controls to sign in.',
        );
        return;
      }
      if (!game.isComplete) {
        Alert.alert('Finish the Game First', 'Add images and audio to all tiles before sharing.');
        return;
      }

      setBusyId(game.id);
      try {
        const pack = await sharingService.createShare({
          ownerId: user.uid,
          creatorDisplayName: displayName || 'A BrightSprouts parent',
          game,
        });
        setActiveShares((prev) => {
          const next = new Map(prev);
          next.set(pack.gameId, pack);
          return next;
        });
        await sharePack(pack);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not create share link.';
        Alert.alert('Share Failed', msg);
      } finally {
        setBusyId(null);
      }
    },
    [isPremium, navigation, user?.uid, displayName, sharePack],
  );

  const handleRevoke = useCallback((pack: SharedPack) => {
    Alert.alert(
      'Stop Sharing?',
      `No one will be able to add "${pack.name}" using this link anymore. Parents who already added it keep their copy.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop Sharing',
          style: 'destructive',
          onPress: async () => {
            setBusyId(pack.gameId);
            try {
              await sharingService.revokeShare(pack.shareCode);
              setActiveShares((prev) => {
                const next = new Map(prev);
                next.delete(pack.gameId);
                return next;
              });
            } catch {
              Alert.alert('Failed', 'Please try again.');
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  }, []);

  const handleManageShare = useCallback(
    (pack: SharedPack) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      Alert.alert(pack.name, `Share code: ${pack.shareCode}`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Copy Code', onPress: () => copyShareCode(pack) },
        { text: 'Share Again', onPress: () => sharePack(pack) },
        {
          text: 'Stop Sharing',
          style: 'destructive',
          onPress: () => handleRevoke(pack),
        },
      ]);
    },
    [copyShareCode, sharePack, handleRevoke],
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
      const isImported = !!item.sourceShareCode;
      const completedTiles = item.tiles.filter(
        (t) => t.imageUrl && (t.audioUrl || t.label.trim()),
      ).length;
      const isBusy = busyId === item.id;
      const activeShare = activeShares.get(item.id);
      const showShareIcon = !isImported && item.isComplete && !activeShare;
      const showSharingPill = !isImported && !!activeShare;

      return (
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            handleEditGame(item);
          }}
          accessibilityLabel={isImported ? `Shared pack ${item.name}` : `Edit ${item.name}`}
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
              {isImported ? (
                <Text style={styles.sharedBadge} numberOfLines={1}>
                  Shared
                  {item.sourceCreatorName ? ` by ${item.sourceCreatorName}` : ''}
                </Text>
              ) : showSharingPill ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    handleManageShare(activeShare);
                  }}
                  onLongPress={(e) => {
                    e.stopPropagation();
                    copyShareCode(activeShare);
                  }}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityLabel={`Manage share for ${item.name}. Long press to copy code.`}
                  accessibilityRole="button"
                >
                  <Text style={styles.sharingPill} numberOfLines={1}>
                    SHARING · {activeShare.shareCode} ▾
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.createdDate}>Created {formatDate(item.createdAt)}</Text>
              )}
            </View>
            {showShareIcon && (
              <Pressable
                onPress={() => handleCreateShare(item)}
                disabled={isBusy}
                accessibilityLabel={`Share ${item.name}`}
                accessibilityRole="button"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.shareIconButton}
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color="#8ECFC0" />
                ) : (
                  <Icon name="share" size={20} color="#8ECFC0" />
                )}
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                handleDeleteGame(item);
              }}
              accessibilityLabel={isImported ? `Remove ${item.name}` : `Delete ${item.name}`}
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
    [
      handleEditGame,
      handleDeleteGame,
      handleCreateShare,
      handleManageShare,
      copyShareCode,
      busyId,
      activeShares,
    ],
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
        style={({ pressed }) => [styles.createButton, pressed && styles.createButtonPressed]}
        accessibilityLabel="Create your first game"
        accessibilityRole="button"
      >
        <Text style={styles.createButtonText}>CREATE FIRST GAME</Text>
      </Pressable>
    </View>
  );

  return (
    <ScreenContainer testID="my-games-screen">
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
            customGames.length === 0 ? styles.emptyListContent : styles.listContent
          }
          showsVerticalScrollIndicator={false}
        />
      </View>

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
    fontSize: 22,
    ...ralewayStyle('600'),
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
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
  },
  tileCount: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    marginTop: 2,
  },
  createdDate: {
    fontSize: 12,
    ...ralewayStyle('500'),
    color: '#B0A898',
    marginTop: 2,
  },
  sharedBadge: {
    fontSize: 12,
    ...ralewayStyle('600'),
    color: '#8ECFC0',
    marginTop: 2,
  },
  sharingPill: {
    fontSize: 12,
    ...ralewayStyle('600'),
    color: '#8ECFC0',
    letterSpacing: 1,
    marginTop: 2,
  },
  shareIconButton: {
    padding: spacing.sm,
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 20,
    ...ralewayStyle('600'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyDescription: {
    fontSize: 16,
    ...ralewayStyle('500'),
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
    fontSize: 16,
    ...ralewayStyle('600'),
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
