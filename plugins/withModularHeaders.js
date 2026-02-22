const { withPodfile } = require('expo/config-plugins');

module.exports = function withModularHeaders(config) {
  return withPodfile(config, (podfileConfig) => {
    const podfile = podfileConfig.modResults.contents;

    // Add per-pod modular headers instead of global use_modular_headers!
    // Only the Firebase/Google pods that need Swift interop get modular headers.
    // Global use_modular_headers! breaks gRPC-C++ (Firestore dependency).
    const preInstallHook = `
pre_install do |installer|
  %w[
    FirebaseAuthInterop
    FirebaseAppCheckInterop
    GoogleUtilities
    RecaptchaInterop
    FirebaseFirestoreInternal
  ].each do |pod_name|
    pod = installer.pod_targets.find { |p| p.name == pod_name }
    next unless pod
    def pod.build_type
      Pod::BuildType.static_library
    end
  end
end`;

    // Remove any existing global use_modular_headers! that was previously injected
    let contents = podfile.replace(/\nuse_modular_headers!\n?/g, '\n');

    // Add pre_install hook if not already present
    if (!contents.includes('FirebaseAuthInterop')) {
      contents = contents.replace(
        "platform :ios, podfile_properties['ios.deploymentTarget']",
        `platform :ios, podfile_properties['ios.deploymentTarget']\n${preInstallHook}`
      );
    }

    podfileConfig.modResults.contents = contents;
    return podfileConfig;
  });
};
