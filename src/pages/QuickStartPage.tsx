import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FileJson,
  FileText,
  GitBranch,
  GraduationCap,
  Keyboard,
  Layers,
  Pencil,
  Play,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { ContentPageLayout } from '@/components/content/ContentPageLayout';
import { ContentSection } from '@/components/content/ContentSection';
import { ThemedScreenshot } from '@/components/content/ThemedScreenshot';
import { BRAND } from '@/config/brand';

const QUICK_START_TOC = [
  { href: '#catalog', label: '1. Browsing & Finding Courses' },
  { href: '#tree-checklist', label: '2. Course Tree & Syllabus Checklist' },
  { href: '#progress-drawers', label: '3. Progress, Drawers & File Viewer' },
  { href: '#assessments', label: '4. Interactive Assessments' },
  { href: '#editor', label: '5. Creating & Editing Courses' },
  { href: '#backup-export', label: '6. Backup, Export & AI Authoring' },
  { href: '#shortcuts', label: '7. Keyboard Shortcuts' },
] as const;

const kbdClass =
  'rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]';

const inlineCodeClass =
  'rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]';

const SHORTCUT_GROUPS = [
  {
    scope: 'Global',
    items: [
      { keys: ['Ctrl+K', '/'], action: 'Open instant search across courses, chapters, and lessons' },
      { keys: ['Esc'], action: 'Close active drawer, modal, or search dialog' },
    ],
  },
  {
    scope: 'Course Tree',
    items: [
      { keys: ['Shift+Click'], action: 'Toggle a node Done / Todo directly on the canvas' },
      { keys: ['M'], action: 'Open status popover on the focused tree node (or right-click)' },
    ],
  },
  {
    scope: 'Item Drawer',
    items: [
      { keys: ['L', 'D', 'S'], action: 'Set status to Learning, Done, or Skipped' },
      { keys: ['←', '→'], action: 'Step to the previous or next item in the syllabus' },
    ],
  },
] as const;

export function QuickStartPage() {
  return (
    <ContentPageLayout
      badgeIcon={<Compass className="h-3.5 w-3.5" aria-hidden="true" />}
      badgeLabel="Quick Start Guide"
      title={`Getting Started with ${BRAND.name}`}
      shortTitle="Quick Start"
      description={
        <>
          A visual walkthrough of {BRAND.name}&apos;s local-first study roadmaps—from browsing your
          course catalog, tracking syllabus progress, and opening built-in document/media viewers to
          taking KaTeX assessments, authoring courses, and backing up your data.
        </>
      }
      tocItems={QUICK_START_TOC}
      tocTitle="On this page"
      backTo="/"
      backLabel="All Courses"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--recommended-border)] bg-[var(--accent-purple-soft-bg)] p-4">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            New here? Jump straight in
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Explore the built-in <strong>GUIDE101</strong> walkthrough course or start building your
            own syllabus right away.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/course/guide101-quick-start"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Play className="h-3.5 w-3.5 text-[var(--accent-purple-text)]" aria-hidden="true" />
            Try Sample Course
          </Link>
          <Link
            to="/editor/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Course
          </Link>
        </div>
      </div>

      <ContentSection id="catalog">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            1. Browsing &amp; Finding Courses
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            The catalog groups your courses by <strong>Department</strong> and lets you switch
            between <strong>All Courses</strong>, <strong>Bookmarked</strong>, and{' '}
            <strong>In Progress</strong> views. Everything runs locally in your browser—no account
            required.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
            <h3 className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Search className="h-3.5 w-3.5 text-[var(--accent-purple-text)]" aria-hidden="true" />
              Instant Search
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Press <kbd className={kbdClass}>Ctrl+K</kbd> (or <kbd className={kbdClass}>/</kbd>)
              from anywhere to search courses, chapters, lessons, and supplements.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
            <h3 className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent-purple-text)]" aria-hidden="true" />
              Bookmarks &amp; Tabs
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Bookmark priority courses from any card or course header for one-click access from the
              navbar or Bookmarked tab.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
            <h3 className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Layers className="h-3.5 w-3.5 text-[var(--accent-purple-text)]" aria-hidden="true" />
              Light, Dark &amp; System
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Cycle the theme toggle in the top navbar at any time. Screenshots in this guide adapt
              automatically to your active theme.
            </p>
          </div>
        </div>

        <ThemedScreenshot
          lightSrc="screenshots/quick-start/catalog-light.png"
          darkSrc="screenshots/quick-start/catalog-dark.png"
          alt="Trillis course catalog grouped by department with filter tabs and course cards"
          caption="Course Catalog: browse by department, filter active or bookmarked courses, or jump into the editor."
        />
      </ContentSection>

      <ContentSection id="tree-checklist">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            2. Course Tree &amp; Syllabus Checklist
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Every course opens into two synchronized views: an interactive{' '}
            <strong>Course Tree</strong> canvas and a linear <strong>Syllabus Checklist</strong>.
          </p>
        </div>

        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--text-secondary)]">
          <li>
            <strong>Color-coded hierarchy:</strong> <span className="font-medium">Amber</span>{' '}
            nodes are Chapters on the central spine, <span className="font-medium">Burnt Peach</span>{' '}
            nodes are Sub-Lessons branching left or right, and{' '}
            <span className="font-medium">Teal</span> nodes are optional Supplements.
          </li>
          <li>
            <strong>Pan, zoom &amp; filter:</strong> Drag to pan the bounded canvas, zoom between
            50% and 250%, and filter by <code className={inlineCodeClass}>Todo</code>,{' '}
            <code className={inlineCodeClass}>Learning</code>,{' '}
            <code className={inlineCodeClass}>Done</code>, or{' '}
            <code className={inlineCodeClass}>Skipped</code>.
          </li>
          <li>
            <strong>Quick-mark from the canvas:</strong> <kbd className={kbdClass}>Shift+Click</kbd>{' '}
            toggles Done immediately, or right-click (press <kbd className={kbdClass}>M</kbd> on
            keyboard focus) for the status popover.
          </li>
        </ul>

        <ThemedScreenshot
          lightSrc="screenshots/quick-start/tree-view-light.png"
          darkSrc="screenshots/quick-start/tree-view-dark.png"
          alt="Interactive Course Tree view showing chapter spine, lesson branches, and progress strip"
          caption="Course Tree view: pan and zoom the prerequisite roadmap or filter items by status."
        />

        <ThemedScreenshot
          lightSrc="screenshots/quick-start/checklist-light.png"
          darkSrc="screenshots/quick-start/checklist-dark.png"
          alt="Linear Syllabus Checklist view with collapsible chapter cards and status toggles"
          caption="Syllabus Checklist view: collapsible chapter cards with inline completion toggles."
        />
      </ContentSection>

      <ContentSection id="progress-drawers">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            3. Progress, Drawers &amp; File Viewer
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Click any chapter, sub-lesson, or supplement node to open its slide-over drawer with
            materials, study notes, and clickable prerequisite chips.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
            <h3 className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-done)]" aria-hidden="true" />
              Status &amp; Prerequisites
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Toggle <code className={inlineCodeClass}>Learning</code> (<kbd className={kbdClass}>L</kbd>),{' '}
              <code className={inlineCodeClass}>Done</code> (<kbd className={kbdClass}>D</kbd>), or{' '}
              <code className={inlineCodeClass}>Skip</code> (<kbd className={kbdClass}>S</kbd>), and
              step between items with <kbd className={kbdClass}>←</kbd> /{' '}
              <kbd className={kbdClass}>→</kbd>. Marking an item Skipped excludes it from the
              required denominator; prerequisite chips jump straight to dependencies.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
            <h3 className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <GitBranch className="h-3.5 w-3.5 text-[var(--accent-purple-text)]" aria-hidden="true" />
              Materials, Notes &amp; Viewer
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Pinned <strong>Recommended</strong> resources stay highlighted at the top. Open
              embedded videos, slides, PDFs, or uploaded files directly inside the built-in viewer,
              and switch to the <strong>Notes</strong> tab for study notes.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
          <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <FileText className="h-3.5 w-3.5 text-[var(--accent-purple-text)]" aria-hidden="true" />
            Built-in Multi-Format File Viewer (Offline Ready)
          </h3>
          <div className="grid grid-cols-1 gap-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:grid-cols-3">
            <div>
              <span className="font-semibold text-[var(--text-primary)]">Documents &amp; Books:</span>{' '}
              PDF (outline, search, Original/Cream/Dark tints), Word (<code className={inlineCodeClass}>.docx</code>), EPUB, and Markdown with KaTeX.
            </div>
            <div>
              <span className="font-semibold text-[var(--text-primary)]">Slides &amp; Data:</span>{' '}
              PowerPoint (<code className={inlineCodeClass}>.pptx</code> with speaker notes), Spreadsheets (<code className={inlineCodeClass}>.xlsx</code>, <code className={inlineCodeClass}>.ods</code>, <code className={inlineCodeClass}>.csv</code>), and Jupyter Notebooks (<code className={inlineCodeClass}>.ipynb</code>).
            </div>
            <div>
              <span className="font-semibold text-[var(--text-primary)]">Code, Web &amp; Media:</span>{' '}
              Syntax-highlighted code, sandboxed HTML/SVG/XML, zoomable images, and audio/video players (<code className={inlineCodeClass}>0.5x–2x</code> speed).
            </div>
          </div>
        </div>

        <ThemedScreenshot
          lightSrc="screenshots/quick-start/drawer-light.png"
          darkSrc="screenshots/quick-start/drawer-dark.png"
          alt="Slide-over item drawer showing status controls, prerequisites, and lesson materials"
          caption="Item Drawer: update completion status, jump to prerequisites, and open attached materials."
        />
      </ContentSection>

      <ContentSection id="assessments">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            4. Interactive Assessments
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Lessons and chapters can include built-in interactive <strong>Exams</strong> (timed,
            graded at submission, hints hidden) and <strong>Assignments</strong> (untimed practice
            with instant feedback and hints), complete with KaTeX LaTeX math rendering.
          </p>
        </div>

        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--text-secondary)]">
          <li>
            Supports four question types: <code className={inlineCodeClass}>mcq</code>,{' '}
            <code className={inlineCodeClass}>multi-select</code>,{' '}
            <code className={inlineCodeClass}>true-false</code>, and{' '}
            <code className={inlineCodeClass}>short-answer</code>.
          </li>
          <li>
            Use the visual <strong>Assessment Builder</strong> (<code className={inlineCodeClass}>Edit | Preview | Settings</code>)
            inside the Course Editor to author questions, attach click-to-zoom header images, and
            preview KaTeX math live—or import an <code className={inlineCodeClass}>.assessment.json</code> file.
          </li>
        </ul>

        <ThemedScreenshot
          lightSrc="screenshots/quick-start/assessment-light.png"
          darkSrc="screenshots/quick-start/assessment-dark.png"
          alt="Interactive Exam modal rendering KaTeX display math, question navigator, and timer"
          caption="Interactive Assessment runner with KaTeX math, question navigator, and timer."
        />
      </ContentSection>

      <ContentSection id="editor">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            5. Creating &amp; Editing Courses
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Click <strong>+ New Course</strong> in the navbar or the edit icon on any course card to
            open the Course Editor with a live tree preview.
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <Pencil className="h-3.5 w-3.5 text-[var(--accent-amber)]" aria-hidden="true" />
            Authoring Highlights
          </p>
          Reorder chapters, sub-lessons, and supplements; pick prerequisites; attach external URLs,
          uploaded files (stored locally in IndexedDB), or interactive assessments; and collapse
          cards while editing large syllabi.
        </div>

        <ThemedScreenshot
          lightSrc="screenshots/quick-start/editor-light.png"
          darkSrc="screenshots/quick-start/editor-dark.png"
          alt="Course Editor showing sticky toolbar, metadata fields, and collapsible chapter cards"
          caption="Course Editor: edit metadata, chapters, materials, and prerequisites with live preview."
        />
      </ContentSection>

      <ContentSection id="backup-export">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            6. Backup, Export &amp; AI Authoring
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Because {BRAND.name} stores your courses and progress locally in your browser, portable
            export files make it easy to back up or share your work across devices.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-4">
            <h3 className="mb-1 text-sm font-semibold text-[var(--text-primary)]">
              Course Packages (<code className={inlineCodeClass}>.course.zip</code> /{' '}
              <code className={inlineCodeClass}>.course.json</code>)
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Export any course from its header or import a course package inside the Course Editor.
              Uploaded binaries are bundled automatically into <code className={inlineCodeClass}>.course.zip</code>.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-4">
            <h3 className="mb-1 text-sm font-semibold text-[var(--text-primary)]">
              Progress Backups (<code className={inlineCodeClass}>.json</code>)
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Use <strong>Backup &amp; Restore Progress</strong> in the catalog footer or any course
              header to save your completion statuses, bookmarks, and assessment scores.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-amber)]"
            aria-hidden="true"
          />
          <p>
            <strong className="text-[var(--text-primary)]">Local-first storage tip:</strong> Courses,
            uploaded files, and study progress live in your browser&apos;s{' '}
            <code className={inlineCodeClass}>localStorage</code> and{' '}
            <code className={inlineCodeClass}>IndexedDB</code>. Export a{' '}
            <code className={inlineCodeClass}>.course.zip</code> or progress{' '}
            <code className={inlineCodeClass}>.json</code> backup before clearing browser site data
            or switching devices.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--recommended-border)] bg-[var(--accent-purple-soft-bg)] p-4">
          <div className="space-y-0.5">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
              <GraduationCap
                className="h-4 w-4 text-[var(--accent-purple-text)]"
                aria-hidden="true"
              />
              Want to generate a course or exam with an LLM?
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Copy ready-made AI prompts and inspect the full JSON schema specification.
            </p>
          </div>
          <Link
            to="/docs/data-formats"
            className="link-dotted inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-purple-text)]"
          >
            <FileJson className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Open Data Formats Guide
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </ContentSection>

      <ContentSection id="shortcuts">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
            <Keyboard className="h-4 w-4 text-[var(--accent-purple-text)]" aria-hidden="true" />
            7. Keyboard Shortcuts
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Navigate courses, update progress, and search without leaving the keyboard.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {SHORTCUT_GROUPS.map((group) => (
            <div
              key={group.scope}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5"
            >
              <h3 className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                {group.scope}
              </h3>
              <ul className="space-y-2">
                {group.items.map((item) => (
                  <li key={item.action} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1">
                      {item.keys.map((key) => (
                        <kbd key={key} className={kbdClass}>
                          {key}
                        </kbd>
                      ))}
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.action}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </ContentSection>
    </ContentPageLayout>
  );
}
