const { withPodfile } = require('expo/config-plugins');

// These C/ObjC dependency pods need modular headers for Swift interop.
// They don't define modules by default, but Firebase Swift pods depend on them.
// Global use_modular_headers! is NOT an option — it breaks gRPC-C++ (Firestore dep).
const PODS_NEEDING_MODULAR_HEADERS = [
  'FirebaseAuthInterop',
  'FirebaseAppCheckInterop',
  'GoogleUtilities',
  'RecaptchaInterop',
  'FirebaseFirestoreInternal',
];

module.exports = function withModularHeaders(config) {
  return withPodfile(config, (podfileConfig) => {
    let contents = podfileConfig.modResults.contents;
    const changes = [];

    // Remove any global use_modular_headers! (breaks gRPC-C++)
    if (contents.includes('use_modular_headers!')) {
      contents = contents.replace(/\nuse_modular_headers!\n?/g, '\n');
      changes.push('Removed global use_modular_headers!');
    }

    // Remove any previously injected pre_install hook
    if (/pre_install do.*FirebaseAuthInterop/s.test(contents)) {
      contents = contents.replace(
        /\npre_install do \|installer\|[\s\S]*?FirebaseAuthInterop[\s\S]*?^end\n?/m,
        '\n'
      );
      changes.push('Removed legacy pre_install hook');
    }

    // Add $RNFirebaseAsStaticFramework if not present
    if (!contents.includes('$RNFirebaseAsStaticFramework')) {
      const platformMarker = "platform :ios, podfile_properties['ios.deploymentTarget']";
      if (contents.includes(platformMarker)) {
        contents = contents.replace(
          platformMarker,
          `$RNFirebaseAsStaticFramework = true\n${platformMarker}`
        );
        changes.push('Added $RNFirebaseAsStaticFramework = true');
      }
    }

    // Inject per-pod modular headers inside the target block.
    // use_frameworks! :linkage => :static is handled by expo-build-properties
    // in app.json (ios.useFrameworks: "static"). This generates -Swift.h headers.
    // But the 5 dependency pods still need explicit :modular_headers => true.
    if (!contents.includes(':modular_headers => true')) {
      const podLines = PODS_NEEDING_MODULAR_HEADERS
        .map(pod => `  pod '${pod}', :modular_headers => true`)
        .join('\n');

      if (contents.includes('use_expo_modules!')) {
        contents = contents.replace(
          'use_expo_modules!',
          `use_expo_modules!\n\n  # Per-pod modular headers for Firebase Swift interop (not global — gRPC-C++ compat)\n${podLines}`
        );
        changes.push(`Added :modular_headers => true for ${PODS_NEEDING_MODULAR_HEADERS.length} pods`);
      } else {
        console.warn('[withModularHeaders] WARNING: Could not find use_expo_modules! in Podfile');
      }
    }

    // Log for EAS build debugging
    console.log(`[withModularHeaders] ${changes.length ? changes.join(', ') : 'No changes needed'}`);
    const preview = contents.split('\n').slice(0, 45).join('\n');
    console.log(`[withModularHeaders] Podfile preview:\n${preview}\n...`);

    podfileConfig.modResults.contents = contents;
    return podfileConfig;
  });
};
