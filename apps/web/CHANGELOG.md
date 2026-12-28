# Changelog

## [1.18.1](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.18.0...v1.18.1) (2026-12-28)


### Bug Fixes

* **web:** let search engines load the public pages' styles, images and icon ([c6519e1](https://github.com/compassion-soup-kitchen/volunteer-app/commit/c6519e16fbc1b24227983e2963390fbf53c3bb1a))
* **web:** let search engines load the public pages' styles, images and icon ([a6a719c](https://github.com/compassion-soup-kitchen/volunteer-app/commit/a6a719c2f6cd700593a35c4c3d4cab4322cd4c10))

## [1.18.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.17.1...v1.18.0) (2026-12-24)


### Features

* **web:** report errors to PostHog, off until configured ([d5ccbfd](https://github.com/compassion-soup-kitchen/volunteer-app/commit/d5ccbfd2057114c77bca0e4425719c98620410ad))
* **web:** report errors to PostHog, off until configured ([0e4b2e5](https://github.com/compassion-soup-kitchen/volunteer-app/commit/0e4b2e5039dac90d3ec810b137519fafc3c900aa))

## [1.17.1](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.17.0...v1.17.1) (2026-12-22)


### Bug Fixes

* **security:** raise vite to 8.4.4 and js-yaml 4.x to 4.3.3 ([7786d38](https://github.com/compassion-soup-kitchen/volunteer-app/commit/7786d38de18d1d4c2fcd2de63960b19c8ea8bf75))
* **security:** raise vite to 8.4.4 and js-yaml 4.x to 4.3.3 ([9b17898](https://github.com/compassion-soup-kitchen/volunteer-app/commit/9b178983bf6e5c976d49c243a0140210abdc62c8))

## [1.17.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.16.0...v1.17.0) (2026-12-21)


### Features

* day-before shift reminders and a shared team inbox for messages ([914b9b7](https://github.com/compassion-soup-kitchen/volunteer-app/commit/914b9b76baf8c186e4e432dd08566608f1c6a0ea))
* day-before shift reminders and a shared team inbox for volunteer messages ([2266781](https://github.com/compassion-soup-kitchen/volunteer-app/commit/22667810e0b7c32a846445b02693621d94953dec))


### Bug Fixes

* **messages:** count the burst limit inside the send transaction ([03a7490](https://github.com/compassion-soup-kitchen/volunteer-app/commit/03a7490bbc518a0462a497994ae3e9aee44bf6a3))
* **notify:** count a push as sent only when Expo accepted it ([550c015](https://github.com/compassion-soup-kitchen/volunteer-app/commit/550c0156fd44fba31500f1a2bfe18dce9e9e0306))

## [1.16.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.15.2...v1.16.0) (2026-11-12)


### Features

* **web:** record paper-signed training and attach scanned forms to volunteer records ([#203](https://github.com/compassion-soup-kitchen/volunteer-app/issues/203)) ([8d58340](https://github.com/compassion-soup-kitchen/volunteer-app/commit/8d5834065aaa19f66e827bca4774e522fa027527))


### Bug Fixes

* Apple sign-in bouncing back to login in the app, and add Apple sign-in to the web ([#199](https://github.com/compassion-soup-kitchen/volunteer-app/issues/199)) ([31f6f62](https://github.com/compassion-soup-kitchen/volunteer-app/commit/31f6f62ca4a709592a61f3b36886febe722e055c))
* **applications:** accept applications without a date of birth ([#200](https://github.com/compassion-soup-kitchen/volunteer-app/issues/200)) ([2c818b7](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2c818b71493595c5058a26a4b58b0adf3b19c318))
* **auth:** hide web Apple sign-in when its client id is the app's bundle id ([#202](https://github.com/compassion-soup-kitchen/volunteer-app/issues/202)) ([d24a625](https://github.com/compassion-soup-kitchen/volunteer-app/commit/d24a625735614737396fbe2a163716ae6e032603))
* **auth:** link Apple and Google sign-in onto an existing verified account ([#201](https://github.com/compassion-soup-kitchen/volunteer-app/issues/201)) ([4aaa580](https://github.com/compassion-soup-kitchen/volunteer-app/commit/4aaa580c423e6aca2a6fcd40e8c9c3ac0b779fbc))
* **security:** keep review notes private and tighten CI trust ([#196](https://github.com/compassion-soup-kitchen/volunteer-app/issues/196)) ([90711cb](https://github.com/compassion-soup-kitchen/volunteer-app/commit/90711cbb8f60c8a1b1fa4e1eb9821c453af2348e))
* **security:** strict nonce CSP and the scanner's header findings ([#198](https://github.com/compassion-soup-kitchen/volunteer-app/issues/198)) ([ed00acc](https://github.com/compassion-soup-kitchen/volunteer-app/commit/ed00acc7068888dc7d4251c72248932ef20a949b))

## [1.15.2](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.15.1...v1.15.2) (2026-11-07)


### Performance Improvements

* **mobile:** page the Shifts tab a week at a time ([48c4a96](https://github.com/compassion-soup-kitchen/volunteer-app/commit/48c4a968c86c3c0a97bcf6888a05b89a2a4b424d))
* **mobile:** page the Shifts tab a week at a time ([d73e4b1](https://github.com/compassion-soup-kitchen/volunteer-app/commit/d73e4b13a9a6a7fdecd41dc9cefde5de0d440573))

## [1.15.1](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.15.0...v1.15.1) (2026-10-26)


### Bug Fixes

* **web:** close staff privilege, revocation and sign-in gaps from security review ([6875117](https://github.com/compassion-soup-kitchen/volunteer-app/commit/68751171c1f20123dd6ec82a4f0f5e7b2cb6929a))
* **web:** close staff privilege, revocation and sign-in gaps from security review ([f18ac61](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f18ac6164265ae9884d3913a563ae8b2493bc106))

## [1.15.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.14.0...v1.15.0) (2026-10-21)


### Features

* **mobile:** forgot password, and no pre-filled sign-in email ([426f741](https://github.com/compassion-soup-kitchen/volunteer-app/commit/426f74133d2d5544caf683e95c4e1f5503f4db2e))
* **web:** Field ties each label, hint and error to its control ([2f2a7ae](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2f2a7ae78bdd272ed6bdfbd9ad1d6a9fe5fb503c))
* **web:** in-layout error pages for the volunteer and staff areas ([2fb6233](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2fb6233f0d0f3ff294fa05c855fd2ee0a83e7770))
* **web:** one EmptyState for every empty list ([13e29ea](https://github.com/compassion-soup-kitchen/volunteer-app/commit/13e29ea5e8b33853650c47fdc52a96364f0b77cf))
* **web:** page the shift lists a week at a time ([4471c2e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/4471c2eb7c765b2d83ef85dd18b262ab8523db72))
* **web:** skeletons for every volunteer and staff page while it loads ([89e331d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/89e331dbd59e9c6c3ef7719c76c371c7a8161b77))
* **web:** sortable volunteer directory and applications list ([77572fd](https://github.com/compassion-soup-kitchen/volunteer-app/commit/77572fdb4e2ea65a5d1ee0885cad3853af1bce1d))


### Bug Fixes

* **mobile:** shift sheets describe the real mahi, and detail sheets scroll ([4e267ec](https://github.com/compassion-soup-kitchen/volunteer-app/commit/4e267ec00b68bb140b377d19fabf0464b573dbe9))
* **web:** a repeated ?sort= no longer breaks the volunteer and application pages ([11c3314](https://github.com/compassion-soup-kitchen/volunteer-app/commit/11c331423c4380d488889dcb0ea45e9e8a67eacf))
* **web:** a welcome that retires, and shift cancels that ask first ([f19968f](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f19968f6e4faf83be426baeb186b3e3163d3c2d5))
* **web:** account deletion can't lock its dialog if sign-out fails ([632efc7](https://github.com/compassion-soup-kitchen/volunteer-app/commit/632efc7ba932e94c5c08d99b2b95e21b2fcaa880))
* **web:** add a viewport export so safe-area insets apply ([b59a2c6](https://github.com/compassion-soup-kitchen/volunteer-app/commit/b59a2c6b4640316c505de306f3d62c3714249d06))
* **web:** application form announces required fields and errors ([af664a4](https://github.com/compassion-soup-kitchen/volunteer-app/commit/af664a40a4ef645478ce56436b96ce7f0df40d3c))
* **web:** confirmation dialogs hold open until the action settles ([582349d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/582349db4ba64435fdc0a763664b5cf8cbf5e39e))
* **web:** destructive menu items and icon spacing come from the components ([d15ba04](https://github.com/compassion-soup-kitchen/volunteer-app/commit/d15ba04d48f3004e4388e0a235e89e2205706780))
* **web:** Escape closes the landing menu straight after opening it ([4ffced4](https://github.com/compassion-soup-kitchen/volunteer-app/commit/4ffced4e51a10650d843a34a387aa6ccbc2f829a))
* **web:** footer values wrap on narrow phones ([aa70c4e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/aa70c4e412fbcd2ec18969d50ff43b10a372952c))
* **web:** form controls that match and don't zoom on iPhone ([762d302](https://github.com/compassion-soup-kitchen/volunteer-app/commit/762d30274460b3afb5035ff15cb7d2a7e6b13cb9))
* **web:** landing motion respects reduced motion, and the hero renders visible ([db297f1](https://github.com/compassion-soup-kitchen/volunteer-app/commit/db297f18b5ca563f14cf6a7f090e0f36d2f72114))
* **web:** landing nav collapses to the menu until the row fits ([504d790](https://github.com/compassion-soup-kitchen/volunteer-app/commit/504d79042dac359229b757e13b756c6d1bcbbebd))
* **web:** lists that fill a card no longer sit in a padding band ([2cec6af](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2cec6afa6cab2c07ca98a1075b3737e89f44287f))
* **web:** login divider without a patch, and a delete card that draws its edge ([40ef5e4](https://github.com/compassion-soup-kitchen/volunteer-app/commit/40ef5e465667e75a71afd5754fe5bfb9f128ac32))
* **web:** monthly trends as two small charts with titled axes and a text summary ([2e029f8](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2e029f88a2aa27117790e5bd66847efe2a95e1dd))
* **web:** navigation accessibility and layout ([88140c6](https://github.com/compassion-soup-kitchen/volunteer-app/commit/88140c61c3c7f8eebc3f76162b07913f10079a2f))
* **web:** one solid red button per view ([90a33fa](https://github.com/compassion-soup-kitchen/volunteer-app/commit/90a33fa9bc6841b6145713ccac25e84478dd5488))
* **web:** polish found while checking the consistency pass ([8ee29bb](https://github.com/compassion-soup-kitchen/volunteer-app/commit/8ee29bb6ab1fe8a581953181d0619eedf7590bfd))
* **web:** profile edit saves on Enter ([c68d1f9](https://github.com/compassion-soup-kitchen/volunteer-app/commit/c68d1f9f3b70895c385eb9f0aeda88faba7ead89))
* **web:** read dates of birth on the Wellington calendar ([d7946b0](https://github.com/compassion-soup-kitchen/volunteer-app/commit/d7946b074db0c67518eb764ff487aa05d2735e17))
* **web:** sort menu for the volunteer and application lists on smaller screens ([7053433](https://github.com/compassion-soup-kitchen/volunteer-app/commit/705343305c2beec35d6d5532ccab5c165e47415d))
* **web:** staff calendar cells readable on laptops, short shifts announced, arrow keys ([08f5bfd](https://github.com/compassion-soup-kitchen/volunteer-app/commit/08f5bfd4ae94e3bcd6938b6930d7afc546ed2d79))
* **web:** staff dates read in New Zealand time ([6d373d1](https://github.com/compassion-soup-kitchen/volunteer-app/commit/6d373d1ddfeb1cd5ebe837b62854cbef2b7e10fb))
* **web:** staff dates read in New Zealand time ([410896b](https://github.com/compassion-soup-kitchen/volunteer-app/commit/410896b475f7058879fa9f77c541860eac1852da))
* **web:** staff form errors are linked to their fields ([581d6b7](https://github.com/compassion-soup-kitchen/volunteer-app/commit/581d6b72a960bf83887643ce8f3bb6c854ff7bce))
* **web:** staff sidebar is a real dialog below lg, with focus you can see ([85058e6](https://github.com/compassion-soup-kitchen/volunteer-app/commit/85058e6b7e9ce0d459481db34386686c63650cd5))
* **web:** staff tables that read left to right and shift lists that end ([b2eb1c8](https://github.com/compassion-soup-kitchen/volunteer-app/commit/b2eb1c828c581d8c818672a8fa1794b8810518a2))
* **web:** stat cards line their figures up and drop the decorative rainbow ([689df01](https://github.com/compassion-soup-kitchen/volunteer-app/commit/689df0143f51c2fe16357b8a5d82019075b260e1))
* **web:** status badges take their colour from StatusBadge alone ([9538ac4](https://github.com/compassion-soup-kitchen/volunteer-app/commit/9538ac4504eeda65b5d6ceea60afdd86556347ef))
* **web:** tokens for the form alert, dialog scrim, attendance and area colours ([276765b](https://github.com/compassion-soup-kitchen/volunteer-app/commit/276765bd7e1c29e0a0b36582ced72492c8b7307c))
* **web:** volunteer directory fits from xl without squeezing search ([3928cca](https://github.com/compassion-soup-kitchen/volunteer-app/commit/3928ccab7f85ab78721dafbc541b0563f88b7cb6))
* **web:** volunteer nav announces where you are, and tabs drop the back chevron ([8b2a047](https://github.com/compassion-soup-kitchen/volunteer-app/commit/8b2a047afead509219c0ed46a38ea24fdcda3df0))
* **web:** white text on red fills passes AA in dark mode ([9e4f188](https://github.com/compassion-soup-kitchen/volunteer-app/commit/9e4f1887769f50c75df42c807c0e58fd8057c85b))
* white text on red fills passes AA in dark mode (web + mobile) ([5ec9599](https://github.com/compassion-soup-kitchen/volunteer-app/commit/5ec9599ed0abba40b3a24488b344824648b30d89))

## [1.14.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.13.2...v1.14.0) (2026-10-16)


### Features

* let staff log their own leave, with or without a volunteer record ([33b8c2b](https://github.com/compassion-soup-kitchen/volunteer-app/commit/33b8c2bf4ec00634c7c6d3544b26263ca003ab8a))
* let volunteers log leave, and keep the roster true to it ([c7f165e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/c7f165e5f4df2e873a2de2fa83604b50e8ab0893))
* let volunteers log leave, and keep the roster true to it ([f566250](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f566250b50ffa216b922d4c73213ac30ebed5660))

## [1.13.2](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.13.1...v1.13.2) (2026-10-12)


### Bug Fixes

* **web:** allow awhinatech.nz to frame the site ([89b50fc](https://github.com/compassion-soup-kitchen/volunteer-app/commit/89b50fcf8d0c6062caaeef3c862f80d39cec951a))
* **web:** allow awhinatech.nz to frame the site ([886aefa](https://github.com/compassion-soup-kitchen/volunteer-app/commit/886aefac9a724a22bcd4f03dddbda0d7f62c6bcb))

## [1.13.1](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.13.0...v1.13.1) (2026-10-12)


### Bug Fixes

* **reports:** label every service area on the hours chart ([81a8068](https://github.com/compassion-soup-kitchen/volunteer-app/commit/81a80683122408cd60d4465012f5e2f03a922a56))
* **reports:** label every service area on the hours chart ([f0d7ef0](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f0d7ef090fa41028186abf22f5d776054e286d1f))

## [1.13.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.12.0...v1.13.0) (2026-09-08)


### Features

* **agreements:** let staff add and manage agreements, confirmed by tick box ([#133](https://github.com/compassion-soup-kitchen/volunteer-app/issues/133)) ([c5549c9](https://github.com/compassion-soup-kitchen/volunteer-app/commit/c5549c95dea0695333693afaab7ab4113097fdda))

## [1.12.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.11.0...v1.12.0) (2026-07-31)


### Features

* events with RSVPs, announced by pānui ([49c4b6a](https://github.com/compassion-soup-kitchen/volunteer-app/commit/49c4b6a198f0564b0fc33029f8041e2c3ab6e67b))
* events with RSVPs, announced by pānui ([1a3f8cb](https://github.com/compassion-soup-kitchen/volunteer-app/commit/1a3f8cbf21652413e4a9c1c3124897b0368b19a9))
* **mobile:** sign in with Google ([325bd02](https://github.com/compassion-soup-kitchen/volunteer-app/commit/325bd0201f873ba5b6bf106b7ce82269a2577250))
* **mobile:** sign in with Google ([b8e09fe](https://github.com/compassion-soup-kitchen/volunteer-app/commit/b8e09fe88ab584b523edb9fcd892622e2b1f9547))
* Sign in with Apple, and let people delete their own account ([4badef5](https://github.com/compassion-soup-kitchen/volunteer-app/commit/4badef5e9723aa9b001baf85ff6280c3469b323e))
* **web:** add a staff-side volunteer record page ([bee216c](https://github.com/compassion-soup-kitchen/volunteer-app/commit/bee216c7dbac86bdacd4cbc436ff136299e7fd47))
* **web:** add a staff-side volunteer record page ([8b8b613](https://github.com/compassion-soup-kitchen/volunteer-app/commit/8b8b61391538789691d51490870cd6a48ffa8296))


### Bug Fixes

* close the session-staleness hole in Server Actions, not just page loads ([48b870d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/48b870d55c91beeef4fe2d52d4d9f2a88e2ff05f))
* don't leak a linked event to people it isn't for ([103ba0e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/103ba0e596e000b4168e99a44931885bd6a292db))
* don't strand an admin when the account they're impersonating is deleted ([587783d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/587783dae9426b721b5dbce7a5483d5abddec4f1))
* give volunteers a web deletion path, and cover the erasure module ([a60e4b0](https://github.com/compassion-soup-kitchen/volunteer-app/commit/a60e4b0ba5ddf3e851b9cbb8b1fb8d9828020665))
* **web:** drop the unreachable Android audience from Google verification ([ef8f324](https://github.com/compassion-soup-kitchen/volunteer-app/commit/ef8f3242e56af4a0fc2bb9c4001e5073877fa40c))
* **web:** escape untrusted claims in the token-refusal log ([825f824](https://github.com/compassion-soup-kitchen/volunteer-app/commit/825f824eee7020f35124c7fd9bd02b347079ee07))
* **web:** keep a separator above every volunteer row-menu section ([14667c4](https://github.com/compassion-soup-kitchen/volunteer-app/commit/14667c4e528430d995024aa9ee7b99886d92523b))
* **web:** only blame GOOGLE_IOS_CLIENT_ID while it is unset ([10c450d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/10c450d1890af2f8dc86bfe6c3e8efe48e52d1b1))
* **web:** say why a mobile Google sign-in was refused ([3b49a3d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/3b49a3d714519b47349fc03445b41f4b6f63913c))
* **web:** say why a mobile Google sign-in was refused ([8cf4197](https://github.com/compassion-soup-kitchen/volunteer-app/commit/8cf41970b7d045620407e79e6bfa469e34a87090))
* **web:** split the record's shifts into upcoming and history ([af2a552](https://github.com/compassion-soup-kitchen/volunteer-app/commit/af2a552d99d82cf40775c27a235f06cf334439a7))

## [1.11.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.10.0...v1.11.0) (2026-07-28)


### Features

* **web:** give staff a real dropzone for uploading files ([2a5c41e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2a5c41e485f906d1b9334c8ae7f21247fbf8860b))
* **web:** move document storage to Cloudflare R2 ([720d70c](https://github.com/compassion-soup-kitchen/volunteer-app/commit/720d70ce18aa93c8a84081f4d6585afec6510a7d))
* **web:** name the crews with volunteer groups ([c14aae6](https://github.com/compassion-soup-kitchen/volunteer-app/commit/c14aae6db5a5d6ec477ccbb25ba8497e5f4ea1cb))
* **web:** permanently delete user accounts ([28478ae](https://github.com/compassion-soup-kitchen/volunteer-app/commit/28478aebfa8f6c028e6529ff0112f7c4b24a2a2c))
* **web:** permanently delete user accounts ([358639e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/358639e17ea3c4ab4c9f24019d81e77d09e51206))
* **web:** training types, bulk shifts, pānui files, monthly export ([0824896](https://github.com/compassion-soup-kitchen/volunteer-app/commit/082489613f33ca750952c21f9b8ca73e1008f07b))
* **web:** volunteer groups - make it clear who the team leaders and guardian angels are ([25bb18e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/25bb18e0fc15f6e999400729160b0d427a335873))


### Bug Fixes

* **web:** apply NZ time consistently to dates across the app ([92e8fa3](https://github.com/compassion-soup-kitchen/volunteer-app/commit/92e8fa3bbbf22a76592f3227739092f7545482b3))
* **web:** bound the new-volunteer count in NZ time, not UTC ([9a32c6a](https://github.com/compassion-soup-kitchen/volunteer-app/commit/9a32c6aeffef22ddc97c279b53d9cb2c9e7600d8))
* **web:** confirm before removing a pānui attachment ([db17bc8](https://github.com/compassion-soup-kitchen/volunteer-app/commit/db17bc83a93a5f34264ca12d0ed2ecdf6e794229))
* **web:** don't claim someone joined a group that was archived ([965b567](https://github.com/compassion-soup-kitchen/volunteer-app/commit/965b5672429a5e68b6198971027b646eebda4eaf))
* **web:** don't evict a group member the dialog never showed ([2c00888](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2c00888ec43a2f0cece5bd87bb4f6d02209ed5f3))
* **web:** don't let an archived account take on new groups ([720105b](https://github.com/compassion-soup-kitchen/volunteer-app/commit/720105b3bb0e6ddf364734588ba97547d2563922))
* **web:** don't lose a group tick made before the last one saves ([154cb60](https://github.com/compassion-soup-kitchen/volunteer-app/commit/154cb608e4761a455186ecff4d556ecc2d2d4e77))
* **web:** don't silently swallow extra files dropped on a single-file zone ([eb1d9e6](https://github.com/compassion-soup-kitchen/volunteer-app/commit/eb1d9e67669865423f8396679b538450e34f643b))
* **web:** hold one eligibility bar for group membership ([52a1c79](https://github.com/compassion-soup-kitchen/volunteer-app/commit/52a1c79f0789365373fbf709c93d3bb267fe4307))
* **web:** keep archived-group membership through a directory toggle ([6035364](https://github.com/compassion-soup-kitchen/volunteer-app/commit/60353645028b2f49d9354dbdffbc1022076e54e6))
* **web:** make group names unique regardless of case ([2792fe1](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2792fe17db672ebde683bd545ee77d58b69f9881))
* **web:** render destructive confirm buttons in the destructive colour ([f98dca7](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f98dca726a447227666605a1eabcc752d8f98567))
* **web:** revalidate nested shift pages when a group changes ([e13dafc](https://github.com/compassion-soup-kitchen/volunteer-app/commit/e13dafc8e7fdf3e36c0ccb6512b818152c22a35e))
* **web:** swallow drops on a disabled dropzone instead of ignoring them ([716442f](https://github.com/compassion-soup-kitchen/volunteer-app/commit/716442f5463c0a1119d282e50037c9271d977efd))

## [1.10.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.9.0...v1.10.0) (2026-07-25)


### Features

* **web:** add self-service account page for staff ([d50d70e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/d50d70e6e78405896002e5ea1e924c49aeb68bb4))
* **web:** add self-service account page for staff ([6c98143](https://github.com/compassion-soup-kitchen/volunteer-app/commit/6c98143380d845c1444bc8219a9d752182105a06))
* **web:** admin user impersonation ([4d8e451](https://github.com/compassion-soup-kitchen/volunteer-app/commit/4d8e45160e4040f22674d53e63c9c07150413ce3))
* **web:** admin user impersonation ([98a4a14](https://github.com/compassion-soup-kitchen/volunteer-app/commit/98a4a14c3d9f3a45c2efd6cb63ea7f67b01431ff))
* **web:** confirm before impersonating + document write attribution ([cc1d946](https://github.com/compassion-soup-kitchen/volunteer-app/commit/cc1d946227b76aa95b2cddc8ed7e8bba977a359f))
* **web:** fix shift dates, add first refusal and shift editing ([d2a1a9a](https://github.com/compassion-soup-kitchen/volunteer-app/commit/d2a1a9a7d1faf3a5d189284e2e76f9a1103228f0))
* **web:** redesign logged-in pages to the editorial design system ([16e5b64](https://github.com/compassion-soup-kitchen/volunteer-app/commit/16e5b64251075a1b55c16d3ed6a648a6bc185255))
* **web:** redesign logged-in pages to the editorial design system ([a1d920b](https://github.com/compassion-soup-kitchen/volunteer-app/commit/a1d920b3fdbf5fe7c7641dd0879c19e8403e80b7))


### Bug Fixes

* **web:** address impersonation review feedback ([b78d72d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/b78d72d11b2cc3f8117938a0419b897014b16716))
* **web:** anchor the shift form's today to the kitchen's calendar ([44beca3](https://github.com/compassion-soup-kitchen/volunteer-app/commit/44beca3c0dcce9ae1e4d14e987c490bd7c1c5d15))
* **web:** apply the bcrypt password bounds to every path that sets one ([467eeb9](https://github.com/compassion-soup-kitchen/volunteer-app/commit/467eeb90ac66b01e7279a501d9eaf374f51da146))
* **web:** confirm impersonation swap before redirecting ([655ff07](https://github.com/compassion-soup-kitchen/volunteer-app/commit/655ff07b3bd48b6ce755f1805ba43e757869d395))
* **web:** keep demo credentials out of the client bundle ([6662bea](https://github.com/compassion-soup-kitchen/volunteer-app/commit/6662bea0f605795a37b7ac61c5e4f5c40bf89c9b))
* **web:** keep editable shifts editable once first refusal closes ([14a923d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/14a923d47a9e65ca5a9cc7b978edaacd0e394f67))
* **web:** key account form effects on state identity, not message text ([e51e087](https://github.com/compassion-soup-kitchen/volunteer-app/commit/e51e087159cb251f34a95afb1cc08120419e44a1))
* **web:** measure the bcrypt password limit in bytes, bound current password ([858109c](https://github.com/compassion-soup-kitchen/volunteer-app/commit/858109c2ad89b882980e91c1d8afd35d25d717f8))

## [1.9.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.8.0...v1.9.0) (2026-07-23)


### Features

* **volunteers:** show not-yet-applied users and allow direct promotion ([c0b24b7](https://github.com/compassion-soup-kitchen/volunteer-app/commit/c0b24b7cdd91f40aa898560032b6f1e2d7f460a8))


### Bug Fixes

* **documents:** exclude staff from agreement-overview volunteer counts ([b0a5fc5](https://github.com/compassion-soup-kitchen/volunteer-app/commit/b0a5fc5f59c9e586cef678b782c40e472fc53b1e))
* **volunteers:** exclude staff from volunteer counts; unit-test list filter ([6ebf16c](https://github.com/compassion-soup-kitchen/volunteer-app/commit/6ebf16c33f1cd07c69a8342f2e627178dadcb0d6))

## [1.8.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.7.0...v1.8.0) (2026-07-22)


### Features

* email preview page; gate verification behind confirm click ([1e272dd](https://github.com/compassion-soup-kitchen/volunteer-app/commit/1e272ddb6e065ccd95277753728c9615c512b184))
* let admins change volunteer roles from the directory ([219955a](https://github.com/compassion-soup-kitchen/volunteer-app/commit/219955af20e4101ca481635147b2d87f276e0f5d))
* let admins change volunteer roles from the directory ([19c268c](https://github.com/compassion-soup-kitchen/volunteer-app/commit/19c268c6d006a598874b7a1319814a4369928cde))
* require email verification for new registrations ([fe821ac](https://github.com/compassion-soup-kitchen/volunteer-app/commit/fe821ac5b0049df128ac7cb2e2e02d5d6595a195))
* require email verification for new registrations ([4877723](https://github.com/compassion-soup-kitchen/volunteer-app/commit/4877723eb5c5d7e3419c92cae3dac5db073364dc))
* **web:** cross-link info pages and mention password reset in support FAQ ([66dd121](https://github.com/compassion-soup-kitchen/volunteer-app/commit/66dd1216ca31b862c65790471fcdd78b15cfa65c))


### Bug Fixes

* block role changes on still-PUBLIC pending applicants ([c33316e](https://github.com/compassion-soup-kitchen/volunteer-app/commit/c33316e08d88506db7944fc0c2b092e66d527eb2))
* close last-admin TOCTOU race with a serializable transaction ([f875b5a](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f875b5a5d9e09ecc149710ad93930d4fb90a94e8))
* enforce archived-account role guardrail server-side; test last-admin logic ([b0af6af](https://github.com/compassion-soup-kitchen/volunteer-app/commit/b0af6af768d755b8277c2adbfa2b995413374b94))

## [1.7.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.6.0...v1.7.0) (2026-07-21)


### Features

* **announcements:** staff can create, publish, and manage panui ([85739d9](https://github.com/compassion-soup-kitchen/volunteer-app/commit/85739d9a9eb54aa0e77276cff769fb3d2cb584ca))
* **public:** error boundaries, privacy statement, landing CTA fixes ([e433796](https://github.com/compassion-soup-kitchen/volunteer-app/commit/e4337968a9d292a29a11174ba87e309464f6521b))

## [1.6.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.5.0...v1.6.0) (2026-07-21)


### Features

* **web:** add public support and copyright pages ([72557a2](https://github.com/compassion-soup-kitchen/volunteer-app/commit/72557a27da57d4c90a32f94838caf27b41fb32f9))

## [1.5.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.4.0...v1.5.0) (2026-07-06)


### Features

* push notifications via Expo for the mobile app ([6ee0a66](https://github.com/compassion-soup-kitchen/volunteer-app/commit/6ee0a661edb4e01b5455fdc890bfef650b60c8b2))


### Bug Fixes

* anchor shift-change day boundary to UTC ([b80ccc9](https://github.com/compassion-soup-kitchen/volunteer-app/commit/b80ccc933b84a9dc3a2ef7c882100227ddcb15b6))
* format shift-change notification day in UTC ([948edae](https://github.com/compassion-soup-kitchen/volunteer-app/commit/948edae1a04ed58ac0df8c77270d6308ebf7b57e))
* harden push sending and use a Platform enum ([2f75c39](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2f75c39c4dbb7e98216e3a759d845c9f8f1719d7))
* keep updateShift's pre-update lookup inside try/catch ([f763b53](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f763b53abe35162b27d559844b647d16988d0851))
* notify volunteers about same-day shift edits ([a5ad661](https://github.com/compassion-soup-kitchen/volunteer-app/commit/a5ad661733beaea064f8bd21fea34efd63f509b0))

## [1.4.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.3.1...v1.4.0) (2026-07-05)


### Features

* **api:** serve the mobile app from the web app via /api/v1 ([11c38c3](https://github.com/compassion-soup-kitchen/volunteer-app/commit/11c38c37b985d535c163030df55a6838e2e7c05f))

## [1.3.1](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.3.0...v1.3.1) (2026-06-29)


### Bug Fixes

* **mobile:** pin react to 19.2.3 to match RN renderer (fixes launch crash) ([2056507](https://github.com/compassion-soup-kitchen/volunteer-app/commit/2056507d4ea3bcec0a4471d65c7fdf0a8ad0ec62))
* **mobile:** pin react to 19.2.3 to match RN renderer (fixes TestFlight launch crash) ([0547455](https://github.com/compassion-soup-kitchen/volunteer-app/commit/05474557b704a463c73f62d9474bb860d2aa7ab0))

## [1.3.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.2.1...v1.3.0) (2026-06-26)


### Features

* add a living /styleguide route ([1193a48](https://github.com/compassion-soup-kitchen/volunteer-app/commit/1193a48183c06988575dcf17e3b4cf4603872e46))


### Bug Fixes

* reverse the wordmark to white in dark mode ([dc7f24d](https://github.com/compassion-soup-kitchen/volunteer-app/commit/dc7f24d10d2f9524d1aba94e5bf245d548760edb))

## [1.2.1](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.2.0...v1.2.1) (2026-06-25)


### Bug Fixes

* migrate Calendar/DatePicker to react-day-picker v10 API ([753b89b](https://github.com/compassion-soup-kitchen/volunteer-app/commit/753b89b86e9eb616d29fbac1fe37b257c46898bf))

## [1.2.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.1.0...v1.2.0) (2026-05-20)


### Features

* add Docker HEALTHCHECK using /api/health/ready ([29e2d52](https://github.com/compassion-soup-kitchen/volunteer-app/commit/29e2d52ef03b6451b29a7ba6a6f92370bd6a1fab))
* add liveness and readiness health check endpoints ([d384769](https://github.com/compassion-soup-kitchen/volunteer-app/commit/d384769fb330d07ab2e36713a18f71e7d7c90fbb))
* add liveness and readiness health check endpoints ([e97654c](https://github.com/compassion-soup-kitchen/volunteer-app/commit/e97654c9fb16b0dd0356e2052c5207ec701b6c82))


### Bug Fixes

* copy pnpm-workspace.yaml into Docker builder ([#31](https://github.com/compassion-soup-kitchen/volunteer-app/issues/31)) ([adc49aa](https://github.com/compassion-soup-kitchen/volunteer-app/commit/adc49aac3aab785db19adb5b063305c3dcdc9e7b))
* **docker:** bump base image to node:22-alpine for pnpm 11 ([#30](https://github.com/compassion-soup-kitchen/volunteer-app/issues/30)) ([bc99908](https://github.com/compassion-soup-kitchen/volunteer-app/commit/bc999084d9830a0bcc513e324ea759f6a4f99ac5))
* **docker:** use 127.0.0.1 in healthcheck to bypass IPv6 lookup ([#33](https://github.com/compassion-soup-kitchen/volunteer-app/issues/33)) ([f086da5](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f086da54202b684449342b8bd4ae3d237409a304))
* pin HOSTNAME=0.0.0.0 in runtime image so healthcheck can connect ([82e9ace](https://github.com/compassion-soup-kitchen/volunteer-app/commit/82e9ace8149fc170c459e99b3f0a84585579874e))
* pin HOSTNAME=0.0.0.0 so the container healthcheck can connect ([0090b69](https://github.com/compassion-soup-kitchen/volunteer-app/commit/0090b691101502d064d2ff4d5d851fc3a398eca5))

## [1.1.0](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.0.1...v1.1.0) (2026-05-07)


### Features

* add Dockerfile for production build and standalone output configuration ([f9f4b98](https://github.com/compassion-soup-kitchen/volunteer-app/commit/f9f4b989fd3ae2c9c808ff261815de0135adfb9b))
* implement S3-compatible storage for document uploads and management ([5b9cda2](https://github.com/compassion-soup-kitchen/volunteer-app/commit/5b9cda2d81999213bcda8b6a0432468424eef15f))


### Bug Fixes

* update database connection string in Prisma seed file ([e02e6e8](https://github.com/compassion-soup-kitchen/volunteer-app/commit/e02e6e898057a875590c61f8c87a65f88a7b30df))
* update Dockerfile to include full node_modules for Prisma CLI migration ([5080376](https://github.com/compassion-soup-kitchen/volunteer-app/commit/50803768c80c37000ccb516b3bed98b5a9dcedd3))
* update Prisma CLI invocation in Dockerfile for proper migration deployment ([7a79a02](https://github.com/compassion-soup-kitchen/volunteer-app/commit/7a79a022ee88907147fd403b77e95cc7e87c6512))

## [1.0.1](https://github.com/compassion-soup-kitchen/volunteer-app/compare/v1.0.0...v1.0.1) (2026-05-01)


### Bug Fixes

* **eslint:** pin React version to unblock ESLint 10 upgrade ([13af12b](https://github.com/compassion-soup-kitchen/volunteer-app/commit/13af12bcbfe430d4050b81aba3849cc9cfcd195f))

## 1.0.0 (2026-05-01)


### Bug Fixes

* **lint:** resolve all eslint errors and warnings ([bbf7214](https://github.com/compassion-soup-kitchen/volunteer-app/commit/bbf72140ba7f9dc73941eb5921b22bf999f1e69c))
