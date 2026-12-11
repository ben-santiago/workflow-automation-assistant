# Iterable image prompts: workbook (v2 draft)

Working file for fine-tuning the 5 images on the Iterable sample page together.
When the prompts are final, they go back into `sample.json` and the page is rebuilt.

## What the real brand does (from iterable.com, Dec 11)

Style references to upload with every prompt:
- `refs/style-ref-hero.png`
- `refs/style-ref-dark.png`

What the homepage hero actually shows:
1. **Gradient:** deep teal top-left, lightening to sea-green, with a **warm peach glow in the
   bottom-right corner**. v1 missed the peach. It's what keeps the brand from feeling cold.
2. **Network lines:** thin, pale lines fanning out from one point, with tiny square nodes,
   plus one big thin circle arc. This is their "intelligence" motif. Use it in place of
   glowing brains.
3. **Real people:** confident professionals, sharp and photographic, cut out against the
   gradient instead of shot in an office.
4. **Frosted-glass UI cards** float over the person, for example a Nova chat panel and a chart card.
   These must be **added in layout, not generated**, because AI renders UI text as gibberish.
   So the brief is a clean plate with empty space where the card goes.
5. **Dark sections:** midnight purple (#160F29) to deep teal, with glassy data cards.

## Shared style block (paste at the end of every prompt)

> Iterable brand look: deep teal (#005A72) to sea-green (#2E8C8C, #7FB79A) gradient with a
> soft warm peach glow (#F6B9A0) in one corner, thin pale hairline network lines with tiny
> square nodes, one large thin circular arc, premium editorial finish, subtle film grain,
> crisp and calm, lots of negative space. No text, no letters, no logos, no UI, no watermarks.

The same block on every image is what makes the five images read as one family.

---

## 1 · iterable-ad-realtime · paid social, Angle A "Real time" (1:1)
**Hook on the ad:** "Your customers changed their minds an hour ago. Did your messaging?"

**Why v1 was abstract:** the copy carries the idea, so the image is a calm brand plate that
makes the lime CTA and serif headline pop. Abstract images are also easy to test against a
photo in Angle B.

**What changes in v2:** add their network-line motif and the peach glow. Give the arc a
direction (a path that *bends*) so it reads as "changing course" and matches the hook.

**v2 prompt**
> Square 1:1 abstract brand image. A single luminous thin line travels across a deep teal to
> sea-green gradient and bends smoothly mid-frame into a new direction, leaving a faint trail,
> like a route recalculating in real time. A few tiny square nodes sit along the old and new
> paths. Upper-left third kept empty and calm for a headline. [style block]

**Variations to test**
- A: as above.
- B: *ripples*. One small glowing node sends out thin concentric rings across the gradient.
- C: *time-lapse*. Several faint ghost positions of one line fan out, the newest one brightest.

**Magnific (Mystic)**
- Mode: Mystic, photoreal off or "illustrative" if offered.
- Aspect: 1:1, resolution 2K.
- Style reference: `refs/style-ref-hero.png`, strength medium-high.
- Fixed seed on, so the variations stay a family.
- Upscale: Magnific Upscaler, Creativity 0-1, HDR 1-2, Resemblance high. Gradients band and
  sprout odd textures at high Creativity.

---

## 2 · iterable-ad-nova · paid social, Angle B "AI with a point of view" (1:1)
**Hook:** "AI that writes more emails isn't the goal. AI that knows when not to send one is."

**Why v1 was a person:** Angle B tests human vs abstract. A thoughtful marketer sells
"judgment", which is the point of the copy.

**What changes in v2:** match their hero. Use a sharp cut-out person on the gradient, not an office.
The expression should be a confident pause ("decided not to send"). Leave space top-right for a
Nova glass card that I add in layout (real UI, real demo copy).

**v2 prompt**
> Square 1:1 editorial portrait. A confident marketer in their 30s, smart-casual blazer, seated
> slightly off-center to the left, laptop open, one hand resting away from the keyboard, a
> calm knowing half-smile, as if they just decided *not* to send something. Studio-lit and
> cleanly separated against a deep teal to sea-green gradient with a warm peach glow behind
> their shoulder. Thin pale network lines fan out from top-right. Empty space in the upper
> right third for an interface card. Real skin texture, 85mm look, shallow depth of field,
> laptop screen facing away. [style block]

**Variations to test**
- A: as above, man or woman (pick one that's not a copy of their hero model).
- B: *phone, not laptop*. Glancing at a phone, thumb hovering, same pause.
- C: *two people*. A marketer and a teammate leaning in, mid-conversation, more "team judgment".

**Magnific (Mystic)**
- Mystic with a photoreal model, 1:1, 2K.
- Style ref: hero crop, medium strength. Too high copies their model's look; we want the
  lighting, not the person.
- Upscale: Creativity 2-3 for skin and fabric detail, Resemblance high. Check hands and teeth.

---

## 3 · iterable-ad-channels · paid social, Angle C "Every channel, one brain" (1:1)
**Hook:** "Email, SMS, push, in-app. One customer, one conversation."

**Why v1 used four shapes on dark:** the four channels are the message. Rounded shapes avoid
fake icons with garbled letters. Dark sets Angle C apart from A and B in the feed.

**What changes in v2:** use their dark-section look (midnight to teal, glassy). Make the shapes
frosted glass tiles connected to **one** central node, so "one brain" is literal.

**v2 prompt**
> Square 1:1 abstract brand image on a deep midnight purple (#160F29) to deep teal gradient.
> Four frosted-glass rounded tiles of different sizes float around one small glowing
> sea-green central node, each joined to it by a single thin luminous hairline. Soft
> reflections and depth, gentle peach rim light on one tile. Blank tile faces, no symbols.
> [style block]

**Variations to test**
- A: as above.
- B: *orbit*. The four tiles sit on one thin circular orbit around the node.
- C: *converge*. Four thin colored lines (mint, lime, teal, peach) flow in from the edges into one
  bright line.

**Magnific (Mystic)**
- Mystic, 1:1, 2K. Style refs: `refs/style-ref-dark.png` (strong) + hero crop (light).
- Upscale: Creativity 1-2, HDR 2. Glass likes a little HDR.

---

## 4 · iterable-email-invite · email hero (16:9)
**Why v1 matched Angle A:** the inbox should look like the ad that drove the click, the
"one campaign" point the page makes.

**v2:** the same scene as Angle A v2 (same seed if possible), widened to 16:9, with **the left
45% empty** for "Stop reacting. Start *adapting*."

> 16:9 wide abstract brand hero. The luminous bending line and tiny square nodes from the
> campaign key visual sit in the right half over a deep teal to sea-green gradient with the
> peach glow bottom-right. The left 45% stays smooth empty gradient for a headline. [style block]

Magnific: 16:9, 2K, same seed and style ref as image 1. Upscale as image 1.

---

## 5 · iterable-email-followup · email hero (16:9)
**Why v1 was hands and a notebook:** a follow-up with a "template we built live" should feel
practical and human, a working session rather than a launch.

**v2:** keep it candid and warm, but pull in the palette (cream desk, teal object, peach light)
and the line motif on paper.

> 16:9 overhead-angle photo of a cream desk in warm late-afternoon light. Hands on a laptop
> keyboard (screen out of view), beside an open notebook with hand-drawn journey arrows and
> small square boxes connected by thin lines, a deep teal mug, a peach sticky note. Natural,
> candid, editorial. No legible writing. [style block, minus the gradient line]

**Variations:** A as above · B: a whiteboard corner with the same sketch · C: a printed
template sheet with a lime highlighter.

Magnific: Mystic photoreal, 16:9, 2K, no style ref needed (it's a lifestyle shot). Upscale
Creativity 2, Resemblance high.

---

## Questions for Ben
1. **People:** do you want the Nova ad (and maybe more) to use people, like their homepage does?
   Or keep 2 of 3 ads abstract so the copy carries them?
2. **Peach glow:** lean into it (warmer, closer to their hero) or keep it a whisper?
3. **Variations:** generate all A/B/C (15 images), or A only and we iterate on what lands?
4. **Glass UI cards:** OK for me to build the Nova and chart cards in HTML over your images,
   using real-looking demo copy (no fake metrics, per the brand sheet)?
5. **Adfolio:** send 5-10 screenshots of B2B ads you like there (the site blocks automated
   visits, see below) and I'll pull the patterns into these prompts.

## Adfolio note
adfolio.design is now allowed on the network, but the site answers automated requests with a
Vercel bot checkpoint (HTTP 429). I didn't try to get around it. Screenshots from you work
just as well. Most useful: Iterable's competitors (Braze, Klaviyo, Customer.io, HubSpot)
and any B2B ads where a person plus a UI card works well.
