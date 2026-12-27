// The app only shows notifications it makes itself, on the phone. expo-notifications still asks
// Apple for push notifications, which needs a paid account just to try the app, so take that out.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = (config) => withEntitlementsPlist(config, (c) => {
  delete c.modResults['aps-environment'];
  return c;
});
