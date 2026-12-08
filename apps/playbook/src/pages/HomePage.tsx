import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Network,
} from 'lucide-react';
import { getAllChapters, getModules } from '../lib/content';
import { getChapterCompletion } from '../lib/progress';
import { setPageMeta } from '../lib/seo';
import type { ProgressState } from '../types/playbook';
import { ProgressBar } from '../components/learning/ProgressBar';

interface HomePageProps {
  progress: ProgressState;
}

const DIFFICULTY_META: Record<string, { label: string; style: string }> = {
  beginner: {
    label: 'พื้นฐาน',
    style: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  },
  intermediate: {
    label: 'ระดับกลาง',
    style: 'bg-teal-50 text-teal-900 border-teal-200',
  },
  advanced: {
    label: 'เจาะลึก',
    style: 'bg-amber-50 text-amber-950 border-amber-200',
  },
};

export function HomePage({ progress }: HomePageProps) {
  const chapters = getAllChapters();
  const modules = getModules();

  const totalChecklistItems = chapters.reduce(
    (sum, c) => sum + c.checklist.length,
    0
  );
  const completedChecklistItems = chapters.reduce(
    (sum, c) => sum + getChapterCompletion(progress, c).done,
    0
  );
  const completedChapters = chapters.filter(
    (c) => getChapterCompletion(progress, c).isComplete
  ).length;
  const totalMinutes = chapters.reduce((sum, c) => sum + c.estimatedMinutes, 0);

  const resumeChapter =
    chapters.find((c) => c.path === progress.lastVisitedPath) ?? chapters[0];

  useEffect(() => {
    setPageMeta({
      title: 'คู่มือสร้างระบบ — Infra-Learning Playbook',
      description:
        'คู่มือลงมือทำจริง Personal Task & File Tracker ครบ 7 โมดูล 20 บทเรียน พร้อมแผนภาพสถาปัตยกรรม 7 ภาพ และคลังคำถามสัมภาษณ์สาย Infra/DevOps',
    });
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <header className="border-b border-[var(--color-border)] pb-8">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-slate-950 sm:text-4xl sm:leading-[1.2]">
          คู่มือสร้าง Personal Task &amp; File Tracker ตั้งแต่ต้นจนจบ
        </h1>
        <p className="mt-3.5 max-w-[68ch] text-base leading-[1.82] text-slate-600">
          คู่มือลงมือทำจริงสาย Infrastructure, DevOps และ Cloud Deployment ด้วยบริการ{' '}
          <strong className="font-semibold text-slate-900">Free-Tier 100%</strong> คู่กับโดเมน{' '}
          <code className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[13.5px] text-slate-900">
            *.katapat.dev
          </code>{' '}
          ครอบคลุม Express + Prisma, HttpOnly Cookie Auth, S3 Presigned URLs, Redis
          Cache-Aside, Multi-Stage Docker, Nginx Reverse Proxy, Neon/Upstash/R2,
          Vercel/Render, GitHub Actions CI และคลังคำถามสัมภาษณ์
        </p>

        <dl className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-slate-700">
          <div className="inline-flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-teal-700" strokeWidth={1.75} aria-hidden="true" />
            <dt className="sr-only">จำนวนบทเรียน</dt>
            <dd className="font-mono tabular-nums font-semibold text-slate-950">
              7 โมดูล · 20 บทเรียน
            </dd>
          </div>
          <div className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4 text-teal-700" strokeWidth={1.75} aria-hidden="true" />
            <dt className="sr-only">เวลาเรียนโดยประมาณ</dt>
            <dd className="font-mono tabular-nums font-semibold text-slate-950">
              ~{Math.round(totalMinutes / 60)} ชม. ลงมือทำจริง
            </dd>
          </div>
          <div className="inline-flex items-center gap-2">
            <Network className="h-4 w-4 text-teal-700" strokeWidth={1.75} aria-hidden="true" />
            <dt className="sr-only">ภาพประกอบสถาปัตยกรรม</dt>
            <dd className="font-mono tabular-nums font-semibold text-slate-950">
              7 แผนภาพสถาปัตยกรรม
            </dd>
          </div>
        </dl>

        <div className="mt-6 grid gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:grid-cols-2 sm:p-5">
          <ProgressBar
            completed={completedChapters}
            total={chapters.length}
            label="บทเรียนที่ทำครบแล้ว"
          />
          <ProgressBar
            completed={completedChecklistItems}
            total={totalChecklistItems}
            label="รายการเช็กลิสต์ลงมือทำ"
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {resumeChapter && (
            <Link
              to={resumeChapter.path}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-800"
            >
              <span>
                {progress.lastVisitedPath
                  ? 'อ่านต่อจากบทล่าสุด'
                  : 'เริ่มเรียนบทที่ 00-01'}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          )}
          <Link
            to="/glossary"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-[var(--color-surface-subtle)]"
          >
            <BookMarked className="h-4 w-4 text-teal-700" strokeWidth={1.75} aria-hidden="true" />
            <span>เปิดคลังคำศัพท์ &amp; พอร์ต</span>
          </Link>
        </div>
      </header>

      <section className="space-y-9" aria-label="แผนผังหลักสูตรทั้งหมด">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold tracking-[-0.015em] text-slate-950 sm:text-xl">
            แผนผังการเรียนรู้ (Curriculum Roadmap)
          </h2>
          <span className="font-mono text-xs text-slate-500">
            ทำตามลำดับ 00 → 06
          </span>
        </div>

        <div className="space-y-10">
          {modules.map((mod) => {
            const modDone = mod.chapters.filter(
              (c) => getChapterCompletion(progress, c).isComplete
            ).length;
            return (
              <section key={mod.id} className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2.5">
                  <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-950">
                    <span className="inline-flex h-6 min-w-[2rem] items-center justify-center rounded-md bg-slate-900 px-1.5 font-mono text-xs font-semibold tabular-nums text-teal-300">
                      {mod.id.split('-')[0]}
                    </span>
                    <span>{mod.title}</span>
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-slate-600">
                    {modDone}/{mod.chapters.length} บท
                  </span>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  {mod.chapters.map((chapter) => {
                    const status = getChapterCompletion(progress, chapter);
                    const diff = DIFFICULTY_META[chapter.difficulty] ?? {
                      label: chapter.difficulty,
                      style: 'bg-slate-100 text-slate-700 border-slate-200',
                    };
                    return (
                      <Link
                        key={chapter.id}
                        to={chapter.path}
                        className="group flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-colors duration-150 hover:border-teal-500 hover:bg-[var(--color-accent-soft)]/50"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold tabular-nums text-teal-800">
                              {chapter.id}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${diff.style}`}
                              >
                                {diff.label}
                              </span>
                              {status.isComplete ? (
                                <CheckCircle2
                                  className="h-4 w-4 text-emerald-600"
                                  strokeWidth={1.75}
                                  aria-label="ทำครบแล้ว"
                                />
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-slate-500">
                                  <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                  {chapter.estimatedMinutes} นาที
                                </span>
                              )}
                            </div>
                          </div>
                          <h4 className="mt-2 text-[15px] font-bold leading-snug text-slate-950 group-hover:text-teal-900">
                            {chapter.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {chapter.subtitle}
                          </p>
                        </div>

                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {chapter.tools.slice(0, 3).map((tool) => (
                            <span
                              key={tool}
                              className="rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
