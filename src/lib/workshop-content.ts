/* ═══════════════════════════════════════════════════════════════════════════
   Long-form copy for the workshop landing pages (/workshops/[slug]).

   Date, price, seats and hosts come from the session in /admin/webinars. This
   file holds the teaching content, keyed by the session's URL slug. Every
   section is optional: a workshop with no entry here still gets the full
   header and register form.

   To add a workshop: copy an entry, change the key to the session's slug, and
   delete the sections you don't need.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface WorkshopStep {
  title: string;
  body: string;
  /** What gets opened and done on screen during this step. */
  live?: string;
}

export interface WorkshopPhoto {
  /** Path under /public. */
  src: string;
  alt: string;
}

export interface WorkshopContent {
  /** Used until a session is published; after that the session's title wins. */
  title: string;
  /** Used when the session has no promise of its own. */
  promise: string;
  /** Photo in the page header. */
  photo?: WorkshopPhoto;
  flow?: { heading: string; steps: { title: string; body: string }[] };
  statement?: { heading: string; points: { label: string; body: string }[] };
  agenda?: { heading: string; intro?: string; photo?: WorkshopPhoto; steps: WorkshopStep[] };
  audience?: { heading: string; photo?: WorkshopPhoto; groups: { title: string; body: string }[]; note?: string };
  takeaways?: { heading: string; intro?: string; items: { title: string; body: string }[] };
  closing?: string;
}

const WORKSHOPS: Record<string, WorkshopContent> = {
  // Source: "How to get ChatGPT to recommend your business" (Hiren's deck).
  // ⚠ The deck's three case studies still have blank results, so no client
  // numbers appear here. Add them once they're confirmed.
  "how-to-get-chatgpt-to-recommend-your-business": {
    title: "How to get ChatGPT to recommend your business",
    promise:
      "The 7-step playbook we use for clients, worked through live. You'll see how ChatGPT picks the brands it names, how to measure where you stand, and what to fix first.",
    // Photos: Unsplash License (free to use). Tim Witzdam e4I4RQJchV8,
    // @campaign_creators gMsnXqILjp4, @shaker_jpg yCs7YTwEw2w. The two with
    // people are stock, so don't caption them as our own sessions.
    photo: { src: "/workshops/chatgpt-on-phone.jpg", alt: "ChatGPT open on a phone, asking “What can I help with?”" },
    flow: {
      heading: "There's no ranking list. There's a search",
      steps: [
        { title: "A buyer asks", body: "“Best CA firm in Pune” or “best CRM for a small sales team”." },
        { title: "It searches the web", body: "The question turns into a few web searches." },
        {
          title: "It reads 5 to 10 sources",
          body: "Listicles, review sites, Reddit, directories, and sometimes your site.",
        },
        { title: "It names the brands they agree on", body: "That's the recommendation." },
      ],
    },
    statement: {
      heading: "ChatGPT isn't judging your website. It's judging what the internet says about you",
      points: [
        { label: "Job 1", body: "Make sure AI can read and understand you." },
        { label: "Job 2", body: "Make sure the sources it trusts are talking about you." },
      ],
    },
    agenda: {
      heading: "The 7 steps we'll work through",
      intro: "Most steps come with a live demo, so you can see exactly where to click.",
      photo: { src: "/workshops/workshop-presenter.jpg", alt: "A presenter talking to a team seated around a table with laptops" },
      steps: [
        {
          title: "Find the prompts your buyers type",
          body: "Buyers type their problem, not your brand name. Build a set of about 20 prompts across category, problem, comparison and brand questions.",
          live: "Build a prompt sheet from sales calls, Search Console and Reddit.",
        },
        {
          title: "Measure your starting point",
          body: "Asking ChatGPT once is a coin toss. Run every prompt 5 to 10 times in fresh chats, across ChatGPT, Gemini and Perplexity, to get your mention rate.",
          live: "Ask the same question in three fresh chats and compare the lists.",
        },
        {
          title: "Clear the technical blockers",
          body: "Check robots.txt, your Cloudflare bot settings, and what your pages show with JavaScript off. It takes about 30 minutes.",
          live: "Run all three checks on a sample site.",
        },
        {
          title: "Make your brand one clear entity",
          body: "Say what you do, for whom and where in one sentence, then use it on your website, LinkedIn and Google Business Profile. Back it up with Organization schema.",
        },
        {
          title: "Build answer-ready pages",
          body: "Every important prompt needs a page that answers it. AI quotes one paragraph, not your whole page, so we rewrite a vague one into one it can cite.",
        },
        {
          title: "Get into the sources AI trusts",
          body: "The same 10 to 20 pages decide who gets recommended. Find the listicles, review sites, Reddit threads and directories that matter in your category.",
          live: "Build a source map from the pages Perplexity and ChatGPT cite.",
        },
        {
          title: "Track it every month",
          body: "Rerun the same prompts, compare your mention rate with your baseline, and watch for visits from AI tools.",
          live: "Find ChatGPT traffic in GA4.",
        },
      ],
    },
    audience: {
      heading: "Who it's for",
      photo: { src: "/workshops/workshop-audience.jpg", alt: "People seated in a bright room, listening to a workshop" },
      groups: [
        {
          title: "Business owners and marketers",
          body: "Find out whether AI tools mention you today, and leave with a clear order of what to fix.",
        },
        {
          title: "SEOs and agencies",
          body: "Turn the process into a service: a one-time AI visibility audit, then a monthly retainer.",
        },
      ],
      note: "Nobody can guarantee that ChatGPT will recommend you. What you get is a process you can measure.",
    },
    takeaways: {
      heading: "The AI Visibility Starter Kit",
      intro: "Free in our community, so you can run the steps on your own business.",
      items: [
        { title: "Prompt set template", body: "Category, problem, comparison and brand questions, ready to fill in." },
        { title: "Tracker sheet", body: "Log every run, with the mention-rate formula built in." },
        { title: "Source map", body: "Group the pages AI keeps citing in your category." },
      ],
    },
    closing: "Find out what ChatGPT says about you",
  },
};

export function getWorkshopContent(slug: string): WorkshopContent | null {
  return Object.hasOwn(WORKSHOPS, slug) ? WORKSHOPS[slug] : null;
}
