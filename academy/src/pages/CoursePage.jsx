import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getCourse, getTotalLessons, getProgressPercent, priceLabel } from '@/data/courses';
import { useProgress } from '@/hooks/useProgress';
import Navbar from '@/components/Navbar';
import ProgressBar from '@/components/ProgressBar';
import PaymentModal from '@/components/PaymentModal';
import VideoEmbed from '@/components/VideoEmbed';
import LessonContent from '@/components/LessonContent';
import { getCourseResources, getLessonNotes } from '@/data/resources';
import { ChevronDown, ChevronRight, ChevronLeft, CheckCircle2, Circle, PlayCircle, FileQuestion, Award, ArrowLeft, Lock, BookOpen, Download, FileText, FileSpreadsheet, FileArchive, Video } from 'lucide-react';

const FILE_ICONS = { PDF: FileText, XLSX: FileSpreadsheet, DOCX: FileText, ZIP: FileArchive };

export default function CoursePage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const course = getCourse(courseId);
  const { progress, loadingProgress, completeLesson, markCourseComplete } = useProgress(courseId);

  const [activeLesson, setActiveLesson] = useState(null);
  const [openModules, setOpenModules] = useState({ 0: true });
  const [showPayment, setShowPayment] = useState(false);

  if (!course) return (
    <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
      Course not found
    </div>
  );

  const isPaid  = progress?.paid === true;
  const isDone  = progress?.completed;
  const completed   = progress?.completedLessons ?? [];
  const totalLessons = getTotalLessons(course);
  const percent = isPaid ? getProgressPercent(course, completed) : 0;

  function toggleModule(idx) {
    setOpenModules((p) => ({ ...p, [idx]: !p[idx] }));
  }

  const currentLesson = activeLesson ?? course.modules[0]?.lessons[0] ?? null;
  const allLessons = course.modules.flatMap((m) => m.lessons);
  const lessonIndex = allLessons.findIndex((l) => l.id === currentLesson?.id);
  const prevLesson = allLessons[lessonIndex - 1];
  const nextLesson = allLessons[lessonIndex + 1];
  const currentModule = course.modules.find((m) => m.lessons.some((l) => l.id === currentLesson?.id));
  const notes = currentLesson ? getLessonNotes(courseId, currentLesson.id) : null;
  const resources = getCourseResources(courseId);

  function goTo(lesson) {
    if (!lesson) return;
    setActiveLesson(lesson);
    const mIdx = course.modules.findIndex((m) => m.lessons.some((l) => l.id === lesson.id));
    setOpenModules((p) => ({ ...p, [mIdx]: true }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleCompleteLesson() {
    if (!currentLesson || !isPaid) return;
    await completeLesson(currentLesson.id);
    const allLessons = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const newCompleted = completed.includes(currentLesson.id)
      ? completed
      : [...completed, currentLesson.id];
    if (newCompleted.length === allLessons.length && !isDone) {
      await markCourseComplete();
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 pt-20 pb-10 flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-3 py-4 border-b border-border mb-4">
          <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg truncate">{course.title}</h1>
            {isPaid ? (
              <div className="flex items-center gap-3 mt-1">
                <ProgressBar value={percent} className="w-32" />
                <span className="text-xs text-muted-foreground">{percent}% · {completed.length}/{totalLessons} lessons</span>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground mt-1">{course.level} · {course.duration}</p>
            )}
          </div>
          {!isPaid && (
            <button
              onClick={() => setShowPayment(true)}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              <Lock size={14} /> Enroll — {priceLabel(course)}
            </button>
          )}
          {isDone && (
            <Link
              to={`/courses/${courseId}/certificate`}
              className="flex items-center gap-1.5 text-sm text-yellow-400 bg-yellow-400/10 px-3 py-1.5 rounded-lg font-medium"
            >
              <Award size={16} /> Certificate
            </Link>
          )}
        </div>

        <div className="flex gap-6 flex-1">
          {/* Sidebar */}
          <aside className="w-72 shrink-0 hidden lg:flex flex-col gap-1 overflow-y-auto max-h-[calc(100vh-14rem)]">
            {course.modules.map((mod, mIdx) => (
              <div key={mod.id} className="mb-1">
                <button
                  onClick={() => toggleModule(mIdx)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold hover:bg-secondary transition-colors text-left"
                >
                  <span className="truncate pr-2">{mod.title}</span>
                  {openModules[mIdx]
                    ? <ChevronDown size={16} className="shrink-0 text-muted-foreground" />
                    : <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
                  }
                </button>
                {openModules[mIdx] && (
                  <div className="ml-2 flex flex-col gap-0.5 mb-1">
                    {mod.lessons.map((lesson) => {
                      const done   = completed.includes(lesson.id);
                      const active = currentLesson?.id === lesson.id;
                      return (
                        <button
                          key={lesson.id}
                          onClick={() => isPaid && goTo(lesson)}
                          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                            !isPaid
                              ? 'text-muted-foreground/50 cursor-default'
                              : active
                                ? 'bg-primary/10 text-primary'
                                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                          }`}
                        >
                          {!isPaid
                            ? <Lock size={13} className="shrink-0" />
                            : done
                              ? <CheckCircle2 size={15} className="text-green-400 shrink-0" />
                              : <Circle size={15} className="shrink-0" />
                          }
                          <span className="truncate">{lesson.title}</span>
                        </button>
                      );
                    })}
                    {mod.quiz && isPaid && (
                      <Link
                        to={`/courses/${courseId}/quiz/${mod.id}`}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                      >
                        <FileQuestion size={15} className="shrink-0 text-primary/70" />
                        <span>{mod.quiz.title || 'Quiz'}</span>
                        {progress?.quizScores?.[mod.id] !== undefined && (
                          <span className="ml-auto text-xs text-green-400">{progress.quizScores[mod.id]}%</span>
                        )}
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ))}
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0">
            {!isPaid ? (
              /* Payment gate */
              <div className="glass-card rounded-xl p-8 text-center flex flex-col items-center gap-5">
                <div className="text-5xl">{course.icon}</div>
                <div>
                  <h2 className="text-xl font-bold">{course.title}</h2>
                  <p className="text-muted-foreground text-sm mt-2 max-w-sm mx-auto">{course.description}</p>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-4xl font-bold text-primary">{priceLabel(course)}</span>
                  <span className="text-xs text-muted-foreground">Once-off · Lifetime access</span>
                </div>
                <ul className="text-sm text-muted-foreground space-y-1 text-left">
                  {[`${totalLessons} lessons across ${course.modules.length} modules`, `Downloadable notes, workbook & practice files`, `Module quizzes & progress tracking`, `Certificate of completion`].map((i) => (
                    <li key={i} className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-green-400" /> {i}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => setShowPayment(true)}
                  className="bg-primary text-primary-foreground font-bold px-8 py-3 rounded-xl hover:bg-primary/90 transition-colors flex items-center gap-2"
                >
                  <Lock size={16} /> Enroll for {priceLabel(course)}
                </button>
              </div>
            ) : currentLesson ? (
              <div className="flex flex-col gap-6">
                {/* Lesson picker for small screens (the sidebar is desktop-only) */}
                <label className="lg:hidden">
                  <span className="sr-only">Choose a lesson</span>
                  <select
                    value={currentLesson.id}
                    onChange={(e) => goTo(allLessons.find((l) => l.id === e.target.value))}
                    className="w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm"
                  >
                    {course.modules.map((m, mi) => (
                      <optgroup key={m.id} label={`Module ${mi + 1}: ${m.title}`}>
                        {m.lessons.map((l) => (
                          <option key={l.id} value={l.id}>{completed.includes(l.id) ? '✓ ' : ''}{l.title}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>

                <article className="glass-card rounded-xl p-6 md:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        {currentLesson.videoUrl ? <PlayCircle size={13} className="text-primary" /> : <BookOpen size={13} className="text-primary" />}
                        {currentModule?.title} · Lesson {lessonIndex + 1} of {allLessons.length}
                        {currentLesson.duration && <> · {currentLesson.duration}</>}
                      </div>
                      <h2 className="text-2xl font-bold">{currentLesson.title}</h2>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {notes && (
                        <a
                          href={notes.href}
                          download
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border border-border hover:bg-secondary transition-colors"
                          title={`Download these notes as a PDF (${notes.size})`}
                        >
                          <Download size={15} /> Notes PDF
                        </a>
                      )}
                      <button
                        onClick={handleCompleteLesson}
                        disabled={completed.includes(currentLesson.id)}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          completed.includes(currentLesson.id)
                            ? 'text-green-400 bg-green-400/10 cursor-default'
                            : 'bg-primary text-primary-foreground hover:bg-primary/90'
                        }`}
                      >
                        <CheckCircle2 size={15} />
                        {completed.includes(currentLesson.id) ? 'Completed' : 'Mark complete'}
                      </button>
                    </div>
                  </div>

                  {currentLesson.videoUrl ? (
                    <VideoEmbed url={currentLesson.videoUrl} />
                  ) : (
                    <div className="mb-6 flex items-center gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
                      <Video size={14} className="shrink-0" />
                      A video for this lesson is on its way. Everything you need is in the notes below.
                    </div>
                  )}

                  {currentLesson.content && (
                    <>
                      {currentLesson.videoUrl && (
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                          Notes &amp; Transcript
                        </p>
                      )}
                      <LessonContent text={currentLesson.content} />
                    </>
                  )}

                  <div className="mt-10 flex items-center justify-between gap-3 border-t border-border pt-6">
                    {prevLesson ? (
                      <button onClick={() => goTo(prevLesson)} className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                        <ChevronLeft size={16} className="shrink-0" /> <span className="truncate">{prevLesson.title}</span>
                      </button>
                    ) : <span />}
                    {nextLesson ? (
                      <button
                        onClick={async () => { if (!completed.includes(currentLesson.id)) await handleCompleteLesson(); goTo(nextLesson); }}
                        className="flex min-w-0 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                      >
                        <span className="truncate">Next: {nextLesson.title}</span> <ChevronRight size={16} className="shrink-0" />
                      </button>
                    ) : currentModule?.quiz ? (
                      <Link to={`/courses/${courseId}/quiz/${currentModule.id}`} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                        Take the module quiz <ChevronRight size={16} />
                      </Link>
                    ) : <span />}
                  </div>
                </article>

                {resources.length > 0 && (
                  <section className="glass-card rounded-xl p-6 md:p-8">
                    <h3 className="font-bold">Course resources</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Download, print and keep. Practice files open in Word, Excel or your code editor.</p>
                    <ul className="mt-5 divide-y divide-border">
                      {resources.map((r) => {
                        const Icon = FILE_ICONS[r.type] ?? FileText;
                        return (
                          <li key={r.href}>
                            <a href={r.href} download className="group flex items-center gap-4 py-3.5">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon size={18} /></span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold group-hover:text-primary transition-colors">{r.title}</span>
                                <span className="block text-xs text-muted-foreground">{r.description}</span>
                              </span>
                              <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{r.type} · {r.size}</span>
                              <Download size={16} className="shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-16">Select a lesson to begin</div>
            )}
          </main>
        </div>
      </div>

      {showPayment && (
        <PaymentModal course={course} onClose={() => setShowPayment(false)} />
      )}
    </div>
  );
}
