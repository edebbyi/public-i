// Points tasks and tracks, lifted verbatim from the standalone points page.
// Data only — no component logic here, so the table and the claim form read
// from one list and cannot drift apart.

export type Track =
  | "everyone"
  | "data"
  | "writing"
  | "content"
  | "research"
  | "partners"
  | "college"
  | "penalty";

export type Task = { action: string; track: Track; pts: number; why: string };

export const TRACK_LABEL: Record<Track, { text: string; cls: string }> = {
  "everyone": {
    "text": "Everyone",
    "cls": "t-everyone"
  },
  "data": {
    "text": "FOIA & Data",
    "cls": "t-data"
  },
  "writing": {
    "text": "Writing",
    "cls": "t-writing"
  },
  "content": {
    "text": "Content",
    "cls": "t-content"
  },
  "research": {
    "text": "Research",
    "cls": "t-research"
  },
  "partners": {
    "text": "Partnerships",
    "cls": "t-partners"
  },
  "college": {
    "text": "College",
    "cls": "t-college"
  },
  "penalty": {
    "text": "Deduction",
    "cls": "t-penalty"
  }
};

export const TASKS: Task[] = [
  {
    "action": "File a FOIA or public records request, logged in Airtable",
    "track": "everyone",
    "pts": 25,
    "why": "The easiest way in, and it uses the Toolkit"
  },
  {
    "action": "Get a contract, policy or audit log back",
    "track": "everyone",
    "pts": 75,
    "why": "A real document is worth more than ten requests"
  },
  {
    "action": "Speak at a city council meeting or public hearing",
    "track": "everyone",
    "pts": 100,
    "why": "Public pressure on the record — send the clip or agenda"
  },
  {
    "action": "Publish a piece on the Unwatched Substack",
    "track": "everyone",
    "pts": 50,
    "why": "500 to 5,000 words, any team"
  },
  {
    "action": "Post a vertical clip or flyer from the Toolkit",
    "track": "everyone",
    "pts": 15,
    "why": "Keeps the feed moving day to day"
  },
  {
    "action": "Bring a Sunday guest and run the episode package",
    "track": "everyone",
    "pts": 100,
    "why": "Covers the edit, the clips and the captions"
  },
  {
    "action": "Recruit a member who then completes one action",
    "track": "everyone",
    "pts": 40,
    "why": "People who actually show up, not just sign-ups"
  },
  {
    "action": "Send a verified breaking news tip with sources",
    "track": "everyone",
    "pts": 25,
    "why": "Feeds the daily Substack and rapid response"
  },
  {
    "action": "Log your hours every week for a full month",
    "track": "everyone",
    "pts": 20,
    "why": "The hours form is how we see who needs help"
  },
  {
    "action": "Run /join in Discord and book your onboarding call",
    "track": "everyone",
    "pts": 10,
    "why": "One-off, and it links you to everything else"
  },
  {
    "action": "Sign and return your volunteer agreement",
    "track": "everyone",
    "pts": 10,
    "why": "One-off. Nothing else can be approved until this is in"
  },
  {
    "action": "Catch a mistake in our own published work and flag it",
    "track": "everyone",
    "pts": 35,
    "why": "Correcting ourselves first is worth more than never being wrong"
  },
  {
    "action": "Answer a new member's question in #questions-and-discussion",
    "track": "everyone",
    "pts": 10,
    "why": "The people who answer are why anyone stays"
  },
  {
    "action": "Write up what was decided in a meeting you attended",
    "track": "everyone",
    "pts": 15,
    "why": "A decision nobody wrote down gets made again next month"
  },
  {
    "action": "Photograph a camera or reader from public space and log where it is",
    "track": "everyone",
    "pts": 20,
    "why": "Builds the map. Public sidewalks only — never trespass or argue with anyone"
  },
  {
    "action": "Log a request in the FOIA table with agency and deadline",
    "track": "data",
    "pts": 15,
    "why": "An untracked request is a request nobody chases"
  },
  {
    "action": "Chase a late or denied request",
    "track": "data",
    "pts": 20,
    "why": "Most records arrive because somebody followed up"
  },
  {
    "action": "Appeal a denial in writing",
    "track": "data",
    "pts": 60,
    "why": "Agencies deny by reflex, and appeals work more often than people think"
  },
  {
    "action": "Get a fee waiver granted on a records request",
    "track": "data",
    "pts": 40,
    "why": "Fees are how agencies price us out. Beating one is reusable"
  },
  {
    "action": "Turn records into a chart or slide a writer can use",
    "track": "data",
    "pts": 45,
    "why": "Front-end data work the whole org draws on"
  },
  {
    "action": "Fact-check a script or Substack before it goes out",
    "track": "data",
    "pts": 30,
    "why": "Nobody checks their own work"
  },
  {
    "action": "Add a claim to the content sources table with its original source",
    "track": "data",
    "pts": 10,
    "why": "This is the record that lets us prove a number later"
  },
  {
    "action": "Find what a surveillance contract actually cost and source the figure",
    "track": "data",
    "pts": 45,
    "why": "The price is the part that moves a council member"
  },
  {
    "action": "Map every ALPR camera in one city from public records",
    "track": "data",
    "pts": 90,
    "why": "The single most useful thing a data person can hand a reporter"
  },
  {
    "action": "Check a vendor's public claims against what the records say",
    "track": "data",
    "pts": 55,
    "why": "The gap between the sales pitch and the audit log is the story"
  },
  {
    "action": "Build a FOIA template for an agency type nobody has tried yet",
    "track": "data",
    "pts": 50,
    "why": "Written once, used by every chapter after you"
  },
  {
    "action": "Document a records retention or disclosure violation",
    "track": "data",
    "pts": 70,
    "why": "A process failure is often more actionable than the records"
  },
  {
    "action": "Write a script for a content creator",
    "track": "writing",
    "pts": 40,
    "why": "Creators film from scripts, not from topics"
  },
  {
    "action": "Write a letter to the editor or a local op-ed",
    "track": "writing",
    "pts": 60,
    "why": "Reaches people who will never see the Substack"
  },
  {
    "action": "Edit and return another writer's draft within 48 hours",
    "track": "writing",
    "pts": 25,
    "why": "Editing is work, and it unblocks someone else"
  },
  {
    "action": "Put a source link beside every fact in your draft",
    "track": "writing",
    "pts": 10,
    "why": "Makes the fact-check take minutes instead of hours"
  },
  {
    "action": "Turn a 40-page contract into 400 words anyone can follow",
    "track": "writing",
    "pts": 55,
    "why": "The translation is the whole job"
  },
  {
    "action": "Write about surveillance on your own campus, in your own voice",
    "track": "writing",
    "pts": 50,
    "why": "First-person from a student lands differently than analysis"
  },
  {
    "action": "Draft a public comment other people can adapt and submit",
    "track": "writing",
    "pts": 45,
    "why": "One draft becomes forty comments in the record"
  },
  {
    "action": "Write a headline that gets used",
    "track": "writing",
    "pts": 10,
    "why": "Small, and it decides whether any of the rest gets read"
  },
  {
    "action": "Graphic delivered in under 12 hours",
    "track": "content",
    "pts": 40,
    "why": "Fastest bracket on the 24-hour clock"
  },
  {
    "action": "Graphic delivered in 12 to 18 hours",
    "track": "content",
    "pts": 30,
    "why": "Early, with room before the deadline"
  },
  {
    "action": "Graphic delivered in 18 to 24 hours",
    "track": "content",
    "pts": 20,
    "why": "On time"
  },
  {
    "action": "Film from an approved script and deliver on time",
    "track": "content",
    "pts": 35,
    "why": "The approved-script rule is what keeps us accurate"
  },
  {
    "action": "Repost Unwatched on your story without being asked",
    "track": "content",
    "pts": 10,
    "why": "Organic reach costs nothing"
  },
  {
    "action": "Share a clip or Substack link in an outside group chat",
    "track": "content",
    "pts": 15,
    "why": "Brings new people in — screenshot it"
  },
  {
    "action": "Build a reusable template other people can use",
    "track": "content",
    "pts": 50,
    "why": "One template saves everyone else an hour"
  },
  {
    "action": "Make a carousel that explains one record we obtained",
    "track": "content",
    "pts": 35,
    "why": "Turns a PDF nobody opens into something people share"
  },
  {
    "action": "Cut a clip from a council meeting recording",
    "track": "content",
    "pts": 30,
    "why": "The footage is already public and nobody is watching it"
  },
  {
    "action": "Design something another chapter picks up and reuses",
    "track": "content",
    "pts": 40,
    "why": "The test of a good asset is whether it travels"
  },
  {
    "action": "Add captions and alt text before a post goes up",
    "track": "content",
    "pts": 15,
    "why": "Most people watch on mute, and some cannot see it at all"
  },
  {
    "action": "Make the same point work on two platforms with different edits",
    "track": "content",
    "pts": 30,
    "why": "A reposted TikTok does not perform on Instagram"
  },
  {
    "action": "Track three to five surveillance bills for your state for a week",
    "track": "research",
    "pts": 50,
    "why": "Bill number, sponsor, status, next hearing"
  },
  {
    "action": "Write the one-page summary on a bill we decide to act on",
    "track": "research",
    "pts": 45,
    "why": "Only the bills we act on need one"
  },
  {
    "action": "Build a local contact list: privacy groups, reporters, staffers",
    "track": "research",
    "pts": 30,
    "why": "Contacts are what turn a finding into pressure"
  },
  {
    "action": "Flag an opening — a hearing, comment period or contract renewal",
    "track": "research",
    "pts": 35,
    "why": "Timing is most of advocacy"
  },
  {
    "action": "Find which vendor supplies your city and when the contract renews",
    "track": "research",
    "pts": 60,
    "why": "A renewal date is a deadline we can organise around"
  },
  {
    "action": "Read a city budget and find the surveillance line item",
    "track": "research",
    "pts": 55,
    "why": "It is public, it is boring, and almost nobody does it"
  },
  {
    "action": "Summarise a court ruling that changes what agencies must disclose",
    "track": "research",
    "pts": 50,
    "why": "Changes what we can ask for and what they must hand over"
  },
  {
    "action": "Follow one bill from introduction to vote and report the outcome",
    "track": "research",
    "pts": 65,
    "why": "Start to finish, including the ones we lose"
  },
  {
    "action": "Work out which committee members actually decide a bill",
    "track": "research",
    "pts": 30,
    "why": "Pressure on the wrong person is wasted"
  },
  {
    "action": "Connect Unwatched with a journalist, lawyer or organization",
    "track": "partners",
    "pts": 50,
    "why": "New allies and new guest leads"
  },
  {
    "action": "Get a reporter or researcher to actually use our data",
    "track": "partners",
    "pts": 75,
    "why": "The whole point of collecting it"
  },
  {
    "action": "Set up a collab with another creator or group",
    "track": "partners",
    "pts": 60,
    "why": "Content partnerships, agreed with the team first"
  },
  {
    "action": "Bring a funding lead to Esosa",
    "track": "partners",
    "pts": 40,
    "why": "Esosa handles grants and anything involving money"
  },
  {
    "action": "Get another organization to co-sign a letter or statement",
    "track": "partners",
    "pts": 55,
    "why": "Names beside ours change how a letter is read"
  },
  {
    "action": "Book a Sunday guest who says yes",
    "track": "partners",
    "pts": 45,
    "why": "Booking is the hard part, not recording"
  },
  {
    "action": "Check in with a partner months after the first conversation",
    "track": "partners",
    "pts": 25,
    "why": "This is the step everyone skips, and it is the whole job"
  },
  {
    "action": "Launch a new college chapter: three members and a first meeting",
    "track": "college",
    "pts": 150,
    "why": "The biggest single move on the board"
  },
  {
    "action": "Host or lead a Wednesday student roundtable",
    "track": "college",
    "pts": 60,
    "why": "Keeps the mid-week student slot running"
  },
  {
    "action": "Get a student org or the campus paper to cover your work",
    "track": "college",
    "pts": 65,
    "why": "Campus visibility and coalition support"
  },
  {
    "action": "Hold an interest meeting and report the sign-ups",
    "track": "college",
    "pts": 45,
    "why": "How a contact list becomes a chapter"
  },
  {
    "action": "Keep your campus's student-group rules record current",
    "track": "college",
    "pts": 20,
    "why": "Stops a chapter breaking a rule nobody read"
  },
  {
    "action": "File a records request to your own public university",
    "track": "college",
    "pts": 70,
    "why": "Public universities are agencies too, and students have standing"
  },
  {
    "action": "Get your student government to pass a resolution",
    "track": "college",
    "pts": 120,
    "why": "A real institutional win, and it travels to other campuses"
  },
  {
    "action": "Hand your chapter over properly before you graduate",
    "track": "college",
    "pts": 60,
    "why": "Most campus groups die at graduation. Yours does not have to"
  },
  {
    "action": "Graphic past 24 hours with no extension asked for",
    "track": "penalty",
    "pts": -15,
    "why": "Holds up scheduled posts"
  },
  {
    "action": "Missed a deadline without telling anyone first",
    "track": "penalty",
    "pts": -25,
    "why": "Ask before the deadline and this never applies"
  },
  {
    "action": "Unexcused absence from a required meeting",
    "track": "penalty",
    "pts": -20,
    "why": "Tell Sarah, Grace or Esosa ahead of time"
  },
  {
    "action": "Posted an unverified claim without a fact-check",
    "track": "penalty",
    "pts": -15,
    "why": "Our credibility is the whole product"
  },
  {
    "action": "Published a number with no source in the sources table",
    "track": "penalty",
    "pts": -20,
    "why": "A number we cannot trace is a number we cannot defend"
  },
  {
    "action": "Took internal discussion outside the org",
    "track": "penalty",
    "pts": -40,
    "why": "Sources and members trust us with things. That has to hold"
  }
];

// The Worker holds the Airtable token; this endpoint is read-only and returns
// only name, school, points and the latest note.
export const STANDINGS_URL =
  "https://unwatched-content-bot.unwatched-content-bot.workers.dev/points";

export const AIRTABLE_FORM =
  "https://airtable.com/appX2hJwzpaEYzel4/shrrXAnNoeJHsujGq";

export type Member = { name: string; school: string; points: number; latest?: string };

export function getTier(p: number): string {
  if (p >= 500) return "DC Contender";
  if (p >= 300) return "Chief Watchdog";
  if (p >= 150) return "Surveillance Sleuth";
  if (p >= 50) return "FOIA Fighter";
  return "Records Rookie";
}

// Nobody holds a prize place on zero points, however few people have scored.
export function getZone(rank: number, points: number): { label: string; cls: string } {
  if (points <= 0) return { label: "Climbing", cls: "zone-climb" };
  if (rank <= 3) return { label: "DC trip", cls: "zone-dc" };
  if (rank <= 5) return { label: "Runner-up", cls: "zone-top5" };
  return { label: "Climbing", cls: "zone-climb" };
}
