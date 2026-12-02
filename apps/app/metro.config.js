// Configuração do Metro (o empacotador do Expo).
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const packagesDir = path.resolve(__dirname, '../../packages');

/*
 * Os pacotes do monorepo (packages/*) importam arquivos .ts escrevendo ".js" no import
 * (ex.: import './account.js'), que é o padrão do TypeScript para ESM. O Metro não faz
 * essa troca sozinho; aqui ele tenta o ".ts" primeiro, só para arquivos de packages/.
 */
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fromWorkspacePackage = context.originModulePath.startsWith(packagesDir);
  if (fromWorkspacePackage && moduleName.startsWith('.') && moduleName.endsWith('.js')) {
    try {
      return context.resolveRequest(context, moduleName.replace(/\.js$/, '.ts'), platform);
    } catch {
      // Não existe .ts com esse nome: segue a resolução normal.
    }
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
