import conf from './config.js';
import yaml from 'js-yaml';
import fs from 'fs';
import pify from 'pify';
import { readPackageUp } from 'read-pkg-up';
import path from 'path';
import stripComments from 'strip-json-comments';

function normalizeToc(config, basePath) {
  if (!config || !config.toc) {
    return config;
  }

  config.toc = config.toc.map(entry => {
    if (entry && entry.file) {
      entry.file = path.join(basePath, entry.file);
    }
    return entry;
  });

  return config;
}

/**
 * Use the nearest package.json file for missing project metadata.
 *
 * @param {Object} options explicit options for this invocation
 * @returns {Promise<Object>} configuration with inferred parameters
 */
async function readPackage(options) {
  const global = conf.globalConfig;
  if (global['no-package']) {
    return {};
  }
  const param = ['name', 'homepage', 'version', 'description'];
  try {
    const { packageJson } = await readPackageUp();
    return param.reduce((res, key) => {
      const option = `project-${key}`;
      if (options[option] === undefined) {
        res[option] = global[key] || packageJson[key];
      }
      return res;
    }, {});
  } catch (e) {
    return {};
  }
}

/**
 * Merge a configuration file into program config, assuming that the location
 * of the configuration file is given as one of those config.
 *
 * @param {String} config the user-provided config path, usually via argv
 * @returns {Promise<Object>} configuration, which are parsed
 * @throws {Error} if the file cannot be read.
 */
async function readConfigFile(config) {
  if (typeof config !== 'string') {
    return {};
  }
  const filePath = config;
  const absFilePath = path.resolve(process.cwd(), filePath);
  const rawFile = await pify(fs).readFile(absFilePath, 'utf8');
  const basePath = path.dirname(absFilePath);

  let obj = null;
  if (path.extname(filePath) === '.json') {
    obj = JSON.parse(stripComments(rawFile));
  } else {
    obj = yaml.load(rawFile);
  }
  if ('noPackage' in obj) {
    obj['no-package'] = obj.noPackage;
    delete obj.noPackage;
  }
  return normalizeToc(obj, basePath);
}

export default async function mergeConfig(config = {}) {
  conf.add(config);
  const fileConfig = await readConfigFile(conf.globalConfig.config);
  conf.add(fileConfig);
  conf.add(await readPackage({ ...config, ...fileConfig }));

  return conf.globalConfig;
}
