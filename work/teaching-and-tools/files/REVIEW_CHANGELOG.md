# Review change log

Edits applied to the Console drafts after review by Gemini (Neon) and ChatGPT. Rejected suggestions are listed at the end with the reason.

## Class 1

- **ChatGPT** (C1.4): Connecting positive width and depth values directly does not guarantee a centred rectangle.
- **ChatGPT** (C1.7): Unpredictable AI processing time must be removed to preserve the 7:30 runtime.
- **ChatGPT** (C1.8): More natural spoken Bangla and a clearer explanation of linear rotation.
- **Gemini** (G1.1): A Boolean Toggle cannot toggle component preview natively, and gating Skin does nothing visually while Loft preview stays on.
- **Gemini** (G1.2): Grasshopper is already open from the hook; it must be closed before Action 4 demonstrates launching it via the command line.
- **Gemini** (G1.3): Scaling from 100% down to 70% is decreasing, not increasing.
- **Gemini** (G1.4): In Grasshopper 1, integer rounding is under right-click > Rounding > Integers, not Slider > Edit > Integers.
- **Gemini** (G1.7): Formal Bangla decimals ("তিন দশমিক ছয়") sound stiff for a Dhaka architect and slow down teleprompter delivery.
- **Gemini** (G1.8): Spoken English numerals match how architects read Grasshopper values aloud on camera.
- **Claude** (K1.1): Clarifies nominal height vs. top-slab level, which ChatGPT flagged as a mismatch.

## Class 2

- **ChatGPT** (C2.1): Explicit inversion avoids reversed-domain ambiguity and ensures the nearest cells remain tallest.
- **ChatGPT** (C2.2): Extrusion alone does not guarantee the closed solids required by the output specification.
- **ChatGPT** (C2.4): Keeping the original GH1-only constraints contradicts the requested GH2 rebuild.
- **ChatGPT** (C2.5): GH1-to-GH2 portability requires more than changing the Output heading.
- **ChatGPT** (C2.7): Two nearby attractors do not necessarily produce two distinguishable peaks.
- **Gemini** (G2.3): Standard Grasshopper Point parameters already accept multiple points; no replacement parameter exists.
- **Gemini** (G2.4): Showing the N+1 output rule here explains the (Floor Count - 1) formula students rely on across the course.
- **Gemini** (G2.6): Action 5 hides Grasshopper preview to prove the bake succeeded, but the teleprompter skips that step.
- **Gemini** (G2.7): Ending on the fragment "এক list" sounds abrupt aloud; adding the verb makes it read smoothly.
- **Gemini** (G2.8): "একাধিক" sounds overly bookish for conversational Dhaka Bangla compared to "একটার বদলে multiple".

## Class 3

- **ChatGPT** (C3.3): Trigonometric functions require radians; feeding degree slider values directly produces incorrect directions.
- **ChatGPT** (C3.4): Divide Curve returns division points and parameters, not the required panel segments.
- **ChatGPT** (C3.5): Explicit interpolation reliably supports both normal and inverted taper variants.
- **ChatGPT** (C3.8): Correct object counts alone cannot establish correct geometry or solar-response logic.
- **Gemini** (G3.3): Leaving azimuth at 90° shifts deep fins to the East facade and breaks continuity going into Segment 4.
- **Gemini** (G3.5): Dropping from 125% to 100% makes Grasshopper labels and RhinoAI chat text too small on phone screens.
- **Gemini** (G3.6): The file and sliders are in metres (0.15 m); saying 150 mm mismatches the number viewers see on screen.
- **Claude** (K3.1): Bow direction now matches the narration and the inverse depth mapping.
- **Claude** (K3.2): Narration matches the corrected Graph Mapper bow direction.

## Class 4

- **ChatGPT** (C4.1): At 72 ribs, 180 points provide only 2.5 samples per wave, producing poorly resolved rib geometry.
- **ChatGPT** (C4.2): Reducing the radius by 2 mm does not guarantee a true 2 mm wall.
- **ChatGPT** (C4.3): A numerical volume result alone is insufficient proof of valid solid geometry.
- **ChatGPT** (C4.4): Reparameterisation alone does not map planar Voronoi curves onto a curved surface.
- **ChatGPT** (C4.5): Measuring against the slot entrance would incorrectly flag valid half-lap joints.
- **ChatGPT** (C4.6): Individual part fit does not establish that the final sheet arrangement is valid.
- **ChatGPT** (C4.7): The four geometric rules cannot establish structural safety or CNC manufacturability.
- **ChatGPT** (C4.8): Reopening the exported file verifies scale; use an edited transition to keep Segment 5 within 1:55.
- **Gemini** (G4.1): Grasshopper 1 has no View > Canvas Font menu option.
- **Gemini** (G4.2): Native GH1 has no single thicken component; offsetting a trimmed surface leaves all Voronoi hole edges open.
- **Gemini** (G4.3): Standard Grasshopper Text Tag components cannot be baked into Rhino.
- **Gemini** (G4.5): Expiring objects mid-solution risks a loop; invalidating the canvas safely repaints the panel background.
- **Gemini** (G4.6): Action 4 bakes the Voronoi shade before exporting the vase STL, but the teleprompter skips that on-screen step.
- **Gemini** (G4.7): Mixing spelled-out "Sixty" with digits like "12 mm" and "25 mm" disrupts teleprompter sight-reading.

## Class 5

- **ChatGPT** (C5.1): Reversing the Class 3 sun vector would make the opposite facade receive the deepest fins.
- **ChatGPT** (C5.2): Class 3 creates panel line segments, not panel surfaces.
- **ChatGPT** (C5.3): The original Python rewrite produces surfaces rather than equivalent solid fins and omits the nonlinear depth response.
- **ChatGPT** (C5.4): The default Class 3 count is 1,344, and matching counts alone cannot verify equivalent implementations.
- **ChatGPT** (C5.5): The Class 3 tower has no Twist slider, so the automated study cannot run as written.
- **ChatGPT** (C5.6): Floor area and object counts remain unchanged when only sun azimuth and maximum fin depth vary.
- **ChatGPT** (C5.7): A closed mesh can still contain self-intersections, non-manifold edges or unprintable features.
- **ChatGPT** (C5.8): The 82.8 m tower requires 165.6 mm at 1:500 and will not fit within an equally divided right-hand layout.
- **Gemini** (G5.7): Grasshopper 1 has no user setting to change canvas font size.

## Not applied

- ChatGPT C1.1 (Class 1): Kept 108 m as the nominal floor-to-floor height; clarified in the shot list instead.
- ChatGPT C1.2 (Class 1): Same as C1.1.
- ChatGPT C1.3 (Class 1): Same as C1.1.
- ChatGPT C1.5 (Class 1): Quoted text not found exactly in the draft.
- ChatGPT C1.6 (Class 1): Quoted text not found exactly in the draft.
- ChatGPT C2.3 (Class 2): Quoted text not found exactly in the draft.
- ChatGPT C2.6 (Class 2): Quoted text not found exactly in the draft.
- ChatGPT C2.8 (Class 2): Quoted text not found exactly in the draft.
- ChatGPT C3.1 (Class 3): ChatGPT withdrew this in its own verdict: 10,996.2 m² is correct.
- ChatGPT C3.2 (Class 3): Same as C3.1.
- ChatGPT C3.6 (Class 3): Replaced by a Claude fix to the Graph Mapper bow direction.
- ChatGPT C3.7 (Class 3): Replaced by a Claude fix to the Graph Mapper bow direction.
- Gemini G1.5 (Class 1): The suggested keyboard shortcut could not be verified.
- Gemini G1.6 (Class 1): Quoted text not found exactly in the draft.
- Gemini G2.1 (Class 2): Quoted text not found exactly in the draft.
- Gemini G2.2 (Class 2): Quoted text not found exactly in the draft.
- Gemini G2.5 (Class 2): The suggested 'G2' command could not be verified.
- Gemini G3.1 (Class 3): Adding a roof outline would change the fin count (1,344) used in Classes 3 and 5.
- Gemini G3.2 (Class 3): Same as G3.1.
- Gemini G3.4 (Class 3): Would shift every later segment time; the class still fits 6-8 min.
- Gemini G4.4 (Class 4): Quoted text not found exactly in the draft.
- Gemini G4.8 (Class 4): Quoted text not found exactly in the draft.
- Gemini G5.1 (Class 5): Quoted text not found exactly; ChatGPT C5.5 fixes the same Twist-slider problem.
- Gemini G5.2 (Class 5): Same fix as ChatGPT C5.1 (applied).
- Gemini G5.3 (Class 5): Same fix as ChatGPT C5.2 (applied).
- Gemini G5.4 (Class 5): Same fix as ChatGPT C5.4 (applied).
- Gemini G5.5 (Class 5): Same fix as ChatGPT C5.8 (applied).
- Gemini G5.6 (Class 5): Quoted text not found exactly in the draft.
- Gemini G5.8 (Class 5): Quoted text not found exactly in the draft.