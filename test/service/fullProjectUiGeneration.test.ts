/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TemplateService, TemplateType } from '../../src/index.js';

const projectname = 'My_App';
const projectOptions = { projectname, template: 'reactinternalapp', defaultpackagedir: 'metadata' } as const;
const virtualRoot = path.resolve('virtual-full-project-ui');
const workspace = path.join(virtualRoot, 'workspace');

// Back virtual paths with a temporary directory so direct Node fs calls cannot see the Payload.
const workspaceFs = (root: string, beforeWrite?: (file: string) => void): typeof fs => {
  const diskPath = (file: string): string => path.join(root, path.relative(virtualRoot, file));
  return {
    existsSync: (file: string) => fs.existsSync(diskPath(file)),
    mkdirSync: (dir: string, options: fs.MakeDirectoryOptions) => fs.mkdirSync(diskPath(dir), options),
    readFileSync: (file: string, encoding: BufferEncoding) => fs.readFileSync(diskPath(file), encoding),
    promises: {
      mkdir: (dir: string, options: fs.MakeDirectoryOptions) => fs.promises.mkdir(diskPath(dir), options),
      readdir: (dir: string, options: { withFileTypes: true }) => fs.promises.readdir(diskPath(dir), options),
      readFile: (file: string, encoding?: BufferEncoding) => fs.promises.readFile(diskPath(file), encoding),
      writeFile: async (file: string, content: string | Uint8Array) => {
        beforeWrite?.(file);
        await fs.promises.writeFile(diskPath(file), content);
      }
    }
  } as typeof fs;
};

describe('full-project UI generation', () => {
  let root: string;

  const put = (file: string, content: string | Buffer): void => {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  };

  beforeEach(async () => {
    root = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'full-project-ui-'));
    put('templates/project/standard/ScratchDef.json', '{}');
    put('templates/project/standard/README.md', '# Standard');
    put('templates/project/sfdx-project.json', '{}');
    put('templates/project/gitignore', 'node_modules/\n');
  });

  afterEach(async () => {
    await fs.promises.rm(root, { force: true, recursive: true });
  });

  it('expands shortened Payload paths without replacing the generated app and site names again', async () => {
    // The alphanumeric name contains the original template name, so it must not be matched again.
    const name = 'react-internalapp-test';
    const payload = 'templates/project/reactinternalapp';
    const paths = [
      [
        '_p_/_m_/_w_/_a_/src/_f_/_ls_/_ex_/_a_.txt',
        'metadata/main/default/uiBundles/reactinternalapptest/src/features/language-switcher/__examples__/reactinternalapptest.txt'
      ],
      [
        '_p_/_m_/_w_/_a_/src/_f_/_os_/_ex_/sample.txt',
        'metadata/main/default/uiBundles/reactinternalapptest/src/features/object-search/__examples__/sample.txt'
      ],
      [
        '_p_/_m_/_w_/_a_/src/_f_/_gs_/_c_/_det_/_fmt_/sample.txt',
        'metadata/main/default/uiBundles/reactinternalapptest/src/features/global-search/components/detail/formatted/sample.txt'
      ],
      ['_p_/_m_/_ps_/reactinternalapp.txt', 'metadata/main/default/permissionsets/reactinternalapptest.txt'],
      ['_p_/_m_/_dc_/config.txt', 'metadata/main/default/digitalExperienceConfigs/config.txt'],
      [
        '_p_/_m_/_d_/_s_/_a1_/reactinternalapp1.site.txt',
        'metadata/main/default/digitalExperiences/site/reactinternalapptest1/reactinternalapptest1.site.txt'
      ],
      [
        '_r_/skills/_k_/SKILL.md',
        '.a4drules/skills/feature-react-agentforce-conversation-client-embedded-agent/SKILL.md'
      ]
    ] as const;
    for (const [shortened] of paths) {
      put(`${payload}/${shortened}`, '_a_/_a1_');
    }
    const service = new TemplateService(workspace, {
      fs: workspaceFs(root),
      templatesRootPath: path.join(virtualRoot, 'templates')
    });

    const result = await service.create(TemplateType.Project, { ...projectOptions, projectname: name });

    const expanded = paths.map(([, file]) => path.join(name, file));
    expect(result.created.toSorted()).toEqual(
      [
        ...expanded,
        path.join(name, '.gitignore'),
        path.join(name, 'README.md'),
        path.join(name, 'config', 'project-scratch-def.json'),
        path.join(name, 'sfdx-project.json')
      ].sort()
    );
    for (const file of expanded) {
      expect(fs.readFileSync(path.join(root, 'workspace', file), 'utf8')).toBe(
        'reactinternalapptest/reactinternalapptest1'
      );
    }
  });

  it('preserves an app placeholder inserted by the package directory replacement', async () => {
    put('templates/project/reactinternalapp/_p_/_m_/_w_/_a_/sample.txt', 'sample');
    const service = new TemplateService(workspace, {
      fs: workspaceFs(root),
      templatesRootPath: path.join(virtualRoot, 'templates')
    });

    const result = await service.create(TemplateType.Project, { ...projectOptions, defaultpackagedir: 'metadata_a_' });

    expect(result.created).toContain(
      path.join(projectname, 'metadata_a_', 'main', 'default', 'uiBundles', 'MyApp', 'sample.txt')
    );
  });

  it('expands names in raw text after an EJS render error, overwrites it on rerun, and preserves an existing gitignore', async () => {
    put('templates/project/reactinternalapp/reactinternalapp.txt', '_a_: <%= missingVariable %>');
    const service = new TemplateService(workspace, {
      fs: workspaceFs(root),
      templatesRootPath: path.join(virtualRoot, 'templates')
    });
    await service.create(TemplateType.Project, projectOptions);

    const textPath = path.join(root, 'workspace', projectname, 'MyApp.txt');
    const gitignorePath = path.join(root, 'workspace', projectname, '.gitignore');
    expect(fs.readFileSync(textPath, 'utf8')).toBe('MyApp: <%= missingVariable %>');
    expect(fs.readFileSync(gitignorePath, 'utf8')).toBe('node_modules/\n');

    fs.writeFileSync(textPath, 'edited text');
    fs.writeFileSync(gitignorePath, 'custom ignore\n');
    const rerun = await service.create(TemplateType.Project, projectOptions);

    expect(fs.readFileSync(textPath, 'utf8')).toBe('MyApp: <%= missingVariable %>');
    expect(fs.readFileSync(gitignorePath, 'utf8')).toBe('custom ignore\n');
    expect(rerun.created).toEqual([path.join(projectname, 'MyApp.txt')]);
  });

  it('renders nested relative EJS includes in the built-in Payload using the injected filesystem', async () => {
    put('templates/project/reactinternalapp/sample.txt', 'App: <%- include("./partials/title", { name: "Title" }) %>');
    put('templates/project/reactinternalapp/partials/title.ejs', '<%= name %> <%- include("../project.ejs") %>');
    put('templates/project/reactinternalapp/project.ejs', '(<%= projectname %>)');
    const service = new TemplateService(workspace, {
      fs: workspaceFs(root),
      templatesRootPath: path.join(virtualRoot, 'templates')
    });

    await service.create(TemplateType.Project, projectOptions);

    expect(fs.readFileSync(path.join(root, 'workspace', projectname, 'sample.txt'), 'utf8')).toBe(
      'App: Title (My_App)'
    );
  });

  it.each(['<%= typeof projectname %>', '<%- include("./partial") %>'])(
    'applies custom-template validation to EJS in the full project Payload: %s',
    async (template) => {
      put('custom/project/reactinternalapp/sample.txt', template);
      put('custom/project/reactinternalapp/partial.ejs', '<%= projectname %>');
      const service = new TemplateService(workspace, {
        fs: workspaceFs(root),
        templatesRootPath: path.join(virtualRoot, 'templates')
      });

      await expect(
        service.create(
          TemplateType.Project,
          projectOptions,
          path.relative(process.cwd(), path.join(virtualRoot, 'custom'))
        )
      ).rejects.toThrow(/Custom template .*sample\.txt.* contains disallowed code/);
      expect(fs.existsSync(path.join(root, 'workspace', projectname, 'sample.txt'))).toBe(false);
    }
  );

  it('renders a custom Payload and copies binary data using workspace-relative output paths', async () => {
    const binary = Buffer.concat([Buffer.from([0, 255]), Buffer.from('_a_ reactinternalapp')]);
    put('custom/project/reactinternalapp/_p_/_m_/_w_/_a_/logo.png', binary);
    put('custom/project/reactinternalapp/_p_/_m_/_w_/_a_/sample.txt', '<%= projectname %>: _a_');
    put('custom/project/gitignore', 'custom ignore\n');
    const service = new TemplateService(workspace, {
      fs: workspaceFs(root),
      templatesRootPath: path.join(virtualRoot, 'templates')
    });
    const output = await service.create(
      TemplateType.Project,
      { ...projectOptions, outputdir: 'apps' },
      path.relative(process.cwd(), path.join(virtualRoot, 'custom'))
    );

    const bundle = path.join('apps', projectname, 'metadata', 'main', 'default', 'uiBundles', 'MyApp');
    const logo = path.join(bundle, 'logo.png');
    const sample = path.join(bundle, 'sample.txt');
    const gitignore = path.join('apps', projectname, '.gitignore');
    expect(output.outputDir).toBe(path.join(workspace, 'apps'));
    expect(output.created).toContain(logo);
    expect(output.created).toContain(sample);
    expect(output.created).toContain(gitignore);
    expect(fs.readFileSync(path.join(root, 'workspace', logo))).toEqual(binary);
    expect(fs.readFileSync(path.join(root, 'workspace', sample), 'utf8')).toBe('My_App: MyApp');
    expect(fs.readFileSync(path.join(root, 'workspace', gitignore), 'utf8')).toBe('custom ignore\n');
  });

  it('surfaces a write error rather than retrying with raw EJS', async () => {
    put('templates/project/reactinternalapp/sample.txt', '<%= projectname %>');
    const writeError = new Error('full-project write failed');
    let failNextWrite = true;
    const service = new TemplateService(workspace, {
      templatesRootPath: path.join(virtualRoot, 'templates'),
      fs: workspaceFs(root, (file) => {
        if (file === path.join(workspace, projectname, 'sample.txt') && failNextWrite) {
          failNextWrite = false;
          throw writeError;
        }
      })
    });

    await expect(service.create(TemplateType.Project, projectOptions)).rejects.toBe(writeError);
    expect(fs.existsSync(path.join(root, 'workspace', projectname, 'sample.txt'))).toBe(false);
  });
});
