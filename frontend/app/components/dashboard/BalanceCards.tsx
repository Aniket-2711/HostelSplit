
import "./BalanceCards.css";

const balances = [
  {
    title: "Total Balance",
    amount: "₹182.00",
    description: "Your overall net balance",
    type: "positive",
  },
  {
    title: "You Owe",
    amount: "₹102.61",
    description: "You need to pay others",
    type: "negative",
  },
  {
    title: "You Are Owed",
    amount: "₹284.61",
    description: "Others need to pay you",
    type: "positive",
  },
];

export default function BalanceCards() {
  return (
    <section className="balance-cards">
      {balances.map((balance) => (
        <div className="balance-card" key={balance.title}>
          <p className="balance-title">{balance.title}</p>

          <h2 className={`balance-amount ${balance.type}`}>
            {balance.amount}
          </h2>

          <p className="balance-description">
            {balance.description}
          </p>
        </div>
      ))}
    </section>
  );
}
