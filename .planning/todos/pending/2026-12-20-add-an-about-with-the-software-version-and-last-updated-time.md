---
created: 2026-12-20T19:55:17.881Z
title: Add an About with the software version and last-updated times
area: ui
severity: minor
source: Mark, in the session (2026-12-20)
files: []
---

## Problem

Mark: "We need an About that contains info about the software version and last updated timestamp."

It came up while updating the iPad and the Mac to the Phase 17 build before the device checks: today nothing in the app says which build a device is running, or when it changed, so Mark cannot confirm both devices are on the same build.

Mark's answer on "last updated" (2026-12-20): both. Show the time the running build was made, which is the same on every device on that build, and the time this device last took the build (pressed Update).

## Solution

TBD. Where the About lives (its own page, or a block on This device), the words, and what "software version" shows are design decisions for Sid and Mark before any build. A page new in v2.1 takes its controls from `app/src/ui/library/`.
