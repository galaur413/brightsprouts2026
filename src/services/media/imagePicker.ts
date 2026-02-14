import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

export const requestCameraPermission = async (): Promise<boolean> => {
  console.log('[imagePicker] Requesting camera permission...');
  const result = await ImagePicker.requestCameraPermissionsAsync();
  console.log('[imagePicker] Camera permission status:', result.status);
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

  console.log('[imagePicker] Requesting media library permission...');
  const result = await ImagePicker.requestMediaLibraryPermissionsAsync();
  console.log('[imagePicker] Media library permission status:', result.status);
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

  console.log('[imagePicker] Launching library picker...');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  console.log('[imagePicker] Library result:', result.canceled ? 'cancelled' : 'picked');

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  return result.assets[0].uri;
};

export const takePhoto = async (): Promise<string | null> => {
  const hasPermission = await requestCameraPermission();
  if (!hasPermission) return null;

  console.log('[imagePicker] Launching camera...');
  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  console.log('[imagePicker] Camera result:', result.canceled ? 'cancelled' : 'captured');

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  return result.assets[0].uri;
};
