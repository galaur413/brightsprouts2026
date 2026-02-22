const { withPodfile } = require('expo/config-plugins');

module.exports = function withModularHeaders(config) {
  return withPodfile(config, (podfileConfig) => {
    let contents = podfileConfig.modResults.contents;
    const changes = [];

    // Remove any global use_modular_headers! (breaks gRPC-C++ used by Firestore)
    if (contents.includes('use_modular_headers!')) {
      contents = contents.replace(/\nuse_modular_headers!\n?/g, '\n');
      changes.push('Removed global use_modular_headers!');
    }

    // Remove any previously injected pre_install hook for Firebase pods
    if (contents.includes('FirebaseAuthInterop')) {
      contents = contents.replace(
        /\npre_install do \|installer\|[\s\S]*?FirebaseAuthInterop[\s\S]*?^end\n?/m,
        '\n'
      );
      changes.push('Removed legacy pre_install hook');
    }

    // Add $RNFirebaseAsStaticFramework flag — the standard fix for
    // @react-native-firebase with static linking (Expo default).
    // This tells Firebase pods to build as static frameworks with
    // correct modular header settings, without affecting gRPC-C++.
    if (!contents.includes('$RNFirebaseAsStaticFramework')) {
      const marker = "platform :ios, podfile_properties['ios.deploymentTarget']";
      if (contents.includes(marker)) {
        contents = contents.replace(
          marker,
          `$RNFirebaseAsStaticFramework = true\n${marker}`
        );
        changes.push('Added $RNFirebaseAsStaticFramework = true');
      } else {
        console.warn('[withModularHeaders] WARNING: Could not find platform marker in Podfile. No changes applied.');
        console.warn('[withModularHeaders] Podfile contents:\n' + contents);
      }
    } else {
      changes.push('$RNFirebaseAsStaticFramework already present');
    }

    // Log what happened for EAS build debugging
    console.log(`[withModularHeaders] ${changes.length ? changes.join(', ') : 'No changes needed'}`);

    // Dump first 30 lines of the modified Podfile so pod install failures are diagnosable
    const preview = contents.split('\n').slice(0, 30).join('\n');
    console.log(`[withModularHeaders] Podfile preview:\n${preview}\n...`);

    podfileConfig.modResults.contents = contents;
    return podfileConfig;
  });
};
