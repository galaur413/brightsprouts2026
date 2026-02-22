const { withPodfile } = require('expo/config-plugins');

module.exports = function withModularHeaders(config) {
  return withPodfile(config, (podfileConfig) => {
    let contents = podfileConfig.modResults.contents;

    // Remove any global use_modular_headers! (breaks gRPC-C++ used by Firestore)
    contents = contents.replace(/\nuse_modular_headers!\n?/g, '\n');

    // Remove any previously injected pre_install hook for Firebase pods
    contents = contents.replace(
      /\npre_install do \|installer\|[\s\S]*?FirebaseAuthInterop[\s\S]*?^end\n?/m,
      '\n'
    );

    // Add $RNFirebaseAsStaticFramework flag — the standard fix for
    // @react-native-firebase with static linking (Expo default).
    // This tells Firebase pods to build as static frameworks with
    // correct modular header settings, without affecting gRPC-C++.
    if (!contents.includes('$RNFirebaseAsStaticFramework')) {
      contents = contents.replace(
        "platform :ios, podfile_properties['ios.deploymentTarget']",
        "$RNFirebaseAsStaticFramework = true\nplatform :ios, podfile_properties['ios.deploymentTarget']"
      );
    }

    podfileConfig.modResults.contents = contents;
    return podfileConfig;
  });
};
