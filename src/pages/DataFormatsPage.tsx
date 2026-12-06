import { FileJson } from 'lucide-react';
import { ContentPageLayout } from '@/components/content/ContentPageLayout';
import {
  AssessmentJsonSection,
  CourseJsonSection,
  ExamplesSection,
  LlmPromptsSection,
  OverviewSection,
  ProgressBackupSection,
} from '@/components/formats/DataFormatsSections';
import { TOC_ITEMS } from '@/data/dataFormatsContent';

const inlineCodeClass =
  'rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]';

export function DataFormatsPage() {
  return (
    <ContentPageLayout
      badgeIcon={<FileJson className="h-3.5 w-3.5" aria-hidden="true" />}
      badgeLabel="Data Formats & Authoring Guide"
      title="Course & Progress JSON Formats"
      shortTitle="Data Formats"
      description={
        <>
          Reference specification for importing and exporting{' '}
          <code className={inlineCodeClass}>.course.json</code> course trees,{' '}
          <code className={inlineCodeClass}>.assessment.json</code> interactive exams and assignments
          with KaTeX LaTeX, backing up personal study progress, and prompting an LLM.
        </>
      }
      tocItems={TOC_ITEMS}
      tocTitle="Table of Contents"
      backTo="/"
      backLabel="All Courses"
    >
      <OverviewSection />
      <CourseJsonSection />
      <AssessmentJsonSection />
      <ProgressBackupSection />
      <ExamplesSection />
      <LlmPromptsSection />
    </ContentPageLayout>
  );
}
