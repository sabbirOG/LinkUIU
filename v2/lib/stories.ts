export interface Story {
  id: string; name: string; role: string; topic: string; title: string; quote: string; intro: string;
  body: { type: "text" | "heading" | "quote"; text: string }[];
  image: string; batch: string; date: string;
}

export const STORIES: Story[] = [
  {
    id: "1",
    name: "Md Faisal Kabir",
    role: "Assistant Professor, Penn State",
    topic: "Academic Leadership",
    title: "Scaling Global Frontiers: A Journey from UIU to the World Stage",
    quote: "The foundation built at UIU wasn’t just technical. It was about the resilience to compete on the world stage.",
    intro: "In the quiet corridors of the United International University, many dreams are born. For Dr. Md Faisal Kabir, those dreams didn’t just take flight—they crossed oceans. Now an Assistant Professor at Penn State, Dr. Kabir’s journey is a masterclass in academic excellence and strategic networking.",
    body: [
      {
        type: "heading",
        text: "The UIU Foundation"
      },
      {
        type: "text",
        text: "“UIU was where I learned that being from Bangladesh wasn’t a limitation; it was a unique perspective,” Dr. Kabir shares during our conversation. He emphasizes that the rigorous curriculum and the accessibility of faculty members allowed him to explore research far beyond the standard undergraduate scope."
      },
      {
        type: "quote",
        text: "I remember spending hours in the lab, not just because I had to, but because my professors made me feel like I was part of a global scientific community even then."
      },
      {
        type: "heading",
        text: "Navigating Global Academia"
      },
      {
        type: "text",
        text: "Transitioning from Dhaka to the United States was a challenge, but Dr. Kabir notes that the ‘survival instinct’ and the solid mathematical foundation provided by UIU’s CSE department were his secret weapons."
      },
      {
        type: "text",
        text: "Today, as he manages his own research lab, he looks back at the UIU alumni network as a sleeping giant. “We have brilliant minds at Google, Intel, and top-tier universities. Connecting these dots is the next big step for our institution.”"
      }
    ],
    image: "/assets/images/featured/alumni-kabir.webp",
    batch: "2012",
    date: "Oct 12, 2025"
  },
  {
    id: "2",
    name: "Achia Nila",
    role: "Founder, Women in Digital",
    topic: "Innovation and Tech",
    title: "From Code to Impact: Empowering the Next Generation of Women in Tech",
    quote: "Your network is your net worth in the global economy. UIU gave me the starting capital.",
    intro: "Achia Nila’s name is synonymous with female empowerment in Bangladesh’s tech landscape. As the founder of ‘Women in Digital’, she has turned social impact into a scalable reality through the power of the UIU network.",
    body: [
      {
        type: "heading",
        text: "The Spark of Innovation"
      },
      {
        type: "text",
        text: "“I didn’t just want to be another developer,” Achia explains. “I wanted to create a platform where women could not only learn to code but also find mentors and jobs. UIU’s collaborative culture was the blueprint for what I built.”"
      },
      {
        type: "quote",
        text: "Innovation isn’t just about new tech; it’s about solving old problems in new ways. UIU gave me the problem-solving toolkit I needed."
      },
      {
        type: "heading",
        text: "Building the Network"
      },
      {
        type: "text",
        text: "Achia emphasizes that the alumni network is the most valuable asset any graduate carries. She frequently recruits from UIU, citing the ‘specialized mindset’ and work ethic that the institution instills in its students."
      }
    ],
    image: "/assets/images/featured/alumni-nila.webp",
    batch: "2010",
    date: "Oct 08, 2025"
  },
  {
    id: "3",
    name: "Zakir Hossen",
    role: "Software Development Engineer, Amazon",
    topic: "Big Tech",
    title: "Navigating the FAANG Interview Trail: Strategies for Success",
    quote: "Consistency is more powerful than brilliance. The culture of hard work at UIU stayed with me.",
    intro: "Cracking the FAANG interview is often seen as a mountain to climb. For Zakir Hossen, a Software Development Engineer at Amazon, the ascent was steady, fueled by the fundamentals he mastered at UIU.",
    body: [
      {
        type: "heading",
        text: "The FAANG Mindset"
      },
      {
        type: "text",
        text: "“Most people focus on the complex algorithms,” Zakir notes. “But companies like Amazon care about how you think through a problem. The design principles we were taught at UIU are exactly what they look for.”"
      },
      {
        type: "quote",
        text: "Preparation isn’t a one-month sprint; it’s a four-year lifestyle. UIU’s environment naturally encourages that steady growth."
      },
      {
        type: "heading",
        text: "Advice for Aspiring Graduates"
      },
      {
        type: "text",
        text: "Zakir’s advice is simple: master the basics and leverage your alumni. “There’s likely someone from UIU in almost every major tech company now. Reach out, ask for referrals, and keep the UIU flag flying high.”"
      }
    ],
    image: "/assets/images/featured/alumni-zakir.webp",
    batch: "2014",
    date: "Sep 28, 2025"
  }
];
