import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { Alert, Platform, Image as RNImage } from 'react-native';

const IMAGES_DIR = `${FileSystem.documentDirectory}images/`;

const ensureImagesDir = async (): Promise<void> => {
  const dirInfo = await FileSystem.getInfoAsync(IMAGES_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(IMAGES_DIR, { intermediates: true });
  }
};

const getImageSize = (uri: string): Promise<{ width: number; height: number }> =>
  new Promise((resolve, reject) => {
    RNImage.getSize(uri, (width, height) => resolve({ width, height }), reject);
  });

const persistImage = async (tempUri: string): Promise<string> => {
  // Get actual dimensions so we can center-crop to square first.
  // iPad and some Android devices ignore aspect:[1,1] in the picker,
  // so the image may not be square — force-resizing would stretch it.
  const { width, height } = await getImageSize(tempUri);
  const actions: Parameters<typeof manipulateAsync>[1] = [];

  if (width !== height) {
    const side = Math.min(width, height);
    const originX = Math.floor((width - side) / 2);
    const originY = Math.floor((height - side) / 2);
    actions.push({ crop: { originX, originY, width: side, height: side } });
  }

  actions.push({ resize: { width: 500, height: 500 } });

  const manipulated = await manipulateAsync(tempUri, actions, {
    compress: 0.8,
    format: SaveFormat.JPEG,
  });

  // Copy to permanent Documents directory
  await ensureImagesDir();
  const filename = `image-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
  const permanentUri = IMAGES_DIR + filename;
  await FileSystem.copyAsync({ from: manipulated.uri, to: permanentUri });
  return permanentUri;
};

export const requestCameraPermission = async (): Promise<boolean> => {
  const result = await ImagePicker.requestCameraPermissionsAsync();
  if (result.status !== 'granted') {
    Alert.alert(
      'Camera Access Needed',
      'Please enable camera access in your device Settings to take photos.',
    );
    return false;
  }
  return true;
};

export const requestMediaLibraryPermission = async (): Promise<boolean> => {
  // iOS 14+ doesn't require full library permission for the picker
  if (Platform.OS === 'ios') return true;

  const result = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (result.status !== 'granted') {
    Alert.alert(
      'Photo Access Needed',
      'Please enable photo library access in your device Settings.',
    );
    return false;
  }
  return true;
};

export const pickFromLibrary = async (): Promise<string | null> => {
  const hasPermission = await requestMediaLibraryPermission();
  if (!hasPermission) return null;

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  // Persist to Documents directory so images survive app restarts
  try {
    return await persistImage(result.assets[0].uri);
  } catch {
    // Fall back to temp URI if persistence fails
    return result.assets[0].uri;
  }
};

export const takePhoto = async (): Promise<string | null> => {
  const hasPermission = await requestCameraPermission();
  if (!hasPermission) return null;

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  // Persist to Documents directory so images survive app restarts
  try {
    return await persistImage(result.assets[0].uri);
  } catch {
    // Fall back to temp URI if persistence fails
    return result.assets[0].uri;
  }
};
