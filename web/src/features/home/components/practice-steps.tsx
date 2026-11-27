import { BarChart3, GraduationCap, Lightbulb, PencilLine } from "lucide-react";
import { ta } from "@/constants/tamil";

const icons = [GraduationCap, PencilLine, BarChart3, Lightbulb];

export function PracticeSteps() {
  return (
    <section className="home-section how-section" aria-labelledby="how-heading">
      <div className="how-head" data-reveal="">
        <h2 id="how-heading">{ta.how}</h2>
        <p>{ta.aboutPractice}</p>
      </div>
      <ol className="steps-grid" data-reveal-items="">
        {ta.steps.map((step, index) => {
          const Icon = icons[index];
          return (
            <li key={step}>
              <span className="step-icon">
                <Icon aria-hidden="true" size={21} />
              </span>
              <p>{step}</p>
              <span className="step-number" aria-hidden="true">
                0{index + 1}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
