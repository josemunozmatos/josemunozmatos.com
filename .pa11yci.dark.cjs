// The same accessibility check as .pa11yci.json, with the browser set to dark mode.
// Add new pages to .pa11yci.json; this file picks them up.
const config = require('./.pa11yci.json');

module.exports = {
  ...config,
  defaults: {
    ...config.defaults,
    chromeLaunchConfig: {
      ...config.defaults.chromeLaunchConfig,
      args: [...config.defaults.chromeLaunchConfig.args, '--blink-settings=preferredColorScheme=0'],
    },
  },
};
