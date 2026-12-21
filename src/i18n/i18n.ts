/*
 * Copyright (c) 2020, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

/**
 * Conventions:
 * _message: is for unformatted text that will be shown as-is to
 * the user.
 * _text: is for text that will appear in the UI, possibly with
 * decorations, e.g., $(x) uses the https://octicons.github.com/ and should not
 * be localized
 *
 * If omitted, we will assume _message.
 */
export const messages = {
  AlphaNumericNameError: 'Name must contain only alphanumeric characters.',
  NameMustStartWithLetterError: 'Name must start with a letter.',
  EndWithUnderscoreError: "Name can't end with an underscore.",
  DoubleUnderscoreError: "Name can't contain 2 consecutive underscores.",
  ComputeAppNameError:
    'A compute app name can contain only letters and numbers, and must start with a letter, because the deploy rejects anything else.',
  ProjectComputeLanguageRequired: 'The compute template requires computeLanguage. Must be one of: %s.',
  InvalidComputeContactEmail: "Invalid computeContactEmail value: '%s'. Must be an email address.",
  InvalidComputeLanguage: "Invalid computeLanguage value: '%s'. Must be one of: %s.",
  InvalidLwcLanguage: "Invalid lwcLanguage value: '%s'. Must be 'javascript' or 'typescript'.",
  ComputeAppNameTooLong: 'The app name is %s characters. Use 80 or fewer.',
  InvalidProjectTemplate: 'Invalid project template: %s. Valid options: %s',
  InvalidFlexipageTemplate: 'Invalid FlexiPage template "%s". Valid templates are: %s',
  MissingComputeAppsDir:
    "The External Client App files are placed next to the '%s' folder, but the app would be created in %s. Use an output directory named '%s', or leave out the contact email.",
  InvalidMimeType: 'The value of this argument must be a valid MIME type.',

  MissingWaveTemplatesDir: "Analytics templates must have a parent folder named 'waveTemplates'.",
  MissingAuraDir: "Lightning bundles must have a parent folder named 'aura'.",
  MissingLWCDir: "Lightning bundles must have a parent folder named 'lwc'.",
  MissingUIBundlesDir: "UI bundles must have a parent folder named 'uiBundles'.",
  InvalidUIBundleTemplate: 'UI bundle template must be one of: %s.',
  MissingFlexipagesDir: "FlexiPages must have a parent folder named 'flexipages'.",
  MissingLightningComponentTemplate: 'Template %s not available for component type %s.',
  MissingApexClassTemplate: 'Template %s not available for Apex classes.',
  MissingApexTriggerTemplate: 'Template %s not available for Apex triggers.',
  MissingLightningAppTemplate: 'Template %s not available for Aura apps.',
  MissingLightningEventTemplate: 'Template %s not available for Aura events.',
  MissingLightningInterfaceTemplate: 'Template %s not available for Aura interfaces.',
  MissingVisualforceComponentTemplate: 'Template %s not available for Visualforce components.',
  MissingVisualforcePageTemplate: 'Template %s not available for Visualforce pages.',

  localCustomTemplateDoNotExist: 'Local custom templates folder %s does not exist',
  customTemplatesShouldUseHttpsProtocol: 'Only HTTPS protocol is supported for custom templates. Got %s.',
  customTemplatesSupportsGitHubOnly: 'Unsupported custom templates repo %s. Only GitHub is supported.',
  customTemplatesInvalidRepoUrl: 'Invalid custom templates repository URL: %s',
  customTemplatesCannotRetrieveDefaultBranch: 'Cannot retrieve default branch for custom templates repository: %s',
  LightningAppBundle: 'A Lightning Application Bundle',
  LightningComponentBundle: 'A Lightning Component Bundle',
  LightningEventBundle: 'A Lightning Event Bundle',
  LightningInterfaceBundle: 'A Lightning Interface Bundle',
  LightningTest: 'A Lightning Test',
  RawOutput: 'target dir = %s\n%s',
  templateTypeNotFound: 'The template type does not exist',
  RecordPageRequiresEntityName:
    'RecordPage template requires an entityName option (e.g., "Account", "Opportunity", "Custom_Object__c").',
  TooManySecondaryFields:
    'Too many secondary fields specified (%s). The Dynamic Highlights Panel supports a maximum of %s secondary fields.',
  MissingFlexipageTemplate:
    'FlexiPage template "%s" not found in repository: %s. Please verify the template name is correct.',
  FailedToLoadFlexipageTemplatesRepo:
    'Failed to load the FlexiPage templates repository. Please verify the URL is correct and accessible.',

  AlphaNumericValidationError: '%s must contain only alphanumeric characters.',

  InvalidSObjectType:
    'Invalid sobjecttype "%s". It must be a valid SObject API name: start with a letter, contain only letters, numbers, and underscores, and not end with an underscore.',

  InvalidUIEmbeddingSrcUrl:
    'The --src flag must be an absolute https URL (e.g., https://app.example.com). Plain http is only allowed for localhost or 127.0.0.1.',
  InvalidUIEmbeddingSrcChar:
    'The --src flag must not contain a single-quote character; it would break the generated JavaScript string literal.',
  InvalidUIEmbeddingSandboxToken: 'Invalid sandbox tokens: %s. Valid tokens are: %s.',
  MissingUIEmbeddingTitle:
    'The --title flag is required and must be a non-empty string used as the iframe accessible name.',
  InvalidUIEmbeddingTitleChar:
    'The --title flag must not contain a double-quote character; it would break the generated HTML attribute.',
  UIEmbeddingBundle: 'A Lightning Web Component that wraps the <lightning-ui-embedding> base component.',

  InvalidLightningOutDefinition: 'The Lightning Out definition is invalid:%s',
  MissingLightningOutInputs: 'Missing required input(s): %s.',
  InvalidLightningOutName:
    'Invalid %s "%s": must be an ASCII developer name (start with a letter; letters, digits, single underscores; no trailing underscore).',
  InvalidLightningOutRuntime: 'runtime must be one of: %s.',
  InvalidLightningOutAccess: 'access must be one of: %s.',
  InvalidLightningOutClwrOnly: '%s applies only to runtime CLWR; remove it for runtime %s.',
  InvalidLightningOutSiteName: 'site must be a non-empty Experience site name with no control characters.',
  InvalidLightningOutHostDomainsType: 'hostDomains must be an array of origin strings.',
  InvalidLightningOutComponentsType: 'components must be an array of component references.',
  InvalidLightningOutHostDomain: 'Invalid host domain "%s": %s.',
  InvalidLightningOutHostDomainCollision:
    'Host domains "%s" and "%s" both map to the CorsWhitelistOrigin file name "%s"; use distinct domains.',
  InvalidLightningOutContactEmail: 'Invalid contact email "%s".',
  InvalidLightningOutCallbackUrl: 'Invalid callback URL "%s": must be an absolute https URL.',
  InvalidLightningOutComponent:
    'Invalid component reference "%s": expected LWC "namespace-my-component" or "namespace/myComponent", or Aura "namespace:Name".'
} as const;
