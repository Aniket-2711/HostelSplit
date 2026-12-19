
"use client";

import { useState } from "react";
import "./BalanceLists.css";

const peopleYouOwe = [
  { name: "Dinesh", amount: 52.61 },
  { name: "Kalyan", amount: 50.00 },
];

const peopleWhoOweYou = [
  { name: "Ram_007", amount: 100.00 },
  { name: "Kiran", amount: 120.00 },
  { name: "Sathwik", amount: 52.61 },
  { name: "Charan", amount: 12.00 },
];

function formatAmount(amount: number) {
  return `₹${amount.toFixed(2)}`;
}

function PersonList({
  title,
  people,
  type,
}: {
  title: string;
  people: { name: string; amount: number }[];
  type: "owe" | "owed";
}) {
  const [sortBy, setSortBy] = useState("default");

  const sortedPeople = [...people].sort((a, b) => {
    if (sortBy === "highest") return b.amount - a.amount;
    if (sortBy === "lowest") return a.amount - b.amount;
    if (sortBy === "name") return a.name.localeCompare(b.name);
    return 0;
  });

  return (
    <div className="person-list">
      <div className="person-list-header">
        <h3>{title}</h3>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label={`Sort ${title}`}
        >
          <option value="default">Sort by</option>
          <option value="highest">Highest</option>
          <option value="lowest">Lowest</option>
          <option value="name">Name</option>
        </select>
      </div>

      <div className="people-container">
        {sortedPeople.map((person) => (
          <div className="person-row" key={person.name}>
            <div className="person-avatar">
              {person.name.charAt(0).toUpperCase()}
            </div>

            <div className="person-info">
              <p className="person-name">{person.name}</p>

              <p className="person-balance">
                {type === "owe" ? "you owe" : "owes you"}{" "}
                <span className={type === "owe" ? "amount-negative" : "amount-positive"}>
                  {formatAmount(person.amount)}
                </span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BalanceLists() {
  return (
    <section className="balance-lists">
      <PersonList
        title="YOU OWE"
        people={peopleYouOwe}
        type="owe"
      />

      <PersonList
        title="YOU ARE OWED"
        people={peopleWhoOweYou}
        type="owed"
      />
    </section>
  );
}
