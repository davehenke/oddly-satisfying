# Addon knowledge base

Lessons and WoW Forever facts collected from every addon made so far. Generated from
`knowledge/ontology.yml` in the addon-requests repo; **don't edit this file in an addon repo**
(it's overwritten). Record new findings in your repo's `CLAUDE.md` instead, under
"Learned in this repo"; they're collected from there into this file.

Trust order: **works** and **missing** were seen on Forever; **differs** means the Classic/retail
docs are wrong for Forever; **unconfirmed** came from docs or Blizzard's source only, so anything
relying on it needs an item in the PR's in-game test checklist.

## Not in the Forever client

- **event LEARNED_SPELL_IN_TAB** (event): Not in the Forever client. Use SPELLS_CHANGED for learning spells and ranks. _Evidence: 0 matches when searching the Forever client binary for the event name (TotemWheel#2)._ `event-learned-spell-in-tab`

## Seen working on Forever

- **addon .tga textures** (texture): Textures shipped in the addon folder load. New image files need a full game restart; /reload shows them blank or green. _Evidence: TotemWheel's section textures in game; the restart need was seen when they were added (TotemWheel#6)._ `addon-tga-textures`
- **CreateMaskTexture with TempPortraitAlphaMask** (texture): Masks icons into circles. _Evidence: TotemWheel's round icons in game (TotemWheel#6)._ `circle-mask`
- **classic action button art (UI-Quickslot2, UI-Quickslot-Depress, ButtonHilight-Square)** (ui): Looks right next to Forever's own bars, with the action-bar hotkey font. _Evidence: owner's in-game screenshots ("looks right") (TotemWheel#6)._ `classic-action-button-textures`
- **`CLICK <Button>:LeftButton` binding in Bindings.xml** (binding): The binding shows in Key Bindings and its key-down reaches a SecureActionButton's wrapped OnClick. Whether `category="ADDONS"` files it under the AddOns section is not confirmed yet. _Evidence: TotemWheel's wheel opens from the bound key in game (TotemWheel#6)._ `click-binding-key-down`
- **event SPELLS_CHANGED** (event): Fires on Forever; enough on its own to rescan learned spells and ranks. _Evidence: In the client binary, and TotemWheel's learned-totem detection works in game (TotemWheel#2, TotemWheel#6)._ `event-spells-changed`
- **frame handle GetMousePosition in snippets** (secure): Returns the cursor as 0-1 fractions of the frame, or nil outside it; measure against a full-screen protected frame. (Per Blizzard source, `handle:SetPoint(p, "$cursor")` places a frame at the cursor; not yet confirmed on Forever.) _Evidence: TotemWheel selects wheel sections with the mouse in game (out of combat) (TotemWheel#6)._ `handle-get-mouse-position`
- **TOC interface number** (client): Forever addons use `## Interface: 16001`. Vanilla 1.x game rules on a modern client: modern `C_*` APIs, Edit Mode, gamepad support. _Evidence: TotemWheel loads and runs with it (owner's in-game screenshots) (TotemWheel#6)._ `interface-16001`
- **Call of the Elements icon (spell 66842)** (game-data): The spell's icon resolves on Forever. _Evidence: TotemWheel's action bar icon in game (TotemWheel#6)._ `spell-66842-icon`
- **C_SpellBook.IsSpellKnown / IsPlayerSpell / IsSpellKnown** (api): Called as a fallback chain (first that exists), they correctly reported which totems a low-level shaman has learned. Which of the three Forever actually has, whether higher ranks are reported, and Mana Tide under its new ID are not confirmed. _Evidence: owner's in-game screenshots (unlearned Water and Air shown grey, Earth's learned totems listed) (TotemWheel#6)._ `spell-known-checks`
- **visibility state driver as a secure clock** (secure): A `visibility` driver of "show" on a protected frame whose wrapped OnShow hides it again gives a tick every state-driver pass; secure snippets can use it as a timer. _Evidence: TotemWheel's dwell switches stage in game (out of combat) (TotemWheel#6)._ `state-driver-ticker-out-of-combat`
- **8-value SetTexCoord to rotate a texture** (texture): Rotates a texture into place without SetRotation or rotated masks (both newer and less certain on Forever); corners outside 0-1 go transparent with CLAMPTOBLACKADDITIVE. _Evidence: TotemWheel's sections appear in the right places in game (TotemWheel#6)._ `texcoord-8-value-rotation`
- **SetVertexColor, ADD blend mode and desaturation on textures** (texture): White addon textures tinted with SetVertexColor take the color; an ADD-blend color texture laid over an icon tints it (a blue add turned Call of the Elements' icon purple); unlearned icons showed grey (desaturated). _Evidence: TotemWheel's colored sections, purple button icon and grey unlearned elements in the owner's in-game screenshots (TotemWheel#6)._ `texture-tinting`

## Unconfirmed on Forever (docs/source only)

- **default action bar button frames and their slots** (ui): Classic frame names and binding commands: ActionButton1-12 (ACTIONBUTTONn), MultiBarBottomLeftButton (MULTIACTIONBAR1BUTTONn, slots 61-72), MultiBarBottomRightButton (2, 49-60), MultiBarRightButton (3, 25-36), MultiBarLeftButton (4, 37-48), MultiBar5/6/7Button (5/6/7, 145-180) where they exist. Each button keeps its slot in `.action`; GetActionInfo and GetActionText (or GetMacroInfo) identify a macro in a slot. SetButtonState on these protected buttons from insecure code in combat is of unknown safety. _Evidence: Classic Era UI source and API docs; TotemWheel's action bar icon not yet tested on Forever (TotemWheel#6)._ `action-bar-button-slots`
- **holding a bound key (key repeat)** (binding): Holding a bound key should send a single key-down (WoW bindings don't normally auto-repeat). Matters for hold-and-release UIs that react to every key-down. _Evidence: standard WoW behavior; not checked on Forever (TotemWheel#2)._ `binding-key-repeat`
- **key-up through a CLICK binding** (binding): A button registered for AnyDown and AnyUp should get both the down and the up click from keyboard, mouse and gamepad buttons (needed for hold-and-release). _Evidence: Blizzard classic_era source (TotemWheel)._ `click-binding-key-up`
- **CreateMacro / EditMacro / PickupMacro** (api): An addon can make a macro with a spell's icon (a file ID from `C_Spell.GetSpellTexture` or an icon name) and put it on the cursor for the player to drop on a bar. CreateMacro fails when the macro list is full, so pcall it and fall back from account-wide to per-character. Out of combat only. _Evidence: Classic Era API docs (TotemWheel#6)._ `create-macro-pickup`
- **event LEARNED_SPELL_IN_SKILL_LINE** (event): The name is in the Forever client binary; no addon has registered it yet. _Evidence: client binary string search (TotemWheel#2)._ `event-learned-spell-in-skill-line`
- **events PLAYER_REGEN_ENABLED / PLAYER_REGEN_DISABLED** (event): TotemWheel registers PLAYER_REGEN_ENABLED to apply deferred work after combat and loads on Forever, but it hasn't been seen firing. PLAYER_REGEN_DISABLED isn't confirmed in the client, so TotemWheel detects combat start with a `[combat] 1; 0` state driver instead. _Evidence: TotemWheel loads in game with the event registered; firing not observed (TotemWheel)._ `event-player-regen`
- **GetGamePadState / IsGamePadEnabled in restricted snippets** (secure): Classic Era exposes them to snippets (`GetGamePadState()` = `C_GamePad.GetDeviceMappedState()`, `sticks[1]` left, `[2]` right, each x, y, len; `y > 0` should be up). On Forever only `C_GamePad.GetDeviceMappedState` was found as a string, but they may be defined in Blizzard Lua that isn't on disk. An undefined global reads as nil in a snippet, so guard with `X and X()`. Reading the stick doesn't stop it moving the camera or character. _Evidence: Blizzard classic_era source plus client binary string search (TotemWheel)._ `gamepad-state-in-snippets`
- **Mana Tide Totem spell ID and removed totems** (game-data): Community data lists Mana Tide Totem as baseline at 58 with ID 1325256 (old talent IDs may not resolve), and Fire Nova and Tranquil Air totems as removed. Spell IDs can differ from vanilla. _Evidence: community data scan (TotemWheel)._ `mana-tide-id`
- **StartMoving / StopMovingOrSizing on a protected frame** (ui): Out of combat, an insecure mouse-enabled child's OnMouseDown/OnMouseUp should be able to drag a protected parent; in combat moving it is presumably blocked. _Evidence: Classic Era API docs; TotemWheel's move mode not yet tested on Forever (TotemWheel#6)._ `move-protected-frame`
- **/castsequence and the multi-cast totem bar API (SetMultiCastSpell, GetMultiCastTotemSpells)** (api): Reported as present in the Forever client; no addon has used them yet. _Evidence: TotemWheel's notes on the client (not tested in game) (TotemWheel)._ `multicast-totem-api`
- **SetOverrideBindingClick on an action slot's keys** (binding): Overriding a slot's keys (every key `GetBindingKey(command)` returns) to click a secure button should deliver both down and up, so the slot's key works as a hold-and-release key. Bindings can't change in combat. _Evidence: Classic Era API docs (TotemWheel#6)._ `override-binding-click-hold`
- **RegisterEvent with an unknown event** (client): Throws "Attempt to register unknown event"; at file load that stops the rest of the addon loading. So one wrong event name can break the whole addon. _Evidence: standard WoW client behavior; not yet seen on Forever (TotemWheel removed the bad event before testing) (TotemWheel#2)._ `register-unknown-event-throws`
- **SecureActionButton `type=spell` with a spell name** (secure): `SECURE_ACTIONS.spell` casts by ID if the `spell` attribute is a number, otherwise via CastSpellByName; a name without a rank should cast the highest learned rank. _Evidence: Blizzard classic_era SecureTemplates.lua; casting from TotemWheel not yet seen on Forever (TotemWheel#2)._ `secure-spell-cast-by-name`
- **SecureStateDriverManager pass timing** (secure): Passes run on frame boundaries, so each interval is `updatetime` rounded up to whole frames (about half a frame long on average). MODIFIER_STATE_CHANGED, ACTIONBAR_PAGE_CHANGED, PLAYER_TARGET_CHANGED, PLAYER_REGEN_DISABLED/ENABLED, GROUP_ROSTER_UPDATE and a few others force an extra pass on the next frame. Setting `updatetime` only changes the throttle and doesn't restart the running countdown. Once any driver is registered the manager runs all the time. RegisterStateDriver resolves the driver immediately, inside the caller's code. `visibility` drivers call Show/Hide on every pass; other drivers set the attribute only when the value changes. _Evidence: Blizzard classic_era SecureStateDriver.lua; TotemWheel's tick-based dwell works in game, but the timing details aren't measured on Forever (TotemWheel)._ `state-driver-manager-timing`
- **`_onstate-<x>` newstate type** (secure): Driver values go through `tonumber(v) or v`, so `"[combat] 1; 0"` delivers the number 1, not "1". Compare with numbers (TotemWheel had a snippet that never fired because of this). _Evidence: Blizzard classic_era SecureStateDriver.lua (TotemWheel)._ `state-driver-newstate-number`
- **state driver ticker in combat, and SecureStateDriverManager updatetime** (secure): The ticker should keep running in combat, and setting the manager's `updatetime` attribute (from secure code only) should speed passes up from 0.2 s. _Evidence: Blizzard classic_era source (TotemWheel)._ `state-driver-ticker-in-combat`
- **SecureActionButton useOnKeyDown attribute** (secure): `useOnKeyDown=false` makes the button act on release (falls back to CVar ActionButtonUseKeyDown); addon-clicked buttons get no isKeyPress. _Evidence: Blizzard classic_era SecureTemplates.lua (TotemWheel)._ `use-on-key-down-false`
- **scripts SecureHandlerWrapScript can wrap, and RegisterAutoHide** (secure): Wrappable are OnClick, PreClick, PostClick, OnDoubleClick, OnEnter, OnLeave, OnShow, OnHide, OnMouseWheel, OnDragStart, OnReceiveDrag and OnAttributeChanged; not OnUpdate or OnGamePadStick. The hover driver (RegisterAutoHide) counts down only after the cursor leaves its frames, so it can't time a stick or "stay inside an area". _Evidence: Blizzard classic_era Blizzard_RestrictedAddOnEnvironment source (TotemWheel)._ `wrappable-secure-scripts`

## Lessons

### design

- Settings changed in combat are saved and applied on PLAYER_REGEN_ENABLED, and the command says so ("saved; will apply when you leave combat"). _(TotemWheel)_ `combat-deferred-settings`
- When choosing between designs, prefer the one that relies on the fewest mechanisms not yet confirmed on Forever, even if another is slightly more precise (e.g. one tick-based clock for both mouse and stick rather than adding a hover-driver timer for the mouse). Every extra unconfirmed API adds to the in-game test checklist and another way the addon can fail. _(TotemWheel)_ `fewest-unconfirmed-mechanisms`
- Keep a schema number in SavedVariables and migrate old values on login (e.g. a changed default, only where the saved value equals the old default), so players' saved settings survive redesigns. When renaming a setting value, keep accepting the old name as an alias. _(TotemWheel)_ `saved-variables-schema`
- Detect learned spells at runtime from all rank IDs, take the name and icon from the first ID that is known, and cast by localized name (casts the highest learned rank). Rescan on SPELLS_CHANGED, deferred to after combat. _(TotemWheel)_ `spells-by-name`

### events

- Call modern `C_*` functions with a fallback to the old global, e.g. `C_SpellBook.IsSpellKnown` then `IsPlayerSpell` then `IsSpellKnown`, or `C_AddOns and C_AddOns.GetAddOnMetadata or GetAddOnMetadata`. _(TotemWheel)_ `c-namespace-fallbacks`
- Before registering an event or relying on an API, check it exists on Forever (search the client binary for the name, or find a Forever addon that uses it). A missing name in the binary is conclusive for events but not for Lua-defined APIs. _(TotemWheel#2)_ `check-events-in-binary`

### input

- Default stick selection to the right stick (the left one walks the character), with a deflection threshold of 0.5; the mouse uses its offset from where the key went down with a center dead zone (so it works wherever the UI is anchored). Players let go of the stick and the button together, so on release with a centered stick use the previous tick's stick selection (one-tick grace); the mouse needs no grace. Holding the right mouse button (mouselook) freezes the cursor, so mouse selection can't work then. _(TotemWheel)_ `controller-defaults`
- Hold-and-release UIs must survive a lost key-up (alt-tab, chat box focus). TotemWheel re-opens fresh on a new key-down (ignoring it let a quick tap act on the stale selection), auto-closes after 30 s, and a key-down never casts. _(TotemWheel)_ `lost-key-up`

### pipeline

- With claude-code-action, use checkout `persist-credentials: false` plus a git `insteadOf` rewrite for fetches; otherwise Claude's pushes go out as github-actions[bot] and the review workflow needs manual approval. _(TotemWheel)_ `ci-push-identity`
- Give Claude workflows a per-issue/PR concurrency group with `queue: max`; the default keeps only one waiting run and silently cancels earlier waiting @claude requests. Put the group on the job, after its `if`, so non-@claude comments never join the line. _(TotemWheel)_ `ci-queue-max`
- On every follow-up push, rewrite the PR description so its summary, checklist and screenshots match the code (reviewers and testers read the description, not the comment history), and tag the tester only once the screenshots are pushed and embedded. _(TotemWheel)_ `pr-description-current`
- Release notes come from the merged PR's Summary section, so write that section for the player, not about internals. _(TotemWheel)_ `release-notes-from-summary`

### secure-code

- Put all in-combat logic in secure snippets and use the same path out of combat too, so testing out of combat exercises the combat code. Insecure code only sets config attributes (out of combat) and draws. _(TotemWheel)_ `one-secure-path`
- RegisterStateDriver resolves the driver immediately inside the calling (insecure) code. Register and Hide() first, then SecureHandlerWrapScript, so no snippet runs tainted; the first snippet run is then the manager's own pass. _(TotemWheel)_ `register-driver-before-wrap`
- Never SetAttribute on shared Blizzard secure frames (like SecureStateDriverManager) from plain addon code; it can taint their handlers and block actions for every addon. Do it from a secure snippet. _(TotemWheel)_ `secure-only-global-attributes`
- To time something in secure code (e.g. a dwell), count state-driver ticks. For finer ticks, set the manager's `updatetime` from secure code once per session (a one-shot visibility-driver primer at login, and again on each use) and never set it back: a change doesn't restart the running countdown, so restoring 0.2 s makes the next use up to 0.2 s late. Request slightly less than the tick you want, since passes round up to whole frames, and expect extra passes on target, modifier, combat and group events. The cost is that every state driver in the UI runs more often. _(TotemWheel)_ `secure-tick-timing`
- Restricted snippets can't call GetTime or any clock, define functions, or build tables with {}; share code through header attributes and owner:RunAttribute. There is no OnUpdate to wrap; state drivers are the only secure clock. _(TotemWheel)_ `snippet-limits`

### testing

- A browser mock of the UI rendered with Playwright gives every PR screenshots before anyone has tested in game; label them as a mock and keep sizes and colors in step with the Lua. Embed a stable-named set in the README, regenerated on every PR that changes visuals, and keep the tester's real in-game screenshots next to them. _(TotemWheel)_ `mock-screenshots`
- Test addon logic offline in Lua 5.1 with stubbed WoW APIs (tools/test.lua). Make the stub RegisterEvent throw on events not known on Forever, emulate any Blizzard timing you depend on (e.g. the state-driver manager's timer), make unset lowercase fields on stub frames read nil as in game, and flag any snippet that runs inside a RegisterStateDriver called from addon code (it would run tainted). _(TotemWheel)_ `offline-snippet-tests`

### ui

- An addon can't put its own frame in an action bar slot (slots hold spells, items, macros). To make a "button on the bar", create a macro and override-bind that slot's keys to your secure button. Find the slot by polling the default bar buttons (their `.action`, a macro with your name), override every key of the slot's binding command, and rebuild only when the key set changes and only out of combat. Mark the slot with plain overlay textures rather than calling SetButtonState on Blizzard's protected buttons. Bar addons (Bartender, Dominos) use their own bindings. _(TotemWheel#6)_ `action-bar-slots`
- Generate shape textures with a script (e.g. pure Lua writing uncompressed 32-bit TGA, white with only alpha varying) instead of hand-drawing them, tint them with SetVertexColor, and rotate with 8-value SetTexCoord. One file then serves every color, and the mock can draw the same shapes from the same numbers. _(TotemWheel#5, TotemWheel#6)_ `generated-textures`
- To let the player place a frame: a move command (refused in combat) shows it with an insecure mouse-enabled child that calls StartMoving/StopMovingOrSizing, the frame's normal function is off meanwhile, the center is saved in SavedVariables relative to UIParent's center with SetUserPlaced(false), and move mode ends by itself at combat start (via a `[combat]` state driver when the frame is protected). _(TotemWheel#6)_ `move-mode`
- SetPoint offsets are in the frame's own scale, so divide them by the scale when anchoring a scaled frame or re-anchoring a child enlarged on hover. _(TotemWheel)_ `scaled-setpoint-offsets`
- Draw selectable areas in exactly the shape the code picks from (a radial menu as arc sections, not dots with a highlight); the tester found round nodes misleading once selection was by angle. _(TotemWheel#5)_ `visuals-match-hit-zones`

## Addons

| Addon | Status | What it does |
| --- | --- | --- |
| [TotemWheel](https://github.com/davehenke/TotemWheel) | testing | Two-stage radial totem picker for shamans (hold a key or an action bar slot's key, dwell on an element, release on a totem to cast), mouse and controller. |
