import Image from "next/image";
import laptopDark from "./shots/laptop-dark.png";
import laptopLight from "./shots/laptop-light.png";
import phoneDark from "./shots/phone-dark.png";
import phoneLight from "./shots/phone-light.png";

// The hero's picture, after daybench-site's: the app on a laptop with the phone app in front of it.
// Both are drawn whole inside their column (never bleeding off the page), and every size is a
// percentage of the column, so the pair scales down to a phone screen without cropping.

const FRAME = { backgroundColor: "var(--device-frame)" };

export function Devices() {
  return (
    // On a phone screen the laptop would be too small to read, so only the phone shows, at a readable size.
    // From lg up the phone hangs a little past the column into the page margin, never past the viewport.
    <div className="relative sm:pb-[4%]">
      <div className="hidden sm:block">
        <Laptop />
      </div>
      <div className="mx-auto w-[min(72%,300px)] sm:absolute sm:start-0 sm:bottom-[7%] sm:mx-0 sm:w-[23%] lg:-start-[2%] xl:-start-[5%]">
        <Phone />
      </div>
    </div>
  );
}

function Laptop() {
  return (
    // Starts far enough right that the phone covers only the laptop's bezel, never the app's sidebar.
    <figure className="ms-[18%]">
      <div className="mx-[5%] rounded-t-[clamp(10px,2.2vw,20px)] p-[1.8%] pb-[2.4%] shadow-lift" style={FRAME}>
        <div className="mx-auto mb-[1.2%] size-1.5 rounded-full bg-white/20" aria-hidden />
        <div className="overflow-hidden rounded-[3px]">
          <Image
            src={laptopLight}
            alt="Daybench Ask on a laptop: the question 'Who still owes me money?' answered with three unpaid jobs, each with Mark paid and Send reminder buttons"
            sizes="(min-width: 1200px) 1000px, 90vw"
            loading="eager"
            fetchPriority="high"
            className="block h-auto w-full dark:hidden"
          />
          <Image
            src={laptopDark}
            alt="Daybench Ask on a laptop: the question 'Who still owes me money?' answered with three unpaid jobs, each with Mark paid and Send reminder buttons"
            sizes="(min-width: 1200px) 1000px, 90vw"
            className="hidden h-auto w-full dark:block"
          />
        </div>
      </div>
      {/* The base: a little wider than the lid, with the opening notch in the middle. */}
      <div
        className="relative h-[clamp(8px,1.4vw,14px)] rounded-b-[clamp(8px,1.6vw,18px)]"
        style={{ backgroundColor: "var(--device-base)", boxShadow: "inset 0 1px 0 var(--device-base-edge)" }}
        aria-hidden
      >
        <span className="absolute start-1/2 top-0 h-[45%] w-[14%] -translate-x-1/2 rounded-b-md rtl:translate-x-1/2" style={{ backgroundColor: "var(--device-base-edge)" }} />
      </div>
    </figure>
  );
}

function Phone() {
  return (
    <figure className="rounded-[16%/7.5%] p-[4%] shadow-lift" style={FRAME}>
      {/* The screen starts with a status-bar strip, so the camera island never covers the app's header. */}
      <div className="relative overflow-hidden rounded-[12.5%/5.8%] bg-page pt-[10%]">
        <span className="absolute start-1/2 top-[2.2%] h-[3%] w-[32%] -translate-x-1/2 rounded-full rtl:translate-x-1/2" style={FRAME} aria-hidden />
        <Image
          src={phoneLight}
          alt="Daybench Ask on a phone: Home with the ask bar and the six suggested questions"
          sizes="(min-width: 1200px) 260px, (min-width: 640px) 25vw, 300px"
          loading="eager"
          className="block h-auto w-full dark:hidden"
        />
        <Image
          src={phoneDark}
          alt="Daybench Ask on a phone: Home with the ask bar and the six suggested questions"
          sizes="(min-width: 1200px) 260px, (min-width: 640px) 25vw, 300px"
          className="hidden h-auto w-full dark:block"
        />
      </div>
    </figure>
  );
}
