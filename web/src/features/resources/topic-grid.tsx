import { ArrowUpRight, BookOpenText, Calculator, Leaf, Shapes } from "lucide-react";
import Link from "next/link";
import { ta } from "@/constants/tamil";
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
              <h3>{topic.title}</h3>
              <p>{topic.description}</p>
              <span className="topic-link">
                {ta.openResource}
                <ArrowUpRight size={16} aria-hidden="true" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
