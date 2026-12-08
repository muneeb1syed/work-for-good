# Work for Good: MVP spec (draft, 8 Dec 2026)

BuildGood Ramadan Buildathon, Social Good track. Due Sun 13 Dec, 11:59 pm ET.

## One line
Keeps Muslim volunteers engaged by connecting them to each other and to their organization's alumni through coffee-chat mentorship, starting in Ramadan.

## Who it's for
People who **already volunteer** at a Muslim organization: a Young Muslims chapter or national team, a masjid Sunday school, an MSA, a relief org. It is not a tool for recruiting new volunteers.

## The Ramadan need (draft for the judges' note)
Ramadan is when volunteering peaks: iftars, food drives, youth programs and Sunday-school Ramadan events. It is also when volunteers burn out and drift away once Eid comes. Work for Good turns that one-month spike into lasting connection. Each volunteer gets a mentor, a peer network and the alumni of their own organization. *(Needs your own words and what you heard from real volunteers. Judges ask "what you learned from them.")*

## Scale (for the "how many people it reaches" question)
- US mosques: **2,769** (US Mosque Survey 2020, ISPU). Up 31% from 2,106 in 2010.
- About **71%** of mosques run a regular weekend school (US Mosque Survey; the year is uncertain, probably 2000 or 2011).
- Rough estimate: **about 1,900–2,000 mosque weekend schools** in the US. That is my calculation, not a published count. No national count of Islamic Sunday schools exists.
- Young Muslims alone: about 200 chapters, 1,000+ volunteers, plus national teams.

## MVP scope (what the demo must show)
1. **Onboarding**
   - Choose your organization and role (e.g. YM chapter X, Sunday school teacher at Masjid Y).
   - Profile: a LinkedIn URL (a link only; the LinkedIn API doesn't allow importing profiles), headline, skills, "what I know / what I've done in the Islamic community", interests, what I can mentor in, what I want to learn.
   - Coffee-chat preferences: cadence (weekly, biweekly, monthly) and match style (similar work, my expertise area, interests, surprise me/random).
   - Short hadith/ayah cards between steps on why serving the community matters (see below).
2. **Mentorship / coffee chats** (the core of the demo)
   - "Your match this week" card with the reason for the match ("both run Ramadan food drives", "she's led 3 Sunday-school programs").
   - Accept, skip or reschedule. Propose times or share a calendar link. Mark it done and add a short reflection.
   - Gamification: a chat streak, a Ramadan goal (e.g. "30 days, 4 chats"), and badges.
3. **Alumni network per organization**
   - An org page with current volunteers and alumni, filtered by role, city and skills.
   - Cross-org discovery, e.g. Sunday-school teachers in other masjids doing similar work.
4. **Give back (lighter for the MVP)**
   - Org needs and asks: national teams and chapters post one-off or ongoing needs, matched to people's skills. This could stay a simple list for the demo.

## Matching logic (v1, simple and explainable)
Score candidates by user preference: overlap of skills and interests, mentor-can-teach ↔ mentee-wants-to-learn, same role in a different org, same org but an alumnus. Exclude recent matches. In "random" mode, pick anyone in the network. Always show *why* this match was made.

## Hadith and ayah for onboarding (verify each with a scholar or a trusted source before launch)
- "The most beloved of people to Allah are those most beneficial to people… and that I walk with a brother in need is more beloved to me than doing i'tikaf in this masjid for a month." (al-Tabarani; graded hasan by al-Albani, Sahih al-Jami' 176). *Good for Ramadan: it compares service to i'tikaf.*
- "Whoever feeds a fasting person will have a reward like theirs, without any reduction in the fasting person's reward." (Tirmidhi 807, sahih)
- "Allah helps the servant as long as the servant helps his brother." (Sahih Muslim 2699)
- "The religion is sincere counsel (naseeha)." (Sahih Muslim 55). *Fits mentorship.*
- "Help one another in righteousness and piety." (Qur'an 5:2)
- **Caution:** the story you described (a man who prayed all day but wasn't involved in the masjid and wouldn't enter Jannah) doesn't match a hadith I can confirm in that form. The closest authentic one I know is about a woman known for much prayer and fasting who harmed her neighbours, where the Prophet ﷺ said she is in the Fire (Musnad Ahmad; graded sahih/hasan). It is about harming neighbours, not about non-involvement. Please don't quote the story without a verified source.

## Submission must-haves (from the portal)
- Live public link. New public GitHub repo started this week.
- Judges' test account **with sample data**: seed about 30 fake volunteers across YM chapters, Sunday schools and MSAs so matching looks real.
- Demo video of 4 minutes or less. Required notes: "The Ramadan need" and "Who it's for (and what you learned from them)".
- No changes after the deadline.

## Open questions for Muneeb
- Stack and hosting (suggested: Next.js + Supabase on Vercel, or Replit since Core is free with the perk).
- How is org membership verified (invite code per org/chapter)?
- Which 3–5 real volunteers or alumni can you talk to this week for the "who it's for" note?
