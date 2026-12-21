---
type: finding
title: /meals/new and edit pages are not refreshed on focus
description: '`isCacheableRequest` excludes them, so focus revalidation never reloads their data.'
date: "2026-12-21"
issue: 01MACG9DCNRTREJD2JHVMMDQVF
---

`invalidateAll` can still reach them through form actions or other navigation. I could not check "typed text survives invalidateAll" there with a focus event, and I did not write a checker for it. A checker needs another way to call `invalidateAll`, for example an action on the page. A throwaway run confirmed the failed-submit path still renders the form.
