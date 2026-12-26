// Builds the browser demo so that it can live in any sub-folder and leaves the page's address alone.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const here = (file) => path.join(__dirname, "portfolio-demo", file);

const swaps = [
  // Start at "/" wherever the page lives, with an account that is already registered.
  [/expo-router[\\/]build[\\/]qualified-entry\.js$/, here("entry.js")],
  // Keep the router's history in memory: a reload or Back must not lead to another page.
  [/expo-router[\\/]build[\\/](fork|react-navigation[\\/]native)[\\/]createMemoryHistory\.js$/, here("history.js")],
  // Nothing is stored, so a reload starts fresh and private windows work.
  [/@react-native-async-storage[\\/]async-storage[\\/]/, here("storage.js")],
  // The demo never makes a real client. Leave the library out.
  [/@supabase[\\/]supabase-js[\\/]/, here("no-supabase.js")],
  [/expo-notifications[\\/]build[\\/]/, here("notifications.js")],
  [/expo-web-browser[\\/]build[\\/]/, here("web-browser.js")],
  [/src[\\/]features[\\/]map[\\/]DemoBar\.tsx$/, here("DemoBar.tsx")],
];

const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  const found = (upstream ?? context.resolveRequest)(context, name, platform);
  if (found.type !== "sourceFile") return found;
  const swap = swaps.find(([test]) => test.test(found.filePath));
  return swap ? { type: "sourceFile", filePath: swap[1] } : found;
};

module.exports = config;
