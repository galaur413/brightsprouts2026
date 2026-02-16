import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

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

  return result.assets[0].uri;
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

  return result.assets[0].uri;
};
