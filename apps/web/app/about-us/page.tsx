import type { Metadata } from "next";
import WordFadeText from "../components/WordFadeText/WordFadeText";
import AwardsFloat from "./AwardsFloat";
import FounderNote from "./FounderNote";
import JourneyTimeline from "./JourneyTimeline";
import StatsTrail from "./StatsTrail";
import TeamPhoto from "./TeamPhoto";

export const metadata: Metadata = { title: "About Us" };

const SEGMENTS = [
  {
    title: "Vision",
    body: "To become the most trusted and technologically advanced martial arts brand, bridging tradition with innovation and supporting the growth of the global martial arts community.",
  },
  {
    title: "Mission",
    body: "To design, manufacture, and deliver high-quality martial arts uniforms & equipment empowering coaches and students with continuous evolving through value driven innovation, technology, and disciplined execution.",
  },
];

export default function AboutUsPage() {
  return (
    <>
    <main className="mx-auto flex max-w-360 flex-col gap-16 px-4 pt-20 pb-16 sm:px-15 lg:px-20">
      <div className="flex flex-col gap-2">
        <span className="font-heading text-[13px] font-bold tracking-[0.08em] text-red uppercase">OUR JOURNEY</span>
        <h1 className="m-0 font-heading text-2xl leading-tight font-extrabold uppercase sm:text-5xl">
          <span className="block text-paper">From Discipline</span>
          <span className="block text-red">To Your Hands</span>
        </h1>
        <p className="m-0 max-w-2xl font-sans text-sm text-paper/50">
          At Gokaido, every product goes through a journey of precision, people and purpose. From sourcing the finest materials to delivering at your doorstep, we ensure uncompromised quality at every step.
        </p>
      </div>
    </main>
    <TeamPhoto />
    <StatsTrail />
    <section className="mx-auto max-w-360 px-4 pb-16 sm:px-15 sm:pb-24 lg:px-20">
      <WordFadeText className="m-0 mx-auto max-w-6xl text-center font-sans text-[clamp(1.125rem,2vw,1.875rem)] leading-snug text-paper [&_em]:text-red [&_em]:not-italic">
        <em>GOKAIDO</em> is a brand dedicated to the world of martial arts, built on decades of experience, discipline,
        and a passion for the craft. Since <em>1975</em>, GOKAIDO has been creating and supplying quality martial arts
        equipment for practitioners, athletes, and training communities. Inspired by the spirit of discipline, precision,
        and perseverance, <em>GOKAIDO</em> brings together traditional martial arts values with reliable, purpose-built
        products. From uniforms and belts to protective <em>gear</em> and training <em>equipment</em>, every product is
        made to support the journey from practice to performance. Here, martial arts is more than a sport it is a way of
        life shaped by <em>discipline</em>, dedication, and the pursuit of mastery.
      </WordFadeText>
    </section>
    <section className="mx-auto grid max-w-360 gap-10 px-4 pb-16 sm:grid-cols-2 sm:gap-16 sm:px-15 sm:pb-24 lg:px-20">
      {SEGMENTS.map((s, i) => (
        <article key={s.title} className="group flex flex-col items-center text-center">
          <span className="font-heading text-5xl font-light text-paper sm:text-6xl">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="relative isolate w-full px-6 pt-2 pb-12 sm:px-14">
            <div className="absolute inset-0 -z-10 bg-linear-to-b from-transparent via-red/35 to-red/85 opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100" />
            <h3 className="m-0 font-heading text-3xl font-light text-paper sm:text-4xl">{s.title}</h3>
            <p className="m-0 mt-8 text-center font-sans text-xl leading-snug font-medium text-paper/70">{s.body}</p>
          </div>
        </article>
      ))}
    </section>
    <AwardsFloat />
    <JourneyTimeline />
    <FounderNote />
    </>
  );
}