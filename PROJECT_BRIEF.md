# Tisha Learning Hub — Project Guide

## Mission
A Bengali-first, mobile-friendly learning platform with practical lessons, exercises, quizzes and learner progress.

## Current build
- Responsive home page and course overview.
- 7-day Excel Beginner to Intermediate path.
- Day 1 video and downloadable workbook (existing assets).
- Days 2–7 Bengali lesson pages with examples, practice checklists and three-question quizzes.
- Quiz pass threshold: 70%; all practice checklist items must be checked before the completion button is enabled.
- Student login and registration through existing Supabase Auth.
- Student dashboard showing completed lessons from Supabase progress records.
- Blog, resources, about, AI Buddy and admin pages remain part of the project.

## Course roadmap
1. Excel Beginner to Intermediate — 7 days: Introduction & Data Entry; Formatting & Basic Formulas; SUM, AVERAGE, COUNT; IF, SUMIF, COUNTIF; Sorting & Filtering; Charts & Data Analysis; Practical Accounting Project.
2. Advanced Excel & Power Query — separate future course.
3. Practical Accounting Project with Excel — separate future course.

## Safety and release rules
- Work on development; do not publish to main without explicit owner approval.
- Preserve existing Supabase project, users and progress records.
- Never commit service-role keys, provider API secrets, passwords or private credentials.
- Enforce admin access using database/backend authorization, not only front-end hiding.
- Do not claim a certificate, quiz result or AI feature works until tested end-to-end.
- Do not run destructive SQL or modify live database policies without reviewed backup and explicit approval.
- Test local links, mobile layout, authentication, progress write/read and AI endpoint before release.

## Visual direction
Deep navy, emerald, soft white and light blue; Noto Sans Bengali and Inter; responsive layouts for low-end phones and slower connections.

## Next priorities
1. Test the new Day 2–7 lesson and quiz flow.
2. Verify Supabase progress table and auth configuration.
3. Improve assignment submission and quiz result persistence.
4. Add course administration and certificate verification only after backend design and security review.
