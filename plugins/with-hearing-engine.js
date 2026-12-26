const { withProjectBuildGradle } = require('expo/config-plugins');

/**
 * Where Gradle finds the speech engine of modules/hearing: sherpa-onnx publishes its Android library
 * in its GitHub releases, not in a Maven repository. Only that one group is looked for there.
 */
const REPOSITORY = `
// modules/hearing (plugins/with-hearing-engine.js)
allprojects {
  repositories {
    exclusiveContent {
      forRepository {
        ivy {
          url 'https://github.com/k2-fsa/sherpa-onnx/releases/download'
          patternLayout { artifact 'v[revision]/[artifact]-[revision].[ext]' }
          metadataSources { artifact() }
        }
      }
      filter { includeGroup 'com.k2fsa' }
    }
  }
}
`;

const addRepository = (gradle) => gradle.includes('with-hearing-engine') ? gradle : gradle.trimEnd() + '\n' + REPOSITORY;

module.exports = (config) => withProjectBuildGradle(config, (config) => {
  config.modResults.contents = addRepository(config.modResults.contents);
  return config;
});
module.exports.addRepository = addRepository;
