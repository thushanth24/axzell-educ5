import { BarChart3, GraduationCap, Lightbulb, PencilLine } from "lucide-react";
import { ta } from "@/constants/tamil";

const icons = [GraduationCap, PencilLine, BarChart3, Lightbulb];

export function PracticeSteps() {
  return <section className="home-section how-section" aria-labelledby="how-heading">
    <div className="how-head">
      <h2 id="how-heading">{ta.how}</h2>
      <p>{ta.aboutPractice}</p>
    </div>
    <ol className="steps-grid">
      {ta.steps.map((step, index) => {
        const Icon = icons[index];
        return <li key={step}><span className="step-icon"><Icon aria-hidden="true" size={21} /></span><p>{step}</p></li>;
      })}
    </ol>
  </section>;
}
