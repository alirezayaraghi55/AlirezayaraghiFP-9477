import { Link } from "wouter";
import { ArrowRight, TrendingUp, Sunset, GraduationCap, ShieldCheck, House, BookOpen } from "lucide-react";
import { ToolsLayout } from "../../components/tools/layout";
import { readStored } from "../../hooks/useToolsState";
const cards = [
  {
    path: "/tools/investment-growth",
    title: "Investment Growth Calculator",
    description: "See how your savings could grow over time.",
    icon: TrendingUp,
  },
  {
    path: "/tools/retirement",
    title: "Retirement Planner",
    description: "Check if you're on track and how long your savings could last.",
    icon: Sunset,
  },
  {
    path: "/tools/education",
    title: "Education Fund Planner",
    description: "Plan for your children's university or college.",
    icon: GraduationCap,
  },
  {
    path: "/tools/mortgage",
    title: "Mortgage Calculators",
    description: "Payments, affordability, renewal, penalties, closing costs and sale proceeds.",
    icon: House,
  },
];
export default function ToolsLanding() {
  const last = readStored<string>("ali-last-tool", "");
  const resume = cards.find((card) => last === card.path || last.startsWith(`${card.path}/`));
  return (
    <ToolsLayout
      title="Tools & Calculators"
      subtitle="Simple, educational tools to help you plan your savings, retirement, your children's education and your mortgage."
      calculator={false}
    >
      <div className="tools-landing-cards tools-landing-cards-four">
        {cards.map((card) => (
          <article className="tool-card landing-tool" key={card.path}>
            <div className="landing-icon">
              <card.icon size={28} />
            </div>
            <h2>{card.title}</h2>
            <p>{card.description}</p>
            <Link href={card.path} className="tool-button">
              Start <ArrowRight size={17} />
            </Link>
          </article>
        ))}
      </div>
      {resume && (
        <Link href={last} className="resume-tool">
          Continue with {resume.title} <ArrowRight size={15} />
        </Link>
      )}
      <div className="landing-educational">
        <ShieldCheck size={20} />
        <div>
          <strong>A place to explore, not a promise.</strong>
          <p>
            For educational purposes only. Not financial advice. Your inputs stay in this browser;
            no account or login is needed.
          </p>
        </div>
      </div>
      <Link href="/resources" className="tool-card resources-banner">
        <span className="resources-banner-icon"><BookOpen size={20} aria-hidden="true" /></span>
        <span>Want the basics first? <strong>Read our free Fact Sheets</strong></span>
        <ArrowRight size={19} aria-hidden="true" />
      </Link>
    </ToolsLayout>
  );
}
