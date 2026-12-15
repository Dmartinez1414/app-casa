# SinDramas — V54

## Presentation and behavior
- index.html: semantic markup and ordered script entry points.
- estilos.css, layout-v45.css, design-v54.css: visual layers; use design tokens for future themes.
- app-ui.js: existing UI rendering, navigation, task and shopping interactions, extracted unchanged from index.html. Classic script, not ES module: shared globals are intentional for compatibility.
- bootstrap.js: service worker registration.
- core-state.js: shared state helpers; cloud.js: persistence and realtime; auth.js: authentication; calendar.js, wishes.js, inventory.js: feature logic.

## DOM contracts for redesigns
Preserve unique IDs and semantic form controls. In particular authScreen, authForm, appContent, inicio, tareas, casa, compra, calendario, deseos, taskForm, taskFormDialog, taskTitle, taskOwner, taskDate, taskRepeat, taskCategory, tasksList, homeTasks, shoppingForm, shoppingFormDialog, productName, productQuantity, productOwner, shoppingList, calGrid, calDayDialog, calDialog, homePlans and sdStatus. Preserve data-section, data-owner, data-edit-task, data-open-entry, data-close-entry and active/hidden/open state semantics. This is a starting list, not exhaustive: inspect all JS selectors before changing markup. Preserve script order and avoid renaming shared globals. Events sd-context, sd-section, sd-data-changed, sd-tasks-refreshed and sd-remote-changed connect modules.

## Release procedure
Create a backup and feature branch, change visual layers first, run core and browser workflows, review mobile appearance, then integrate only after validation. Never put private credentials or household data in GitHub. Git history is not a database backup. Realtime browser tests use simulated responses.

## Remaining work
UI rendering still contains HTML templates and some inline styling. Extracting scripts is a first step, not complete separation of presentation from behavior.
