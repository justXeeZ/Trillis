# Component, Hook & Token Registry

Check this registry during the **Reuse-First Gate** ([`CHANGE_PROTOCOL.md`](./CHANGE_PROTOCOL.md)) before creating new UI components, hooks, utility helpers, or CSS tokens.

---

## 1. Shared UI Components

### UI Primitives (`src/components/ui/`)
| Component / Module | Path | Purpose & Usage Notes |
|---|---|---|
| `Button` | `src/components/ui/Button.tsx` | Semantic button primitive (`primary`, `secondary`, `solid`, `danger-solid`, `dashed`; optional `tone`: `neutral`, `amber`, `peach`, `teal`; sizes `xs`, `sm`, `md`; optional `touchTarget44`, `touchTargetCompact`). |
| `AlertBanner` | `src/components/ui/AlertBanner.tsx` | Shared full-width status/validation banner (`danger`, `warning`, `success`, `info`) with semantic icon and optional `X` dismiss button (`TOUCH_TARGET_44_CLASS`), used by `EditorStickyBar` and `AssessmentBuilderModal`. |
| `SegmentedFilterTray` | `src/components/ui/SegmentedFilterTray.tsx` | Shared `--surface-inset` segmented filter tray (`--solid-bg` / `--solid-text` active state, `TOUCH_TARGET_44_CLASS`), used by `ProgressStrip` and `AssessmentResultsPhase`. |
| `DangerButton` | `src/components/ui/DangerButton.tsx` | Semantic danger-outline delete/remove button (`--status-danger-*` / `--danger-solid-*`; sizes `xs`, `sm`, `md`; optional `touchTarget44`, `touchTargetCompact`). |
| `DisclosureButton` | `src/components/ui/DisclosureButton.tsx` | Shared expandable/collapsible toggle wrapping `Button` with `expanded`, `aria-expanded`, and `direction` (`vertical` `ChevronDown`/`ChevronUp`, `left` `ChevronLeft`, `right` `ChevronRight`); used across `AssessmentBuilderModal`, `AssessmentPreviewPane`, `AssessmentActivePhase`, and `PrerequisitePicker`. |
| `ModalSideDrawer` | `src/components/ui/ModalSideDrawer.tsx` | Shared in-modal slide-over drawer (`left` or `right` edge, scoped between modal header & footer over tabs, scrim + directional close chevron button); used for mobile `Questions` navigation in `AssessmentBuilderModal` (`Edit` & `Preview` on right) and `AssessmentActivePhase`. |
| `DialogHeader` | `src/components/ui/DialogHeader.tsx` | Shared compact modal header with circular (`rounded-full`) semantic icon badge (`accent` / `warning` / `danger`), title, optional subtitle, and optional `X` close button (`TOUCH_TARGET_44_CLASS`). |
| `FilePickerButton` | `src/components/ui/FilePickerButton.tsx` | Shared accessible file-picker trigger (`buttonClass` + `sr-only` `<input type="file">`) that resets `value` after selection; used across `MaterialUploadPanel`, `MaterialInteractivePanel`, `ImportCourseDialog`, `ProgressBackupDialog`, `AssessmentSettingsBar`, and `QuestionEditorPane`. |
| `EmptyState` | `src/components/ui/EmptyState.tsx` | Shared `.dashed-box` empty-state container (`text-[var(--text-muted)]`, optional `role="status"`), used in `MaterialList`, `CatalogPage`, and `AssessmentResultsPhase`. |
| `TrillisWordmark` | `src/components/ui/TrillisWordmark.tsx` | Inline `Trillis` wordmark (`assets/trillis-wordmark*.svg`) with `useId()`-scoped gradients whose stops use `--logo-*` tokens (`:root` / `.dark` in `index.css`); used in the `CatalogPage` hero. |
| `TrillisLogo` | `src/components/ui/TrillisLogo.tsx` | Inline light Trillis SVG logo (`assets/Trillis.svg`) with `useId()`-scoped gradient IDs and optional `decorative` prop; used in `Navbar`. |
| `CodeBlock` | `src/components/ui/CodeBlock.tsx` | Syntax-highlighted `<pre><code>` viewer backed by `syntaxHighlight.ts` and `--syntax-*` tokens (`--surface-inset`, `--border-subtle`, optional `wrap`), used in `DataFormatsSections`. |
| `FormField` | `src/components/ui/FormField.tsx` | Standard form field wrapper (`<label>`, optional `headerRight`, hint, and `role="alert"` inline error). |
| `buttonStyles` | `src/components/ui/buttonStyles.ts` | Exports `TOUCH_TARGET_44_CLASS` (`44×44px` `< sm` `::after` hit area), `TOUCH_TARGET_COMPACT_CLASS` (`-inset-x-0.5` × `44px` `< sm` compact hit strip), `buttonClass`, `dangerButtonClass`, `ghostIconButtonClass` (`neutral` / `danger` / `purple` icon-only actions without hover background fills), and variant/size/tone types (`ButtonTone` for `dashed`). |
| `formFieldStyles` | `src/components/ui/formFieldStyles.ts` | Exports `fieldInputClass` (`xs` / `sm`, `hasError` state, `--surface-inset` / `--border-strong` / `--border-focus`). |

### App Shell, Navigation & Catalog
| Component | Path | Purpose & Usage Notes |
|---|---|---|
| `Navbar` | `src/components/Navbar.tsx` | Global sticky always-dark top bar (`TrillisLogo`, `BRAND.shortName`, bookmarks count, search trigger, theme cycler, `+ New Course`), compact on `< sm` to avoid 375px collisions. |
| `ErrorBoundary` | `src/components/ErrorBoundary.tsx` | Root React error fallback wrapping `<App />` in `src/main.tsx`. |
| `CourseNotFoundView` | `src/components/CourseNotFoundView.tsx` | Shared semantic not-found state used by `CoursePage`, `CourseEditorPage`, and `NotFoundPage` (`*` route). |
| `NotFoundPage` | `src/pages/NotFoundPage.tsx` | 404 fallback route (`*` in `src/App.tsx`) wrapping `CourseNotFoundView`. |
| `CourseCard` | `src/components/CourseCard.tsx` | Catalog card with neutral `course.code` badge, `formatCourseTerm`, counts, progress bar (`1%–99%` purple, `100%` green), and icon-only `ghostIconButtonClass` Edit/Delete/Bookmark actions in the top row. |
| `SearchModal` | `src/components/SearchModal.tsx` | Global `Ctrl/Cmd+K` and `/` command palette searching courses, departments, chapters, lessons, and supplements inside `ModalShell`. |
| `ModalShell` | `src/components/ModalShell.tsx` | Shared modal backdrop (`--backdrop-modal`), surface card, reference-counted `document.body` scroll lock (`overscroll-contain`), `useDialogFocus` wiring, and `center`/`top` alignment. |
| `ModalLoadingFallback` | `src/components/ModalLoadingFallback.tsx` | `<Suspense>` fallback overlay for lazy-loaded modals (`MaterialViewerModal`, `AssessmentRunnerModal`, `AssessmentBuilderModal`, `ImportCourseDialog`). |
| `ConfirmDialog` | `src/components/ConfirmDialog.tsx` | Shared confirmation modal built on `ModalShell` and `DialogHeader`; supports `variant="danger"` (destructive actions) and `variant="external"` (leaving-app confirmation with target hostname/URL preview). |
| `ProgressBackupDialog` | `src/components/ProgressBackupDialog.tsx` | Per-course (`CoursePage`) and all-courses (`CatalogPage`) progress JSON download & restore modal (`ModalShell`, `DialogHeader`, `FilePickerButton`, `"Remove file"` reset, 50 MB pre-read guard, `downloadBlob`). |

### Course Study Views & Drawers
| Component | Path | Purpose & Usage Notes |
|---|---|---|
| `CourseHeader` | `src/components/CourseHeader.tsx` | Course page header with `.link-dotted` `All Courses` link, metadata pills, `Course Tree` / `Syllabus Checklist` tabs, `flex-nowrap` single-line mobile top row, and responsive action controls (`touchTargetCompact` on extra actions; `touchTarget44` / `TOUCH_TARGET_44_CLASS` on mobile toggle & bookmark). |
| `ProgressStrip` | `src/components/ProgressStrip.tsx` | Completion summary (`% Done`: neutral `0%`, orange `1%–99%`, green `100%`), `ItemStatusBadge` counts, and `SegmentedFilterTray` status filter pills (`ProgressStatsBadges`, `StatusFilterPills`). |
| `CourseTreeCanvas` | `src/components/CourseTreeCanvas.tsx` | Interactive memoized SVG roadmap (`EdgesLayer`, `ChapterNode`, `LessonNode`, `SupplementNode`, `renderContainerProgressBadge`) with zoom (`50%–250%`), `< sm` fit-to-width, pinch-to-zoom, 2D pointer panning, static `24px` dot-grid on `framed` mode (`--canvas-grid-dot`), filter dimming, hover highlight, and status triggers. |
| `ChecklistView` | `src/components/ChecklistView.tsx` | Linear collapsible syllabus checklist grouped by `ChecklistSpineCard` entries (chapters & spine supplements expanded by default). |
| `ChecklistSpineCard` | `src/components/ChecklistSpineCard.tsx` | Shared collapsible spine entry card (`amber` / `teal`) used by `ChecklistView` for chapters and spine supplements. |
| `ItemStatusBadge` | `src/components/ItemStatusBadge.tsx` | Exports `ItemStatusIcon` (`done` / `learning` / `skipped` / `todo`) and `ItemStatusBadge` (`Learning` / `Skipped` pills) shared across `ChecklistView`, `ChecklistSpineCard`, `DrawerChildList`, and `ProgressStrip`. |
| `DrawerShell` | `src/components/DrawerShell.tsx` | `sm:max-w-[600px]` right slide-over dialog shell (`z-40` backdrop, `z-[45]` panel, `--backdrop-drawer`, `h-dvh`, header/body/footer slots, and `useDialogFocus`). |
| `CourseItemDrawer` | `src/components/CourseItemDrawer.tsx` | Unified drawer for parent/leaf chapters, sub-lessons, spine parent supplements, and child/leaf supplements (`Materials` / `Overview` / `Notes` tabs, `.link-dotted` breadcrumbs, `cursor-pointer` + URL-only dotted hover underline on external custom links). |
| `DrawerChildList` | `src/components/DrawerChildList.tsx` | Sub-lesson and child-supplement list inside `CourseItemDrawer` with inline `done` checkmark toggles and `ItemStatusIcon`. |
| `DrawerNavFooter` | `src/components/DrawerNavFooter.tsx` | Sticky Prev/Next drawer footer and desktop/tablet (`hidden md:block`) keyboard shortcut legend (`L`/`D`/`S`/`←`/`→`/`Esc`). |
| `RecommendedPrerequisites` | `src/components/RecommendedPrerequisites.tsx` | Prerequisite navigation chips styled with the target item's accent tint (`--tag-*-bg/45` + `--tag-*-border`), canonical `ChX` / `ChX / LY` position tags (`courseIds.ts`), and status icon. |
| `StatusSegmentedControl` | `src/components/StatusSegmentedControl.tsx` | Segmented toggle for `learning` / `done` / `skipped` (+ optional `Reset`, plus `compactMobile` for single-line `< sm` drawer headers). Use `itemRole="menuitem"` in popovers, `"button"` in drawers. |
| `QuickStatusPill` | `src/components/QuickStatusPill.tsx` | Floating status popover anchored to right-clicked / `M` / `Shift+F10` / hovered SVG nodes. |
| `ExportCourseDialog` | `src/components/ExportCourseDialog.tsx` | `.course.zip` / `.course.json` export modal (`ModalShell`, `downloadBlob`) with uploaded-file bundling toggle and size summary. |

### Materials, Math, Viewer & Assessments
| Component | Path | Purpose & Usage Notes |
|---|---|---|
| `ResourceBadge` | `src/components/ResourceBadge.tsx` | Category pill for `LessonResource.kind` backed by `RESOURCE_BADGE_STYLES` (used in lists, modals, and `DataFormatsSections`). |
| `RecommendedGroupBox` | `src/components/RecommendedGroupBox.tsx` | Shared `.recommended-group-box` + purple star container used in `MaterialList`, `CatalogPage`, and `MaterialsEditor`. |
| `MaterialList` | `src/components/MaterialList.tsx` | Renders resource rows (`cursor-pointer`, dotted title hover underlines) or `EmptyState`; pins `recommended: true` inside `RecommendedGroupBox`, shows `Best: XX%` scores, launches `ConfirmDialog` (`variant="external"`) for external links, and lazy-loads `MaterialViewerModal` / `AssessmentRunnerModal`. |
| `RichMathText` | `src/components/RichMathText.tsx` | Safe mixed prose + KaTeX renderer using `tokenizeMathText`, `renderMathToHtml` (`trust: false`), and lazy-loaded `katex/dist/katex.min.css`. |
| `MaterialViewerModal` | `src/components/viewer/MaterialViewerModal.tsx` | Lazy-loaded viewer modal orchestrating `ViewerShell`, `useStoredFileLoader`, `viewerRegistry`, audio-only `.mp4`/`.m4v` handoff, and `ExternalEmbedView`. |
| `ViewerShell` & Shared Kit | `src/components/viewer/shared/*` | `ViewerShell` (`compact` fallback sizing, expand toggle, LIFO `Escape` stack), capability-driven adaptive edge-balanced `ViewerToolbar` (`viewerToolbarTypes`, `ViewerToolbarDivider`), `ViewerToolbarButton` (`h-7`, purple active state), `ViewerPageNav`, `ViewerZoomControls` (clickable `%` reset, mobile-visible `Fit Page`, optional `splitFitGroup`), `ViewerSearchBar` (toolbar button + floating top search pill), smooth animated `ViewerSidePane` (`inert`/`aria-hidden` when closed + mobile drawer with `X`), `ViewerFloatingPill`, `ViewerRangeSlider`, `PreviewSourceTabs`, `ReadingTintToggle`, `ViewerErrorCard`, `ViewerLoadingState`, `useStageFullscreen`, `useViewerKeyboardScroll`. |
| `viewerRegistry` & `useStoredFileLoader` | `src/components/viewer/viewerRegistry.ts`, `useStoredFileLoader.ts` | Pluggable `React.lazy` viewer registry for all 13 `ViewerKind` categories plus pre-read size/magic-byte validation (`sniffFileMagic`) and synchronous `fileId` Blob URL lifecycle management. |
| `UnsupportedFileCard` & `UnsupportedViewerView` | `src/components/viewer/UnsupportedFileCard.tsx`, `UnsupportedViewerView.tsx` | Cardless compact fallback view on ambient purple radial glow (`describeFallbackFormat`, `mimeType · sizeBytes`, `Download` CTA). |
| `VideoViewerView` / `VideoPlayerView` | `src/components/viewer/player/VideoViewerView.tsx`, `VideoPlayerView.tsx` | Cinema-dark `<video>` player with auto-hiding bottom scrim, `MediaControlBar`, 4-corner `useStageFullscreen`, `.ogv` Theora codec-unsupported fallback, and `.mp4`/`.m4v` audio-only handoff. |
| `AudioViewerView` / `AudioPlayerView` | `src/components/viewer/player/AudioViewerView.tsx`, `AudioPlayerView.tsx` | Cardless Tactile Studio Deck (`--surface-1` + ambient radial purple glow, no standalone `Music` badge) with circular `--cta-bg` Play/Pause, `<AudioVisualizer>`, and docked `MediaControlBar`. |
| `AudioVisualizer` | `src/components/viewer/player/AudioVisualizer.tsx` | 32-bar DPR-scaled `<canvas>` mirrored centerline visualizer (`--accent-purple`) with spatial/temporal smoothing, smooth ~350 ms pause settle-to-rest, and `prefers-reduced-motion` static wave. |
| `MediaControlBar` & Helpers | `src/components/viewer/player/MediaControlBar.tsx`, `PlaybackSpeedMenu.tsx`, `useMediaElement.ts`, `useMediaPlayback.ts`, `useAudioAnalyser.ts`, `formatMediaTime.ts` | Shared video/audio controls (`ViewerRangeSlider` seek & volume, clickable Elapsed / `-Remaining` toggle, `0.5x–2x` `PlaybackSpeedMenu`, CORS-safe `useAudioAnalyser`, element-state `useMediaElement`). |
| `ImageViewerView` & `ImageLightboxModal` | `src/components/viewer/image/ImageViewerView.tsx`, `imageTransform.ts`, `ImageLightboxModal.tsx` | Pannable `.viewer-dotted-canvas` image viewer (25%–500% zoom, clickable `%` reset in `ViewerFloatingPill` without standalone `100%` pill, 4-way arrow-key pan via `panBy`, monotonic 90° rotation, 4-corner fullscreen, `<img>`-isolated `.svg` Preview + Source `ViewerToolbar`) and `QuestionHeaderImage` lightbox. |
| `CodeTextViewerView` | `src/components/viewer/code/CodeTextViewerView.tsx` | Capability-driven docked `ViewerToolbar` with monochrome category icons, line numbers, arrow-key scroll, `ViewerSearchBar`, word wrap, Copy, `dir="auto"`, non-executing `.xml` display, and `2 MB` / `10,000`-line cap. |
| `WebMarkupViewerView` | `src/components/viewer/web/WebMarkupViewerView.tsx` | Capability-driven `ViewerToolbar` and sandboxed `.html`/`.htm` viewer (`<iframe sandbox="" srcDoc={buildSandboxedHtmlSrcDoc(...)} referrerPolicy="no-referrer" />`, Source tab with arrow-key scroll). |
| `PdfViewerView` & PDF Modules | `src/components/viewer/pdf/PdfViewerView.tsx`, `PdfPageCanvas.tsx`, `PdfOutlineDrawer.tsx`, `usePdfDocument.ts` | Client-side `pdfjs-dist` viewer with local Vite `?url` worker, 7-page LRU canvas pool, selectable text layer, animated `ViewerSidePane` outline (debounced Fit recalculation, purple active highlight), `ViewerPageNav`, clickable `%` reset, arrow-key scroll/page nav, `ViewerSearchBar`, `ReadingTintToggle`, password prompt, and guarded links. |
| `MarkdownViewerView` & `NotebookViewerView` | `src/components/viewer/markdown/MarkdownViewerView.tsx`, `NotebookViewerView.tsx`, `markdownRenderer.ts`, `ansiParser.ts`, `notebookTypes.ts` | Capability-driven `ViewerToolbar` + arrow-key scroll for GFM + KaTeX (`trust: false`) + `DOMPurify` Markdown viewer (`Preview \| Source` + `ViewerSearchBar`) and `nbformat` 4.x Jupyter Notebook viewer (ANSI outputs, raster plots, `ViewerSearchBar`, clean horizontal code blocks without `Wrap` clutter). |
| `SpreadsheetViewerView` & Parsers | `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx`, `spreadsheetViewHelpers.ts`, `csvParser.ts`, `workbookParser.ts`, `xmlHelpers.ts`, `xlsxTheme.ts`, `xlsxNumberFormat.ts`, `xlsxStyles.ts`, `odsParser.ts` | Capability-driven `ViewerToolbar` (`50%–200%` zoom + clickable `%` reset, `Wrap`, `Copy CSV`), faithful white sheet canvas (`--viewer-sheet-*`) across Light/Dark modes, `.xlsx`/`.ods`/`.csv`/`.tsv` tabular viewer with OOXML theme/tint/indexed colors, borders, alignment, number formats, column/row sizing, ODS `styles.xml` inheritance, 4-way arrow-key cell navigation (with merged cell skipping & `Escape` clear), labeled `Sheets` tabs using `--accent-purple-soft-bg` pill highlight without bottom border, search filter, column sort, and `10k × 100` caps. |
| `DocxViewerView` & `EpubViewerView` | `src/components/viewer/document/DocxViewerView.tsx`, `docxSanitize.ts`, `EpubViewerView.tsx`, `epubParser.ts` | Post-sanitized `docx-preview` reader (animated heading Outline pane, `ViewerPageNav`, `Fit Page`, padding-compensated Fit Width, `25%–300%` 25% step zoom, clickable `%` reset, arrow-key nav, `ViewerSearchBar`, `ReadingTintToggle`) and `@zip.js/zip.js` + `DOMPurify` EPUB 2/3 reader (`Contents` with `PanelLeft`, chapter `ViewerPageNav`, `ViewerSearchBar`, clickable `16px` font scale reset, arrow-key nav). |
| `SlideDeckViewerView` & Slides Modules | `src/components/viewer/slides/SlideDeckViewerView.tsx`, `SlideCanvas.tsx`, `pptxParser.ts`, `pptxTypes.ts` | Custom `@zip.js/zip.js` OOXML `.pptx` viewer with theme colors, shapes, tables, images, unified docked `ViewerToolbar` + inner-viewport `ResizeObserver` Fit recalculation (computed padding, Fit-mode `overflow-hidden`, memoized `SlideCanvas`, clickable `%` reset, `50%–250%`), animated bottom thumbnail strip (`aria-hidden`/`inert` when closed), Speaker Notes `ViewerSidePane`, arrow-key scroll/slide nav, and anchored 4-corner fullscreen `ViewerFloatingPill`. |
| `ViewerEmbedContent` | `src/components/viewer/ViewerEmbedContent.tsx` | External embed iframe renderer (YouTube/Vimeo `bg-black` letterbox + `allow=`, `no-referrer` Drive/Docs/OneDrive, non-embeddable `noopener noreferrer` fallback card). |
| `QuestionHeaderImage` | `src/components/assessment/QuestionHeaderImage.tsx` | Shared IndexedDB image blob loader (`URL.revokeObjectURL` cleanup) + safe `http(s)://` `<img>` (`referrerPolicy="no-referrer"`) with click-to-zoom `ImageLightboxModal` (`zoomable = true`) used by `QuestionEditorPane` and assessment runner/preview phases. |
| `AssessmentBuilderModal` | `src/components/assessment/AssessmentBuilderModal.tsx` | Lazy-loaded visual builder shell (`ModalShell` Archetype B `h-[92dvh] sm:h-[min(90dvh,780px)]`, `Edit` / `Preview` / `Settings` tabs, pinned footer, `AlertBanner` status/validation notices with field focus-jump, `UnsavedChangesDialog` guard) coordinating `QuestionListSidebar`, `QuestionEditorPane`, `AssessmentPreviewPane`, and `AssessmentSettingsBar`. |
| `AssessmentPreviewPane` | `src/components/assessment/AssessmentPreviewPane.tsx` | Builder `Preview` tab rendering an interactive student view (`Show Answer Key` toggle, mobile `Questions` switcher / desktop navigator, assignment `Check Answer` & Hint) with clickable red wavy underline LaTeX error cards jumping to the offending `Edit` field. |
| `MathFieldFeedback` | `src/components/assessment/MathFieldFeedback.tsx` | Shared on-blur LaTeX error alert (red wavy underline on offending snippet) and math-only inline KaTeX preview used across `QuestionEditorPane`, `QuestionAnswerOptionsEditor`, and `AssessmentSettingsBar`. |
| `AssessmentSettingsBar` | `src/components/assessment/AssessmentSettingsBar.tsx` | Builder `Settings` tab form (Title, Mode, Time Limit, Passing Score, Shuffle, and Instructions inside Assessment Details, plus direct `Import` `FilePickerButton` and `Export`). |
| `QuestionListSidebar` | `src/components/assessment/QuestionListSidebar.tsx` | Question list (`sidebar` on `md:+`, `mobile-drawer` inside `ModalSideDrawer` on `< md`) with Add, `ReorderButtons`, `TOUCH_TARGET_COMPACT_CLASS` Duplicate, Delete, and LaTeX issue indicator. |
| `QuestionEditorPane` | `src/components/assessment/QuestionEditorPane.tsx` | Right-pane active question editor (Type/Points/ID, compact `.dashed-box` empty-to-filled Header Image upload + `QuestionHeaderImage`, full-width Question Header + on-blur `MathFieldFeedback`, `QuestionAnswerOptionsEditor`, Explanation, and Assignment-only Hint) with focus jump support. |
| `QuestionAnswerOptionsEditor` | `src/components/assessment/QuestionAnswerOptionsEditor.tsx` | Answer options editor for `mcq`, `multi-select`, `true-false` (with `A`/`B`/`C` keycaps, purple selected state, and on-blur `MathFieldFeedback`), and `short-answer`. |
| `AssessmentRunnerModal` | `src/components/assessment/AssessmentRunnerModal.tsx` | Lazy-loaded interactive exam/assignment player shell (`ModalShell` fixed height `h-[92dvh] sm:h-[min(90dvh,780px)]`) coordinating Overview, Active, Review, and Results phases. |
| `AssessmentOverviewPhase` | `src/components/assessment/AssessmentOverviewPhase.tsx` | Phase 1 Pre-Start Overview (mode, question count, points, time limit, passing threshold, instructions, borderless `<Info />` mode guidance, and navigator color key legend) with scrollable body and pinned footer inside fixed-height modal. |
| `AssessmentActivePhase` | `src/components/assessment/AssessmentActivePhase.tsx` | Phase 2 Active Question View, progress bar, question navigator pills, `A`/`B`/`C` keycaps, Hint toggle, Flag, and sticky footer. |
| `AssessmentReviewPhase` | `src/components/assessment/AssessmentReviewPhase.tsx` | Phase 3 Pre-Submit Review Screen rendering `RichMathText` on prompts and chosen answers. |
| `AssessmentResultsPhase` | `src/components/assessment/AssessmentResultsPhase.tsx` | Phase 4 Submitted Results Screen with score badge, `SegmentedFilterTray` (`All`/`Incorrect`/`Unanswered`/`Flagged`), `EmptyState` (`"No <filter> questions"`) on empty filter results, and detailed question review. |

### Course Editor (`src/components/editor/`), Content Pages (`src/components/content/`) & Data Formats (`src/components/formats/`)
| Component | Path | Purpose & Usage Notes |
|---|---|---|
| `EditorStickyBar` | `src/components/editor/EditorStickyBar.tsx` | Sticky top bar (`--surface-1`) with live breadcrumb (`Ch1 › Ch1 / L1`), `+ Add` dropdown (`Add Chapter` / `Add Supplement`), `Collapse all`, `Save`, and shared `AlertBanner` validation alert. |
| `EditorCardHeader` | `src/components/editor/EditorCardHeader.tsx` | Shared sticky header (`--surface-editor-header`) for `primary` and `nested` cards across `amber`, `peach`, and `teal` accents (`max-sm:gap-1.5` mobile toolbar, `touchTargetCompact` delete button). |
| `CourseMetadataSection` | `src/components/editor/CourseMetadataSection.tsx` | Course Metadata card (`data-edit-metadata="true"`, Code, Title, Department, Year, Semester radios, Credits, Slug, Description). |
| `EditorPreviewPanel` | `src/components/editor/EditorPreviewPanel.tsx` | Live SVG preview header strip above framed `<CourseTreeCanvas />` with lazy rekeyed layout, matching `CoursePage`'s external zoom toolbar and dot-grid canvas. |
| `UnsavedChangesDialog` | `src/components/editor/UnsavedChangesDialog.tsx` | Unsaved changes `ModalShell` + `DialogHeader` (`Keep Editing`, `Discard Edits`, and `Save` on mobile / `<Save /> Save & Leave` on desktop `sm:+`, fitting one line at `375px`), supporting optional `subjectLabel` for reuse in `CourseEditorPage` and `AssessmentBuilderModal`. |
| `ChapterEditorCard` | `src/components/editor/ChapterEditorCard.tsx` | Chapter form card (metadata, `From → To` week range via `weekRange.ts`, lessons, chapter supplements, materials, prerequisites). |
| `LessonEditorCard` | `src/components/editor/LessonEditorCard.tsx` | Sub-lesson form card (title, summary, side, notes, materials, prerequisites, lesson child supplements). |
| `SupplementEditorCard` | `src/components/editor/SupplementEditorCard.tsx` | Unified supplement editor supporting all 4 placements (`spine`, `spine-child`, `chapter`, `lesson`). |
| `CustomFieldsEditor` | `src/components/editor/CustomFieldsEditor.tsx` | Typed custom fields (`text`, `link`, `badge`, `date`) editor for supplements (`max-sm:gap-1.5` mobile toolbar, CSS `order-*`/`sm:contents` preserving visual layout with logical `Tab` order). |
| `DateFieldInput` | `src/components/editor/DateFieldInput.tsx` | Segmented auto-advancing `DD/MM/YYYY` date input. |
| `MaterialsEditor` | `src/components/editor/MaterialsEditor.tsx` | Container for `RecommendedGroupBox` + regular material rows powered by `useMaterialsEditorState`, plus `ConfirmDialog` and lazy `AssessmentBuilderModal`. |
| `MaterialRow` | `src/components/editor/MaterialRow.tsx` | Single material row UI (`max-sm:gap-1.5` toolbar opposite `Kind` on mobile row 1, full-width `Title` on mobile row 2, Link/Upload/Interactive + URL/upload payload below, logical DOM `Tab` order via CSS `order-*`/`sm:contents`). |
| `MaterialUploadPanel` | `src/components/editor/MaterialUploadPanel.tsx` | Exports `MaterialUploadDropzone` (`.dashed-box` + drag highlight, `FilePickerButton`, `"Remove file"`) and `MaterialUploadPanel` (file metadata, extension hint, upload validation feedback). |
| `MaterialInteractivePanel` | `src/components/editor/MaterialInteractivePanel.tsx` | Interactive exam/assignment summary (`.dashed-box` empty prompt), context-aware `Build` (`Wrench`) / `Edit` (`Pencil`) trigger, direct `Import` `FilePickerButton`, and `Export` trigger. |
| `PrerequisitePicker` | `src/components/editor/PrerequisitePicker.tsx` | Collapsible grouped same-course prerequisite selector. |
| `ReorderButtons` | `src/components/editor/ReorderButtons.tsx` | Up/Down square icon button pair (`TOUCH_TARGET_COMPACT_CLASS`, `max-sm:gap-1.5`) used across `EditorCardHeader`, `CustomFieldsEditor`, `MaterialRow`, and `QuestionListSidebar`. |
| `ResourceKindSelect` | `src/components/editor/ResourceKindSelect.tsx` | Tag-colored `<select>` for `ResourceKind` using `RESOURCE_BADGE_STYLES`. |
| `ImportCourseDialog` | `src/components/editor/ImportCourseDialog.tsx` | Lazy-loaded `.course.zip` / `.course.json` file upload (`DialogHeader`, `FilePickerButton`, unified `Loaded:` + `"Remove file"` bar) or JSON paste modal (`ModalShell`, 50 MB JSON guard) on `/editor/new`. |
| `DataFormatsShared` | `src/components/formats/DataFormatsShared.tsx` | `CopyJsonButton` (`useCopyToClipboard`) and `SchemaTable` (`FieldRow[]`, `align-top` cells) for `DataFormatsPage`. |
| `DataFormatsSections` | `src/components/formats/DataFormatsSections.tsx` | `OverviewSection`, `CourseJsonSection` (using `ResourceBadge`), `AssessmentJsonSection`, `ProgressBackupSection`, `ExamplesSection` (using `CodeBlock`), and `LlmPromptsSection` (using `CodeBlock wrap`). |
| `ContentPageLayout` | `src/components/content/ContentPageLayout.tsx` | Reusable content-page shell (`max-w-6xl` with TOC / `max-w-4xl` without) featuring `All Courses` back link, eyebrow pill, accent-highlighted desktop sticky TOC, `< lg` inline TOC card, and scroll-revealed `fixed top-16` collapsible breadcrumb jumper (`DataFormatsPage`, `QuickStartPage`). |
| `ContentSection` | `src/components/content/ContentSection.tsx` | Consistent `surface-1` section card across all viewports (`scroll-mt-32 lg:scroll-mt-24`) for `ContentPageLayout` pages. |
| `ThemedScreenshot` | `src/components/content/ThemedScreenshot.tsx` | Theme-aware Light/Dark screenshot `<figure>` (`dark:hidden` / `hidden dark:block` resolved via `import.meta.env.BASE_URL`), used in `QuickStartPage`. |

---

## 2. Hooks, Contexts, Providers, Stores & Domain Libraries

- **Hooks (`src/hooks/`):**
  - `useDialogFocus` (`useDialogFocus.ts`): Focus trap, focus restore, and topmost `Escape` via `src/lib/dialogStack.ts`. Used by `ModalShell` and `DrawerShell`.
  - `useDrawerNavigation` (`useDrawerNavigation.ts`): Prev/Next spine traversal and `L`/`D`/`S`/`ArrowLeft`/`ArrowRight` shortcuts for `CourseItemDrawer` (using `isTypingTarget`).
  - `useEditorScrollJump` (`useEditorScrollJump.ts`): Cross-tab Live Tree Preview → Editor expand, scroll, and focus jump via single `trigger` dependency (`0` `exhaustive-deps` suppressions).
  - `useStickyHeader` (`useStickyHeader.ts`): Sticky header `isStuck` detection for `EditorCardHeader`.
  - `useMeasuredHeight` (`useMeasuredHeight.ts`): Shared `ResizeObserver` + window resize height measurement for `EditorStickyBar` and editor cards.
  - `useCopyToClipboard` (`useCopyToClipboard.ts`): Clipboard copy with timed `"Copied"` state and unmount timer cleanup (`DataFormatsShared`, `MaterialViewerModal`).
  - `useScrollSpy` (`useScrollSpy.ts`): `IntersectionObserver` + edge/idle-aware smooth-scroll lock (`scrollend` + 180ms idle fallback) for `ContentPageLayout`.
  - `useCourseEditorDraft` (`useCourseEditorDraft.ts`): Draft/baseline state, structural dirty comparison, event-driven `storeErrorMsg` clearing, validation trigger, and chapter/lesson/supplement CRUD with descendant prerequisite pruning.
  - `useEditorNavigationGuards` (`useEditorNavigationGuards.ts`): Registers `NavigationGuard` and handles `beforeunload`, `popstate`, and guarded link clicks.
  - `useMaterialsEditorState` (`useMaterialsEditorState.ts`): Material row keys, mode switching, drag-and-drop/file upload validation (auto-converting valid assessment JSON uploads to Interactive mode + `exam`/`assignment`), and inline `.assessment.json` import/export state.
  - `useCanvasViewport` (`useCanvasViewport.ts`): Shared headless multi-touch/pointer viewport hook powering `CourseTreeCanvas` and `ImageViewerView` (GPU `translate3d`/`scale`/`rotate`, focal-point pinch & wheel zoom, 1↔2 finger handoff, unified `64px`-slack clamping, `panBy(dx, dy)` keyboard panning helper, double-tap zoom, and parent-page vertical scroll chaining at bounds).
  - `useBodyScrollLock` (`useBodyScrollLock.ts`): Shared React hook wrapping `src/lib/scrollLock.ts` so stacked `DrawerShell` and `ModalShell` surfaces share one reference-counted `document.body` scroll lock.
- **Context & Providers/Stores (`src/context/`, `src/store/`):**
  - `navigationGuardContext.ts` & `NavigationGuardProvider.tsx`: Pure context/hook (`useNavigationGuard`) separated from `NavigationGuardProvider` component for clean `react-refresh` boundaries.
  - `useCourseStore.ts` & `CourseProvider.tsx`: Course catalog CRUD, rekeying, cross-tab `storage` sync, corrupt backup/recovery, and `PersistResult` error surfacing.
  - `useProgressStore.ts` & `ProgressProvider.tsx`: Statuses, skip math (`computeChapterStats`, `computeSpineSupplementStats`, `computeCourseStats`), bookmarks, assessment scores, prototype-safe record helpers, corrupt backup/recovery, and JSON backup/restore.
  - `useThemeStore.ts` & `ThemeProvider.tsx`: `'light' | 'dark' | 'system'` theme state synced with `THEME_STORAGE_KEY`.
- **Domain Libraries (`src/lib/`, `src/data/`):**
  - `canvasViewport.ts`: Shared canvas viewport transform math (`clampCanvasPan`, `computePanBounds`, `zoomAroundPoint`, `computeFitScale`, `getRotatedSize`, `buildCanvasTransform`, `normalizeWheelZoomFactor`) with unified `DEFAULT_PAN_SLACK` (`64px`) across `CourseTreeCanvas` and `ImageViewerView`.
  - `scrollLock.ts`: Shared reference-counted `acquireBodyScrollLock` / `getActiveBodyScrollLockCount` utility used by `ModalShell` and `DrawerShell`.
  - `coursePrefix.ts`: Zero-dependency leaf `deriveCoursePrefix` (breaks `types/course.ts` ↔ `courseIds.ts` circular dependency).
  - `courseIds.ts`: Slug/ID derivation, position tags, generic `rekeyCourseContentIdsWithMap`, `validateRawCourseReferences`, and `pruneDanglingPrerequisites`.
  - `courseItems.ts`: `getOrderedSpineEntries`, `getOrderedCourseItems`, `findCourseItem`, `isLeafChapter`, `isSupplementTrackable`.
  - `courseValidation.ts`: `validateCourseDraft`, `createBlankCourse`, `buildCollapsedChaptersMap`, `buildEditorBreadcrumbs`, `validateYearInput`, `isChapterPopulated`, `isLessonPopulated`.
  - `weekRange.ts`: `parseWeekRangeBounds` and `formatWeekRangeBounds` for `ChapterEditorCard`.
  - `layoutTree.ts`: SVG geometry, label wrapping, and `resolveLessonChildSide`.
  - `embedResolver.ts`: URL embed classification (`youtube-nocookie.com`, `player.vimeo.com/?dnt=1`, Google Drive/Docs, OneDrive/SharePoint, direct media, `external`).
  - `materialValidation.ts`: `validateMaterialFile` (0-byte rejection, `DANGEROUS_EXTENSIONS`/`DANGEROUS_MIME_TYPES`, `ACTIVE_MARKUP_EXTENSIONS`/`MIME_TYPES` spoofing checks), `BLOCKED_INLINE_EXTENSIONS`/`MIME_TYPES`, `isAllowedRasterImage`, `suggestResourceKind` (including `'image'`), `isSafeHttpUrl`, `normalizeSafeHttpUrl`, `MAX_IMPORT_FILE_BYTES`, `formatBytes`.
  - `htmlSanitize.ts`: `sanitizeViewerHtml` (`DOMPurify` + `SAFE_URI_REGEX` on `src`/`srcset`, `noopener noreferrer`, `no-referrer`) and `buildSandboxedHtmlSrcDoc` (comment-aware CSP meta injection for `<iframe sandbox="">`).
  - `viewerMagicBytes.ts`: `sniffFileMagic` detecting `%PDF-` and `PK\x03\x04` ZIP headers to flag mismatched extensions.
  - `mathRender.ts`: `tokenizeMathText`, `renderMathToHtml` (`trust: false`, `maxSize: 20`, `maxExpand: 1000`), `hasMathDelimiters`, and `validateMathText` (KaTeX + unclosed delimiter validation).
  - `fileStore.ts`: IndexedDB file CRUD, on-demand static asset fallback via `BUNDLED_SAMPLE_FILES` (`public/sample-courses/native-viewer-showcase/`), `collectReferencedFileIds`, `garbageCollectFiles`, `hasActiveEditorLease` / per-tab leases, `TEXT_CODE_EXTENSIONS`.
  - `openStoredFile.ts`: DOM `openStoredFile` (`window.open(..., '_blank', 'noopener,noreferrer')`, `<a download>`, 60s URL revocation), separated from `fileStore.ts`.
  - `fileRead.ts`: Shared `readBlobAsText` (with `FileReader` JSDOM fallback) and `blobToUint8Array`.
  - `browserDownload.ts`: Shared `downloadBlob` with safe delayed `URL.revokeObjectURL` cleanup.
  - `domEvents.ts`: Shared `isTypingTarget` (`INPUT`, `TEXTAREA`, `SELECT`, `isContentEditable`).
  - `viewerFileClassifier.ts`: 13-category file classifier (`classifyStoredFile`, `FALLBACK_ONLY_EXTENSIONS`, `describeFallbackFormat`), `SPEED_OPTIONS` (`0.5x–2x`), and preview/archive caps (`MAX_TEXT_PREVIEW_BYTES`, `MAX_TEXT_PREVIEW_LINES`, `MAX_ARCHIVE_*`).
  - `assessmentBuilderUtils.ts`: Draft creation/normalization, question CRUD helpers, Zod issue formatting & `getJumpTargetFromZodPath`, header image upload, JSON export/import helpers, `getQuestionMathIssues`/`hasQuestionMathIssues`, and `areBuilderSnapshotsEqual`.
  - `assessmentGrading.ts`: Pure `isQuestionAnswered`, `gradeQuestion`, `gradeAssessment`, `shuffleArray`, and formatting helpers.
  - `courseZip.ts`: Streaming `.course.zip` archive builder & reader backed by lazy `@zip.js/zip.js` (`createCourseZipBlob`, `openCourseZipArchive`, `buildZipAttachmentPath`, `isSafeZipAttachmentPath`, `isSafeArchiveEntryPath`, `getZipCompressionLevel`).
  - `syntaxHighlight.ts`: Zero-dependency lossless tokenizer (`detectCodeLanguage`, `tokenizeCodeLine`, `tokenizeCodeLines`, `SYNTAX_TOKEN_CLASS`, `CodeLanguage`, `SyntaxToken`) mapping JSON, code, `markup` (`.xml`/`.html`/`.htm`/`.svg`), `yaml`, `toml`, and `log` tokens to `--syntax-*` CSS variables.
  - `courseExchange.ts`, `assessmentExchange.ts`, `dateValidation.ts`, `dialogStack.ts`, `theme.ts`, `storage/localRepositories.ts`, `storage/types.ts`, `data/dataFormatsContent.ts`, `data/courses/cs101-native-viewer-showcase.ts`, `data/courses/bundledSampleFiles.ts`.

---

## 3. CSS & Theme Token Inventory

- **`src/index.css` (`:root` and `.dark` — 99 variable pairs with exact 1:1 parity, plus `color-scheme: light` / `dark`):**
  - **Surfaces (8):** `--surface-canvas`, `--surface-1`, `--surface-2`, `--surface-inset`, `--surface-hover`, `--surface-chapter-header`, `--surface-editor-header`, `--surface-warm-muted`.
  - **Borders (3):** `--border-subtle`, `--border-strong`, `--border-focus`.
  - **Text (3):** `--text-primary`, `--text-secondary`, `--text-muted`.
  - **Solid & CTA (7):** `--solid-bg`, `--solid-bg-hover`, `--solid-text`, `--cta-bg`, `--cta-bg-hover`, `--cta-border`, `--cta-text`.
  - **Purple & Recommended (8):** `--accent-purple`, `--accent-purple-text`, `--accent-purple-soft-bg`, `--accent-purple-border`, `--recommended-bg`, `--recommended-border`, `--recommended-accent`, `--recommended-label-bg`.
  - **Node Accents (12):** `--tag-amber-{bg,border,text}`, `--accent-amber`, `--tag-peach-{bg,border,text}`, `--accent-peach`, `--tag-teal-{bg,border,text}`, `--accent-teal`.
  - **Status (23):** `--status-done-{bg,border,text}`, `--accent-done`, `--status-learning-{bg,border,text,icon}`, `--status-skipped-{bg,border,text}`, `--status-danger-{bg,border,text}`, `--danger-solid-{bg,hover,text}`, `--status-warning-{bg,border,text}`, `--status-info-{bg,border,text}`.
  - **SVG Tree (14):** `--svg-chapter-{fill,hover}`, `--svg-lesson-{fill,hover}`, `--svg-supplement-{fill,hover}`, `--svg-node-stroke`, `--svg-edge-color`, `--svg-node-text`, `--svg-done-fill`, `--svg-learning-fill`, `--svg-skipped-fill`, `--svg-skipped-text`, `--canvas-grid-dot`.
  - **Backdrops (2):** `--backdrop-modal`, `--backdrop-drawer`.
  - **Syntax Highlighting (6):** `--syntax-{key,string,number,keyword,comment,punctuation}`.
  - **Viewer & Scrollbars (13):** `--viewer-checker-a`, `--viewer-checker-b`, `--viewer-cream-bg`, `--viewer-cream-ink`, `--viewer-sheet-{bg,ink,header-bg,header-ink,grid}`, `--scrollbar-{track,thumb,thumb-hover,thumb-active}`.
- **`src/lib/theme.ts`:**
  - `ROADMAP_COLORS`: JS constants for SVG node/badge fills and `handleDownloadSvg` (`chapterHover`, `lessonHover`, `supplementHover`, and `darkNavBg` removed).
  - `DARK_ROADMAP_SVG_COLORS`: Dark-mode SVG export constants synced with `src/index.css`.
  - `RESOURCE_BADGE_STYLES`: All 12 `ResourceKind` badge styles (`slides`, `video`, `audio`, `image`, `playlist`, `lab`, `document`, `textbook`, `course`, `official`, `exam`, `assignment`).

---

## 4. Shared Token & Primitive Status

- **UI Primitives:** `Button`, `DangerButton`, `EmptyState`, `CodeBlock`, `FormField`, `ModalShell`, `ModalLoadingFallback`, `ConfirmDialog` (`variant="external"`), `QuestionHeaderImage`, `ItemStatusIcon` & `ItemStatusBadge`, `RecommendedGroupBox`, `CourseNotFoundView`, `ChecklistSpineCard`, and `ProgressStrip` subcomponents (`ProgressStatsBadges`, `StatusFilterPills`), plus `CourseTreeCanvas` `renderContainerProgressBadge` and `DataFormatsSections` `ResourceBadge`, and `buttonStyles.ts` helpers (`TOUCH_TARGET_44_CLASS`, `TOUCH_TARGET_COMPACT_CLASS`, `ghostIconButtonClass`).
- **Hooks & Helpers:** `isSafeHttpUrl`/`normalizeSafeHttpUrl` in `materialValidation.ts`, `readBlobAsText`/`blobToUint8Array` in `fileRead.ts`, `downloadBlob` in `browserDownload.ts`, `useMeasuredHeight`, `validateSupplementFields` in `courseValidation.ts`, `isTypingTarget` in `domEvents.ts`, `syntaxHighlight.ts`, and `useCopyToClipboard`.
- **Semantic Tokens:** `99` exact `:root` / `.dark` pairs in `src/index.css` (`--accent-purple-border`, `--viewer-cream-{bg,ink}`, `--viewer-checker-{a,b}`, `--viewer-sheet-{bg,ink,header-bg,header-ink,grid}`, `--status-info-{bg,border,text}`, `--danger-solid-text`, `.roadmap-svg` `--svg-*-fill`/`--svg-node-text`/`--svg-skipped-text`, `--canvas-grid-dot`, `--syntax-*`, and `--scrollbar-*` wired across Light and Dark modes).
