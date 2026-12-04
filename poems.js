/* ==========================================================================
   1. SITE & COMMENT SETTINGS (Edit these to customize your site)
   ========================================================================== */
const SITE_CONFIG = {
  title: "Verse & Stillness",
  subtitle: "Quiet Words for Loud Days",
  tagline: "Collected poems.\nSpoken readings.\nShared in stillness."
};

/*
  To enable live Reader Comments (powered by GitHub Discussions):
  1. In your GitHub repo: Settings -> Features -> enable "Discussions".
  2. Install the giscus app: https://github.com/apps/giscus
  3. Visit https://giscus.app/, enter "pakrofi8126-gif/YOUR-REPO-NAME",
     and paste your repo, repoId, category, and categoryId below.
*/
const GISCUS_CONFIG = {
  repo: "pakrofi8126-gif/YOUR-REPO-NAME",
  repoId: "",        // Paste your data-repo-id here
  category: "General",
  categoryId: ""     // Paste your data-category-id here
};

/* ==========================================================================
   2. YOUR POEMS (Copy any { ... } block below to add a new poem)
   - "slug" becomes the shareable link: https://yoursite/#your-slug
   - "audio": put an MP3 path like "audio/rain.mp3", or leave "" to use
     the built-in Read Aloud voice automatically.
   - "notes": optional Rough Notation highlights + margin notes on tap/hover.
   ========================================================================== */
const POEMS = [
  {
    slug: "after-the-first-rain",
    title: "After the First Rain",
    category: "Nature",
    date: "December 2026",
    readTime: "2 min read",
    epigraph: "For mornings when the air remembers how to breathe.",
    audio: "", // Example when you upload an MP3: "audio/after-the-first-rain.mp3"
    body: `The red earth drinks before the sun arrives,
and every leaf holds up a small glass sky.

Across the courtyard, [[quietness returns]]
like someone setting down a heavy load.

We waited months for one forgiving cloud—
now even stone is learning how to shine.`,
    notes: {
      "quietness returns": {
        type: "underline",
        color: "#b9d4a7",
        text: "Written just after dawn following the first storm of the season."
      }
    }
  },
  {
    slug: "letters-i-kept-in-pencil",
    title: "Letters I Kept in Pencil",
    category: "Reflections",
    date: "November 2026",
    readTime: "2 min read",
    epigraph: "Some things are written softly on purpose.",
    audio: "",
    body: `I wrote your name in graphite on the margin,
not to erase it, only so the page
could carry [[half a memory]] without tearing.

Time has a gentler hand than ink—
it blurs the edges of the sharpest night
until the story feels safe to reread.`,
    notes: {
      "half a memory": {
        type: "highlight",
        color: "rgba(185, 212, 167, 0.25)",
        text: "A reminder that unfinished thoughts still deserve a place on the page."
      }
    }
  },
  {
    slug: "lanterns-by-the-harbor",
    title: "Lanterns by the Harbor",
    category: "Love",
    date: "October 2026",
    readTime: "1 min read",
    epigraph: "",
    audio: "",
    body: `You taught me how a small light keeps its nerve
even when the tide pulls out to dark.

No grand speech, no promise carved in bronze—
just [[two warm shadows]] walking home on time.`,
    notes: {
      "two warm shadows": {
        type: "box",
        color: "#b9d4a7",
        text: "Inspired by an evening walk near the water."
      }
    }
  }
];