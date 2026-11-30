const { getDefaultConfig, mergeConfig } = require('metro-config');

module.exports = mergeConfig(getDefaultConfig(__dirname), {
  resolver: {
    alias: {
      "@react-native": "./node_modules/react-native",
      "react": "./node_modules/react"
    }
  },
  metro: {
    "transformer": "babel-preset-expo"
  }
});
