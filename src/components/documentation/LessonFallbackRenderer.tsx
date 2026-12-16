import {
  ConceptExplanation,
  InfoCallout,
  InteractiveDiagram,
  KeyTakeaways,
  LearningObjectives,
} from '@/components/documentation';
import type { ChapterMeta, FlattenedLesson } from '@/data/curriculum/types';
import type { TocSection } from '@/components/navigation/TableOfContents';

export const FALLBACK_TOC_SECTIONS: TocSection[] = [
  { id: 'learning-objectives', label: 'Learning Objectives' },
  { id: 'overview', label: 'Overview' },
  { id: 'architecture-blueprint', label: 'Architecture Blueprint' },
  { id: 'mental-model', label: 'Mental Model vs Internals' },
  { id: 'key-takeaways', label: 'Key Takeaways' },
];

interface LessonFallbackRendererProps {
  chapter: ChapterMeta;
  lesson: FlattenedLesson;
}

export function LessonFallbackRenderer({
  chapter,
  lesson,
}: LessonFallbackRendererProps) {
  const objectives = lesson.keyConcepts.map(
    (concept) =>
      `Understand the role, boundaries, and operational tradeoffs of ${concept} within ${lesson.title}.`
  );

  return (
    <div className="py-2">
      <InfoCallout title="Curriculum Scaffold">
        This topic is registered in the DockerLearn curriculum structure.
      </InfoCallout>

      <LearningObjectives objectives={objectives} />

      <ConceptExplanation id="overview" title="Topic Overview">
        <p>
          <strong>{lesson.title}</strong> is Topic {String(lesson.number).padStart(2, '0')} in{' '}
          <strong>
            Chapter {chapter.number}: {chapter.shortTitle}
          </strong>
          . {chapter.description}
        </p>
      </ConceptExplanation>

      <section id="architecture-blueprint" className="my-7 scroll-mt-20">
        <InteractiveDiagram
          spec={{
            id: `${lesson.slug}-fallback`,
            title: `${lesson.title} — Concept Flow`,
            chapterLabel: `Chapter ${chapter.number}`,
            lessonUrl: `/docs/${chapter.slug}/${lesson.slug}`,
            layout: 'left-to-right',
            summary: `Core architectural concepts in ${lesson.title}.`,
            nodes: lesson.keyConcepts.map((concept, idx) => ({
              id: `concept-${idx + 1}`,
              label: concept,
              sublabel: `Component 0${idx + 1}`,
              category: 'daemon',
              description: `Core architectural pillar for ${lesson.title} inside Chapter ${chapter.number} (${chapter.shortTitle}).`,
            })),
          }}
        />
      </section>

      <ConceptExplanation
        id="mental-model"
        title="Mental Model vs Implementation Reality"
        kind="implementation"
      >
        <p>
          DockerLearn separates what appears as a simple CLI workflow from the underlying daemon
          APIs, Linux kernel namespaces, cgroups, and union filesystem mechanics executing on the
          host.
        </p>
      </ConceptExplanation>

      <KeyTakeaways
        items={[
          `${lesson.title} connects ${lesson.keyConcepts.join(', ')}.`,
          'Use the Previous and Next cards below to navigate sequentially through all 74 curriculum topics.',
        ]}
      />
    </div>
  );
}
