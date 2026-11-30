import Link from "next/link";

export const instant = false;
export const metadata = { title: "About Daywyn" };

export default function AboutPage() {
  return (
    <article className="max-w-xl">
      <Link
        href="/today"
        className="inline-flex min-h-12 items-center text-[1rem] font-medium text-action-green underline-offset-4 hover:underline"
      >
        Today
      </Link>
      <h1 className="mt-2 font-display text-[1.75rem] font-semibold tracking-tight">About Daywyn</h1>
      <p className="mt-3 text-[1.0625rem] leading-7">
        Daywyn is a place to make one day different enough to remember.
      </p>

      <h2 className="mt-6 text-[1.0625rem] font-semibold">The name</h2>
      <p className="mt-2 text-[1.0625rem] leading-7">
        Daywyn is day and wyn. Wyn is an old word for joy. The name is for an ordinary day that held a little of it: a
        book, a bake, a photograph, kept so you can find that day again.
      </p>

      <h2 className="mt-6 text-[1.0625rem] font-semibold">Why a single experience</h2>
      <p className="mt-2 text-[1.0625rem] leading-7">
        Days that look like each other are hard to find later. A memory needs something to hold onto: a new task, a
        book, a place, a sentence you wrote down. One small experience that is not part of the usual routine gives the
        day a shape. The rest of the day has somewhere to attach.
      </p>
      <p className="mt-3 text-[1.0625rem] leading-7">
        Paying attention at the time matters. When you notice what you are doing, and keep a title, a note, or a photo,
        you leave a cue. That cue is what you can follow when you want the day back.
      </p>

      <h2 className="mt-6 text-[1.0625rem] font-semibold">Coming back</h2>
      <p className="mt-2 text-[1.0625rem] leading-7">
        Remembering is also something you do later. Trying to recall a moment, with a date or a picture as a hint,
        makes that moment easier to reach the next time. Recall in Daywyn is that return visit. It is a quiet way to
        look through your own life again.
      </p>

      <h2 className="mt-6 text-[1.0625rem] font-semibold">What we are trying to do</h2>
      <p className="mt-2 text-[1.0625rem] leading-7">
        The goal is a better recollection of ordinary days. Daily experiences, hobby achievements, and a private
        journal are the tools. They ask for attention, and they give a memory a place to live. Over time, a person
        should be able to look back and find more of what actually happened.
      </p>
      <p className="mt-3 text-[1.0625rem] leading-7">
        Daywyn is not a medical treatment. It does not cure disease, reverse memory loss, or stand in for a doctor. If
        remembering has become a problem, that belongs with a clinician. This is for the days you would like to still
        have.
      </p>
    </article>
  );
}
