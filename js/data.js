/* ==========================================================================
   OpticLab — Grade 8 Human Eye Biology Dataset
   All curriculum facts, anatomy metadata, comparisons, and quiz questions.
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.DATA = {
  parts: [
    {
      id: "cornea",
      name: "Cornea",
      category: "optics",
      categoryLabel: "Front Optics",
      shortRole: "Clear protective dome that bends incoming light",
      description:
        "The cornea is the transparent, dome-shaped front window of the eye. Because it is curved and denser than air, it does most of the light bending (about 70% of the eye's focusing power) before light even reaches the lens.",
      analogy: "Like the curved front glass element of a camera lens.",
      funFact:
        "The cornea has no blood vessels so it stays crystal clear—it gets oxygen directly from the air and tears!",
      pin: { x: 148, y: 185 },
      labelPos: { x: 52, y: 112 }
    },
    {
      id: "aqueous-humor",
      name: "Aqueous Humor",
      category: "optics",
      categoryLabel: "Front Optics",
      shortRole: "Clear watery fluid between cornea and lens",
      description:
        "A clear, watery fluid filling the front chamber behind the cornea. It supplies nutrients to the cornea and lens (which have no blood vessels) and keeps the front of the eyeball gently inflated.",
      analogy: "Like clear hydraulic fluid holding a dome firmly in shape.",
      funFact:
        "Your eye constantly refreshes the aqueous humor—replacing it completely every 90 to 100 minutes.",
      pin: { x: 173, y: 205 },
      labelPos: { x: 52, y: 165 }
    },
    {
      id: "iris",
      name: "Iris",
      category: "optics",
      categoryLabel: "Front Optics",
      shortRole: "Colored muscular ring that controls light intake",
      description:
        "The colored ring of muscle tissue surrounding the pupil. It contains circular and radial muscle fibers that automatically adjust the pupil's size depending on how bright or dim your surroundings are.",
      analogy: "Like the adjustable aperture blades inside a camera.",
      funFact:
        "Every person's iris pattern is unique—even more unique than a fingerprint, and identical twins have different irises!",
      pin: { x: 196, y: 158 },
      labelPos: { x: 118, y: 60 }
    },
    {
      id: "pupil",
      name: "Pupil",
      category: "optics",
      categoryLabel: "Front Optics",
      shortRole: "Opening in the iris that lets light enter",
      description:
        "The dark circle at the center of the iris. It is not a solid black spot—it is actually an adjustable hole! It looks black because light goes inside the eye and is absorbed rather than reflected back out.",
      analogy: "Like the camera's aperture opening (f-stop hole).",
      funFact:
        "In bright sunlight your pupil can shrink to 2 mm wide; in darkness it can widen up to 8 mm—letting in 16 times more light!",
      pin: { x: 198, y: 210 },
      labelPos: { x: 48, y: 245 }
    },
    {
      id: "lens",
      name: "Crystalline Lens",
      category: "optics",
      categoryLabel: "Front Optics",
      shortRole: "Flexible disc that fine-tunes focus for near & far",
      description:
        "A transparent, flexible, biconvex structure right behind the pupil. Unlike a rigid glass lens, it changes shape—becoming thicker and rounder to focus on nearby objects, and thinner and flatter for distant objects (accommodation).",
      analogy: "Like the autofocus lens element inside a camera.",
      funFact:
        "The lens keeps growing new layers of clear protein fibers throughout your entire life, like the rings of an onion.",
      pin: { x: 230, y: 210 },
      labelPos: { x: 86, y: 318 }
    },
    {
      id: "ciliary-body",
      name: "Ciliary Muscle & Ligaments",
      category: "optics",
      categoryLabel: "Front Optics",
      shortRole: "Muscle ring and fibers that reshape the lens",
      description:
        "A ring of smooth muscle connected to the lens by tiny threads called suspensory ligaments. When you look close up, the ciliary muscle contracts, the ligaments go slack, and the elastic lens bulges thicker. For far vision, the muscle relaxes and tight ligaments pull the lens flat.",
      analogy: "Like the autofocus motor and gears adjusting a camera lens.",
      funFact:
        "Staring at a phone or book for hours makes your ciliary muscles stay contracted—looking at something 6 meters away every 20 minutes lets them relax!",
      pin: { x: 228, y: 126 },
      labelPos: { x: 225, y: 42 }
    },
    {
      id: "vitreous-humor",
      name: "Vitreous Humor",
      category: "coats",
      categoryLabel: "Coats & Chambers",
      shortRole: "Clear jelly-like gel keeping the eyeball round",
      description:
        "A transparent, jelly-like substance (99% water plus collagen fibers) that fills the large main cavity of the eye. It supports the eyeball's spherical shape and holds the delicate retina flat against the back wall.",
      analogy: "Like clear firm gel cushion filling the hollow body of a camera.",
      funFact:
        "Tiny harmless shadows from floating microscopic fibers in this gel are what people sometimes notice as 'eye floaters' against a bright sky.",
      pin: { x: 358, y: 212 },
      labelPos: { x: 356, y: 378 }
    },
    {
      id: "sclera",
      name: "Sclera",
      category: "coats",
      categoryLabel: "Coats & Chambers",
      shortRole: "Tough white outer coat that protects the eyeball",
      description:
        "The tough, fibrous white outer layer covering most of the eyeball. It protects the delicate internal structures from injury, maintains the eye's shape, and provides anchor points for the six muscles that rotate your eye.",
      analogy: "Like the sturdy protective outer casing of a camera body.",
      funFact:
        "Humans have much more visible white sclera than other primates—scientists think this helps us follow where other people are looking!",
      pin: { x: 375, y: 74 },
      labelPos: { x: 382, y: 34 }
    },
    {
      id: "choroid",
      name: "Choroid",
      category: "coats",
      categoryLabel: "Coats & Chambers",
      shortRole: "Dark, blood-rich middle layer that nourishes the eye",
      description:
        "The middle wall layer between the sclera and the retina. Packed with blood vessels to supply oxygen and nutrients, it also contains dark melanin pigment that absorbs stray light so images don't bounce around and blur.",
      analogy: "Like the matte-black light-absorbing paint inside a camera.",
      funFact:
        "The 'red-eye' effect in flash photos is actually camera light reflecting off the bright red blood vessels in your choroid!",
      pin: { x: 432, y: 94 },
      labelPos: { x: 525, y: 60 }
    },
    {
      id: "retina",
      name: "Retina",
      category: "neural",
      categoryLabel: "Retina & Brain",
      shortRole: "Light-sensitive screen with rods and cones",
      description:
        "The innermost light-sensitive layer at the back of the eye. It contains about 120 million Rod cells (for dim light and black-and-white) and 6 million Cone cells (for bright light and red, green, and blue color). It converts light into electrical nerve signals.",
      analogy: "Like the digital image sensor (CMOS) or photographic film in a camera.",
      funFact:
        "Because light rays cross inside the eye, every image projected onto your retina is actually upside down and left-to-right reversed!",
      pin: { x: 465, y: 146 },
      labelPos: { x: 565, y: 118 }
    },
    {
      id: "fovea",
      name: "Fovea (Yellow Spot)",
      category: "neural",
      categoryLabel: "Retina & Brain",
      shortRole: "Central pit of sharpest color vision",
      description:
        "A tiny pit at the very center of the retina directly behind the lens. It is tightly packed with Cone cells and almost no Rods, giving you ultra-sharp detail and vivid color vision for reading and recognizing faces.",
      analogy: "Like the high-resolution sweet spot at the center of a sensor.",
      funFact:
        "Even though the fovea is only about 1.5 mm wide, roughly half of the brain's visual processing area is dedicated just to signals from this tiny spot!",
      pin: { x: 492, y: 210 },
      labelPos: { x: 590, y: 186 }
    },
    {
      id: "blind-spot",
      name: "Blind Spot (Optic Disc)",
      category: "neural",
      categoryLabel: "Retina & Brain",
      shortRole: "Exit point with zero light-sensing cells",
      description:
        "The small circular area where all nerve fibers from the retina bundle together and leave the eyeball to form the optic nerve. Because there are no Rods or Cones here, any light landing on this spot cannot be detected.",
      analogy: "Like the hole where a cable exits the back of a sensor.",
      funFact:
        "You don't notice a hole in your vision because your two eyes cover each other's blind spots, and your brain cleverly 'fills in' the missing background!",
      pin: { x: 478, y: 264 },
      labelPos: { x: 582, y: 318 }
    },
    {
      id: "optic-nerve",
      name: "Optic Nerve",
      category: "neural",
      categoryLabel: "Retina & Brain",
      shortRole: "Nerve cable sending electrical signals to the brain",
      description:
        "A thick bundle of over 1 million nerve fibers carrying electrical impulses from the retina to the visual cortex at the back of your brain. There, your brain decodes the signals, combines both eyes into 3D, and flips the image right-side up.",
      analogy: "Like the high-speed data cable from a camera sensor to the computer.",
      funFact:
        "Signals zip down the optic nerve at speeds up to 100 meters per second—so you perceive a scene in just a fraction of a second!",
      pin: { x: 556, y: 266 },
      labelPos: { x: 580, y: 256 }
    }
  ],

  comparisons: [
    {
      title: "Rods vs. Cones (Photoreceptors in the Retina)",
      headers: ["Feature", "Rod Cells (~120 million)", "Cone Cells (~6 million)"],
      rows: [
        ["Light Needed", "Works in dim / night light (very sensitive)", "Needs bright / daylight"],
        ["Color Vision", "Shades of gray only (black & white)", "Full color (Red, Green & Blue cones)"],
        ["Sharpness", "Lower sharpness (detects motion well)", "Very sharp fine detail"],
        ["Main Location", "Mostly outer edges (peripheral retina)", "Concentrated in the center (Fovea)"]
      ]
    },
    {
      title: "Near vs. Far Focusing (Accommodation)",
      headers: ["Structure", "Looking at a NEAR Object", "Looking at a FAR Object"],
      rows: [
        ["Ciliary Muscle", "Contracts (tightens into smaller ring)", "Relaxes (opens into wider ring)"],
        ["Suspensory Ligaments", "Become slack / loose", "Pulled taut / tight"],
        ["Lens Shape", "Thick, round, strongly curved", "Thin, flat, gently curved"],
        ["Refraction Power", "Stronger bending of diverging rays", "Less bending needed for parallel rays"]
      ]
    },
    {
      title: "Nearsightedness vs. Farsightedness",
      headers: ["Feature", "Nearsightedness (Myopia)", "Farsightedness (Hyperopia)"],
      rows: [
        ["What looks blurry?", "Distant objects (whiteboard, road signs)", "Nearby objects (books, phone screen)"],
        ["Anatomical Cause", "Eyeball is too long (or lens too strong)", "Eyeball is too short (or lens too weak)"],
        ["Where light focuses", "In front of the retina", "Behind the retina"],
        ["Corrective Lens", "Concave (diverging) lens — spreads rays slightly", "Convex (converging) lens — bends rays inward"]
      ]
    }
  ],

  quiz: [
    {
      id: 1,
      topic: "Anatomy",
      question: "Which transparent front structure of the eye does about 70% of the light bending (refraction) before light enters the pupil?",
      options: ["Sclera", "Cornea", "Retina", "Choroid"],
      correct: 1,
      explanation: "The curved, transparent cornea bends incoming light strongly as it passes from air into the eye. The lens then fine-tunes that focus."
    },
    {
      id: 2,
      topic: "Pupil Reflex",
      question: "You step out of a dark movie theater into bright noon sunlight. What happens to your iris and pupil?",
      options: [
        "The iris opens wider and the pupil dilates to let in more light",
        "The iris contracts its circular muscles and the pupil shrinks (constricts) to protect the retina",
        "The cornea turns dark to block UV rays",
        "The lens flattens so less light enters"
      ],
      correct: 1,
      explanation: "In bright light, the pupil light reflex shrinks the pupil using the circular (sphincter) muscles of the iris, preventing too much light from dazzling or damaging the retina."
    },
    {
      id: 3,
      topic: "Photoreceptors",
      question: "Why is it hard to tell the exact colors of cars parked outside on a dark, moonlit street?",
      options: [
        "The blind spot gets larger at night",
        "In dim light, Rod cells do most of the work, and Rods only detect brightness (black & white), not color",
        "Light stops reflecting off painted surfaces at night",
        "The vitreous humor blocks color wavelengths in the dark"
      ],
      correct: 1,
      explanation: "Cone cells detect color (red, green, blue) but require bright light. In dim conditions, sensitive Rod cells take over, giving us shades of gray."
    },
    {
      id: 4,
      topic: "Accommodation",
      question: "When you shift your gaze from a distant mountain to a textbook 25 cm in front of your face, how does your eye accommodate?",
      options: [
        "Ciliary muscles relax, ligaments tighten, and the lens becomes flat",
        "Ciliary muscles contract, ligaments loosen, and the elastic lens becomes thicker and rounder",
        "The eyeball stretches longer to catch the focal point",
        "The cornea moves forward like a zoom lens"
      ],
      correct: 1,
      explanation: "To focus diverging rays from a close object, the ciliary muscle contracts, making the suspensory ligaments slack so the flexible lens springs into a thicker, more curved shape."
    },
    {
      id: 5,
      topic: "Retina & Brain",
      question: "How is the real image formed on the retina oriented compared to the actual object you are looking at?",
      options: [
        "Right-side up and larger",
        "Upside down (inverted) and smaller",
        "Right-side up and the exact same size",
        "Sideways (rotated 90 degrees)"
      ],
      correct: 1,
      explanation: "Light rays from the top and bottom of an object cross as they pass through the cornea and convex lens, projecting a smaller, upside-down image onto the retina. Your brain flips it right-side up!"
    },
    {
      id: 6,
      topic: "Anatomy",
      question: "Which tiny region of the retina is densely packed with Cone cells and gives you your sharpest vision for reading?",
      options: ["Optic Disc (Blind Spot)", "Choroid", "Fovea (Yellow Spot)", "Sclera"],
      correct: 2,
      explanation: "The fovea (yellow spot) sits directly on the optical axis and is packed with cones for maximum detail and color clarity."
    },
    {
      id: 7,
      topic: "Retina & Brain",
      question: "Why is there a 'blind spot' (optic disc) in every human eye?",
      options: [
        "The pupil blocks the center of the retina",
        "It is where the optic nerve leaves the eyeball, leaving no space for rod or cone cells",
        "The choroid covers that section with extra thick pigment",
        "It only exists in people who need glasses"
      ],
      correct: 1,
      explanation: "At the optic disc, roughly a million retinal nerve fibers exit together to form the optic nerve. Since there are no photoreceptor cells there, light landing on it produces no signal."
    },
    {
      id: 8,
      topic: "Vision Defects",
      question: "Maya can read her book clearly up close, but the classroom whiteboard across the room looks blurry. Her eyeball is slightly too long. What condition does she have, and which lens fixes it?",
      options: [
        "Farsightedness (Hyperopia), fixed with a concave lens",
        "Nearsightedness (Myopia), fixed with a concave (diverging) lens",
        "Nearsightedness (Myopia), fixed with a convex (converging) lens",
        "Color blindness, fixed with tinted glasses"
      ],
      correct: 1,
      explanation: "In nearsightedness (myopia), light from distant objects focuses in front of the retina. A concave (diverging) lens spreads incoming rays slightly so the focal point moves back onto the retina."
    },
    {
      id: 9,
      topic: "Vision Defects",
      question: "In farsightedness (hyperopia), where would light rays from a nearby object meet if they weren't stopped by the back wall of the eye?",
      options: [
        "In front of the cornea",
        "Inside the vitreous humor, in front of the retina",
        "Behind the retina",
        "Directly on the fovea"
      ],
      correct: 2,
      explanation: "Because a hyperopic eyeball is too short (or the lens is too weak), nearby light rays haven't fully converged by the time they hit the retina—their focal point lies behind it. A convex lens adds converging power."
    },
    {
      id: 10,
      topic: "Anatomy",
      question: "Why is the choroid (middle layer of the eyeball) rich in dark melanin pigment?",
      options: [
        "To give each person their unique eye color",
        "To absorb stray light inside the eye so reflections don't blur the retinal image",
        "To reflect light back out through the pupil",
        "To hold the cornea in place"
      ],
      correct: 1,
      explanation: "Just like the matte-black interior of a camera, the dark pigment in the choroid absorbs stray light rays and prevents internal reflections from washing out the image."
    },
    {
      id: 11,
      topic: "Anatomy",
      question: "Which statement accurately describes the pupil?",
      options: [
        "It is a black muscle that stretches across the lens",
        "It is an adjustable opening (hole) in the center of the iris",
        "It is the gel that fills the back of the eyeball",
        "It is the nerve that connects to the visual cortex"
      ],
      correct: 1,
      explanation: "The pupil isn't a physical object—it is an opening in the iris. It looks dark because almost all light entering through it is absorbed inside the eye."
    },
    {
      id: 12,
      topic: "Retina & Brain",
      question: "What is the main job of the optic nerve?",
      options: [
        "To bend light rays onto the fovea",
        "To change the shape of the crystalline lens",
        "To carry electrical impulses from the retina to the visual cortex of the brain",
        "To produce tears that keep the cornea moist"
      ],
      correct: 2,
      explanation: "Photoreceptors in the retina turn light into electrical signals, and the optic nerve transmits those impulses rapidly to the brain, where vision is actually experienced."
    }
  ]
};
