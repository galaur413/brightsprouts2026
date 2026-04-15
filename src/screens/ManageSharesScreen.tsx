import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  FlatList,
  ActivityIndicator,
  Share,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { useAuthStore } from '../stores/authStore';
import * as sharingService from '../services/firebase/sharingService';
import { buildShareMessage, buildShareUrl } from '../utils/shareUrl';
import type { MainScreenProps } from '../navigation/types';
import type { SharedPack } from '../types';

export const ManageSharesScreen: React.FC<MainScreenProps<'ManageShares'>> = ({
  navigation,
}) => {
  const user = useAuthStore((s) => s.user);
  const [shares, setShares] = useState<SharedPack[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user?.uid) {
      setShares([]);
      return;
    }
    try {
      const list = await sharingService.listMyShares(user.uid);
      setShares(list);
    } catch {
      setShares([]);
    }
  }, [user?.uid]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleReshare = useCallback(async (pack: SharedPack) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      await Share.share({
        message: buildShareMessage({
          shareCode: pack.shareCode,
          packName: pack.name,
          creatorName: pack.creatorDisplayName,
        }),
        url: buildShareUrl(pack.shareCode),
        title: `Share "${pack.name}"`,
      });
    } catch {
      // User cancelled or share failed — nothing to do
    }
  }, []);

  const handleRevoke = useCallback(
    (pack: SharedPack) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      if (pack.revokedAt) {
        Alert.alert(
          'Reactivate Share?',
          'Anyone who still has this link will be able to add the pack again.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Reactivate',
              onPress: async () => {
                try {
                  await sharingService.unrevokeShare(pack.shareCode);
                  await load();
                } catch {
                  Alert.alert('Failed', 'Please try again.');
                }
              },
            },
          ],
        );
        return;
      }
      Alert.alert(
        'Stop Sharing?',
        `No one will be able to add "${pack.name}" using this link anymore. Parents who already added it keep their copy.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Stop Sharing',
            style: 'destructive',
            onPress: async () => {
              try {
                await sharingService.revokeShare(pack.shareCode);
                await load();
              } catch {
                Alert.alert('Failed', 'Please try again.');
              }
            },
          },
        ],
      );
    },
    [load],
  );

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.goBack();
  };

  const renderItem = useCallback(
    ({ item }: { item: SharedPack }) => {
      const revoked = !!item.revokedAt;
      const cover = item.coverImageUrl || item.tiles[0]?.imageUrl;
      return (
        <View style={[styles.card, revoked && styles.cardRevoked]}>
          <View style={styles.cardTop}>
            <View style={styles.imageContainer}>
              {cover ? (
                <Image
                  source={{ uri: cover }}
                  style={styles.cover}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.coverPlaceholder}>
                  <Icon name="star" size={20} color="#B0A898" />
                </View>
              )}
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.code} selectable>
                {item.shareCode}
              </Text>
              {revoked && <Text style={styles.revokedBadge}>STOPPED</Text>}
            </View>
          </View>
          <View style={styles.actionRow}>
            <Pressable
              onPress={() => handleReshare(item)}
              disabled={revoked}
              style={({ pressed }) => [
                styles.actionButton,
                revoked && styles.actionButtonDisabled,
                pressed && !revoked && styles.actionButtonPressed,
              ]}
              accessibilityLabel={`Share ${item.name} again`}
              accessibilityRole="button"
            >
              <Icon name="share" size={16} color="#8ECFC0" />
              <Text style={styles.actionText}>Share Again</Text>
            </Pressable>
            <Pressable
              onPress={() => handleRevoke(item)}
              style={({ pressed }) => [
                styles.actionButton,
                pressed && styles.actionButtonPressed,
              ]}
              accessibilityLabel={revoked ? `Reactivate ${item.name}` : `Stop sharing ${item.name}`}
              accessibilityRole="button"
            >
              <Icon name="x" size={16} color={colors.error} />
              <Text style={[styles.actionText, { color: colors.error }]}>
                {revoked ? 'Reactivate' : 'Stop Sharing'}
              </Text>
            </Pressable>
          </View>
        </View>
      );
    },
    [handleReshare, handleRevoke],
  );

  return (
    <ScreenContainer testID="manage-shares-screen">
      <View style={styles.content}>
        <Text style={styles.screenTitle}>SHARED PACKS</Text>
        <Text style={styles.subtitle}>
          Links you've created. Stop a share to keep new parents from adding it.
        </Text>

        {shares === null ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8ECFC0" />
          </View>
        ) : shares.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon name="share" size={40} color="#E8E0D0" />
            <Text style={styles.emptyText}>
              You haven't shared any packs yet.
            </Text>
            <Text style={styles.emptyHelp}>
              Open My Games and tap the share icon on a completed pack.
            </Text>
          </View>
        ) : (
          <FlatList
            data={shares}
            keyExtractor={(item) => item.shareCode}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#8ECFC0" />
            }
          />
        )}
      </View>

      <Pressable
        onPress={handleBack}
        style={styles.backButton}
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
  screenTitle: {
    fontSize: 22,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },
  emptyText: {
    fontSize: 16,
    ...ralewayStyle('600'),
    color: colors.textSecondary,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  emptyHelp: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: '#B0A898',
    marginTop: spacing.xs,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    paddingBottom: 100,
  },
  card: {
    backgroundColor: '#F5F0E1',
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardRevoked: {
    opacity: 0.7,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imageContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
  },
  cover: {
    width: 56,
    height: 56,
  },
  coverPlaceholder: {
    width: 56,
    height: 56,
    backgroundColor: '#E8E0D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  name: {
    fontSize: 16,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
  },
  code: {
    fontSize: 13,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    letterSpacing: 2,
    marginTop: 2,
  },
  revokedBadge: {
    fontSize: 11,
    ...ralewayStyle('700'),
    color: colors.error,
    letterSpacing: 1,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFF8E1',
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionButtonDisabled: {
    opacity: 0.4,
  },
  actionButtonPressed: {
    opacity: 0.7,
  },
  actionText: {
    fontSize: 13,
    ...ralewayStyle('600'),
    color: '#8ECFC0',
  },
  backButton: {
    position: 'absolute',
    bottom: 30,
    left: spacing.lg,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
