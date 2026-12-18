// Monorepo metro config: watch the shared package so imports from
// @pillow-thief/shared (file: link) resolve and hot-reload.
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const workspaceRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

config.watchFolders = [workspaceRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]
// The shared package ships TypeScript sources; Metro handles them directly.
config.resolver.sourceExts = [...config.resolver.sourceExts, 'ts', 'tsx']

// Web build: alias native-only modules to the stand-ins in web-stubs/.
// iOS/Android resolution is untouched (platform !== 'web' delegates straight
// to Metro's default resolver via context.resolveRequest).
const stubsDir = path.resolve(projectRoot, 'web-stubs')
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web') {
    if (moduleName === 'react-native-maps') {
      return { type: 'sourceFile', filePath: path.join(stubsDir, 'react-native-maps.tsx') }
    }
    if (moduleName === 'expo-haptics') {
      return { type: 'sourceFile', filePath: path.join(stubsDir, 'expo-haptics.ts') }
    }
  }
  return context.resolveRequest(context, moduleName, platform)
}

module.exports = config
