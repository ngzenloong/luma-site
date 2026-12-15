---
name: luma-light-forms
description: "Generate a new agent identity in luma’s visual language. Use deterministic Canvas recipes to create unique silhouettes, spectral prints and responsive avatars. Use for original light glyphs, agent identities, or interactive light studies. Skip ordinary gradients, icon sets and general page layout."
---

# luma. Light forms

Give each role a recognizable silhouette. A shared spectrum, soft edges and one bright focal point keep it in the luma family.

## Design influences

**Thomas Wilfred** composed with light over time. In the [Yale film of Lumia Suite, Opus 158](https://youtu.be/h4PxDv_CFS4), follow one patch of light. Notice when you begin to anticipate its next turn. For an interactive form, test approach and release separately. In luma, Halo follows the pointer promptly and takes longer to settle after it leaves. The figure must also read when motion is reduced. [Getty documents how the work was built and filmed](https://www.getty.edu/publications/keepitmoving/case-studies/4-snow/).

**Vera Molnár** used gaps in a field of lines in her [Interruptions series](https://dam.org/museum/artists_ui/artists/molnar-vera/interruptions/). Look for a shape made by missing marks. Try keeping the spacing and palette fixed while changing where each band stops. In Prism, the opening needs to stay clear when the drawing shrinks to an icon. Check it before adding any glow.

These are two ways to study a new drawing. The examples below are starting points for other silhouettes.

## Design a new agent

1. Define the role and one quality to express. Translate that quality into a shape decision, such as an open center, a compact fold or a wider reach.
2. Compare the outline with [Prism](assets/prism.webp), [Halo](assets/halo.webp) and [Flare](assets/flare.webp). Draw the simplest version that distinguishes the role at rest.
3. Use the [Canvas renderer](scripts/forms.js) to test your drawing at full size, 44 px and 24 px. Change one parameter at a time and record the recipe.
4. Reject a mark that depends on color or animation for recognition. Change the cutting rule before adding detail.

## Generate

To integrate, load scripts/forms.js in a browser, give a canvas explicit backing dimensions, then call

```js
const recipe = { form: 5, palette: 'Solar', seed: 241, structure: 54, glow: 54, grain: 22 };
window.LumaForms.paint(canvas, recipe, 0);
```

The final argument is loop phase in [0, 1). Keep seed fixed while animating. Use a slow cycle, stop offscreen and hold phase zero for reduced motion. The numeric IDs below select drawing recipes. The gallery has its own display order. Signature is a starting point for new forms. Set structure, glow and grain from 0 to 100. Pass a custom seven-color array as colors when necessary. The order is oxide red, tangerine, warm paper, pale ice, sky, deep blue and lilac.

## Shape grammar

- **5 Signature** derives a folded surface, aperture, orientation and cutting direction from a seed. Structure adjusts the number of cuts.
- **0 Prism** builds two offset prints of a horizontally sliced hexagonal annulus. Keep the inner aperture open. Let the pale duplicate slip out at the sides. Preserve the transition from oxide through paper to blue.
- **1 Halo** builds a filled disk with an off-axis blue well, compressed ivory and orange edge bands, and a faint diffuse outer field. Keep a broad interior. Core radius and origin can drift independently.
- **2 Flare** draws tapered rays around a missing lower wedge. Preserve the warm star at the apex, cool tips and soft violet middle. Change ray density with structure.
- **3 Flux** draws two fans of curved lines through one bright point. Draw the warm fan above and the cool fan below. Reduce the number of strokes at icon sizes to keep the edges distinct.
- **4 Bloom** draws six rounded petals at the default structure. Keep the warm center visible between the cool tips.
- For another relative, change the silhouette or cutting rule first. Keep a single clear mass, a dark field and one high-value light source. Avoid thin glowing outlines, tangled orbital lines and stock neon glows.

## Finish and compare

Keep the offscreen geometry pass, optical softening, screened bloom and seeded film grain in that order. Preserve square projection using half the shorter canvas side. Compare at full size, 44 px and 24 px on the actual background. The silhouette must carry identity at rest. Let depth move the core and peripheral light at different rates. Separate spectral channels slightly under pointer input, then return to the reference pose. Use the same form in the avatar and large artwork. Save the recipe alongside any new master.
