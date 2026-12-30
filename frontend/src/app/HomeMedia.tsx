import { useState } from "react";

/* ---------------------------------------------------------------------------
   The photo strip at the foot of the home page, from our own image files.

   This is what replaced the embedded behold.so Instagram feed. That widget
   pulled a script from a third party on every page view, so every visitor's
   IP and page reached them, and it tripped the deploy workflow's own
   "no third-party URLs" check. These are plain images we host, so neither is
   true any more. There is deliberately no Instagram embed here: the home page
   links to @unwatchedorg instead.

   TO ADD OR CHANGE PHOTOS, JUST DROP IN FILES. No code change needed:

     public/assets/photos/photo-1.jpg ... photo-12.jpg

   A tile whose file isn't there removes itself, so the strip always looks
   finished however many you add, and with none the section stays off the page
   altogether. Each picture keeps its own shape rather than being cropped to a
   fixed box, so nobody loses their head out of a group shot.
   --------------------------------------------------------------------------- */

const PHOTOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `./assets/photos/photo-${n}.jpg`);

export function PhotoStrip({ heading, blurb }: { heading: string; blurb?: string }) {
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const shown = PHOTOS.filter((src) => !broken[src]);

  // No photos in yet, so the whole section stays off the page.
  if (shown.length === 0) return null;

  return (
    <section className="shell home-photos">
      <div className="home-photos-heading">
        <p className="eyebrow">{heading}</p>
        {blurb && <p className="home-photos-blurb">{blurb}</p>}
      </div>
      <div className="photo-strip">
        {PHOTOS.map((src) =>
          broken[src] ? null : (
            <figure className="photo-tile" key={src}>
              <img
                alt=""
                loading="lazy"
                onError={() => setBroken((b) => ({ ...b, [src]: true }))}
                src={src}
              />
            </figure>
          ),
        )}
      </div>
    </section>
  );
}
