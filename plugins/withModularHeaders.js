const { withPodfile } = require('expo/config-plugins');

module.exports = function withModularHeaders(config) {
  return withPodfile(config, (podfileConfig) => {
    const podfile = podfileConfig.modResults.contents;
    if (!podfile.includes('use_modular_headers!')) {
      podfileConfig.modResults.contents = podfile.replace(
        "platform :ios, podfile_properties['ios.deploymentTarget']",
        "platform :ios, podfile_properties['ios.deploymentTarget']\nuse_modular_headers!"
      );
    }
    return podfileConfig;
  });
};
