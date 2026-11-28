import { ArrowUpRight, BookOpenText, Calculator, Leaf, Shapes } from "lucide-react";
import Link from "next/link";
import { topics } from "./content";

const symbols = { math: Calculator, tamil: BookOpenText, environment: Leaf, reasoning: Shapes };

export function TopicGrid() {
  return (
    <ul className="topic-grid" data-reveal-items="">
      {topics.map((topic) => {
        const Icon = symbols[topic.id];
        return (
          <li key={topic.id}>
            <Link href={`/resources/${topic.id}`} className="topic-card">
              <span className="topic-icon">
                <Icon aria-hidden="true" size={26} />
              </span>
              <span>{topic.title}</span>
              <ArrowUpRight className="topic-arrow" size={16} aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
