## [67.1.3](https://github.com/forcedotcom/salesforcedx-templates/compare/67.1.2...67.1.3) (2026-12-30)


### Bug Fixes

* **deps:** bump @salesforce/vscode-i18n to 68.0.0 - W-25502814 ([#1058](https://github.com/forcedotcom/salesforcedx-templates/issues/1058)) ([130dd22](https://github.com/forcedotcom/salesforcedx-templates/commit/130dd22420ca7880842d0a80e1cb481fb78c82ca))



## [67.1.2](https://github.com/forcedotcom/salesforcedx-templates/compare/67.1.1...67.1.2) (2026-12-28)



## [67.1.1](https://github.com/forcedotcom/salesforcedx-templates/compare/67.1.0...67.1.1) (2026-12-17)


### Bug Fixes

* give the Python compute template upper bounds, a port that matches its Procfile, and an accurate README - W-25349485 ([7a06caa](https://github.com/forcedotcom/salesforcedx-templates/commit/7a06caa405b4ece84182598de9ccdd8eebebbed1))
* refresh Node compute template dependencies and ignore venv/ on deploy - W-25349485 ([4a545d1](https://github.com/forcedotcom/salesforcedx-templates/commit/4a545d1debf4ef2feaa3102c6afdb81a247541eb))
* reject compute app names with underscores at generate time - W-25349485 ([41c4500](https://github.com/forcedotcom/salesforcedx-templates/commit/41c4500fd7629e1196aeb15551a6d7c3109dca2c))



# [67.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/67.0.0...67.1.0) (2026-12-17)


### Bug Fixes

* give the Python compute template tests an HTTP client and real SDK coverage - W-25349483 ([b3142d5](https://github.com/forcedotcom/salesforcedx-templates/commit/b3142d5fa108c83db834b681b6eadf2676bde3d2))
* lint-clean the Node compute template routes file - W-25349483 ([cbef147](https://github.com/forcedotcom/salesforcedx-templates/commit/cbef1476ab89d64b78be64da34bead9bab4653df))


### Features

* upgrade compute templates to AppLink SDK 2.0 ([5e644d2](https://github.com/forcedotcom/salesforcedx-templates/commit/5e644d22739fa307bb5ccc50d7374012bd65bb2f))



# [67.0.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.24.2...67.0.0) (2026-12-10)


### Features

* release ESM-only templates v67 - W-25145112 ([#993](https://github.com/forcedotcom/salesforcedx-templates/issues/993)) ([7392b6c](https://github.com/forcedotcom/salesforcedx-templates/commit/7392b6c4a9ac59f0e008cc6e5a17f6fcb2876f75))


### BREAKING CHANGES

* Templates is ESM-only and requires Node.js 22.19 or later.
Imports are restricted to public package exports, and vscode-i18n replaces the legacy API.



## [66.24.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.24.1...66.24.2) (2026-12-09)


### Bug Fixes

* write compute External Client App files only when the app is in a computeApps folder ([537805b](https://github.com/forcedotcom/salesforcedx-templates/commit/537805ba0c55991b511f6b57fa950236322cad01))



## [66.24.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.24.0...66.24.1) (2026-12-09)


### Bug Fixes

* **deps:** bump tar from 7.5.24 to 8.0.2 ([af148ce](https://github.com/forcedotcom/salesforcedx-templates/commit/af148ce51fdc02eb61414959805d4f5b86955096))



# [66.24.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.10...66.24.0) (2026-12-08)


### Features

* add a standalone compute app generator for existing projects @W-25147385@ ([e850809](https://github.com/forcedotcom/salesforcedx-templates/commit/e8508099ab49dff45b17f40e193685bd0b2d9a41))



## [66.23.10](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.9...66.23.10) (2026-12-08)


### Bug Fixes

* **deps:** bump tmp and @heroku/applink ([81d9b72](https://github.com/forcedotcom/salesforcedx-templates/commit/81d9b7282662a3d4b0c633a3772d57c65473567e))



## [66.23.9](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.8...66.23.9) (2026-12-08)


### Bug Fixes

* **deps-dev:** bump ws in /src/templates/project/compute/node ([e88c7fd](https://github.com/forcedotcom/salesforcedx-templates/commit/e88c7fd48b47d3e1f74d48748914f2d9e712c8fb))



## [66.23.8](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.7...66.23.8) (2026-12-08)


### Bug Fixes

* **deps:** bump find-my-way in /src/templates/project/compute/node ([124ae95](https://github.com/forcedotcom/salesforcedx-templates/commit/124ae952851aa626fe6a472d415e975c3d8b7b18))



## [66.23.7](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.6...66.23.7) (2026-12-08)


### Bug Fixes

* **deps:** bump lodash in /src/templates/project/compute/node ([2d9d501](https://github.com/forcedotcom/salesforcedx-templates/commit/2d9d5011afd7f5d9127f7d54108e6a397639c2d6))



## [66.23.6](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.5...66.23.6) (2026-12-08)


### Bug Fixes

* **deps:** bump jws in /src/templates/project/compute/node ([53987fd](https://github.com/forcedotcom/salesforcedx-templates/commit/53987fd4d3e12172074df2cb5c9bebd211a44baa))



## [66.23.5](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.4...66.23.5) (2026-12-08)


### Bug Fixes

* **deps:** bump @isaacs/brace-expansion ([0fca20d](https://github.com/forcedotcom/salesforcedx-templates/commit/0fca20d96fcbfeb7714e4eecfc70a8534e89f1b7))



## [66.23.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.3...66.23.4) (2026-12-08)


### Bug Fixes

* **deps:** bump form-data in /src/templates/project/compute/node ([8994dc3](https://github.com/forcedotcom/salesforcedx-templates/commit/8994dc353d21e9bb29f6af6143d61ca0de7ec212))



## [66.23.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.2...66.23.3) (2026-12-08)


### Bug Fixes

* **deps:** bump tar from 7.5.23 to 7.5.24 ([28bdd61](https://github.com/forcedotcom/salesforcedx-templates/commit/28bdd610f4c6b7941dfec0285bc7607a8affc034))



## [66.23.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.23.1...66.23.2) (2026-12-08)


### Bug Fixes

* **deps-dev:** bump prettier in /src/templates/project ([bed1008](https://github.com/forcedotcom/salesforcedx-templates/commit/bed1008a59e848ece57605328d5a4bd172c39934))



## [66.23.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.22.0...66.23.1) (2026-12-07)



# [66.22.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.21.5...66.22.0) (2026-12-04)


### Bug Fixes

* let the compute node starter pass npm test without full coverage @W-24366431@ ([bd51bb2](https://github.com/forcedotcom/salesforcedx-templates/commit/bd51bb20d30073b20900a755748a8124795544d9))
* use the root .forceignore and drop reference-app branding @W-24366431@ ([c0d8b70](https://github.com/forcedotcom/salesforcedx-templates/commit/c0d8b70deaa970d16ca25a4215ae04f6da8e8839))


### Features

* add compute project template (node, python) @W-24366431@ ([458259a](https://github.com/forcedotcom/salesforcedx-templates/commit/458259a090f3f8849b142e5c6679e239b8f27e95))
* generate the files the compute skill expects for compute apps @W-24366431@ ([128f280](https://github.com/forcedotcom/salesforcedx-templates/commit/128f280db6439f77c44b41bef8c40222ff78a07c))



## [66.21.5](https://github.com/forcedotcom/salesforcedx-templates/compare/66.21.4...66.21.5) (2026-12-01)


### Bug Fixes

* **deps-dev:** bump eslint in /src/templates/project ([c840b3d](https://github.com/forcedotcom/salesforcedx-templates/commit/c840b3dbb341907817d8bdecc690cc175bf83d28))



## [66.21.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.21.3...66.21.4) (2026-11-30)


### Bug Fixes

* **deps:** update template package.json dependencies ([#980](https://github.com/forcedotcom/salesforcedx-templates/issues/980)) ([a7615da](https://github.com/forcedotcom/salesforcedx-templates/commit/a7615da3de388d0e472edc53633e29d4d232d2e5))



## [66.21.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.21.2...66.21.3) (2026-11-25)


### Bug Fixes

* **deps:** bump generated-template UI bundle dependencies to 13.2.1 - W-25028040 ([#978](https://github.com/forcedotcom/salesforcedx-templates/issues/978)) ([2a45d1c](https://github.com/forcedotcom/salesforcedx-templates/commit/2a45d1cc3b6144686e5b6a9801c0c24cf64c3945))



## [66.21.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.21.1...66.21.2) (2026-11-24)


### Bug Fixes

* **deps:** bump glob from 10.4.5 to 10.5.0 ([#974](https://github.com/forcedotcom/salesforcedx-templates/issues/974)) ([f56e5f9](https://github.com/forcedotcom/salesforcedx-templates/commit/f56e5f98043749f150d5ad45077b1643155a2994))



## [66.21.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.21.0...66.21.1) (2026-11-22)


### Bug Fixes

* **deps:** bump @salesforce/kit from 4.0.9 to 4.0.10 ([5ebb5d0](https://github.com/forcedotcom/salesforcedx-templates/commit/5ebb5d089ddc58116518144d1b25efb59cbf7ee9))



# [66.21.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.20.4...66.21.0) (2026-11-20)


### Features

* add vueexternalapp project template - W-24953179 ([#965](https://github.com/forcedotcom/salesforcedx-templates/issues/965)) ([5523eee](https://github.com/forcedotcom/salesforcedx-templates/commit/5523eee697db8a7be96d75d2a6d0280b2b25a21d))



## [66.20.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.20.3...66.20.4) (2026-11-16)


### Bug Fixes

* **deps:** bump tar from 7.5.22 to 7.5.23 ([97b7a05](https://github.com/forcedotcom/salesforcedx-templates/commit/97b7a05496c44571c11650062f52796b5c6b6651))



## [66.20.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.20.2...66.20.3) (2026-11-15)


### Bug Fixes

* **deps:** bump picomatch from 2.3.1 to 2.3.2 ([aadc8b9](https://github.com/forcedotcom/salesforcedx-templates/commit/aadc8b99471805f38506cd7228a95c6552d81269))



## [66.20.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.20.1...66.20.2) (2026-11-15)


### Bug Fixes

* **deps:** bump js-yaml from 3.14.1 to 3.15.2 ([3338f1b](https://github.com/forcedotcom/salesforcedx-templates/commit/3338f1baf360efc29a23ccb54490a4d9962cac95))



## [66.20.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.20.0...66.20.1) (2026-11-10)


### Bug Fixes

* **deps:** bump tslib from 2.8.1 to 2.9.1 ([ea492bc](https://github.com/forcedotcom/salesforcedx-templates/commit/ea492bcf166e23c9e0a9cf32adb3cb535f4beb3e))



# [66.20.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.19.1...66.20.0) (2026-11-09)


### Features

* **lightning-out:** CLWR site and access options - W-24812373 ([#955](https://github.com/forcedotcom/salesforcedx-templates/issues/955)) ([1d292ec](https://github.com/forcedotcom/salesforcedx-templates/commit/1d292ecad12f0d41b8427f211a9ff3e866fda584))



## [66.19.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.19.0...66.19.1) (2026-11-08)


### Bug Fixes

* **deps:** bump @salesforce/kit from 4.0.1 to 4.0.9 ([4ba1da5](https://github.com/forcedotcom/salesforcedx-templates/commit/4ba1da59dde6d9bce9d3659620b0a0ae3d533603))



# [66.19.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.18.0...66.19.0) (2026-11-02)


### Features

* export the list of project templates so salesforcedx-vscode can grab it dynamically ([#947](https://github.com/forcedotcom/salesforcedx-templates/issues/947)) ([5f0f4c3](https://github.com/forcedotcom/salesforcedx-templates/commit/5f0f4c33cc7f47ac3736e5ec9e939fdbfccc5bc1))



# [66.18.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.17.5...66.18.0) (2026-11-02)


### Features

* add vueinternalapp project template @W-24573583@ ([#939](https://github.com/forcedotcom/salesforcedx-templates/issues/939)) ([06ac656](https://github.com/forcedotcom/salesforcedx-templates/commit/06ac6563e4b831cc62d83c3badbd206a306b6a30))



## [66.17.5](https://github.com/forcedotcom/salesforcedx-templates/compare/66.17.4...66.17.5) (2026-10-31)


### Bug Fixes

* **deps:** bump brace-expansion from 1.1.11 to 1.1.21 ([f186d50](https://github.com/forcedotcom/salesforcedx-templates/commit/f186d502ea518596a5473a571977f85cb4e363c8))



## [66.17.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.17.3...66.17.4) (2026-10-25)


### Bug Fixes

* **deps:** bump @salesforce/kit from 4.0.0 to 4.0.1 ([bf0f8ef](https://github.com/forcedotcom/salesforcedx-templates/commit/bf0f8efd529922e1604dff0f7aa46f0f34c6bf67))



## [66.17.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.17.2...66.17.3) (2026-10-24)


### Bug Fixes

* **deps:** bump markdown-it from 14.3.1 to 14.3.3 ([ce962e3](https://github.com/forcedotcom/salesforcedx-templates/commit/ce962e3660fd3a47badff2b4d2a77325d02a9cf6))



## [66.17.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.17.1...66.17.2) (2026-10-13)


### Bug Fixes

* **deps:** bump browserslist from 4.25.1 to 4.29.3 ([521983f](https://github.com/forcedotcom/salesforcedx-templates/commit/521983f7f5b31ffdbcce4da2d06386ce2bc3afec))



## [66.17.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.17.0...66.17.1) (2026-10-13)


### Bug Fixes

* **deps:** bump source-map-js from 1.2.1 to 1.2.2 ([f7e0956](https://github.com/forcedotcom/salesforcedx-templates/commit/f7e09565a08c6957dce6683366bab78488c1101c))



# [66.17.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.16.4...66.17.0) (2026-10-13)


### Features

* **uibundle:** add base vue app generator - W-24368621 ([#923](https://github.com/forcedotcom/salesforcedx-templates/issues/923)) ([1a66ba4](https://github.com/forcedotcom/salesforcedx-templates/commit/1a66ba46c957f50368eb9e20d6685f69d02b80e2))



## [66.16.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.16.3...66.16.4) (2026-10-07)



## [66.16.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.16.2...66.16.3) (2026-10-02)


### Bug Fixes

* **apex, lwc, aura, visualforce:** add proper validation for checking that templates exist before trying to run create using them - W-23688854, W-23950041, W-23950565, W-23950591 ([#919](https://github.com/forcedotcom/salesforcedx-templates/issues/919)) ([1b72c9d](https://github.com/forcedotcom/salesforcedx-templates/commit/1b72c9d5fefee0788c7eafd6049cdaf23d80535c))



## [66.16.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.16.1...66.16.2) (2026-10-01)


### Bug Fixes

* add repository.url in package.json so publishing can pass ([#918](https://github.com/forcedotcom/salesforcedx-templates/issues/918)) ([b8476c6](https://github.com/forcedotcom/salesforcedx-templates/commit/b8476c6f5aa53e01b29a964a7c83212da74bdc50))



## [66.16.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.16.0...66.16.1) (2026-10-01)


### Bug Fixes

* **ci:** restore release secrets ([#917](https://github.com/forcedotcom/salesforcedx-templates/issues/917)) ([55a1081](https://github.com/forcedotcom/salesforcedx-templates/commit/55a10816b23cacaa8446d8294b2fc52ff0575772))



# [66.16.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.15.0...66.16.0) (2026-09-11)


### Features

* **lightning-out:** add Lightning Out 2.0 template generator @W-24035484@ ([#880](https://github.com/forcedotcom/salesforcedx-templates/issues/880)) ([8999a09](https://github.com/forcedotcom/salesforcedx-templates/commit/8999a092fdba13ba31bc76736d375d88d43ab0e7))



# [66.15.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.14.0...66.15.0) (2026-09-09)


### Features

* rename ui-embedding shellTitle option to title and render title attribute ([#912](https://github.com/forcedotcom/salesforcedx-templates/issues/912)) ([b637510](https://github.com/forcedotcom/salesforcedx-templates/commit/b6375106c93bfe84297c8f63bd31e3f1d15440a6))



# [66.14.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.9...66.14.0) (2026-09-03)


### Features

* bump Angular template packages to ^12.4.4 @W-23981976@ ([#906](https://github.com/forcedotcom/salesforcedx-templates/issues/906)) ([9329873](https://github.com/forcedotcom/salesforcedx-templates/commit/9329873aa350c8a6b2eb7ededd019c62d163b464))



## [66.13.9](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.8...66.13.9) (2026-08-20)


### Bug Fixes

* **deps:** bump base-react-app and base-web-app to 11.64.0 @W-23820117@ ([#895](https://github.com/forcedotcom/salesforcedx-templates/issues/895)) ([a375cca](https://github.com/forcedotcom/salesforcedx-templates/commit/a375cca3f932fbc96c94608f1b3c235ead28d1fb))



## [66.13.8](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.7...66.13.8) (2026-08-17)



## [66.13.7](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.6...66.13.7) (2026-08-14)



## [66.13.6](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.5...66.13.6) (2026-08-11)



## [66.13.5](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.4...66.13.5) (2026-07-31)


### Bug Fixes

* validate custom templates for dangerous code execution patterns @W-23595931@ ([#875](https://github.com/forcedotcom/salesforcedx-templates/issues/875)) ([5bb45d1](https://github.com/forcedotcom/salesforcedx-templates/commit/5bb45d19ebdcf1efe2f16db7bdf4825805bd8715))



## [66.13.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.3...66.13.4) (2026-07-29)


### Bug Fixes

* require Node >=22.0.0, drop EOL Node versions @W-23480655@ ([28206eb](https://github.com/forcedotcom/salesforcedx-templates/commit/28206eb0f5396ca73b223b6fddcba901f3b08d4f))



## [66.13.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.2...66.13.3) (2026-07-26)


### Bug Fixes

* **deps:** bump tar from 7.5.21 to 7.5.22 ([3afd45a](https://github.com/forcedotcom/salesforcedx-templates/commit/3afd45a0c8b5bed8bbc56bc3299d9bc78d42a6ac))



## [66.13.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.1...66.13.2) (2026-07-25)


### Bug Fixes

* **deps:** bump tar from 7.5.20 to 7.5.21 ([d55458b](https://github.com/forcedotcom/salesforcedx-templates/commit/d55458b9b0e8ca49dfe58ef8ef98cce61d0e334b))



## [66.13.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.13.0...66.13.1) (2026-07-25)


### Bug Fixes

* **deps:** bump linkify-it from 5.0.1 to 5.0.2 ([4d2af24](https://github.com/forcedotcom/salesforcedx-templates/commit/4d2af24d4c4a2d6bdb311f0662bec419fa8b2dc5))



# [66.13.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.12.0...66.13.0) (2026-07-21)


### Features

* rename lightning embedding template to UI embedding ([#868](https://github.com/forcedotcom/salesforcedx-templates/issues/868)) ([b8f41d7](https://github.com/forcedotcom/salesforcedx-templates/commit/b8f41d72addc2a86dec2fd072b947caac7051c5a))



# [66.12.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.11.1...66.12.0) (2026-07-21)


### Features

* @W-23301693: add Angular project template support to generators ([#864](https://github.com/forcedotcom/salesforcedx-templates/issues/864)) ([8f233f5](https://github.com/forcedotcom/salesforcedx-templates/commit/8f233f5e4f586abc0c37787962b3576261bb38d3))



## [66.11.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.11.0...66.11.1) (2026-07-19)


### Bug Fixes

* **deps:** bump tar from 7.5.19 to 7.5.20 ([dfe8323](https://github.com/forcedotcom/salesforcedx-templates/commit/dfe83235799d58fdd713cfcde37ef8603b7e98c3))



# [66.11.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.10.4...66.11.0) (2026-07-09)


### Features

* add apex templates for common apex class types - W-23219494 ([#860](https://github.com/forcedotcom/salesforcedx-templates/issues/860)) ([24e9cfa](https://github.com/forcedotcom/salesforcedx-templates/commit/24e9cfa9fbce26c7a09fe4dcff6562f6a578345b))



## [66.10.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.10.3...66.10.4) (2026-06-30)



## [66.10.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.10.2...66.10.3) (2026-06-28)


### Bug Fixes

* **deps:** bump tar from 7.5.16 to 7.5.19 ([a56a7e4](https://github.com/forcedotcom/salesforcedx-templates/commit/a56a7e4fef88391ff9fdd917eb471b0d8eb12681))



## [66.10.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.10.1...66.10.2) (2026-06-17)


### Bug Fixes

* **deps:** bump @babel/core from 7.28.0 to 7.29.7 ([97e2d6a](https://github.com/forcedotcom/salesforcedx-templates/commit/97e2d6ab03e6ebd8f2308b1a7ac2ff86645f4321))



## [66.10.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.10.0...66.10.1) (2026-06-17)


### Bug Fixes

* **deps:** bump markdown-it from 14.1.0 to 14.2.0 ([349b72e](https://github.com/forcedotcom/salesforcedx-templates/commit/349b72ea601389f8e7ad6417450f4d113e822a34))



# [66.10.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.9.3...66.10.0) (2026-06-11)


### Features

* update default API version to 67.0 - W-22858527 ([#837](https://github.com/forcedotcom/salesforcedx-templates/issues/837)) ([3a5bd16](https://github.com/forcedotcom/salesforcedx-templates/commit/3a5bd16b45f68160e1ca69260e8bc7ceb9a83691))



## [66.9.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.9.2...66.9.3) (2026-06-09)



## [66.9.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.9.1...66.9.2) (2026-06-07)


### Bug Fixes

* **deps:** bump tar from 7.5.15 to 7.5.16 ([30d4f8d](https://github.com/forcedotcom/salesforcedx-templates/commit/30d4f8d4c04fb46cf23ac6b0c0a2c197d3c98d66))



## [66.9.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.9.0...66.9.1) (2026-06-01)


### Bug Fixes

* **deps:** bump uibundle sample app and template versions ([#831](https://github.com/forcedotcom/salesforcedx-templates/issues/831)) ([fc9f37f](https://github.com/forcedotcom/salesforcedx-templates/commit/fc9f37f3173772e313f701f47e3e021337e339b0))



# [66.9.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.8.0...66.9.0) (2026-05-29)


### Features

* bump @salesforce/ui-bundle-template packages to ^9.16.0 [@W-22568671] ([#825](https://github.com/forcedotcom/salesforcedx-templates/issues/825)) ([a085a51](https://github.com/forcedotcom/salesforcedx-templates/commit/a085a51ba0a6d94118eea946d51f21d5321c8512))



# [66.8.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.13...66.8.0) (2026-05-29)


### Features

* add lightning embedding template generator ([#821](https://github.com/forcedotcom/salesforcedx-templates/issues/821)) ([92374ba](https://github.com/forcedotcom/salesforcedx-templates/commit/92374baf38f8d27782cbe4a947a5ae93e637b026)), closes [plugin-templates#943](https://github.com/plugin-templates/issues/943)



## [66.7.13](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.12...66.7.13) (2026-05-10)


### Bug Fixes

* **deps:** bump tar from 7.5.13 to 7.5.15 ([63d60af](https://github.com/forcedotcom/salesforcedx-templates/commit/63d60afe5cafaa1d8c1826df9491ffa8636d9833))



## [66.7.12](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.11...66.7.12) (2026-04-22)



## [66.7.11](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.10...66.7.11) (2026-04-16)


### Bug Fixes

* use prefix when referencing prompt template input vars @W-22012138 ([#801](https://github.com/forcedotcom/salesforcedx-templates/issues/801)) ([87a9706](https://github.com/forcedotcom/salesforcedx-templates/commit/87a9706abdb775f129e960b2bd5ee86576582c10))



## [66.7.10](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.9...66.7.10) (2026-04-08)


### Bug Fixes

* adding gitignore on template generation for ui bundles @W-21940169@ ([#795](https://github.com/forcedotcom/salesforcedx-templates/issues/795)) ([cf6d39e](https://github.com/forcedotcom/salesforcedx-templates/commit/cf6d39ed9166732200b8a84da27679afe961389f))



## [66.7.9](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.8...66.7.9) (2026-04-07)


### Bug Fixes

* generate package-lock.json for uibundle templates and bump ui-bundle deps to 1.120.6 ([#794](https://github.com/forcedotcom/salesforcedx-templates/issues/794)) ([49ae356](https://github.com/forcedotcom/salesforcedx-templates/commit/49ae3569314b752b066290f2553427d3aa7fdfca))



## [66.7.8](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.7...66.7.8) (2026-04-01)


### Bug Fixes

* bump ui-bundles to 1.120.2 ([#787](https://github.com/forcedotcom/salesforcedx-templates/issues/787)) ([5bf03c0](https://github.com/forcedotcom/salesforcedx-templates/commit/5bf03c045fc9994a82a246386be51541f483d165))



## [66.7.7](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.6...66.7.7) (2026-03-31)


### Bug Fixes

* updating ui bundles to the latest @W-21814993@ ([#786](https://github.com/forcedotcom/salesforcedx-templates/issues/786)) ([82a57ad](https://github.com/forcedotcom/salesforcedx-templates/commit/82a57ad33bc14e5335f397e284c57d2d04454233))



## [66.7.6](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.5...66.7.6) (2026-03-31)


### Bug Fixes

* **deps:** bump tar from 7.5.12 to 7.5.13 ([27df9a1](https://github.com/forcedotcom/salesforcedx-templates/commit/27df9a17424d9be62a22c47bc04f7b22b20dcc68))



## [66.7.5](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.4...66.7.5) (2026-03-31)


### Bug Fixes

* **deps:** bump @salesforce/kit from 3.2.4 to 3.2.6 ([8200e35](https://github.com/forcedotcom/salesforcedx-templates/commit/8200e35c208332468585b8fec05ddbbd3b48739f))



## [66.7.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.3...66.7.4) (2026-03-30)



## [66.7.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.2...66.7.3) (2026-03-30)



## [66.7.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.1...66.7.2) (2026-03-30)


### Bug Fixes

* prevent double-replacement in reactinternalapp/reactexternalapp template generation ([161bd68](https://github.com/forcedotcom/salesforcedx-templates/commit/161bd68c1364e494e941d80c5a2f9c9df337c528))



## [66.7.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.7.0...66.7.1) (2026-03-30)


### Bug Fixes

* update default template names to match template keys ([#782](https://github.com/forcedotcom/salesforcedx-templates/issues/782)) ([179adfd](https://github.com/forcedotcom/salesforcedx-templates/commit/179adfd12be90ca2d3e244f035704654a56b5949))



# [66.7.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.6.2...66.7.0) (2026-03-30)


### Features

* rename webapplications output dir to uiBundles @W-21674925@ ([#772](https://github.com/forcedotcom/salesforcedx-templates/issues/772)) ([0b0418e](https://github.com/forcedotcom/salesforcedx-templates/commit/0b0418e64e18d3bb948a66759edcfa2c04c82bbc))



## [66.6.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.6.1...66.6.2) (2026-03-26)



## [66.6.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.6.0...66.6.1) (2026-03-26)


### Bug Fixes

* enforce lowercase urlName in generated cms site content ([#770](https://github.com/forcedotcom/salesforcedx-templates/issues/770)) ([74bbe6e](https://github.com/forcedotcom/salesforcedx-templates/commit/74bbe6e09b237e55bf89d54ba234a7517b9a48aa))



# [66.6.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.5.6...66.6.0) (2026-03-25)


### Features

* rename react web app templates ([#768](https://github.com/forcedotcom/salesforcedx-templates/issues/768)) ([eee2d2e](https://github.com/forcedotcom/salesforcedx-templates/commit/eee2d2eacbe5967d3cf2cf08dee34fd34465b33b))



## [66.5.6](https://github.com/forcedotcom/salesforcedx-templates/compare/66.5.5...66.5.6) (2026-03-23)



## [66.5.5](https://github.com/forcedotcom/salesforcedx-templates/compare/66.5.4...66.5.5) (2026-03-22)


### Bug Fixes

* **deps:** bump tar from 7.5.11 to 7.5.12 ([73a159b](https://github.com/forcedotcom/salesforcedx-templates/commit/73a159bc3aaa2ec609b8ec8e1f8b9d06bb47f3fc))



## [66.5.4](https://github.com/forcedotcom/salesforcedx-templates/compare/66.5.3...66.5.4) (2026-03-20)


### Bug Fixes

* add info about scratch orgs to README ([#759](https://github.com/forcedotcom/salesforcedx-templates/issues/759)) ([1df7c2e](https://github.com/forcedotcom/salesforcedx-templates/commit/1df7c2eede51a23b3d61c57710c9442e3252715e))



## [66.5.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.5.2...66.5.3) (2026-03-20)



## [66.5.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.5.1...66.5.2) (2026-03-20)


### Bug Fixes

* **flexipage templates:** remove org-dependent identifiers from templates ([66c7c43](https://github.com/forcedotcom/salesforcedx-templates/commit/66c7c438e3e232f80e924f779538c3cf3fcc52f5))



## [66.5.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.5.0...66.5.1) (2026-03-20)


### Bug Fixes

* **deps:** bump flatted from 3.2.6 to 3.4.2 ([407e01c](https://github.com/forcedotcom/salesforcedx-templates/commit/407e01c3b5cca44ffad5198cee414d98f1f06b28))



# [66.5.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.4.2...66.5.0) (2026-03-19)


### Features

* add an agent project template @W-21522177 ([#753](https://github.com/forcedotcom/salesforcedx-templates/issues/753)) ([c0511bd](https://github.com/forcedotcom/salesforcedx-templates/commit/c0511bd5f0c380ee6e094ba74fdbba09db27adfa))



## [66.4.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.4.1...66.4.2) (2026-03-17)



## [66.4.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.4.0...66.4.1) (2026-03-11)


### Bug Fixes

* **templates:** pass templatesRootPath to LWC validation W-21481349 ([#746](https://github.com/forcedotcom/salesforcedx-templates/issues/746)) ([30066e9](https://github.com/forcedotcom/salesforcedx-templates/commit/30066e96a6f4320db0863481543276c927acec5e))



# [66.4.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.3.3...66.4.0) (2026-03-10)


### Features

* shorten project template paths for Windows (pack:verify) ([0d39394](https://github.com/forcedotcom/salesforcedx-templates/commit/0d39394bc61bb8c7e71b07d3592e932c2cb0b32b))
* shorten template paths for Windows (pack:verify), align with CLI limit 157 ([10281f3](https://github.com/forcedotcom/salesforcedx-templates/commit/10281f3ec8530e4b1307b22a5ce0bd501e9b2015))



## [66.3.3](https://github.com/forcedotcom/salesforcedx-templates/compare/66.3.2...66.3.3) (2026-03-06)


### Bug Fixes

* **deps:** bump tar from 7.5.9 to 7.5.10 ([25fc36a](https://github.com/forcedotcom/salesforcedx-templates/commit/25fc36a15a9ea1aa17f631ceec10cca8f77e8dd0))



## [66.3.2](https://github.com/forcedotcom/salesforcedx-templates/compare/66.3.1...66.3.2) (2026-03-05)


### Bug Fixes

* update webapp-template devDependencies to ^1.71.0 @W-21338760@ ([#736](https://github.com/forcedotcom/salesforcedx-templates/issues/736)) ([47bce33](https://github.com/forcedotcom/salesforcedx-templates/commit/47bce33a81cc7dae60d897c32a3061f9d0497caf))



## [66.3.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.3.0...66.3.1) (2026-03-04)


### Bug Fixes

* **recordpage flexipage template:** remove deprecated chatter component and tab from template ([#735](https://github.com/forcedotcom/salesforcedx-templates/issues/735)) ([e769f8b](https://github.com/forcedotcom/salesforcedx-templates/commit/e769f8b0879f01cd947a80d16e4aa11c81e6e2de))



# [66.3.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.2.1...66.3.0) (2026-03-03)


### Features

* accept fs and templatesRootPath options for web compatibility W-19481261 ([#734](https://github.com/forcedotcom/salesforcedx-templates/issues/734)) ([771f110](https://github.com/forcedotcom/salesforcedx-templates/commit/771f1106fd9088281c41b5a19fb9dabdec9c60a2))



## [66.2.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.2.0...66.2.1) (2026-02-26)


### Bug Fixes

* reverting projectname validation to template and updating react type names @W-20226218@ ([#733](https://github.com/forcedotcom/salesforcedx-templates/issues/733)) ([dce1330](https://github.com/forcedotcom/salesforcedx-templates/commit/dce1330e5c4d11f068377f23e2d41d6e7c82b4a9))



# [66.2.0](https://github.com/forcedotcom/salesforcedx-templates/compare/66.1.1...66.2.0) (2026-02-24)


### Features

* adding react project generation ([ebaa973](https://github.com/forcedotcom/salesforcedx-templates/commit/ebaa9731c480787d6703bc2c5eb4d5b61b1cd1c6))



## [66.1.1](https://github.com/forcedotcom/salesforcedx-templates/compare/66.1.0...66.1.1) (2026-02-22)


### Bug Fixes

* **deps:** bump tar from 7.5.8 to 7.5.9 ([63a7af1](https://github.com/forcedotcom/salesforcedx-templates/commit/63a7af17b10ed8cca94ab0f3c530a5b1d6d99e11))



# [66.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.11...66.1.0) (2026-02-20)


### Features

* update the api version to v66 ([#727](https://github.com/forcedotcom/salesforcedx-templates/issues/727)) ([34f2758](https://github.com/forcedotcom/salesforcedx-templates/commit/34f27583db6130a9f7a4bab40f4f58410cf21c1d))



## [65.5.11](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.10...65.5.11) (2026-02-20)


### Bug Fixes

* updating webapp dependency to the latest @W-20226218@ ([#725](https://github.com/forcedotcom/salesforcedx-templates/issues/725)) ([d2abffe](https://github.com/forcedotcom/salesforcedx-templates/commit/d2abffed19286f93ecd0b44c61972cae49d095f8))



## [65.5.10](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.9...65.5.10) (2026-02-20)


### Bug Fixes

* **deps:** bump tar from 7.5.7 to 7.5.8 ([ccf877e](https://github.com/forcedotcom/salesforcedx-templates/commit/ccf877ea5969530433fe5b698bd8be7beb6073ee))



## [65.5.9](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.8...65.5.9) (2026-02-13)


### Bug Fixes

* exclude webapplications templates from TypeScript compilation ([eda0c11](https://github.com/forcedotcom/salesforcedx-templates/commit/eda0c11e83cec738c84c81d7b05aa09b8a666e1c))
* use endsWith logic to validate webapplications folder ([c719628](https://github.com/forcedotcom/salesforcedx-templates/commit/c719628bb6c905bc11554c784340e812830770a0))



## [65.5.8](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.7...65.5.8) (2026-02-11)


### Bug Fixes

* moving web app deps to dev dep ([139166f](https://github.com/forcedotcom/salesforcedx-templates/commit/139166fe02ca08f20176411a46917fbd578faf1c))



## [65.5.7](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.6...65.5.7) (2026-02-10)


### Bug Fixes

* **deps:** bump tar from 7.5.6 to 7.5.7 ([aab33b1](https://github.com/forcedotcom/salesforcedx-templates/commit/aab33b1127f93816770067cb45493bed92f783f3))



## [65.5.6](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.5...65.5.6) (2026-02-10)


### Bug Fixes

* **deps:** bump @salesforce/webapp-template-base-react-app-experimental ([73758ff](https://github.com/forcedotcom/salesforcedx-templates/commit/73758ff925e4871a1c76c29419cd74dc7a09937b))



## [65.5.5](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.4...65.5.5) (2026-02-10)


### Bug Fixes

* **deps:** bump @salesforce/webapp-template-base-web-app-experimental ([35fdb6f](https://github.com/forcedotcom/salesforcedx-templates/commit/35fdb6fec6c6040fd51fcbec2572cd2961f6c34b))



## [65.5.4](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.3...65.5.4) (2026-02-09)


### Bug Fixes

* try path reset ([f372d39](https://github.com/forcedotcom/salesforcedx-templates/commit/f372d39b7f663fc24038ff820051ca1745fb8cb4))



## [65.5.3](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.2...65.5.3) (2026-02-09)


### Bug Fixes

* template root letter casing ([2677d65](https://github.com/forcedotcom/salesforcedx-templates/commit/2677d65debe1dec2e2dfc0238376114a4935a2c7))



## [65.5.2](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.1...65.5.2) (2026-02-05)


### Bug Fixes

* cleaning up webapplication name ([40f4946](https://github.com/forcedotcom/salesforcedx-templates/commit/40f4946d732043728ddb0745e7be03abbae4e979))
* fixing lockfile ([7e27690](https://github.com/forcedotcom/salesforcedx-templates/commit/7e27690966201ae01b6dfd6d5c6f718d60b16048))
* replacing web npm package with the latest ([58d1f2a](https://github.com/forcedotcom/salesforcedx-templates/commit/58d1f2ae97bd1604f7c639d9834b4dee87adcf99))



## [65.5.1](https://github.com/forcedotcom/salesforcedx-templates/compare/65.5.0...65.5.1) (2026-02-05)



# [65.5.0](https://github.com/forcedotcom/salesforcedx-templates/compare/65.4.4...65.5.0) (2026-01-30)


### Features

* add FlexiPage generator for RecordPage, AppPage, and HomePage templates W-21017394  ([#710](https://github.com/forcedotcom/salesforcedx-templates/issues/710)) ([ec45e10](https://github.com/forcedotcom/salesforcedx-templates/commit/ec45e10aef1595e3dfca32d56a3f9181dbd87c80))



## [65.4.4](https://github.com/forcedotcom/salesforcedx-templates/compare/65.4.3...65.4.4) (2026-01-25)


### Bug Fixes

* **deps:** bump tar from 7.5.4 to 7.5.6 ([3f5bdfb](https://github.com/forcedotcom/salesforcedx-templates/commit/3f5bdfb941a1a0c7b8a768e3b126291c2ed31a21))



## [65.4.3](https://github.com/forcedotcom/salesforcedx-templates/compare/65.4.2...65.4.3) (2026-01-22)


### Bug Fixes

* **deps:** bump tar from 7.5.3 to 7.5.4 ([3c3be98](https://github.com/forcedotcom/salesforcedx-templates/commit/3c3be983dbd2c4a2f676e524a01fd00e92eb9fba))



## [65.4.2](https://github.com/forcedotcom/salesforcedx-templates/compare/65.4.1...65.4.2) (2026-01-18)


### Bug Fixes

* **deps:** bump tar from 7.5.2 to 7.5.3 ([cd2591a](https://github.com/forcedotcom/salesforcedx-templates/commit/cd2591a2409b1db3cfed36669325316a934ea973))



## [65.4.1](https://github.com/forcedotcom/salesforcedx-templates/compare/65.4.0...65.4.1) (2025-12-12)



# [65.4.0](https://github.com/forcedotcom/salesforcedx-templates/compare/65.3.0...65.4.0) (2025-12-11)


### Features

* standardize template folder names to lowercase ([#701](https://github.com/forcedotcom/salesforcedx-templates/issues/701)) ([823d45c](https://github.com/forcedotcom/salesforcedx-templates/commit/823d45cd5deab87662b2f7b85707c20a69bf716e))



# [65.3.0](https://github.com/forcedotcom/salesforcedx-templates/compare/65.2.0...65.3.0) (2025-12-11)


### Features

* add reactBasic template for web applications ([#700](https://github.com/forcedotcom/salesforcedx-templates/issues/700)) ([f3676af](https://github.com/forcedotcom/salesforcedx-templates/commit/f3676af750272c274df944359fc1beea72b100bc))



# [65.2.0](https://github.com/forcedotcom/salesforcedx-templates/compare/65.1.3...65.2.0) (2025-12-10)


### Features

* add web application template ([#699](https://github.com/forcedotcom/salesforcedx-templates/issues/699)) ([0761ace](https://github.com/forcedotcom/salesforcedx-templates/commit/0761ace8c02ddf87dd71869da3cf2ef6474c37f4))



## [65.1.3](https://github.com/forcedotcom/salesforcedx-templates/compare/65.1.2...65.1.3) (2025-12-02)


### Bug Fixes

* **deps:** bump mdast-util-to-hast from 13.2.0 to 13.2.1 ([444df14](https://github.com/forcedotcom/salesforcedx-templates/commit/444df14d52c83280c87a8715a902d9b572939d18))



## [65.1.2](https://github.com/forcedotcom/salesforcedx-templates/compare/65.1.1...65.1.2) (2025-11-23)


### Bug Fixes

* **deps:** bump mime-types and @types/mime-types ([7f78bd8](https://github.com/forcedotcom/salesforcedx-templates/commit/7f78bd8d75bee904d049e1a892feaa592605bcbd))



## [65.1.1](https://github.com/forcedotcom/salesforcedx-templates/compare/65.1.0...65.1.1) (2025-10-31)


### Bug Fixes

* **deps:** bump tar from 7.5.1 to 7.5.2 ([be37115](https://github.com/forcedotcom/salesforcedx-templates/commit/be371156541f64608221686647ce73b00431cbe8))



# [65.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/64.3.2...65.1.0) (2025-10-03)


### Features

* update the api version to v65 ([2b32339](https://github.com/forcedotcom/salesforcedx-templates/commit/2b32339121853e1164617f7102cddfde0be4acf2))



## [64.3.2](https://github.com/forcedotcom/salesforcedx-templates/compare/64.3.1...64.3.2) (2025-09-28)


### Bug Fixes

* **deps:** bump tar from 7.4.3 to 7.5.1 ([fec165a](https://github.com/forcedotcom/salesforcedx-templates/commit/fec165a7e0feb9330859938f163c0456f96770e9))



## [64.3.1](https://github.com/forcedotcom/salesforcedx-templates/compare/64.3.0...64.3.1) (2025-09-07)


### Bug Fixes

* **deps:** bump @salesforce/kit from 3.2.3 to 3.2.4 ([5011e8a](https://github.com/forcedotcom/salesforcedx-templates/commit/5011e8a3cf6ca71345161f1eb3863854dacf99cb))



# [64.3.0](https://github.com/forcedotcom/salesforcedx-templates/compare/64.2.2...64.3.0) (2025-08-25)


### Features

* exclude .sf folder from search ([#681](https://github.com/forcedotcom/salesforcedx-templates/issues/681)) ([66f85fa](https://github.com/forcedotcom/salesforcedx-templates/commit/66f85fa287f42dd478df48cea0601c94bb1730ba))



## [64.2.2](https://github.com/forcedotcom/salesforcedx-templates/compare/64.2.1...64.2.2) (2025-08-05)


### Bug Fixes

* **deps:** dependabot updates that hadn't automerged ([#679](https://github.com/forcedotcom/salesforcedx-templates/issues/679)) ([797ebe1](https://github.com/forcedotcom/salesforcedx-templates/commit/797ebe161a3117802026f9a0000f73914371476b))



## [64.2.1](https://github.com/forcedotcom/salesforcedx-templates/compare/64.2.0...64.2.1) (2025-07-22)


### Bug Fixes

* **deps:** bump form-data from 2.5.1 to 2.5.5 ([061f6f4](https://github.com/forcedotcom/salesforcedx-templates/commit/061f6f4a476287e4c0ff12c7a1b880e458557788))



# [64.2.0](https://github.com/forcedotcom/salesforcedx-templates/compare/64.1.0...64.2.0) (2025-06-19)


### Features

* add ESLint 9 support to template ([#619](https://github.com/forcedotcom/salesforcedx-templates/issues/619)) ([#669](https://github.com/forcedotcom/salesforcedx-templates/issues/669)) ([19bd111](https://github.com/forcedotcom/salesforcedx-templates/commit/19bd1115d6a6c2e9f1176f63a1bb98530d42c933))



# [64.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/63.0.4...64.1.0) (2025-06-06)


### Features

* update the api version to v64 ([1cac9dc](https://github.com/forcedotcom/salesforcedx-templates/commit/1cac9dc20db03dc7f20a085d2ed74f35c3026dcc))



## [63.0.4](https://github.com/forcedotcom/salesforcedx-templates/compare/63.0.3...63.0.4) (2025-04-16)


### Bug Fixes

* update deps so they are all compatible and npm install as well as lwc tests can run ([#662](https://github.com/forcedotcom/salesforcedx-templates/issues/662)) ([2cd6513](https://github.com/forcedotcom/salesforcedx-templates/commit/2cd65132fbb375e270053500fd07abd80c8d6e75))



## [63.0.3](https://github.com/forcedotcom/salesforcedx-templates/compare/63.0.2...63.0.3) (2025-04-15)


### Bug Fixes

* fix import in lwc test ([#661](https://github.com/forcedotcom/salesforcedx-templates/issues/661)) ([bda5b9e](https://github.com/forcedotcom/salesforcedx-templates/commit/bda5b9e41684f2f06911b8f62242be6d7098f47a))



## [63.0.2](https://github.com/forcedotcom/salesforcedx-templates/compare/63.0.1...63.0.2) (2025-04-14)



## [63.0.1](https://github.com/forcedotcom/salesforcedx-templates/compare/62.0.5...63.0.1) (2025-02-06)



## [62.0.5](https://github.com/forcedotcom/salesforcedx-templates/compare/62.0.4...62.0.5) (2024-11-24)


### Bug Fixes

* **deps:** bump tslib from 2.6.2 to 2.8.1 ([641b8b0](https://github.com/forcedotcom/salesforcedx-templates/commit/641b8b0b1c8edaf23fa26ea5a53a48210946d3b0))



## [62.0.4](https://github.com/forcedotcom/salesforcedx-templates/compare/62.0.3...62.0.4) (2024-11-17)


### Bug Fixes

* **deps:** bump cross-spawn from 7.0.3 to 7.0.5 ([f11c920](https://github.com/forcedotcom/salesforcedx-templates/commit/f11c92027d01d9f2e4451617d938e8cc9546b9a9))



## [62.0.3](https://github.com/forcedotcom/salesforcedx-templates/compare/62.0.2...62.0.3) (2024-10-31)


### Bug Fixes

* revert to eslint 8 (again) ([#630](https://github.com/forcedotcom/salesforcedx-templates/issues/630)) ([55d7756](https://github.com/forcedotcom/salesforcedx-templates/commit/55d77560f9f04c1e2ea4c0b6fb591c2b2ebfa715))



## [62.0.2](https://github.com/forcedotcom/salesforcedx-templates/compare/62.0.1...62.0.2) (2024-10-18)


### Bug Fixes

* revert to eslint 8 ([#623](https://github.com/forcedotcom/salesforcedx-templates/issues/623)) ([168bca5](https://github.com/forcedotcom/salesforcedx-templates/commit/168bca54000c076af7cc8d3dcc1dd99395194468))



## [62.0.1](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.12...62.0.1) (2024-10-07)



## [61.4.12](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.11...61.4.12) (2024-10-02)


### Bug Fixes

* avoid delta between templates locally and on org ([#616](https://github.com/forcedotcom/salesforcedx-templates/issues/616)) ([31e806c](https://github.com/forcedotcom/salesforcedx-templates/commit/31e806ce07723094cff385d7a9f3ff7f3d2d3b89))



## [61.4.11](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.10...61.4.11) (2024-09-15)


### Bug Fixes

* **deps:** bump @salesforce/kit from 3.2.2 to 3.2.3 ([566255c](https://github.com/forcedotcom/salesforcedx-templates/commit/566255c69cb15392d3c086bc3f2be3e9882aca51))



## [61.4.10](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.9...61.4.10) (2024-09-01)


### Bug Fixes

* **deps:** bump @salesforce/kit from 3.1.6 to 3.2.2 ([ab2613c](https://github.com/forcedotcom/salesforcedx-templates/commit/ab2613cd057791bd246c096cef33206f6c6efbef))



## [61.4.9](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.8...61.4.9) (2024-08-28)


### Bug Fixes

* **deps:** bump tar from 6.2.0 to 6.2.1 ([ddb8df2](https://github.com/forcedotcom/salesforcedx-templates/commit/ddb8df28714d8b14de5fe79ce9d90b5365b9818e))



## [61.4.8](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.7...61.4.8) (2024-08-28)


### Bug Fixes

* **deps:** bump @babel/traverse from 7.17.3 to 7.25.4 ([956527a](https://github.com/forcedotcom/salesforcedx-templates/commit/956527a26510a6805831fbc46ca554d37a787863))



## [61.4.7](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.6...61.4.7) (2024-08-27)


### Bug Fixes

* **deps:** bump word-wrap from 1.2.3 to 1.2.5 ([9c32cf4](https://github.com/forcedotcom/salesforcedx-templates/commit/9c32cf405fb05751020eabf39047eca163d49b87))



## [61.4.6](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.5...61.4.6) (2024-08-27)


### Bug Fixes

* **deps:** bump braces from 3.0.2 to 3.0.3 ([cf40eec](https://github.com/forcedotcom/salesforcedx-templates/commit/cf40eec44ed61e0cf16c16f73361f66ec7c56c19))



## [61.4.5](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.4...61.4.5) (2024-08-27)


### Bug Fixes

* **deps:** bump micromatch from 4.0.5 to 4.0.8 ([facb7f6](https://github.com/forcedotcom/salesforcedx-templates/commit/facb7f6baf17f0b1c3d746afefed356f83542df5))



## [61.4.4](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.3...61.4.4) (2024-08-26)


### Bug Fixes

* move default api version to a constant ([#598](https://github.com/forcedotcom/salesforcedx-templates/issues/598)) ([c848819](https://github.com/forcedotcom/salesforcedx-templates/commit/c848819ff904d29d3b091dc6f24e9dd8983f0fcd))



## [61.4.3](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.2...61.4.3) (2024-08-13)



## [61.4.2](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.1...61.4.2) (2024-08-13)



## [61.4.1](https://github.com/forcedotcom/salesforcedx-templates/compare/61.4.0...61.4.1) (2024-08-06)



# [61.4.0](https://github.com/forcedotcom/salesforcedx-templates/compare/61.3.0...61.4.0) (2024-07-30)


### Features

* remove core from dependencies ([#592](https://github.com/forcedotcom/salesforcedx-templates/issues/592)) ([f4dc06d](https://github.com/forcedotcom/salesforcedx-templates/commit/f4dc06d8b9ce2f35d84c820474f3aad62020f1de))



# [61.3.0](https://github.com/forcedotcom/salesforcedx-templates/compare/61.2.1...61.3.0) (2024-07-18)


### Features

* add typescript template for lwc ([#590](https://github.com/forcedotcom/salesforcedx-templates/issues/590)) ([5dc9ae4](https://github.com/forcedotcom/salesforcedx-templates/commit/5dc9ae4c3cfab942f69e78fcd86743be51f9099c))



## [61.2.1](https://github.com/forcedotcom/salesforcedx-templates/compare/61.2.0...61.2.1) (2024-07-05)



# [61.2.0](https://github.com/forcedotcom/salesforcedx-templates/compare/61.1.0...61.2.0) (2024-06-26)


### Features

* bump @salesforce/core from v7 to v8 ([#588](https://github.com/forcedotcom/salesforcedx-templates/issues/588)) ([2d4285b](https://github.com/forcedotcom/salesforcedx-templates/commit/2d4285b09d73ab70d74a1b06c22a24a9e4e3e69c))



# [61.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/61.0.1...61.1.0) (2024-06-26)


### Features

* remove dependency on yeoman ([#587](https://github.com/forcedotcom/salesforcedx-templates/issues/587)) ([813b0db](https://github.com/forcedotcom/salesforcedx-templates/commit/813b0dbc355059ff7c21ce207df5af42ee8bf4f0))



## [61.0.1](https://github.com/forcedotcom/salesforcedx-templates/compare/60.1.6...61.0.1) (2024-06-07)


### Bug Fixes

* bump major ([7552204](https://github.com/forcedotcom/salesforcedx-templates/commit/7552204df7dafcc34bf0c0f5e0bd4246943668ab))



## [60.1.6](https://github.com/forcedotcom/salesforcedx-templates/compare/60.1.4...60.1.6) (2024-06-07)



## [60.1.4](https://github.com/forcedotcom/salesforcedx-templates/compare/60.1.3...60.1.4) (2024-06-07)



## [60.1.3](https://github.com/forcedotcom/salesforcedx-templates/compare/60.1.2...60.1.3) (2024-06-07)


### Bug Fixes

* update slack secret var bump to major version ([#586](https://github.com/forcedotcom/salesforcedx-templates/issues/586)) ([7f1e97a](https://github.com/forcedotcom/salesforcedx-templates/commit/7f1e97a00f151844ff3f71edb0b5b7c40a2491a1))



## [60.1.2](https://github.com/forcedotcom/salesforcedx-templates/compare/60.1.1...60.1.2) (2024-04-17)


### Bug Fixes

* update salesforce/core ([#581](https://github.com/forcedotcom/salesforcedx-templates/issues/581)) ([57d5072](https://github.com/forcedotcom/salesforcedx-templates/commit/57d507225dd1490c968a7f763f9a8e4e51c2af66))



## [60.1.1](https://github.com/forcedotcom/salesforcedx-templates/compare/60.1.0...60.1.1) (2024-03-29)


### Bug Fixes

* inherit the secrets for the next workflow to consume ([#579](https://github.com/forcedotcom/salesforcedx-templates/issues/579)) ([db9530e](https://github.com/forcedotcom/salesforcedx-templates/commit/db9530e432dae382a3a3560e80cfcf6e81129690))



# [60.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/60.0.1...60.1.0) (2024-01-08)


### Features

* add new empty apex unit test template ([#575](https://github.com/forcedotcom/salesforcedx-templates/issues/575)) ([75c14b6](https://github.com/forcedotcom/salesforcedx-templates/commit/75c14b69b8e44a934205f454a00a80d6b98eae7e))



## [60.0.1](https://github.com/forcedotcom/salesforcedx-templates/compare/59.0.4...60.0.1) (2024-01-08)



## [59.0.4](https://github.com/forcedotcom/salesforcedx-templates/compare/59.0.3...59.0.4) (2023-12-07)


### Bug Fixes

* bump core to 5.3.20 ([#574](https://github.com/forcedotcom/salesforcedx-templates/issues/574)) ([18e90e1](https://github.com/forcedotcom/salesforcedx-templates/commit/18e90e12d40a24f6487ae3afeaf72c3147682796))



## [59.0.3](https://github.com/forcedotcom/salesforcedx-templates/compare/59.0.2...59.0.3) (2023-12-06)


### Bug Fixes

* bump dep for @salesforce/sfdx-lwc-jest to 3.1.0 ([#573](https://github.com/forcedotcom/salesforcedx-templates/issues/573)) ([1c2fda2](https://github.com/forcedotcom/salesforcedx-templates/commit/1c2fda245d22ad768f300a89414754a796a9d9f2))



## [59.0.2](https://github.com/forcedotcom/salesforcedx-templates/compare/59.0.1...59.0.2) (2023-11-15)


### Bug Fixes

* upgrade min node engine to 18 ([#570](https://github.com/forcedotcom/salesforcedx-templates/issues/570)) ([6c4a8c2](https://github.com/forcedotcom/salesforcedx-templates/commit/6c4a8c200375af3e8bff6e7372ea9270ef3cb165))



## [59.0.1](https://github.com/forcedotcom/salesforcedx-templates/compare/58.0.2...59.0.1) (2023-08-08)


### Bug Fixes

* **deps:** bump core to 5 ([4ce901a](https://github.com/forcedotcom/salesforcedx-templates/commit/4ce901af68a194d1dd3a3d8aa80d4c40d9322eed))



## [58.0.2](https://github.com/forcedotcom/salesforcedx-templates/compare/58.0.1...58.0.2) (2023-08-04)


### Bug Fixes

* **deps:** use current kit ([#564](https://github.com/forcedotcom/salesforcedx-templates/issues/564)) ([5400b9b](https://github.com/forcedotcom/salesforcedx-templates/commit/5400b9b8e5084e349cad55be324e2bdf39ea3a16))



## [58.0.1](https://github.com/forcedotcom/salesforcedx-templates/compare/58.0.0...58.0.1) (2023-06-26)


### Bug Fixes

* bump proxy-agent to new major version ([#559](https://github.com/forcedotcom/salesforcedx-templates/issues/559)) ([82904e8](https://github.com/forcedotcom/salesforcedx-templates/commit/82904e86e755ee82f01fe56bf5a344688aa7f2aa))



# [58.0.0](https://github.com/forcedotcom/salesforcedx-templates/compare/57.1.2...58.0.0) (2023-06-12)


### Features

* upgrade node and salesforce/core to v4 ([#560](https://github.com/forcedotcom/salesforcedx-templates/issues/560)) ([496cccb](https://github.com/forcedotcom/salesforcedx-templates/commit/496cccbfe5d445008299cae75b8d1d297a162fc6))


### BREAKING CHANGES

* Node v16.13 is now required.



## [57.1.2](https://github.com/forcedotcom/salesforcedx-templates/compare/57.1.1...57.1.2) (2023-05-11)


### Bug Fixes

* update analytics template asset version ([#555](https://github.com/forcedotcom/salesforcedx-templates/issues/555)) ([3b9ad0a](https://github.com/forcedotcom/salesforcedx-templates/commit/3b9ad0a0f506e53e4d2b11fd59292adb9ed48ec9))



## [57.1.1](https://github.com/forcedotcom/salesforcedx-templates/compare/57.1.0...57.1.1) (2023-02-09)


### Bug Fixes

* update SF api version for major release ([#546](https://github.com/forcedotcom/salesforcedx-templates/issues/546)) ([b31d458](https://github.com/forcedotcom/salesforcedx-templates/commit/b31d4588874f796045f8363abd819ed2f415fc41))



# [57.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/57.0.2...57.1.0) (2023-01-18)


### Features

* add Python Functions entries to the template `.gitignore` ([#542](https://github.com/forcedotcom/salesforcedx-templates/issues/542)) ([6738346](https://github.com/forcedotcom/salesforcedx-templates/commit/67383466c238e80168c8666a411d6826e18c424f))



## [57.0.2](https://github.com/forcedotcom/salesforcedx-templates/compare/57.0.1...57.0.2) (2022-12-09)


### Bug Fixes

* clean up workflow setup ([#534](https://github.com/forcedotcom/salesforcedx-templates/issues/534)) ([63814fc](https://github.com/forcedotcom/salesforcedx-templates/commit/63814fc79e29e7dd8f672bdbfa66fc76145b23b2))



## [57.0.1](https://github.com/forcedotcom/salesforcedx-templates/compare/57.0.0...57.0.1) (2022-12-07)


### Bug Fixes

* update onRelease workflow ([dc33587](https://github.com/forcedotcom/salesforcedx-templates/commit/dc33587c5ef987854eed316c8f0171d0c5dd7df1))



# [57.0.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v55.1.0...57.0.0) (2022-12-07)


### Features

* increment major api version to 56 ([#531](https://github.com/forcedotcom/salesforcedx-templates/issues/531)) ([0c6d2b6](https://github.com/forcedotcom/salesforcedx-templates/commit/0c6d2b65df392ab7599a106bb9f9fe13d303f08f))
* separate plugin-templates from this repository ([#520](https://github.com/forcedotcom/salesforcedx-templates/issues/520)) ([2722a2d](https://github.com/forcedotcom/salesforcedx-templates/commit/2722a2d262d4b5534d8b6576d6506143ad7935ed))


### BREAKING CHANGES

* The plugin is no longer available here.



# [55.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v55.0.0...v55.1.0) (2022-09-09)



# [55.0.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v54.8.0...v55.0.0) (2022-06-10)



# [54.8.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v54.7.0...v54.8.0) (2022-05-26)



# [54.7.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v54.6.0...v54.7.0) (2022-05-10)


### Bug Fixes

* add `stateChangedCallback()` to dashboard lwcs ([#487](https://github.com/forcedotcom/salesforcedx-templates/issues/487)) ([869cec2](https://github.com/forcedotcom/salesforcedx-templates/commit/869cec27191535c1e5f64dd1bc600d3e23834cd4))



# [54.6.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v54.5.0...v54.6.0) (2022-05-02)



# [54.5.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v54.4.0...v54.5.0) (2022-04-29)



# [54.4.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v54.3.0...v54.4.0) (2022-04-29)


### Bug Fixes

* update yeoman & shx to address high dependabot alerts. ([#476](https://github.com/forcedotcom/salesforcedx-templates/issues/476)) ([5e358c5](https://github.com/forcedotcom/salesforcedx-templates/commit/5e358c53086e9af61aa2b8613a3aea7c05a6d730))



# [54.3.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v54.2.0...v54.3.0) (2022-03-21)


### Bug Fixes

* add refresh api hook to dashboard lwcs ([#469](https://github.com/forcedotcom/salesforcedx-templates/issues/469)) ([4175c49](https://github.com/forcedotcom/salesforcedx-templates/commit/4175c4973baf91325a935e0f72d873ae35d7a2b5))



# [54.2.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v54.1.0...v54.2.0) (2022-03-03)



# [54.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v53.6.0...v54.1.0) (2022-02-24)



# [53.6.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v53.5.0...v53.6.0) (2022-02-16)



# [53.5.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v53.4.0...v53.5.0) (2022-02-02)



# [53.4.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v53.3.0...v53.4.0) (2022-01-28)



# [53.3.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v53.2.0...v53.3.0) (2022-01-27)


### Performance Improvements

* move core to a careted version ([#443](https://github.com/forcedotcom/salesforcedx-templates/issues/443)) ([eaddb39](https://github.com/forcedotcom/salesforcedx-templates/commit/eaddb390acdf8b6ea28934bcd62f66b16eaf8fd0))



# [53.2.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v53.1.0...v53.2.0) (2022-01-26)



# [53.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v52.7.0...v53.1.0) (2022-01-06)



# [52.7.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v52.6.0...v52.7.0) (2021-12-14)


### Features

* bump core version ([#414](https://github.com/forcedotcom/salesforcedx-templates/issues/414)) ([0abe18b](https://github.com/forcedotcom/salesforcedx-templates/commit/0abe18b2a0c9db7f2fbbcea3d04ae4f5277ae579))



# [52.6.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v52.5.0...v52.6.0) (2021-11-02)


### Bug Fixes

* remove backport changes @W-10054133@ ([#404](https://github.com/forcedotcom/salesforcedx-templates/issues/404)) ([c4d4081](https://github.com/forcedotcom/salesforcedx-templates/commit/c4d40817a07058a0bedee51f72ee42eec3e9974d))



# [52.5.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v52.4.0...v52.5.0) (2021-11-01)


### Bug Fixes

* change circleci node version from 10 to 14 ([#400](https://github.com/forcedotcom/salesforcedx-templates/issues/400)) ([b2e8a8b](https://github.com/forcedotcom/salesforcedx-templates/commit/b2e8a8be9497de8bce04083d1712af2b31ec8b11))


### Features

* added node env for LWC tests in ESLint config ([#401](https://github.com/forcedotcom/salesforcedx-templates/issues/401)) ([a7bffa9](https://github.com/forcedotcom/salesforcedx-templates/commit/a7bffa97bc4eebf723e6adce947b1c62edbc266f))



# [52.4.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v52.3.0...v52.4.0) (2021-10-07)



# [52.3.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v52.2.0...v52.3.0) (2021-09-30)


### Bug Fixes

* fix backport to develop step ([#349](https://github.com/forcedotcom/salesforcedx-templates/issues/349)) ([449f382](https://github.com/forcedotcom/salesforcedx-templates/commit/449f3821d4db0d5440d3585fc3f99a1c1ec6ed68))
* fix config script ([70fb147](https://github.com/forcedotcom/salesforcedx-templates/commit/70fb14779436ef527df1ea2d428ad1baa71905ea))



# [52.2.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v52.1.0...v52.2.0) (2021-09-27)


### Features

* add .sf/ and deploy-options.json to project .gitignore ([#372](https://github.com/forcedotcom/salesforcedx-templates/issues/372)) ([6fdb82f](https://github.com/forcedotcom/salesforcedx-templates/commit/6fdb82f41c088517a36aeab1a788d280724c496c))



# [52.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v52.0.0...v52.1.0) (2021-06-24)



# [52.0.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v51.5.0...v52.0.0) (2021-06-16)


### Features

* update default api version to v52.0 ([#340](https://github.com/forcedotcom/salesforcedx-templates/issues/340)) ([#341](https://github.com/forcedotcom/salesforcedx-templates/issues/341)) ([67acf89](https://github.com/forcedotcom/salesforcedx-templates/commit/67acf89761d925d5d5fef665098a68e75b8e8516))



# [51.5.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v51.4.0...v51.5.0) (2021-06-07)


### Bug Fixes

* remove functions project template @W-9282325@ ([#326](https://github.com/forcedotcom/salesforcedx-templates/issues/326)) ([f3f6052](https://github.com/forcedotcom/salesforcedx-templates/commit/f3f60525766b3592cd96f95295a765528f8af9ef))


### Features

* add analytics dashboard lwc templates ([#325](https://github.com/forcedotcom/salesforcedx-templates/issues/325)) ([64a2ee2](https://github.com/forcedotcom/salesforcedx-templates/commit/64a2ee2d4048f678d8fbfa71a542d770e86f1105))



# [51.4.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v51.3.1...v51.4.0) (2021-05-11)



## [51.3.1](https://github.com/forcedotcom/salesforcedx-templates/compare/v51.3.0...v51.3.1) (2021-04-14)


### Bug Fixes

* remove reference to query-results directory ([#282](https://github.com/forcedotcom/salesforcedx-templates/issues/282)) ([c70f529](https://github.com/forcedotcom/salesforcedx-templates/commit/c70f52901b0cb398ad3c139ddcbf68f1d5813985))


### Features

* add project name to generator ([#296](https://github.com/forcedotcom/salesforcedx-templates/issues/296)) ([85fb019](https://github.com/forcedotcom/salesforcedx-templates/commit/85fb019766ec300b7384e244a58da2ae1c8af012))



# [51.3.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v51.2.0...v51.3.0) (2021-02-24)


### Bug Fixes

* revert back to using with sharing on Apex ([#276](https://github.com/forcedotcom/salesforcedx-templates/issues/276)) ([6172707](https://github.com/forcedotcom/salesforcedx-templates/commit/61727071a41775e0eb4e0ff2101c3b669d808da8))



# [51.2.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v51.1.0...v51.2.0) (2021-02-19)


### Bug Fixes

* v51 setPassword is a feature ([#271](https://github.com/forcedotcom/salesforcedx-templates/issues/271)) ([2268597](https://github.com/forcedotcom/salesforcedx-templates/commit/226859797498c666560a993c930adb71426e09ff))



# [51.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v50.7.0...v51.1.0) (2021-02-12)


### Features

* update default api version to v51.0 ([#269](https://github.com/forcedotcom/salesforcedx-templates/issues/269)) ([c572f3a](https://github.com/forcedotcom/salesforcedx-templates/commit/c572f3a46391ef2637dde2a9c7a435ebf8563149))



# [50.7.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v50.6.0...v50.7.0) (2021-02-11)



# [50.6.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v50.5.0...v50.6.0) (2021-02-09)



# [50.5.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v50.4.0...v50.5.0) (2021-02-03)


### Features

* new staticresource create command ([#235](https://github.com/forcedotcom/salesforcedx-templates/issues/235)) ([e366f5d](https://github.com/forcedotcom/salesforcedx-templates/commit/e366f5d4ccb1cbc183a33efd54edef4678c15af3))



# [50.4.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v50.1.0...v50.4.0) (2020-11-12)


### Bug Fixes

* publish library module without using orb ([#240](https://github.com/forcedotcom/salesforcedx-templates/issues/240)) ([e99a6aa](https://github.com/forcedotcom/salesforcedx-templates/commit/e99a6aae7d6e10cddc1707020db4aadd8020b5bc))


### Features

* staticresource create command ([#235](https://github.com/forcedotcom/salesforcedx-templates/issues/235)) ([#238](https://github.com/forcedotcom/salesforcedx-templates/issues/238)) ([d0cac84](https://github.com/forcedotcom/salesforcedx-templates/commit/d0cac84bed00e17f6422aafaf34722798ccf6c12))



# [50.1.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v49.10.0...v50.1.0) (2020-10-13)



# [49.10.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v49.9.1...v49.10.0) (2020-10-01)



## [49.9.1](https://github.com/forcedotcom/salesforcedx-templates/compare/v49.9.0...v49.9.1) (2020-09-11)



# [49.9.0](https://github.com/forcedotcom/salesforcedx-templates/compare/v49.4.4...v49.9.0) (2020-09-10)



## [49.4.4](https://github.com/forcedotcom/salesforcedx-templates/compare/v49.4.3...v49.4.4) (2020-08-25)



## [49.4.3](https://github.com/forcedotcom/salesforcedx-templates/compare/8acadcb73428714cd12b736a8dd793b42c6a9c84...v49.4.3) (2020-08-18)


### Features

* adding git pre-commit hooks ([#139](https://github.com/forcedotcom/salesforcedx-templates/issues/139)) ([#161](https://github.com/forcedotcom/salesforcedx-templates/issues/161)) ([b157117](https://github.com/forcedotcom/salesforcedx-templates/commit/b157117805fc9b47c4f831f92a07b895b2dfb7d4)), closes [#109](https://github.com/forcedotcom/salesforcedx-templates/issues/109)
* exclude staticresources for Prettier ([#107](https://github.com/forcedotcom/salesforcedx-templates/issues/107)) ([#123](https://github.com/forcedotcom/salesforcedx-templates/issues/123)) ([8acadcb](https://github.com/forcedotcom/salesforcedx-templates/commit/8acadcb73428714cd12b736a8dd793b42c6a9c84))



