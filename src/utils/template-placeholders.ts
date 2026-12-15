/*
 * Copyright (c) 2019, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

/**
 * UI Payload path shortening at build time and expansion at generation time.
 * List parents before their children so build-time renames can run in order.
 */
export const templatePlaceholdersSpec = [
  {
    placeholder: '_p_',
    dirInNpm: 'force-app',
    parent: 'dest',
    replacement: 'defaultpackagedir'
  },
  {
    placeholder: '_m_',
    dirInNpm: 'main/default',
    parent: '_p_',
    removeEmptySibling: 'main',
    replacement: 'main/default'
  },
  {
    placeholder: '_w_',
    dirInNpm: 'uiBundles',
    parent: '_m_',
    replacement: 'uiBundles'
  },
  {
    placeholder: '_a_',
    dirInNpm: { fromConfig: 'appFolderInNpm' },
    parent: '_w_',
    replacement: 'projectname'
  },
  {
    placeholder: '_ps_',
    dirInNpm: 'permissionsets',
    parent: '_m_',
    replacement: 'permissionsets'
  },
  {
    placeholder: '_dc_',
    dirInNpm: 'digitalExperienceConfigs',
    parent: '_m_',
    replacement: 'digitalExperienceConfigs'
  },
  {
    placeholder: '_d_',
    dirInNpm: 'digitalExperiences',
    parent: '_m_',
    replacement: 'digitalExperiences'
  },
  {
    placeholder: '_s_',
    dirInNpm: 'site',
    parent: '_d_',
    replacement: 'site'
  },
  {
    placeholder: '_a1_',
    dirInNpm: { fromConfig: 'appSiteFolderInNpm' },
    parent: '_s_',
    replacement: 'projectname1'
  },
  {
    placeholder: '_r_',
    dirInNpm: '.a4drules',
    parent: 'dest',
    replacement: '.a4drules'
  },
  {
    placeholder: '_k_',
    dirInNpm: 'feature-react-agentforce-conversation-client-embedded-agent',
    parent: '_r_',
    subpath: 'skills',
    replacement: 'feature-react-agentforce-conversation-client-embedded-agent'
  },
  {
    placeholder: '_f_',
    dirInNpm: 'features',
    parent: '_a_',
    // React apps keep features under src/; Angular apps under src/app/.
    subpath: ['src', 'src/app'],
    replacement: 'features'
  },
  {
    placeholder: '_ls_',
    dirInNpm: 'language-switcher',
    parent: '_f_',
    replacement: 'language-switcher'
  },
  {
    placeholder: '_os_',
    dirInNpm: 'object-search',
    parent: '_f_',
    replacement: 'object-search'
  },
  {
    placeholder: '_ex_',
    dirInNpm: '__examples__',
    parent: '_os_',
    replacement: '__examples__'
  },
  {
    placeholder: '_ex_',
    dirInNpm: '__examples__',
    parent: '_ls_',
    replacement: '__examples__'
  },
  {
    placeholder: '_gs_',
    dirInNpm: 'global-search',
    parent: '_f_',
    replacement: 'global-search'
  },
  {
    placeholder: '_c_',
    dirInNpm: 'components',
    parent: '_gs_',
    replacement: 'components'
  },
  {
    placeholder: '_det_',
    dirInNpm: 'detail',
    parent: '_c_',
    replacement: 'detail'
  },
  {
    placeholder: '_fmt_',
    dirInNpm: 'formatted',
    parent: '_det_',
    replacement: 'formatted'
  }
];
