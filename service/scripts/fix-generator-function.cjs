/**
 * ESM 模块兼容加载器
 * 在 tsx loader 之前拦截，解决 CommonJS require() 无法正确获取 ESM default export 的问题
 *
 * 使用方法：
 * 在 NODE_OPTIONS 中设置：--require ./fix-generator-function.cjs
 */

const Module = require('module')
const path = require('path')

const MODULE_ID = 'generator-function'

function findModulePath(startDir) {
  let dir = startDir
  const root = path.parse(dir).root
  while (dir !== root) {
    const modulePath = path.join(dir, 'node_modules', MODULE_ID)
    try {
      require.resolve(modulePath)
      return path.join(modulePath, 'index.js')
    } catch {}
    dir = path.dirname(dir)
  }
  return null
}

const INDEX_PATH = findModulePath(__dirname)

const originalResolveFilename = Module._resolveFilename
const originalRequire = Module.prototype.require

Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === MODULE_ID && INDEX_PATH) {
    return INDEX_PATH
  }
  return originalResolveFilename.call(this, request, parent, isMain, options)
}

Module.prototype.require = function (id) {
  if (id === MODULE_ID) {
    const cached = Module._cache[require.resolve(MODULE_ID)]
    if (cached?.exports && typeof cached.exports === 'object' && 'default' in cached.exports) {
      return cached.exports.default
    }
  }
  return originalRequire.apply(this, arguments)
}
