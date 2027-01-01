import path from 'path';
import { createRequire } from 'module';
import config from '../../src/config.js';
import mergeConfig from '../../src/merge_config.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('single config tests', function () {
  beforeEach(function () {
    config.reset();
  });

  test('Should be failed on bad config', async function () {
    try {
      await mergeConfig({ config: 'DOES-NOT-EXIST' });
    } catch (err) {
      expect(err).toBeTruthy();
      return;
    }
    return Promise.reject(new Error('should be failed on bad config'));
  });

  test('explicit project options override package.json defaults', async function () {
    const options = {
      'project-name': 'Project name',
      'project-version': '0.1.601',
      'project-homepage': 'https://example.com/',
      'project-description': ''
    };

    expect(await mergeConfig(options)).toMatchObject(options);
  });

  test('only the current options override package.json defaults', async function () {
    const pkg = createRequire(import.meta.url)('../../package.json');
    await mergeConfig({ 'project-name': 'First project' });

    expect(await mergeConfig({ 'project-version': '1.0.0' })).toMatchObject({
      'project-name': pkg.name,
      'project-version': '1.0.0',
      'project-homepage': pkg.homepage,
      'project-description': pkg.description
    });
  });

  test('right merging package configuration', async function () {
    const list = [
      'config',
      'no-package',
      'parseExtension',
      'project-homepage',
      'project-version',
      'project-description'
    ];
    await mergeConfig({
      config: path.join(__dirname, '../config_fixture/config.json'),
      'no-package': true,
      'project-name': 'cool Documentation'
    });

    const res = config.globalConfig;
    list.forEach(key => delete res[key]);
    expect(res).toEqual({
      'project-name': 'cool Documentation',
      foo: 'bar'
    });
  });

  const list = [
    'config',
    'no-package',
    'parseExtension',
    'project-homepage',
    'project-name',
    'project-version',
    'project-description'
  ];

  [
    [
      { config: path.join(__dirname, '../config_fixture/config.json') },
      { foo: 'bar' }
    ],
    [
      {
        passThrough: true,
        config: path.join(__dirname, '../config_fixture/config.json')
      },
      { foo: 'bar', passThrough: true }
    ],
    [
      {
        config: path.join(__dirname, '../config_fixture/config_comments.json')
      },
      { foo: 'bar' }
    ],
    [
      { config: path.join(__dirname, '../config_fixture/config.yaml') },
      { foo: 'bar' }
    ],
    [
      { config: path.join(__dirname, '../config_fixture/config.yml') },
      { foo: 'bar' }
    ],
    [
      { config: path.join(__dirname, '../config_fixture/config') },
      { foo: 'bar' }
    ],
    [
      {
        config: path.join(__dirname, '../config_fixture/config_links.yml')
      },
      { foo: 'hello [link](https://github.com/my/link) world' }
    ],
    [
      { config: path.join(__dirname, '../config_fixture/config_file.yml') },
      {
        toc: [
          {
            name: 'snowflake',
            file: path.join(__dirname, '../fixture/snowflake.md')
          }
        ]
      }
    ]
  ].forEach((pair, index) => {
    test(`nc(mergeConfig) ${index}`, async function () {
      await mergeConfig(Object.assign(pair[0], { 'no-package': true }));
      const res = config.globalConfig;
      list.forEach(key => delete res[key]);
      expect(res).toEqual(pair[1]);
    });
  });
});
