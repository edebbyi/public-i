import { useState } from "react";

/* ---------------------------------------------------------------------------
   Instagram posts and the photo strip, both from our own image files.

   This replaced an embedded behold.so feed. That widget pulled a script from a
   third party on every page view, so every visitor's IP and page reached them,
   and it tripped the deploy workflow's own "no third-party URLs" check. These
   are plain images we host, so neither is true any more.

   TO ADD POSTS OR PHOTOS, JUST DROP IN FILES — no code change needed:

     public/assets/instagram/post-1.jpg … post-6.jpg
     public/assets/photos/photo-1.jpg  … photo-8.jpg

   A tile whose file isn't there removes itself, so the grid always looks
   finished however many you add. Square-ish images look best for Instagram.
   The photo strip keeps each picture's own shape rather than cropping it to
   a fixed box, so nobody loses their head out of a group shot.
   To point a tile at one specific post rather than the profile, add its URL
   to POST_LINKS below, in the same order.
   --------------------------------------------------------------------------- */

const PROFILE = "https://www.instagram.com/unwatchedorg";

const POSTS = [1, 2, 3, 4, 5, 6].map((n) => `./assets/instagram/post-${n}.jpg`);
const PHOTOS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `./assets/photos/photo-${n}.jpg`);

// Optional: a link per post, in the same order as POSTS. Anything left out
// falls back to the profile.
const POST_LINKS: string[] = [];

export function InstagramGrid() {
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const shown = POSTS.filter((src) => !broken[src]);

  // Nothing uploaded yet: show the heading alone rather than an empty box.
  if (shown.length === 0) return null;

  return (
    <div className="insta-grid">
      {POSTS.map((src, i) =>
        broken[src] ? null : (
          <a
            className="insta-tile"
            href={POST_LINKS[i] ?? PROFILE}
            key={src}
            rel="noreferrer"
            target="_blank"
          >
            <img
              alt="Unwatched on Instagram"
              loading="lazy"
              onError={() => setBroken((b) => ({ ...b, [src]: true }))}
              src={src}
            />
          </a>
        ),
      )}
    </div>
  );
}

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
