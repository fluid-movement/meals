---
type: decision
title: A picture that fails to load turns into the placeholder
description: The requirement names broken addresses.
date: "2026-12-23"
issue: 01MAFKTZPJ3G0EM0QWNYSA1TEF
scope:
  - src/lib/components/app/meal-thumb.svelte
---

Before, a broken https address showed the browser's broken image; now it shows what a meal without a picture shows (in the phone meal list: nothing, so that row is as low as other rows without a picture). The large picture on the meal's page is unchanged.
