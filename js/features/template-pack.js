'use strict';
// Offline copy of selected public post templates from Buffer's template library.
// Buffer allows PostIQ to keep these offline as long as the app credits them as
// provided by Buffer — every place they appear shows "Template by Buffer".
// Snapshot taken 2026-12-15 from the Buffer API (postTemplates, visibility: public).
// To refresh: re-pull these IDs and replace the bodies; keep the IDs stable,
// because js/features/occasions.js maps occasions to them.
window.PostIQTemplatePack = Object.freeze({
  source: 'buffer',
  attribution: 'Template by Buffer',
  snapshot: '2026-12-15',
  templates: Object.freeze([
    {
      "id": "6abd0d74db917fd8b8d2825a",
      "emoji": "🔗",
      "title": "Point people to something you made",
      "description": "For a post, video, podcast, or newsletter issue you're proud of and want more people to find.",
      "body": "If you {{who it's for — are pricing your first freelance project, keep giving up on your sourdough starter}}, I made something for you.\n\nIt's a {{format — blog post, 8-minute video, newsletter issue}} about {{what's in it — the three numbers I check before quoting, the feeding schedule that finally worked}}.\n\nMy favorite part is {{one specific detail — the spreadsheet at the end, what went wrong with batch four}}.\n\n{{where to find it — the link, \"it's pinned on my profile\"}}",
      "updatedAt": "2026-10-08T18:32:52.693Z"
    },
    {
      "id": "6a7afab37a4b5ee7d0c83596",
      "emoji": "🧹",
      "title": "The unglamorous task that holds your week together",
      "description": "Inbox triage, a spreadsheet update, prepping tomorrow's list before you log off: every week has a small, repetitive task that isn't exciting but keeps everything else running. This one's a nod to yours.",
      "body": "• Name the routine task you'd never skip, and what it keeps running.\n\n• Describe what tends to wobble in the weeks you let it slide.\n\n• It doesn't need to sound impressive, because chances are plenty of people have their own version of it.",
      "updatedAt": "2026-08-11T18:36:54.552Z"
    },
    {
      "id": "6a7afaac1ed8f47eb9be64a6",
      "emoji": "🍀",
      "title": "The lucky break you're grateful for",
      "description": "Was there a moment when good timing or someone else's decision gave you a boost you didn't plan for? Sharing that part makes the rest of your story more relatable.",
      "body": "• Describe a moment when timing or someone else's decision worked in your favor.\n\n• Share what you did with the opportunity once it arrived.\n\n• Crediting the luck doesn't take anything away from your effort, since the two worked together.",
      "updatedAt": "2026-08-11T18:35:12.767Z"
    },
    {
      "id": "6a7afaaa36b53bf4b42ccb3e",
      "emoji": "🎒",
      "title": "Something you learned from a past job",
      "description": "If you've changed jobs or careers, some of your best skills made the move with you. They still show up every week without you thinking twice about where they came from.",
      "body": "• Take something you do well now and trace it back to the first time you picked it up.\n\n• Explain the connection in a sentence or two.\n\n• Any job counts, including ones with no obvious link to what you do now.",
      "updatedAt": "2026-08-11T18:35:33.428Z"
    },
    {
      "id": "6a7afaa936b53bf4b42ccb34",
      "emoji": "🙏",
      "title": "Someone who gave you a chance",
      "description": "There's always that someone in our story who said yes before they had to: a first client, a manager who took a chance, a friend who made an intro. This prompt is about expressing gratitude towards them.",
      "body": "• Think of someone who opened a door for you before you felt ready.\n\n• Describe what they did and what it made possible.\n\n• You can name them, tag them, or keep the story anonymous, whatever feels right to you.",
      "updatedAt": "2026-08-11T18:33:46.773Z"
    },
    {
      "id": "6a0d9541569da3467cde62fb",
      "emoji": "💌",
      "title": "Describe the comment that made posting feel worth it",
      "description": "Acknowledge someone who's been engaging with your work, what they did, and what it meant to you.",
      "body": "This week I sent a thank-you message to someone who's been quietly showing up for my work.\n\n{{what they did: a thoughtful comment on a post I nearly didn't publish, sharing my thing with their team, a question that stuck with me for days}} meant more than they probably know.\n\nIt's a good reminder of why I bother posting at all: {{why it matters to you: one real reply beats a hundred views, the people who read closely are the ones I'm writing for, it makes the quiet weeks easier}}.\n\nWho's been showing up for you lately? Go tell them.",
      "updatedAt": "2026-09-16T16:07:24.220Z"
    },
    {
      "id": "69d7bd82c9f81473fe3580a5",
      "emoji": "📅",
      "title": "Recap your business's month, wins and misses",
      "description": "Reflect on the last 30 days: what went right, what didn’t, and what you learned.",
      "body": "Here's what went down in the business this month.\n\nThe win: {{the win: a new retainer client, our best week of sales so far, the hire finally started}}\nThe miss: {{the miss: a launch that fizzled, a deadline that slipped by two weeks, the newsletter I didn't send}}\nThe lesson: {{the lesson: launch to the list before the public, build in a week of slack, batch it or it doesn't happen}}\n\nWhat did your month look like?",
      "updatedAt": "2026-09-16T16:16:07.096Z"
    },
    {
      "id": "69d7bd7a6e232c27151642ce",
      "emoji": "🍂",
      "title": "Share your goals for the month ahead",
      "description": "Share your creative, business, or personal goals for the month and invite your audience to do the same.",
      "body": "I've started posting my goals at the start of the month to stay accountable. So here are my {{month}} goals.\n\n1. {{goal one: post three times a week, finish the website copy, hit 50 preorders}}\n2. {{goal two: read one book, take Fridays off email, film the intro video}}\n3. {{goal three: something small you've been putting off}}\n\nWhat's one thing you're working toward this month?",
      "updatedAt": "2026-09-16T14:55:57.883Z"
    },
    {
      "id": "69d7bd79b63c643db8b08618",
      "emoji": "🌳",
      "title": "Set out your priorities for the year ahead",
      "description": "Share the systems and creative priorities guiding your next chapter.",
      "body": "Here's how I'm approaching growth {{when: this year, this quarter, over the next six months}}.\n\nI want to make more {{the content: behind-the-scenes builds, short video, longer written posts}}.\n\nThe system that'll support me is {{the system: a weekly batch day, a simple content calendar, one idea note}}.\n\nThe experiment I'm most excited to run is {{the experiment: a series, a collab, a newsletter}}.\n\nAnd the creator I'm trying to become is {{the direction: the person who ships, a go-to voice on one topic}}.\n\nWhat's the first move in your playbook?",
      "updatedAt": "2026-09-16T15:51:25.499Z"
    },
    {
      "id": "69d7bd7d1955a562611f0eff",
      "emoji": "✏️",
      "title": "Set yourself a public deadline",
      "description": "Post one goal and deadline where people can hold you to it.",
      "body": "I'm giving myself an assignment: {{the goal: publish weekly, finish the course, pitch three clients}}, due {{the deadline: the end of the month, before the season turns, this Friday}}.\n\nI'm saying it here so I actually do it.\n\nWho else is assigning themselves something right now?",
      "updatedAt": "2026-09-16T15:19:00.390Z"
    },
    {
      "id": "69d7bd7cc9f81473fe357ea2",
      "emoji": "📝",
      "title": "Give yourself a report card for the year so far",
      "description": "Grade yourself on progress toward your goals this year.",
      "body": "If I had to give myself a report card for {{the period: the year so far, this quarter, the last six months}}, it would look something like this.\n\nConsistency: {{grade: B+, showed up most weeks}}\nGrowth: {{grade: A-, two things I couldn't do in January}}\nBalance: {{grade: C, needs work}}\nCreativity: {{grade: B, played it a bit safe}}\n\nWhat grades would you give yourself?",
      "updatedAt": "2026-09-16T15:06:12.244Z"
    },
    {
      "id": "69d7bd789adaa167e0d7139f",
      "emoji": "🌸",
      "title": "Sum up what a year of creating taught you",
      "description": "Reflect on the moments and lessons that shaped your creative year.",
      "body": "Here's what {{the stretch: this year, the last six months}} of making things taught me.\n\nThe moment that reminded me why I do this: {{the moment: a comment that landed, finishing something hard, someone using the thing}}\nThe thing that surprised me: {{the surprise: the quick posts outperformed the polished ones, I like the writing more than the filming, the small audience is the good one}}\nWhat I'm taking with me: {{the intention: protect the fun, publish before I'm ready, fewer formats}}\n\nWhat did your year of creating teach you?",
      "updatedAt": "2026-09-16T16:17:43.816Z"
    },
    {
      "id": "69d7bd79bf59c0b1977340b3",
      "emoji": "🌲",
      "title": "Look back on a year of posting on one platform",
      "description": "Reflect on what posting to your primary platform taught you this year.",
      "body": "I spent {{how long: the whole year, the last eight months}} focused on {{the platform: LinkedIn, Threads, YouTube}} instead of being everywhere, and it shaped things more than I expected.\n\nThe content I felt most at home making: {{the content: teardown threads, day-in-the-life posts, long comments}}\nWhat sticking to one place taught me: {{the lesson: depth beats being everywhere, the algorithm matters less than showing up, one audience is enough}}\nThe moment that stood out: {{the moment: the post that finally clicked, a DM from someone I'd been reading for years}}\nWhat I'm carrying forward: {{the intention: more series, fewer one-offs, staying put}}\n\nWhere did you spend your year, and how did it go?",
      "updatedAt": "2026-09-22T12:01:49.505Z"
    },
    {
      "id": "69d7bd78bf59c0b19773409b",
      "emoji": "🌼",
      "title": "Compare a year of posting across platforms",
      "description": "Reflect on what posting across multiple channels taught you this year.",
      "body": "I've been posting in {{how many places: three places, four platforms}} for {{how long: a year, most of this year}}, and a few patterns showed up that I didn't expect.\n\nThe channel that surprised me most: {{the platform: the one I almost quit, the one I only joined for a client}}\nThe format I liked making: {{the format: carousels, voice notes, short video}}\nThe theme that followed me everywhere: {{the theme: process over polish, the money posts, the questions}}\nWhat I'm simplifying next: {{the focus: fewer channels, one repeatable format, a real posting day}}\n\nWhat did your platforms teach you lately?",
      "updatedAt": "2026-09-16T16:16:33.925Z"
    },
    {
      "id": "69d7bd7d12846ac4b0d9afdf",
      "emoji": "🍂",
      "title": "Explain how your routine shifts with the season",
      "description": "Share how your daily routine is shifting as the seasons change",
      "body": "{{time of year}} always shifts my routine a bit, whether I plan for it or not. Here's what's changing this time.\n\nMornings: {{the morning shift: an earlier start, a walk before screens}}\nWorkday: {{the workday shift: deep-work blocks, a new planning tool}}\nEvenings: {{the evening shift: an earlier shutdown, reading instead of scrolling}}\n\nWhat's changing in your routine right now?",
      "updatedAt": "2026-09-16T15:17:32.618Z"
    },
    {
      "id": "69d7bd7c1574b874e9c447b1",
      "emoji": "✅",
      "title": "Write your reset checklist for the new season",
      "description": "Share the personal, professional or business habits, tools, and goals you’re prioritizing in a new season.",
      "body": "Something about {{time of year}} feels like a reset, even with no school involved, so I'm writing myself a checklist.\n\nI'm picking up {{a habit or tool: time-blocking, a new notes app, a real lunch break}}.\n\nI'm finally finishing {{a project: the newsletter launch, the portfolio, the back room}}.\n\nAnd I'm trying {{a mindset: done over perfect, asking before assuming, fewer open tabs}}.\n\nWhat's on your list for the new season?",
      "updatedAt": "2026-09-16T14:57:07.931Z"
    },
    {
      "id": "69d7bd7f1574b874e9c449a6",
      "emoji": "⏳",
      "title": "Give a reason why it's time to try your offer",
      "description": "Describe your offer plus the real reason it's more useful right now than it was last month.",
      "body": "If you've been thinking about trying {{your offer: the planning session, the template pack, the free tier}}, this is a good moment to start.\n\n{{the timing reason: the holiday rush is six weeks out, the platform just changed its rules, everyone's planning next quarter}}. We're seeing more people {{the behavior: juggling more channels, cutting budgets, starting over}}, and this was built for exactly that.\n\nIf that's where you are, {{the next step: grab a spot, send us a message, start the free version}}.",
      "updatedAt": "2026-09-23T11:23:09.928Z"
    },
    {
      "id": "69d7bd81b63c643db8b088ab",
      "emoji": "📄",
      "title": "Spotlight an offer you have that performs well",
      "description": "Shine a light on a service, product, or offer that quietly delivers great results.",
      "body": "We don't talk about {{the offer: the audit, the mini session, the starter package}} enough, and it quietly delivers every time.\n\nIt works because {{the reason: it solves one specific problem fast, there's no long commitment, people know exactly what they're getting}}. It's a great fit for {{who it's for: first-time clients, teams without a marketer, anyone testing us out}}.\n\nIf that's you, {{the next step: book a call, comment OFFER and we'll send details, the link's in our bio}}.",
      "updatedAt": "2026-09-22T12:44:52.896Z"
    },
    {
      "id": "69d7bd7ac0291cbc2ca01363",
      "emoji": "🎃",
      "title": "Pit two worst-case fears against each other",
      "description": "Two small fears, side by side, with your pick. A light either-or that's easy to reply to.",
      "body": "What's scarier?\n\n1. {{scenario one: posting and getting zero comments, sending the invoice twice}}\n2. {{scenario two: a typo in the subject line, replying all by accident}}\n\nFor me it's {{your pick: number one, easily}}. Which one gets you?",
      "updatedAt": "2026-09-16T15:15:10.333Z"
    },
    {
      "id": "69d7bd7aa020132651804594",
      "emoji": "🎃",
      "title": "List the small fears everyone in your field shares",
      "description": "Five funny-but-true fears from your line of work.",
      "body": "Here are 5 things scarier than ghosting your {{what you'd ghost: goals, audience, half-finished projects}}.\n\n1. {{fear one: checking the analytics after a week off}}\n2. {{fear two: the 47 open tabs}}\n3. {{fear three: a \"quick call?\" with no context}}\n4. {{fear four: your camera roll before a launch}}\n5. {{fear five: rereading your first-ever post}}\n\nWhat would you add to the list?",
      "updatedAt": "2026-09-16T15:18:13.454Z"
    },
    {
      "id": "69d7bd780deda00180b5a0c3",
      "emoji": "🌱",
      "title": "Come back after a break without over-explaining",
      "description": "Share your first post after a quiet stretch.",
      "body": "I've been quiet here for {{how long: a few months, most of the summer}}. Here's my plan for easing back in.\n\nA cadence that feels doable: {{frequency: once a week, twice a month}}\nThe first topic I want to explore: {{theme: what I've been building, lessons from the break}}\nThe format that feels lowest-pressure: {{format: text posts, reshares with a note}}\nThe next tiny step: {{action: draft one post today, reply to five comments}}\n\nIf you've been quiet lately too, what would your first small step be?",
      "updatedAt": "2026-09-22T12:01:10.109Z"
    }
  ]),
});
