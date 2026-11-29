"use client";

import Image from "next/image";
import { useId, useState } from "react";
import type { Faq as FaqEntry } from "../../lib/pdp/types";

export interface FaqProps {
  faqs: FaqEntry[];
}

/*
 * "Things you might ask": questions are chat-style pills; opening one shrinks it to its text
 * (red outline, like a sent message) and the answer appears as a reply bubble from the Gokaido avatar.
 * One answer open at a time, the first by default.
 *
 * Pill shape: a tall sweep on the top-left, square bottom-left, round right end. The top-left
 * vertical radius is 100% so the sweep spans the full height even when a question wraps.
 */
const PILL_RADIUS = "64px 30px 30px 0 / 100% 30px 30px 0";

export default function Faq({ faqs }: FaqProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const baseId = useId();

  if (faqs.length === 0) return null;

  return (
    <section className="w-full bg-black px-6 pt-14 pb-20 text-paper lg:px-12 lg:pt-16 lg:pb-28">
      <div className="mx-auto grid w-full max-w-400 gap-10 lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] lg:gap-0">
        <div className="flex flex-col gap-8 lg:sticky lg:top-[calc(var(--navbar-h,0px)+2rem)] lg:self-start lg:gap-12">
          <p className="m-0 font-heading text-sm tracking-[0.02em] uppercase lg:text-xl">Frequently asked questions</p>
          <h2 className="m-0 font-heading text-[clamp(56px,6.7vw,120px)] leading-[0.84] font-normal uppercase">
            Things
            <br />
            you
            <br />
            might
            <br />
            ask
          </h2>
        </div>

        <ul className="m-0 flex list-none flex-col gap-3 p-0 lg:mt-12 lg:gap-4">
          {faqs.map((faq, index) => {
            const open = openIndex === index;
            const buttonId = `${baseId}-q${index}`;
            const panelId = `${baseId}-a${index}`;
            return (
              <li key={faq.question} className="flex flex-col">
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(open ? null : index)}
                  style={{ borderRadius: PILL_RADIUS }}
                  className={`flex min-h-12 cursor-pointer items-center border bg-[#F3F6F9] py-3 pr-8 pl-7 text-left font-heading text-sm font-medium text-[#1d1d1d] transition-[border-color,background-color] duration-200 lg:min-h-15 lg:pl-9 lg:text-xl ${
                    open ? "self-start border-red" : "w-full border-transparent hover:bg-white"
                  }`}
                >
                  {faq.question}
                </button>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out motion-reduce:transition-none ${
                    open ? "mt-2.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="flex items-end justify-end gap-2 lg:gap-2.5">
                      <p className="m-0 max-w-[min(36.5rem,calc(100%-3rem))] rounded-[24px] rounded-br-none border border-[#e9ddd3] bg-[#F6EFEA] px-5 py-4 font-heading text-sm leading-[1.55] text-[#2b2b2b] lg:rounded-[31px] lg:rounded-br-none lg:px-8.5 lg:py-6 lg:text-xl lg:leading-[1.25]">
                        {faq.answer}
                      </p>
                      <Image
                        src="/faq/gokaido-avatar.png"
                        alt=""
                        width={62}
                        height={62}
                        className="h-10 w-10 shrink-0 lg:h-15.5 lg:w-15.5"
                      />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
