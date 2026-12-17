/*
 * Copyright (c) 2019, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import * as nodeFs from 'fs';
import * as path from 'path';
import { nls } from '../i18n/index.js';
import { dirnameTemplatesDefault } from './constants.js';

export function templateNameError(value: string): string | undefined {
  if (!/^\w+$/.test(value)) return nls.localize('AlphaNumericNameError');
  if (!/^[A-Za-z]/.test(value)) return nls.localize('NameMustStartWithLetterError');
  if (/_$/.test(value)) return nls.localize('EndWithUnderscoreError');
  if (/__/.test(value)) return nls.localize('DoubleUnderscoreError');
  return undefined;
}

export function sObjectTypeError(value: string): string | undefined {
  if (!/^[A-Za-z]\w*$/.test(value) || value.endsWith('_')) return nls.localize('InvalidSObjectType', value);
  return undefined;
}

export function hasOutputDirectory(outputdir: string | undefined, directory: string): boolean {
  return path
    .resolve(outputdir ?? '.')
    .split(path.sep)
    .includes(directory);
}

export class CreateUtil {
  public static checkInputs(flagValue: string): string {
    const error = templateNameError(flagValue);
    if (error) throw new Error(error);
    return '';
  }

  /** Validate an SObject API name (e.g. Account, MyObject__c, ns__MyObject__c). */
  public static checkSObjectType(sobjectType: string): void {
    const error = sObjectTypeError(sobjectType);
    if (error) throw new Error(error);
  }

  // TODO: switch filetype to a string instead of regex
  public static getCommandTemplatesForFiletype(
    filetype: RegExp,
    command: string,
    fs: typeof nodeFs = nodeFs,
    templatesRootPath?: string
  ): string[] {
    const basePath = templatesRootPath ?? dirnameTemplatesDefault ?? '';
    const files = fs
      .readdirSync(path.resolve(basePath, command))
      .filter((file) => filetype.test(file))
      .map((file) => {
        return file.split('.', 1).toString();
      });
    return files;
  }

  /** Get the names of directories that contain matching template files.
   * This will look in directories under the command/subdir folder.
   * @param command the command name
   * @param filetype optional file name pattern to match on in the subdirectories
   * @param subdir optional subdirectory under `templates/${command}`
   * @return the set of template names
   */
  public static getCommandTemplatesInSubdirs(
    command: string,
    { filetype, subdir }: { filetype?: RegExp; subdir?: string } = {},
    fs: typeof nodeFs = nodeFs,
    templatesRootPath?: string
  ): string[] {
    const basePath = templatesRootPath ?? dirnameTemplatesDefault ?? '';
    let basedir = path.resolve(basePath, command);
    if (subdir) {
      basedir = path.join(basedir, subdir);
    }
    const subdirs = fs
      .readdirSync(basedir, { withFileTypes: true })
      .filter((ent) => ent.isDirectory())
      .map((ent) => ent.name);
    if (filetype) {
      return subdirs.filter((dir) =>
        fs
          .readdirSync(path.join(basedir, dir), { withFileTypes: true })
          .some((ent) => ent.isFile() && filetype.test(ent.name))
      );
    }
    return subdirs;
  }
}
