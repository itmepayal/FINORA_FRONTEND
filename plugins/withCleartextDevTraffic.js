const { withAndroidManifest } = require("expo/config-plugins");

module.exports = function withCleartextDevTraffic(config) {
  return withAndroidManifest(config, (cfg) => {
    const profile = process.env.EAS_BUILD_PROFILE;
    const allowCleartext =
      process.env.EXPO_PUBLIC_ALLOW_CLEARTEXT === "true" ||
      (profile !== "production" && process.env.NODE_ENV !== "production");

    const application = cfg.modResults?.manifest?.application?.[0];
    if (application && application.$) {
      application.$["android:usesCleartextTraffic"] = allowCleartext
        ? "true"
        : "false";
    }
    return cfg;
  });
};
