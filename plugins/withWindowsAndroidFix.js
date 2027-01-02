const { withAppBuildGradle, withProjectBuildGradle, withGradleProperties } = require('expo/config-plugins');

const CMAKE_VERSION = '3.31.6';
const OBJECT_PATH_MAX = '128';

const SUBPROJECT_BLOCK = `
subprojects { proj ->
  proj.plugins.withId('com.android.library') {
    def shortName = proj.name.replaceAll(/[^a-zA-Z0-9]/, '')
    if (shortName.length() > 10) shortName = shortName.substring(0, 10)
    proj.android.externalNativeBuild.cmake.version = '${CMAKE_VERSION}'
    proj.android.externalNativeBuild.cmake.buildStagingDirectory = file("C:/cx/\${shortName}")
    proj.afterEvaluate {
      def cmakeArgs = proj.android.defaultConfig.externalNativeBuild.cmake.arguments
      cmakeArgs.removeAll { it.toString().startsWith('-DCMAKE_OBJECT_PATH_MAX=') }
      cmakeArgs.add('-DCMAKE_OBJECT_PATH_MAX=${OBJECT_PATH_MAX}')
      if (proj.name == 'react-native-gesture-handler') {
        cmakeArgs.removeAll { it.toString().startsWith('-DRNGH_USE_WORKLETS=') }
        cmakeArgs.add('-DRNGH_USE_WORKLETS=OFF')
      }
    }
  }
}
`;

function withWindowsAndroidFix(config) {
  config = withProjectBuildGradle(config, (mod) => {
    if (process.platform === 'win32' && !mod.modResults.contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      mod.modResults.contents = `${mod.modResults.contents.trimEnd()}\n${SUBPROJECT_BLOCK}`;
    }
    return mod;
  });

  config = withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes('debuggableVariants = []')) {
      mod.modResults.contents = mod.modResults.contents.replace(
        /\/\/\s*debuggableVariants\s*=\s*\[[^\]]*\]/,
        'debuggableVariants = []'
      );
      if (!mod.modResults.contents.includes('debuggableVariants = []')) {
        mod.modResults.contents = mod.modResults.contents.replace(
          /autolinkLibrariesWithApp\(\)/,
          'debuggableVariants = []\n    autolinkLibrariesWithApp()'
        );
      }
    }
    if (process.platform === 'win32' && !mod.modResults.contents.includes('buildStagingDirectory file("C:/cx/app")')) {
      mod.modResults.contents = mod.modResults.contents
        .replace(
          /compileSdk rootProject\.ext\.compileSdkVersion/,
          `compileSdk rootProject.ext.compileSdkVersion\n\n    externalNativeBuild {\n        cmake {\n            version "${CMAKE_VERSION}"\n            buildStagingDirectory file("C:/cx/app")\n        }\n    }`
        )
        .replace(
          /buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL"[^\n]+/,
          (line) =>
            `${line}\n\n        externalNativeBuild {\n            cmake {\n                arguments "-DCMAKE_OBJECT_PATH_MAX=${OBJECT_PATH_MAX}"\n            }\n        }`
        );
    }
    return mod;
  });

  config = withGradleProperties(config, (mod) => {
    const idx = mod.modResults.findIndex((p) => p.type === 'property' && p.key === 'reactNativeArchitectures');
    if (idx >= 0) {
      mod.modResults[idx].value = 'arm64-v8a,x86_64';
    } else {
      mod.modResults.push({ type: 'property', key: 'reactNativeArchitectures', value: 'arm64-v8a,x86_64' });
    }
    return mod;
  });

  return config;
}

module.exports = withWindowsAndroidFix;
